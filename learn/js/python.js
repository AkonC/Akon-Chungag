// Running students' Python: Pyodide in a Web Worker, so a program that never ends can be
// stopped by ending the worker. Loaded only when a Python code step opens.
// Where Python can't start (no network, or a page whose security policy blocks Pyodide's
// downloads, like the claude.ai preview), start() rejects and the step offers its question.

export const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

// Output as graded: trailing spaces on each line and blank lines at the end don't count.
export function outputMatches(actual, expected) {
  const norm = (s) => String(s).split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '');
  return norm(actual) === norm(expected);
}

const defaultWorker = () => new Worker(new URL('./py-worker.js', import.meta.url));

export function createPython({ makeWorker = defaultWorker, runLimitMs = 5000 } = {}) {
  let worker = null, ready = null, nextId = 1;
  const pending = new Map(); // run id → { resolve, timer }

  function stop() {
    worker?.terminate();
    worker = null;
    ready = null;
  }

  // Ends every run still waiting on this worker (it was stopped or it died).
  function settleAll(result) {
    for (const [id, p] of pending) { clearTimeout(p.timer); p.resolve(result); pending.delete(id); }
  }

  function spawn() {
    ready = new Promise((resolveReady, rejectReady) => {
      let w;
      try { w = makeWorker(); } catch (e) { rejectReady(e); return; }
      worker = w;
      let started = false;
      w.onmessage = ({ data }) => {
        if (data.ready) { started = true; resolveReady(); return; }
        if (data.failed) { rejectReady(new Error(data.failed)); return; }
        const p = pending.get(data.id);
        if (!p) return;
        pending.delete(data.id);
        clearTimeout(p.timer);
        p.resolve(data.error ? { out: data.out ?? '', error: data.error } : { out: data.out ?? '' });
      };
      w.onerror = (e) => {
        const msg = e?.message || 'Python stopped unexpectedly';
        if (!started) rejectReady(new Error(msg));
        settleAll({ out: '', error: msg });
        if (worker === w) stop();
      };
    });
    const mine = ready;
    mine.catch(() => { if (ready === mine) stop(); });
  }

  return {
    start() {
      if (!ready) spawn();
      return ready;
    },
    // Never rejects. { failed: true } means Python couldn't start (again), e.g. after an
    // endless loop ended the worker and the network has gone since.
    // files: data files ({ name: text }) written where the program can open them.
    async run(src, { files } = {}) {
      try { await this.start(); } catch (e) {
        return { out: '', error: `Python couldn't start: ${e?.message ?? e}`, failed: true };
      }
      const id = nextId++;
      const w = worker;
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          if (worker === w) stop();
          resolve({ out: '', timedOut: true });
        }, runLimitMs);
        pending.set(id, { resolve, timer });
        w.postMessage(files ? { id, src, files } : { id, src });
      });
    },
    stop() { settleAll({ out: '', error: 'Stopped' }); stop(); },
  };
}

// One Python per page, made the first time a code step opens.
let shared = null;
export const sharedPython = () => (shared ??= createPython());

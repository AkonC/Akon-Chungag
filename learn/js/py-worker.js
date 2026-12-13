// Runs students' Python with Pyodide, off the main thread. Messages:
//   out: { ready: true } once Python has loaded, or { failed: reason } if it can't load;
//   in:  { id, src, files? }  →  out: { id, out, error? }  (error: "Line N: Type: message").
// files ({ name: text }) are written to Python's working directory before the run.
// Each run gets fresh globals; print() and errors go to `out`; input() raises EOFError.
const URL_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

let pyodide = null;
const decoder = new TextDecoder();
let out = '';
const write = (buf) => { out += decoder.decode(buf, { stream: true }); return buf.length; };

const ready = (async () => {
  importScripts(`${URL_BASE}pyodide.js`);
  pyodide = await self.loadPyodide({ indexURL: URL_BASE });
  pyodide.setStdout({ write });
  pyodide.setStderr({ write });
  pyodide.setStdin({ stdin: () => null }); // end of file: input() raises EOFError, as with an empty stdin
})();
ready.then(() => self.postMessage({ ready: true }), (e) => self.postMessage({ failed: String(e?.message ?? e) }));

// The traceback's last line in the student's code, and its last line of text.
function errorText(message) {
  const lines = String(message).trim().split('\n');
  let line = null;
  for (const l of lines) {
    const m = l.match(/File "<exec>", line (\d+)/);
    if (m) line = Number(m[1]);
  }
  const what = lines[lines.length - 1].trim();
  return line ? `Line ${line}: ${what}` : what;
}

self.onmessage = async ({ data: { id, src, files } }) => {
  try { await ready; } catch { return; }
  out = '';
  for (const [name, text] of Object.entries(files ?? {})) pyodide.FS.writeFile(name, text);
  const globals = pyodide.globals.get('dict')();
  let error;
  try {
    await pyodide.runPythonAsync(src, { globals });
  } catch (e) {
    error = errorText(e.message);
  } finally {
    globals.destroy();
    pyodide.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()'); // print(..., end='') shows now, not next run
  }
  out += decoder.decode();
  self.postMessage(error ? { id, out, error } : { id, out });
};

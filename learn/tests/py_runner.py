"""Runs lesson programs for the content tests (python3 -I tests/py_runner.py).

Reads {"mode": "run" | "trace", "srcs": [...]} as JSON on stdin and prints a JSON list,
one result per source. A source is a string, or {"src": ..., "files": {name: text}} for a
program that reads data files: it runs in a fresh empty directory holding just those files.
  run:   {"out": stdout} plus "error": "Line N: Type: message" if the program raised.
  trace: [{"line": N, "vars": {name: repr}, "out": stdout so far}, ..., {"line": null, ...}],
         one frame per line about to run, then the state at the end. Lines inside the
         program's own functions are traced too; their locals are shown as "name (in f)",
         for every call on the stack (lambdas, comprehensions and generators are skipped).
Each program gets fresh globals and an empty stdin (so input() raises EOFError).
"""
import contextlib, io, json, os, sys, tempfile, traceback, types

FILE = '<prog>'
MAX_FRAMES = 500


def error_text(exc):
    line = getattr(exc, 'lineno', None) if isinstance(exc, SyntaxError) else None
    if line is None:
        for fs in traceback.extract_tb(exc.__traceback__):
            if fs.filename == FILE:
                line = fs.lineno
    msg = exc.msg if isinstance(exc, SyntaxError) else str(exc)
    text = f'{type(exc).__name__}: {msg}' if msg else type(exc).__name__
    return f'Line {line}: {text}' if line else text


def text_of(v):
    # an open file's repr names the machine's default encoding; a lesson shows just its name
    if isinstance(v, io.TextIOWrapper):
        return f"<file {v.name!r}>"
    return repr(v)


def shown(scope):
    return {k: text_of(v) for k, v in scope.items()
            if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type))}


def run(src, trace=False):
    out = io.StringIO()
    scope = {'__name__': '__main__'}
    frames = []

    def own(frame):
        return frame.f_code.co_filename == FILE and not frame.f_code.co_name.startswith('<')

    def state(frame):
        vars = shown(frame.f_globals)
        calls = []
        while frame is not None and own(frame):
            calls.append(frame)
            frame = frame.f_back
        for call in reversed(calls):
            name = call.f_code.co_name
            vars.update({f'{k} (in {name})': v for k, v in shown(call.f_locals).items()})
        return vars

    def local(frame, event, arg):
        if event == 'line' and frame.f_code.co_filename == FILE and (frame.f_code.co_name == '<module>' or own(frame)):
            if len(frames) >= MAX_FRAMES:
                raise RuntimeError('trace too long')
            frames.append({'line': frame.f_lineno, 'vars': state(frame), 'out': out.getvalue()})
        return local

    def tracer(frame, event, arg):
        return local if frame.f_code.co_filename == FILE else None

    result = {}
    old_stdin = sys.stdin
    sys.stdin = io.StringIO('')
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            code = compile(src, FILE, 'exec')
            if trace:
                sys.settrace(tracer)
            try:
                exec(code, scope)
            finally:
                sys.settrace(None)
    except BaseException as exc:  # noqa: BLE001 - every error a lesson program raises is reported
        result['error'] = error_text(exc)
    finally:
        sys.stdin = old_stdin
    if trace:
        frames.append({'line': None, 'vars': shown(scope), 'out': out.getvalue()})
        return frames
    result['out'] = out.getvalue()
    return {'out': result['out'], **({'error': result['error']} if 'error' in result else {})}


def run_in_dir(item, trace):
    src, files = (item, {}) if isinstance(item, str) else (item['src'], item.get('files') or {})
    home = os.getcwd()
    with tempfile.TemporaryDirectory() as d:
        for name, text in files.items():
            with open(os.path.join(d, name), 'w', encoding='utf-8') as f:
                f.write(text)
        os.chdir(d)
        try:
            return run(src, trace)
        finally:
            os.chdir(home)


def main():
    job = json.load(sys.stdin)
    trace = job['mode'] == 'trace'
    print(json.dumps([run_in_dir(item, trace) for item in job['srcs']]))


if __name__ == '__main__':
    main()

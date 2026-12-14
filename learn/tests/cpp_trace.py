"""Traces a C++ lesson program under gdb, for the content tests (see traceCpp in programs.js).

Run as: SRC=p.cpp EXE=p OUT=out.txt gdb -nx -q -batch -x tests/cpp_trace.py
(the program built with -g -O0). Prints one line, "JSON" then a list of frames in the same
shape tests/py_runner.py gives for Python: {"line": N, "vars": {name: text}, "out": stdout so
far} for each line about to run in the program's own code, then {"line": null, ...} at the end.
- The file's globals and main's locals are plain names; another function's locals and
  parameters are "name (in f)", for every call on the stack. A local shows once its
  declaration line has run in this call (so a for loop's i shows when the loop comes back
  to the for line, not the first time); a parameter from the start of its call.
- A reference shows its value and, when it names a variable shown, "(refers to n)".
- A pointer shows what it points at, since real addresses change from run to run: "→ n" (a
  variable shown), "→ a[2]" (an element of an array shown), "→ past the end of a",
  "nullptr", or "→ (somewhere else)". A char pointer is left as gdb prints it.
- A struct or class object shows as gdb prints it, {pin = 13, duty = 100}. A member
  function's this is a pointer, so it shows the object it was called on, "→ status"; in a
  constructor, whose object is not shown yet (its declaration line hasn't finished),
  "→ status (being built)".
- A std::vector shows as its elements, {4, 5, 6} ({} when empty): gdb's "std::vector of
  length N, capacity M = " prefix is dropped (the capacity depends on the library).
- Not stops: a function's header line and closing brace (gdb stops on them, Python doesn't),
  the caller's line again after a call returns, and code in the system headers.
The program's output is flushed at each stop, so text printed without endl shows at once.
"""
import json, os, re
import gdb

SRC, EXE, OUT = os.environ['SRC'], os.environ['EXE'], os.environ['OUT']
NAME = os.path.basename(SRC)
LINES = open(SRC).read().split('\n')
MAX_FRAMES = 500
VECTOR = re.compile(r'^std::vector of length \d+, capacity \d+(?: = )?')


def text_of(v):
    text = v.format_string()
    m = VECTOR.match(text)
    return (text[m.end():] or '{}') if m else text


def ours(fr):
    sal = fr.find_sal()
    return sal.symtab is not None and os.path.basename(sal.symtab.filename) == NAME


def depth_of(fr):
    d = 0
    while fr is not None:
        d += ours(fr)
        fr = fr.older()
    return d


def frame_vars(fr, done):
    """(line, name, value, address, is_reference) for fr's arguments, and its locals whose
    declaration line has finished running in this call (done: line -> times)."""
    b, seen, out = fr.block(), set(), []
    while b is not None and not (b.is_global or b.is_static):
        for sym in b:
            if not (sym.is_variable or sym.is_argument) or sym.name in seen:
                continue
            if not sym.is_argument and done.get(sym.line, 0) < 1:
                continue
            seen.add(sym.name)
            v = sym.value(fr)
            ref = v.type.strip_typedefs().code == gdb.TYPE_CODE_REF
            if ref:
                v = v.referenced_value()
            out.append((sym.line, sym.name, v, int(v.address) if v.address is not None else None, ref))
        if b.function is not None:
            break
        b = b.superblock
    return sorted(out, key=lambda x: x[0])


def being_built(fr, line, done):
    """(address, name) of fr's locals declared on the line it is on whose declaration hasn't
    finished: the objects its call under way (a constructor) is building."""
    b, out = fr.block(), []
    while b is not None and not (b.is_global or b.is_static):
        for sym in b:
            if sym.is_variable and not sym.is_argument and sym.line == line and done.get(sym.line, 0) < 1:
                v = sym.value(fr)
                if v.address is not None:
                    out.append((int(v.address), sym.name))
        if b.function is not None:
            break
        b = b.superblock
    return out


def pointer_text(v, where, arrays, building):
    """What a pointer points at, by name, since real addresses change from run to run."""
    target = v.type.strip_typedefs().target().strip_typedefs().unqualified()
    if target.code == gdb.TYPE_CODE_FUNC or str(target) in ('char', 'signed char', 'unsigned char'):
        return None  # left as gdb prints it
    addr = int(v)
    if addr == 0:
        return 'nullptr'
    size = target.sizeof
    for name, (base, n, esize) in arrays.items():
        if esize == size and target.code != gdb.TYPE_CODE_ARRAY and base <= addr <= base + n * esize \
                and (addr - base) % esize == 0:
            i = (addr - base) // esize
            return f'→ past the end of {name}' if i == n else f'→ {name}[{i}]'
    if addr in where:
        return f'→ {where[addr]}'
    return f'→ {building[addr]} (being built)' if addr in building else '→ (somewhere else)'


def state(fr, calls):
    items = []  # (label, value, address, is_reference), globals first, then each call outermost first
    for sym in fr.find_sal().symtab.global_block():
        if sym.is_variable and sym.symtab is not None and os.path.basename(sym.symtab.filename) == NAME:
            v = sym.value()
            items.append((sym.name, v, int(v.address), False))
    building = {}  # address -> label of each object a call under way is building
    stack, f = [], fr
    while f is not None:
        if ours(f):
            stack.append(f)
        f = f.older()
    for k, f in enumerate(reversed(stack)):
        fn = f.function().name.split('(')[0]
        done = dict(calls[k])
        if f != fr:  # a caller: the line it is on has not finished (its call is under way)
            here = f.find_sal().line
            done[here] = done.get(here, 0) - 1
            for addr, name in being_built(f, here, done):
                building[addr] = name if fn == 'main' else f'{name} (in {fn})'
        for _, name, v, addr, ref in frame_vars(f, done):
            items.append((name if fn == 'main' else f'{name} (in {fn})', v, addr, ref))
    where, arrays = {}, {}
    for label, v, addr, ref in items:
        if not ref and addr is not None:
            where[addr] = label
            t = v.type.strip_typedefs()
            if t.code == gdb.TYPE_CODE_ARRAY and t.target().sizeof > 0:
                arrays[label] = (addr, t.sizeof // t.target().sizeof, t.target().sizeof)
    shown = {}
    for label, v, addr, ref in items:
        text = None
        if v.type.strip_typedefs().code == gdb.TYPE_CODE_PTR:
            text = pointer_text(v, where, arrays, building)
        if text is None:
            text = text_of(v)
        if ref and addr in where:
            text = f'{text} (refers to {where[addr]})'
        shown[label] = text
    return shown


def main():
    for cmd in ['set pagination off', 'set print address off', f'file {EXE}', 'break main', f'run > {OUT}']:
        gdb.execute(cmd, to_string=True)
    for k in range(1, 6):
        gdb.execute('skip -gfi /usr/include' + '/*' * k, to_string=True)
    frames, waiting, last = [], [], 0  # waiting: (depth, line) of each caller whose call is under way
    calls = []  # per call on the stack, outermost first: line -> times it has been stopped at
    while True:
        try:
            fr = gdb.selected_frame()
        except gdb.error:
            break
        if not ours(fr):
            try:
                gdb.execute('finish', to_string=True)
            except gdb.error:
                break
            continue
        line, depth, fn = fr.find_sal().line, depth_of(fr), fr.function()
        text = LINES[line - 1].strip()
        if depth > last and frames:
            waiting.append((last, frames[-1]['line']))
        back = depth < last and bool(waiting) and waiting[-1] == (depth, line)
        if depth < last and waiting:
            waiting.pop()
        calls = calls[:depth] + [{} for _ in range(depth - len(calls))]
        gdb.execute('call (void)fflush(0)', to_string=True)
        if fn.name.split('(')[0] == 'main' and text == '}':
            break
        if not (text == '}' or line == fn.line or back):
            if len(frames) >= MAX_FRAMES:
                raise RuntimeError('trace too long')
            frames.append({'line': line, 'vars': state(fr, calls), 'out': open(OUT).read()})
        calls[-1][line] = calls[-1].get(line, 0) + 1
        last = depth
        try:
            gdb.execute('step', to_string=True)
        except gdb.error:
            break
    try:
        gdb.execute('kill', to_string=True)
    except gdb.error:
        pass
    frames.append({'line': None, 'vars': frames[-1]['vars'] if frames else {}, 'out': open(OUT).read()})
    print('JSON' + json.dumps(frames))


main()

# Records a real execution trace of a small C program, one source line at a time, with gdb.
# Run by scripts/generate.sh:  gdb -batch -nx -x scripts/gdbtrace.py --args ./prog
# Environment: TRACE_SRC (source file name), TRACE_IN / TRACE_OUT (stdin / stdout files),
#              TRACE_JSON (where to write the trace), TRACE_MAX (step limit).
# The program is linked with an object that makes stdout unbuffered, so "output so far" is exact at every step.
import gdb, json, os

SRC = os.environ['TRACE_SRC']
MAX = int(os.environ.get('TRACE_MAX', '400'))
OUT = os.environ['TRACE_OUT']

for cmd in ['set pagination off', 'set confirm off', 'set print pretty off', 'set print null-stop on',
            'set print repeats 1000', 'set print elements 200', 'set print address on', 'set width 0',
            'set print frame-arguments scalars', 'set disable-randomization on']:
    gdb.execute(cmd)

def user_frame(f):
    try:
        sal = f.find_sal()
        return sal.symtab is not None and os.path.basename(sal.symtab.filename) == SRC
    except gdb.error:
        return False

def fmt(v):
    try:
        return v.format_string(max_elements=200, repeat_threshold=1000)
    except gdb.error as e:
        return '<' + str(e) + '>'

def frame_vars(f, line, done):
    out, seen = [], set()
    try:
        b = f.block()
    except RuntimeError:
        return out
    while b is not None:
        for s in b:
            if not (s.is_variable or s.is_argument) or s.name in seen:
                continue
            seen.add(s.name)
            t = str(s.type.strip_typedefs()) if s.type.code == gdb.TYPE_CODE_TYPEDEF and str(s.type) in ('size_t',) else str(s.type)
            item = {'n': s.name, 't': t}
            if s.is_argument:
                item['arg'] = True
            # A local holds no meaningful value until its declaration has run once in this call:
            # `done` remembers the locals of this call that execution has already passed.
            if s.line < line:
                done.add(s.name)
            if not s.is_argument and s.addr_class != gdb.SYMBOL_LOC_STATIC and s.name not in done:
                item['v'] = None
            else:
                v = s.value(f)
                item['v'] = fmt(v)
                if s.addr_class == gdb.SYMBOL_LOC_STATIC:
                    item['static'] = True
            st = s.type.strip_typedefs()
            item['size'] = st.sizeof
            if st.code in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
                item['fields'] = [{'n': fl.name, 't': str(fl.type), 'off': fl.bitpos // 8, 'size': fl.type.sizeof,
                                   **({'bits': fl.bitsize, 'bit': fl.bitpos} if fl.bitsize else {})} for fl in st.fields()]
                item['union'] = st.code == gdb.TYPE_CODE_UNION
            if st.code == gdb.TYPE_CODE_ARRAY:
                el = st.target().strip_typedefs()
                item['esize'] = el.sizeof
                # char arrays: the raw bytes, so strings can be shown byte by byte (including '\0' and garbage after it)
                if el.code == gdb.TYPE_CODE_INT and el.sizeof == 1 and item.get('v') is not None and st.sizeof <= 256:
                    try:
                        mem = gdb.selected_inferior().read_memory(int(s.value(f).address), st.sizeof)
                        item['bytes'] = list(bytes(mem))
                    except Exception:
                        pass
            if s.type.strip_typedefs().code in (gdb.TYPE_CODE_ARRAY, gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION) or os.environ.get('TRACE_ADDR'):
                try:
                    item['addr'] = hex(int(s.value(f).address))
                except Exception:
                    pass
            out.append(item)
        if b.function is not None:
            break
        b = b.superblock
    # parameters first, then locals in the order they are declared
    order = {}
    b = f.block()
    while b is not None:
        for sym in b:
            order.setdefault(sym.name, (0 if sym.is_argument else 1, sym.line))
        if b.function is not None:
            break
        b = b.superblock
    out.sort(key=lambda it: order.get(it['n'], (2, 0)))
    return out

def globals_of(f):
    out = []
    try:
        sb = f.block().static_block
        gb = f.block().global_block
    except RuntimeError:
        return out
    for blk in (gb, sb):
        for s in blk:
            if s.is_variable and s.symtab is not None and os.path.basename(s.symtab.filename) == SRC:
                out.append({'n': s.name, 't': str(s.type), 'v': fmt(s.value(f)), 'static': True})
    return out

def back_to_user_code():
    """`step` enters library functions that have line information (glibc ships some); finish them at once."""
    for _ in range(50):
        try:
            f = gdb.newest_frame()
        except gdb.error:
            return
        if user_frame(f):
            return
        g, inside = f.older(), False
        while g is not None:
            if user_frame(g):
                inside = True
                break
            g = g.older()
        if not inside:
            return  # main has returned
        gdb.execute('finish', to_string=True)

prev_calls = []  # per user frame, outermost first: (function, frame address, names already initialised)

def snapshot():
    global prev_calls
    chain = []
    f = gdb.newest_frame()
    while f is not None:
        if user_frame(f):
            chain.append(f)
        f = f.older()
    chain.reverse()  # outermost (main) first
    calls, frames = [], []
    for depth, f in enumerate(chain):
        same = depth < len(prev_calls) and prev_calls[depth][0] == f.name() and prev_calls[depth][1] == int(f.read_register('rbp'))
        done = prev_calls[depth][2] if same else set()
        line = f.find_sal().line
        frames.append({'fn': f.name(), 'line': line, 'vars': frame_vars(f, line, done)})
        calls.append((f.name(), int(f.read_register('rbp')), done))
    prev_calls = calls
    frames.reverse()  # newest first
    try:
        with open(OUT, 'rb') as h:
            out = h.read().decode('utf-8', 'replace')
    except FileNotFoundError:
        out = ''
    snap = {'line': frames[0]['line'], 'frames': frames, 'out': out, 'globals': globals_of(gdb.newest_frame())}
    # Watched expressions (for heap blocks and other things that are not variables), evaluated in the newest frame.
    watch = []
    unset = {v['n'] for v in frames[0]['vars'] if v['v'] is None}
    import re as _re
    for e in json.loads(os.environ.get('TRACE_WATCH', '[]')):
        if unset & set(_re.findall(r'[A-Za-z_]\w*', e)):
            continue  # an expression using a variable that is not set yet would read garbage
        try:
            watch.append({'e': e, 'v': fmt(gdb.parse_and_eval(e))})
        except gdb.error:
            pass
    if watch:
        snap['watch'] = watch
    return snap

steps, truncated = [], False
gdb.execute('break main', to_string=True)
# A fixed environment: stack addresses depend on its size, so recorded traces stay the same whoever runs gen.
gdb.execute('unset environment', to_string=True)
gdb.execute('set environment PATH=/usr/bin:/bin', to_string=True)
gdb.execute('set environment LANG=C', to_string=True)
gdb.execute('run < %s > %s' % (os.environ['TRACE_IN'], OUT), to_string=True)
while True:
    try:
        f = gdb.newest_frame()
    except gdb.error:
        break  # the program has exited
    if not user_frame(f):
        break  # main has returned into the C runtime
    s = snapshot()
    if not s['globals']:
        del s['globals']
    steps.append(s)
    if len(steps) >= MAX:
        truncated = True
        break
    try:
        gdb.execute('step', to_string=True)
        back_to_user_code()
    except gdb.error:
        break

status = None
def on_exit(ev):
    global status
    if hasattr(ev, 'exit_code'):
        status = ev.exit_code
gdb.events.exited.connect(on_exit)
if not truncated:
    try:
        r = gdb.execute('continue', to_string=True)
    except gdb.error:
        r = ''
with open(OUT, 'rb') as h:
    final = h.read().decode('utf-8', 'replace')
with open(os.environ['TRACE_JSON'], 'w') as h:
    json.dump({'steps': steps, 'truncated': truncated, 'out': final, 'status': status}, h)
gdb.execute('kill', to_string=True) if truncated else None

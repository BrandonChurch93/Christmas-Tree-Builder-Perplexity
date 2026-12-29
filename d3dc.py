# Dec 29, 2026: how much stack the Direct3D shader compiler needs for each text.
#
# The browser hands a fragment shader to the Direct3D compiler (d3dcompiler_47.dll) as HLSL. This script takes the
# HLSL texts that bisect.mjs kept (hlsl_<name>.txt), fills the three places the browser fills at link time, and
# compiles each text with the same compiler file, target and flags, inside a thread whose stack is made a given
# size. It halves and doubles that size and so finds the smallest stack on which each text compiles. Every try
# runs in a process of its own, because a try that runs out of stack ends its process.
#
#   python d3dc.py fill <hlsl_in> <hlsl_out>
#   python d3dc.py one <dll> <hlsl> <stack bytes, 0 = main thread> <flags> <macro 0|1>
#   python d3dc.py all <folder with hlsl_*.txt> <result.json>
import glob
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

OVERFLOW = 0xC00000FD
TRIVIAL = (
    'struct PS_INPUT { float4 dx_Position : SV_Position; float4 v0 : TEXCOORD0; };\n'
    'struct PS_OUTPUT { float4 c : SV_TARGET0; };\n'
    'PS_OUTPUT main(PS_INPUT input) { PS_OUTPUT o; o.c = input.v0 * 0.5; return o; }\n'
)


def fill(text):
    """The text as the browser completes it at link time: the input struct, the output struct, the first lines of main."""
    block = re.search(r'// Varyings\r?\n((?:static\s+\w+\s+_\w+\s*=[^\n]*\n)+)', text)
    vary = re.findall(r'static\s+(\w+)\s+(_\w+)\s*=', block.group(1)) if block else []
    if 'static float4 out_pc_fragColor' not in text:
        raise SystemExit('no out_pc_fragColor in the text')
    n = len(vary)
    frag = 'gl_FragCoord' in text
    front = 'gl_FrontFacing' in text
    struct = 'struct PS_INPUT\n{\n    float4 dx_Position : SV_Position;\n    float4 gl_Position : TEXCOORD%d;\n' % n
    if frag:
        struct += '    float4 gl_FragCoord : TEXCOORD%d;\n' % (n + 1)
    for i, (kind, _name) in enumerate(vary):
        struct += '    %s v%d : TEXCOORD%d;\n' % (kind, i, i)
    struct += '};\n\n'
    output = (
        'struct PS_OUTPUT\n{\n    float4 out_pc_fragColor : SV_TARGET0;\n};\n\n'
        'PS_OUTPUT generateOutput()\n{\n    PS_OUTPUT output;\n    output.out_pc_fragColor = out_pc_fragColor;\n    return output;\n}\n'
    )
    params = 'PS_INPUT input' + (', bool isFrontFace : SV_IsFrontFace' if front else '')
    prologue = ''
    if frag:
        prologue += '    gl_FragCoord = float4(input.dx_Position.xyz, 1.0 / input.gl_FragCoord.w);\n'
    if front:
        prologue += '    gl_FrontFacing = isFrontFace;\n'
    prologue += ''.join('    %s = input.v%d;\n' % (name, i) for i, (_kind, name) in enumerate(vary))
    for mark, put in (('@@ PIXEL OUTPUT @@', output), ('@@ PIXEL MAIN PARAMETERS @@', params), ('@@ MAIN PROLOGUE @@', prologue)):
        if text.count(mark) != 1:
            raise SystemExit('the mark %s stands %d times in the text' % (mark, text.count(mark)))
        text = text.replace(mark, put)
    if '@@' in text:
        raise SystemExit('a mark is left in the text')
    return struct + text, [name for _kind, name in vary]


def one(dll, path, stack, flags, macro):
    import ctypes

    class MACRO(ctypes.Structure):
        _fields_ = [('Name', ctypes.c_char_p), ('Definition', ctypes.c_char_p)]

    kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)
    d3d = ctypes.WinDLL(dll)
    fn = d3d.D3DCompile
    fn.restype = ctypes.c_long
    fn.argtypes = [
        ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.POINTER(MACRO), ctypes.c_void_p, ctypes.c_char_p,
        ctypes.c_char_p, ctypes.c_uint, ctypes.c_uint, ctypes.POINTER(ctypes.c_void_p), ctypes.POINTER(ctypes.c_void_p),
    ]

    def blob(p):
        if not p:
            return b''
        table = ctypes.cast(ctypes.cast(p, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
        at = ctypes.WINFUNCTYPE(ctypes.c_void_p, ctypes.c_void_p)(table[3])
        size = ctypes.WINFUNCTYPE(ctypes.c_size_t, ctypes.c_void_p)(table[4])
        return ctypes.string_at(at(p), size(p))

    src = TRIVIAL.encode() if path == 'trivial' else open(path, 'rb').read()
    res = {}

    def body():
        code = ctypes.c_void_p()
        errs = ctypes.c_void_p()
        defines = (MACRO * 2)(MACRO(b'ANGLE_ENABLE_LOOP_FLATTEN', b'1'), MACRO(None, None)) if macro else None
        t = time.perf_counter()
        hr = fn(src, len(src), b'C:\\fakepath', defines, None, b'main', b'ps_5_0', flags, 0, ctypes.byref(code), ctypes.byref(errs))
        res['ms'] = round((time.perf_counter() - t) * 1000)
        res['hr'] = hr & 0xFFFFFFFF
        got = blob(code.value)
        res['code'] = len(got)
        res['codeSha'] = hashlib.sha256(got).hexdigest()[:16] if got else ''
        res['msg'] = blob(errs.value).decode('latin-1')[:700]

    proc_type = ctypes.WINFUNCTYPE(ctypes.c_uint32, ctypes.c_void_p)

    def run(_):
        try:
            body()
        except OSError as e:
            res['oserror'] = str(e)[:200]
        except BaseException as e:  # noqa: BLE001
            res['error'] = repr(e)[:200]
        return 0

    proc = proc_type(run)
    if stack:
        kernel32.CreateThread.restype = ctypes.c_void_p
        kernel32.CreateThread.argtypes = [ctypes.c_void_p, ctypes.c_size_t, proc_type, ctypes.c_void_p, ctypes.c_uint32, ctypes.POINTER(ctypes.c_uint32)]
        kernel32.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
        tid = ctypes.c_uint32()
        # 0x00010000: the size is the reserved size of the stack, not what is committed at the start.
        h = kernel32.CreateThread(None, stack, proc, None, 0x00010000, ctypes.byref(tid))
        if not h:
            raise ctypes.WinError(ctypes.get_last_error())
        kernel32.WaitForSingleObject(h, 0xFFFFFFFF)
    else:
        run(None)
    sys.stdout.write(json.dumps(res) + '\n')
    sys.stdout.flush()
    os._exit(0 if res.get('hr') == 0 else 77 if 'stack overflow' in res.get('oserror', '') else 3)


def attempt(dll, path, kb, flags, macro):
    t = time.time()
    try:
        p = subprocess.run([sys.executable, os.path.abspath(__file__), 'one', dll, path, str(kb * 1024), str(flags), '1' if macro else '0'], capture_output=True, text=True, timeout=240)
        code = p.returncode & 0xFFFFFFFF
        lines = [x for x in p.stdout.strip().splitlines() if x.startswith('{')]
        res = json.loads(lines[-1]) if lines else {}
        if not lines and p.stderr:
            res['stderr'] = p.stderr.strip()[-300:]
    except subprocess.TimeoutExpired:
        code, res = -1, {'timeout': True}
    kind = 'ok' if code == 0 and res.get('hr') == 0 else 'overflow' if code in (77, OVERFLOW) else 'fail' if code == 3 and 'hr' in res else 'died'
    return {'kb': kb, 'kind': kind, 'exit': '0x%08X' % (code & 0xFFFFFFFF), 'wallMs': round((time.time() - t) * 1000), **res}


def search(dll, path, flags, macro, low=256, high=262144, steps=3):
    """The smallest stack (in KB) on which the text compiles: doubling from low, then halving the gap."""
    tries = []
    big = attempt(dll, path, high, flags, macro)
    tries.append(big)
    row = {'bigStack': big['kind'], 'ms': big.get('ms'), 'code': big.get('code'), 'codeSha': big.get('codeSha'), 'tries': tries}
    if big['kind'] != 'ok':
        row['msg'] = (big.get('msg') or big.get('oserror') or big.get('stderr') or '')[:500]
        return row
    size, bad, good = low, None, None
    while size < high:
        r = attempt(dll, path, size, flags, macro)
        tries.append(r)
        if r['kind'] == 'ok':
            good = size
            break
        bad = size
        row['badKind'] = r['kind']
        size *= 2
    if good is None:
        good = high
    if bad is not None:
        lo, hi = bad, good
        for _ in range(steps):
            mid = (lo + hi) // 2
            r = attempt(dll, path, mid, flags, macro)
            tries.append(r)
            if r['kind'] == 'ok':
                hi = mid
            else:
                lo = mid
                row['badKind'] = r['kind']
        row['largestFailKb'], row['smallestPassKb'] = lo, hi
    else:
        row['largestFailKb'], row['smallestPassKb'] = None, good
    row['msAtSmallest'] = next((t.get('ms') for t in tries if t['kb'] == row['smallestPassKb'] and t['kind'] == 'ok'), None)
    return row


def everything(folder, out):
    places = glob.glob(r'C:\Program Files\Google\Chrome\Application\*\d3dcompiler_47.dll') + glob.glob(r'C:\Program Files (x86)\Google\Chrome\Application\*\d3dcompiler_47.dll')
    system = os.path.join(os.environ.get('SystemRoot', r'C:\Windows'), 'System32', 'd3dcompiler_47.dll')
    dlls = [('chrome', places[0])] if places else []
    if os.path.exists(system):
        dlls.append(('system', system))
    if not dlls:
        raise SystemExit('no d3dcompiler_47.dll found')
    result = {'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'python': sys.version, 'dlls': {}, 'texts': {}, 'rows': []}
    for name, path in dlls:
        result['dlls'][name] = {'path': path, 'bytes': os.path.getsize(path), 'sha256': hashlib.sha256(open(path, 'rb').read()).hexdigest()}
    names = []
    for src in sorted(glob.glob(os.path.join(folder, 'hlsl_*.txt'))):
        name = os.path.basename(src)[5:-4]
        text = open(src, 'r', encoding='utf-8', newline='').read()
        try:
            full, vary = fill(text)
        except SystemExit as e:
            result['texts'][name] = {'error': str(e)}
            print(name, 'not filled:', e)
            continue
        dst = os.path.join(folder, 'full_%s.hlsl' % name)
        open(dst, 'w', encoding='utf-8', newline='').write(full)
        result['texts'][name] = {'chars': len(full), 'lines': full.count('\n'), 'varyings': vary, 'sha256': hashlib.sha256(full.encode()).hexdigest()[:16], 'ieee': 'ANGLE_REQUIRES_IEEE_STRICT_COMPILING' in full}
        names.append((name, dst))
    main_dll = dlls[0][1]
    jobs = [('trivial', 'trivial', dlls[0][0], main_dll, 0xC000, True, 16)]
    for name, path in names:
        jobs.append((name, path, dlls[0][0], main_dll, 0xC000, True, 256))
    whole = next((p for n, p in names if n.startswith('z9')), None)
    glass = next((p for n, p in names if n.startswith('a3')), None)
    if whole:
        # The whole text again: strict floating point, no loop and flatten marks, no optimisation, the lowest level.
        jobs.append(('z9 strict', whole, dlls[0][0], main_dll, 0xE000, True, 256))
        jobs.append(('z9 no marks', whole, dlls[0][0], main_dll, 0xC000, False, 256))
        jobs.append(('z9 no optimisation', whole, dlls[0][0], main_dll, 0x0004, True, 256))
        jobs.append(('z9 skip validation', whole, dlls[0][0], main_dll, 0xC002, True, 256))
        jobs.append(('z9 level 0', whole, dlls[0][0], main_dll, 0x4000, True, 256))
    if len(dlls) > 1:
        for label, path in (('z9', whole), ('a3', glass)):
            if path:
                jobs.append(('%s system file' % label, path, dlls[1][0], dlls[1][1], 0xC000, True, 256))

    def work(job):
        name, path, which, dll, flags, macro, low = job
        t = time.time()
        row = search(dll, path, flags, macro, low=low)
        row.update({'name': name, 'dll': which, 'flags': '0x%04X' % flags, 'macro': macro, 'searchS': round(time.time() - t, 1)})
        print('%-22s %-6s %s macro=%d  big stack: %-8s %6s ms  code %7s  smallest pass %8s KB  largest fail %8s KB (%s)  %s' % (
            name, which, row['flags'], macro, row['bigStack'], row.get('ms'), row.get('code'), row.get('smallestPassKb'), row.get('largestFailKb'), row.get('badKind', '-'), (row.get('msg') or '').replace('\n', ' ')[:300]))
        sys.stdout.flush()
        return row

    with ThreadPoolExecutor(max_workers=3) as pool:
        for row in pool.map(work, jobs):
            result['rows'].append(row)
            json.dump(result, open(out, 'w'), indent=1)
    json.dump(result, open(out, 'w'), indent=1)
    print(len(result['rows']), 'rows')


if __name__ == '__main__':
    if sys.argv[1] == 'fill':
        full, vary = fill(open(sys.argv[2], 'r', encoding='utf-8', newline='').read())
        open(sys.argv[3], 'w', encoding='utf-8', newline='').write(full)
        print(len(full), 'chars', vary)
    elif sys.argv[1] == 'one':
        one(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), sys.argv[6] == '1')
    elif sys.argv[1] == 'all':
        everything(sys.argv[2], sys.argv[3])

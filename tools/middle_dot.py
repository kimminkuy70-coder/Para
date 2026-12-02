"""중간점 금지(소유자 2026-12-02): .py 의 문자열(화면, 알림, 결과 HTML, 엑셀에 나가는 글)에 중간점을 쓰지 않는다. 주석과 docstring 은 보지 않음.
예외 하나 = 레시피 이름 구분 기호(`Job · Recipe(s)`, KEEP). 사용: python3 tools/middle_dot.py [--fix] 파일...  (기본 = 검사만, 있으면 끝 코드 1)
--fix = 중간점을 쉼표로 바꿈(이름 Color-Gray 만 하이픈)."""
import io, re, sys, tokenize
WRITE = '--fix' in sys.argv
files = [a for a in sys.argv[1:] if a != '--fix']
# 레시피 이름 구분 기호(Job 과 Recipe(s) 사이) = 예외(소유자 12-02). 그 중간점 하나만 남긴다:
#   jobOf 의 split(' · '), 엔진의 f"{job} · {step_label(…)}", 시험의 f'{pi} · 2D' 처럼 '}' 바로 뒤, 화면 시험의 'JOB · R1'
KEY_LINE = re.compile(r"step_label\(|\{(pi|rdl|bub|job|JOB)\} ·|\['job'\]\} ·")
def keep(line, i, ctx):
    # ctx = 그 문자열이 있는 소스 줄 전체(문자열 조각만 보면 split(' · ') 의 ' · ' 를 못 알아봄)
    return (re.search(r"split\(['\"] · ['\"]\)", ctx) is not None or line[max(0, i - 3):i + 5].find('JOB · R1') >= 0
            or (line[max(0, i - 2):i] == '} ' and KEY_LINE.search(ctx) is not None))
def is_name(line, m):   # 이름 = 하이픈(소유자 12-02 'Color-Gray 매칭'), 그 밖 나열 = 쉼표(붙어 쓴 것도, 소유자 12-02)
    # 붙어 쓴 Color·Gray, 또는 띄어 쓴 'Color · Gray 매칭'(띄어 쓴 'Color · Gray Crop' 은 나열)
    a, b = line[:m.start()], line[m.end():]
    return a.endswith('Color') and (b.startswith('Gray') if not m.group(1) and not m.group(2) else b.startswith('Gray 매칭'))
def fix_line(line, ctx=None):
    return re.sub(r'([ \t]*)·([ \t]*)', lambda m: m.group(0) if keep(line, m.start() + len(m.group(1)), ctx or line)
                  else '-' if is_name(line, m) else (', ' if m.group(2) or not m.group(1) else ','), line)
def fix(text, ctx=None):
    ls = text.splitlines(True)
    return ''.join(fix_line(l, ctx if len(ls) == 1 else None) for l in ls)
total, where = 0, []
for f in files:
    src = open(f, encoding='utf-8').read()
    if '·' not in src:
        continue
    toks = list(tokenize.generate_tokens(io.StringIO(src).readline))
    lines = src.splitlines(True)
    offs = [0]
    for l in lines:
        offs.append(offs[-1] + len(l))
    pos = lambda rc: offs[rc[0] - 1] + rc[1]
    edits = []
    sig = [t for t in toks if t.type not in (tokenize.NL, tokenize.COMMENT)]
    FS, FE = getattr(tokenize, 'FSTRING_START', -1), getattr(tokenize, 'FSTRING_END', -1)
    i = 0
    while i < len(sig):
        t = sig[i]
        if t.type == FS:   # f-문자열은 처음부터 끝까지 원문 그대로 한 덩어리로(FSTRING_MIDDLE 위치는 {{ 가 있으면 어긋남)
            depth, j = 1, i + 1
            while depth:
                depth += (sig[j].type == FS) - (sig[j].type == FE); j += 1
            t = tokenize.TokenInfo(tokenize.STRING, src[pos(t.start):pos(sig[j - 1].end)], t.start, sig[j - 1].end, t.line)
            fstr = True; i = j
        else:
            fstr = False; i += 1
        if t.type == tokenize.STRING:
            if '·' not in t.string:
                continue
            if not fstr:   # docstring = 홀로 선 문자열 문장
                prev = sig[i - 2].type if i >= 2 else tokenize.NEWLINE
                nxt = sig[i].type if i < len(sig) else tokenize.NEWLINE
                if prev in (tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENCODING) and nxt in (tokenize.NEWLINE, tokenize.ENDMARKER):
                    continue
            a, b = pos(t.start), pos(t.end)
            seg = src[a:b]
            ls_ = src.rfind('\n', 0, a) + 1; le_ = src.find('\n', b)
            new = fix(seg, src[ls_:le_ if le_ >= 0 else len(src)])
            if new != seg:
                total += seg.count('·') - new.count('·')
                where.append(f'{f}:{t.start[0]}  ' + seg[:70].replace(chr(10), ' '))
                edits.append((a, b, new))
    if WRITE and edits:
        out, last = [], 0
        for a, b, new in sorted(edits):
            out.append(src[last:a]); out.append(new); last = b
        out.append(src[last:])
        open(f, 'w', encoding='utf-8').write(''.join(out))
if WRITE:
    print('바꾼 중간점', total)
elif total:
    print(f'보이는 글의 중간점 {total}개(--fix 로 고침):'); print('\n'.join(where[:60])); sys.exit(1)
else:
    print('중간점 없음')

"""Wafer Stack 및 Wafer Map 디바이스별 환경 프로파일 관리.

OneDrive 공유 폴더 옆 ``WaferMap환경/{디바이스명}.json`` 에 저장하고
로컬 캐시 폴더(``wafermap_profiles/``)에도 사본을 유지한다.
스캔 폴더를 읽을 때는 읽기 전용(`open(..., 'rb')`)으로만 접근한다.
"""
from __future__ import annotations

import copy
import json
import math
import os
import re
import struct
from datetime import datetime

from . import atomicfile, klamap, localdirs, shared_io, wafermap

PROFILE_SHARE_DIRNAME = "WaferMap환경"
PROFILE_LOCAL_DIRNAME = "wafermap_profiles"
_MAX_SCAN_SLOTS = 25
_MAX_FILE_BYTES = 16 * 1024 * 1024
_NOISE_TOKENS = {
    "SCAN", "SCANRESULT", "REVIEW", "REV", "ORG", "ORIGINAL", "RDL", "PIDS",
    "UBM", "FS", "RE", "ALIGN", "LIFT", "CAMTEK", "KLA", "WAFER", "MAP",
    "WAFERMAP", "DATA", "OUTPUT", "RESULT", "RESULTS", "DESKTOP", "DOWNLOADS",
}

_TB500_DIES = [
    [4, 1], [5, 1], [6, 1],
    [3, 2], [4, 2], [5, 2], [6, 2], [7, 2],
    [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3],
    [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4],
    [3, 5], [4, 5], [5, 5], [6, 5], [7, 5],
    [4, 6], [5, 6], [6, 6],
]

def _map_dies_of(dies: list[list[int]], cmin: int, rmax: int) -> list[list[int]]:
    seen = {(int(c) - int(cmin), int(rmax) - int(r)) for c, r in dies}
    return [[x, y] for x, y in sorted(seen, key=lambda p: (p[1], p[0]))]


BUILTIN_TB500 = {
    "device": "TB500",
    "aliases": ["TB500", "TB500INT"],
    "eqHint": "MIXED",
    "source": "builtin",
    "builtin": True,
    "updatedAt": "2026-12-01 00:00:00",
    "pitchX": 37247.3,
    "pitchY": 44903.2,
    "offX": 0.0,
    "offY": 0.0,
    "cMin": 2,
    "cMax": 8,
    "rMin": 1,
    "rMax": 6,
    "centerX": 204860.15,
    "centerY": 179612.8,
    "diamMm": 300.0,
    "flatPos": 3,
    "klaToCam": [86.5, 44815.0],
    "dies": [list(p) for p in _TB500_DIES],
    "mapDies": _map_dies_of(_TB500_DIES, 2, 6),
    "dieCount": len(_TB500_DIES),
    "note": "기본 내장 프로파일(TB500)",
}


def builtin_tb500() -> dict:
    return copy.deepcopy(BUILTIN_TB500)


def clean_device_name(raw: str | None) -> str:
    txt = str(raw or "").strip()
    txt = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", txt)
    txt = txt.strip(" .")
    if not txt or txt in (".", "..") or ".." in txt:
        return ""
    return txt[:80]


def profile_share_dir(save_dir: str | None) -> str:
    """OneDrive 공유 루트 아래 WaferMap환경 경로(desktop_batch.cache_share_dir 규칙)."""
    if not save_dir:
        return ""
    base = os.path.abspath(str(save_dir))
    parent = os.path.dirname(base)
    if not parent or parent == base or not os.path.isdir(parent):
        return os.path.join(base, PROFILE_SHARE_DIRNAME)
    return os.path.join(parent, PROFILE_SHARE_DIRNAME)


def local_profile_dir(local_root: str | None = None) -> str:
    base = str(local_root or localdirs.active_root())
    return os.path.join(base, localdirs.CACHE, PROFILE_LOCAL_DIRNAME)


def _decode_bytes(raw: bytes) -> str:
    for enc in ("utf-8-sig", "utf-8", "cp949", "euc-kr", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def _read_text_ro(path: str, max_bytes: int = _MAX_FILE_BYTES) -> str:
    st = os.stat(path)
    if st.st_size > max_bytes:
        raise ValueError(f"파일이 너무 큽니다: {os.path.basename(path)}")
    with open(path, "rb") as f:
        return _decode_bytes(f.read())


def _read_bytes_ro(path: str, max_bytes: int = _MAX_FILE_BYTES) -> bytes:
    st = os.stat(path)
    if st.st_size > max_bytes:
        raise ValueError(f"파일이 너무 큽니다: {os.path.basename(path)}")
    with open(path, "rb") as f:
        return f.read()


def _parse_ini(text: str) -> dict[str, dict[str, str]]:
    sections: dict[str, dict[str, str]] = {"": {}}
    sec = ""
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith((";", "#")):
            continue
        if s.startswith("[") and "]" in s:
            sec = s[1:s.index("]")].strip().lower()
            sections.setdefault(sec, {})
            continue
        if "=" in s:
            k, v = s.split("=", 1)
            sections.setdefault(sec, {})[k.strip().lower()] = v.strip()
    return sections


def _ini_num(sec: dict[str, str], *keys: str) -> float | None:
    for k in keys:
        v = sec.get(k.lower())
        if v is None or v == "":
            continue
        try:
            num = float(v)
        except ValueError:
            continue
        if math.isfinite(num):
            return num
    return None


def _parse_w2t(text: str) -> tuple[float, float] | None:
    def _nums(key: str):
        m = re.search(rf"^\s*{key}\s*=([^\r\n]*)", text, re.I | re.M)
        if not m:
            return None
        vals = []
        for tok in m.group(1).strip().split():
            try:
                num = float(tok)
            except ValueError:
                return None
            if not math.isfinite(num):
                return None
            vals.append(num)
        return vals

    xs = _nums("Wafer2Table_X")
    ys = _nums("Wafer2Table_Y")
    if not xs or not ys or len(xs) < 3 or len(ys) < 3:
        return None
    a, b, tx = xs[:3]
    c, e, ty = ys[:3]
    det = a * e - b * c
    if not det:
        return None
    cx = (-tx * e + b * ty) / det
    cy = (-a * ty + c * tx) / det
    if not (math.isfinite(cx) and math.isfinite(cy)):
        return None
    # 미정렬 항등(tx=0, ty=0 -> cx=0, cy=0) 방어
    if abs(cx) < 100.0 and abs(cy) < 100.0:
        return None
    return cx, cy


def _parse_dieloc(buf: bytes, md_text: str = "") -> list[tuple[float, float]]:
    rec = 128
    offs = {"x": 8, "y": 16}
    if md_text:
        m = re.search(r'RecordSize[^>]*\bSize="(\d+)"', md_text)
        if m:
            rec = max(16, int(m.group(1)))
        for k, name in (("x", "x"), ("y", "y")):
            for tag in re.finditer(r"<Field\b[^>]*>", md_text):
                chunk = tag.group(0)
                nm = re.search(r'\bName="([^"]+)"', chunk)
                of = re.search(r'\bOffset="(\d+)"', chunk)
                if nm and of and nm.group(1) == name:
                    offs[k] = int(of.group(1))
                    break
    if not buf or rec <= 0 or len(buf) % rec != 0:
        return []
    out = []
    n = len(buf) // rec
    ox, oy = offs["x"], offs["y"]
    if ox + 8 > rec or oy + 8 > rec:
        return []
    for i in range(n):
        base = i * rec
        x = struct.unpack_from("<d", buf, base + ox)[0]
        y = struct.unpack_from("<d", buf, base + oy)[0]
        if math.isfinite(x) and math.isfinite(y):
            out.append((x, y))
    return out


def parse_dielut_xml(text: str) -> list[list[int]]:
    """DieLut.dat XML(<DieLutData Col="..." Row="..."/>)에서 중복 없는 [col, row] 목록을 뽑는다."""
    seen: set[tuple[int, int]] = set()
    for tag in re.finditer(r"<DieLutData\b[^>]*>", text):
        chunk = tag.group(0)
        cm = re.search(r'\bCol="(-?\d+)"', chunk)
        rm = re.search(r'\bRow="(-?\d+)"', chunk)
        if cm and rm:
            seen.add((int(cm.group(1)), int(rm.group(1))))
    return [[c, r] for c, r in sorted(seen, key=lambda p: (p[1], p[0]))]


def _guess_device_name(folder: str, raw_device: str = "") -> str:
    cleaned = clean_device_name(raw_device)
    if cleaned and cleaned.upper() not in _NOISE_TOKENS:
        return cleaned
    parts = [p for p in re.split(r"[\\/]+", os.path.abspath(folder)) if p]
    for part in reversed(parts[-4:]):
        for tok in re.split(r"[\s._-]+", part):
            up = tok.strip().upper()
            if not up or up in _NOISE_TOKENS:
                continue
            if re.match(r"^(?:TB\d+|[A-Z]{2,}[0-9]{2,}[A-Z0-9]*)$", up):
                return clean_device_name(tok.strip())
    base = os.path.basename(os.path.abspath(folder))
    return clean_device_name(base) or "DEVICE"


def _median(vals: list[float]) -> float | None:
    if not vals:
        return None
    s = sorted(vals)
    mid = len(s) // 2
    return s[mid] if len(s) % 2 else (s[mid - 1] + s[mid]) / 2.0


def _collect_camtek_slots(folder: str) -> list[str]:
    slots = []
    if os.path.isfile(os.path.join(folder, "ProductInfo.ini")):
        slots.append(folder)
        return slots
    try:
        entries = sorted(os.scandir(folder), key=lambda e: e.name)
    except OSError:
        return []
    for e in entries:
        if len(slots) >= _MAX_SCAN_SLOTS:
            break
        try:
            if not e.is_dir(follow_symlinks=False):
                continue
        except OSError:
            continue
        p = os.path.join(e.path, "ProductInfo.ini")
        if os.path.isfile(p):
            slots.append(e.path)
            continue
        # Lot/Slot 2단계 깊이까지 지원
        try:
            sub_entries = sorted(os.scandir(e.path), key=lambda se: se.name)
        except OSError:
            continue
        for se in sub_entries:
            if len(slots) >= _MAX_SCAN_SLOTS:
                break
            try:
                if se.is_dir(follow_symlinks=False) and os.path.isfile(os.path.join(se.path, "ProductInfo.ini")):
                    slots.append(se.path)
            except OSError:
                continue
    return slots


def _inspect_camtek_scan(folder: str, slots: list[str]) -> dict:
    warnings: list[str] = []
    px_list, py_list = [], []
    ox_list, oy_list = [], []
    diam_list, flat_list = [], []
    cxs, cys = [], []
    die_sets: list[set[tuple[int, int]]] = []
    exp_bounds = []
    raw_recipe_name = ""

    for sp in slots[:_MAX_SCAN_SLOTS]:
        ini_path = os.path.join(sp, "ProductInfo.ini")
        try:
            ini = _parse_ini(_read_text_ro(ini_path))
        except (OSError, ValueError):
            continue
        geo = ini.get("geometric", {})
        gen = ini.get("general", {})
        tpl = ini.get("template", {})
        exp = ini.get("exportdata", {})
        if not raw_recipe_name:
            cand = gen.get("device") or gen.get("recipe") or tpl.get("recipename") or ""
            if cand:
                raw_recipe_name = cand

        px = _ini_num(geo, "xdieindex", "pitchx") or _ini_num(gen, "xdieindex", "pitchx")
        py = _ini_num(geo, "ydieindex", "pitchy") or _ini_num(gen, "ydieindex", "pitchy")
        ox = _ini_num(geo, "offset x", "offsetx")
        oy = _ini_num(geo, "offset y", "offsety")
        dm = _ini_num(geo, "diameter", "measureddiameter")
        fl = _ini_num(geo, "flat pos", "flatpos") or _ini_num(gen, "exportflatpos")
        if px and py and px > 0 and py > 0:
            px_list.append(px)
            py_list.append(py)
        if ox is not None:
            ox_list.append(ox)
        if oy is not None:
            oy_list.append(oy)
        if dm and dm > 0:
            diam_list.append(dm / 1000.0 if dm > 1000.0 else dm)
        if fl is not None:
            flat_list.append(int(round(fl)))

        c0 = _ini_num(exp, "cmin")
        c1 = _ini_num(exp, "cmax")
        r0 = _ini_num(exp, "rmin")
        r1 = _ini_num(exp, "rmax")
        if None not in (c0, c1, r0, r1):
            exp_bounds.append((int(c0), int(c1), int(r0), int(r1)))

        w2t_path = os.path.join(sp, "Wafer2Table.ini")
        if os.path.isfile(w2t_path):
            try:
                wt = _parse_w2t(_read_text_ro(w2t_path))
                if wt:
                    cxs.append(wt[0])
                    cys.append(wt[1])
            except (OSError, ValueError):
                pass

        # Die 격자: s_DieLocation.dat -> DieLut.dat 순서
        slot_dies: set[tuple[int, int]] = set()
        dloc_path = os.path.join(sp, "s_DieLocation.dat")
        if os.path.isfile(dloc_path) and px and py:
            md_path = os.path.join(sp, "s_DieLocation.dat.md")
            md_txt = ""
            if os.path.isfile(md_path):
                try:
                    md_txt = _read_text_ro(md_path)
                except (OSError, ValueError):
                    md_txt = ""
            try:
                pts = _parse_dieloc(_read_bytes_ro(dloc_path), md_txt)
                uox, uoy = ox or 0.0, oy or 0.0
                for x, y in pts:
                    slot_dies.add((math.floor((x - uox) / px), math.floor((y - uoy) / py)))
            except (OSError, ValueError):
                pass

        if not slot_dies:
            dlut_path = os.path.join(sp, "DieLut.dat")
            if os.path.isfile(dlut_path):
                try:
                    for c, r in parse_dielut_xml(_read_text_ro(dlut_path)):
                        slot_dies.add((c, r))
                except (OSError, ValueError):
                    pass

        if slot_dies:
            die_sets.append(slot_dies)

    px = _median(px_list) or 0.0
    py = _median(py_list) or 0.0
    if not (px > 0 and py > 0):
        raise ValueError("Camtek 스캔 폴더에서 유효한 Die Pitch(XDieIndex/YDieIndex)를 찾지 못했습니다")
    ox = _median(ox_list) or 0.0
    oy = _median(oy_list) or 0.0
    diam_mm = _median(diam_list) or 300.0
    flat_pos = int(_median([float(f) for f in flat_list]) or 3)

    merged_dies: set[tuple[int, int]] = set()
    for ds in die_sets:
        merged_dies.update(ds)

    if exp_bounds:
        cmin, cmax, rmin, rmax = exp_bounds[0]
    elif merged_dies:
        cs = [d[0] for d in merged_dies]
        rs = [d[1] for d in merged_dies]
        cmin, cmax, rmin, rmax = min(cs), max(cs), min(rs), max(rs)
        warnings.append("ProductInfo.ini에 ExportData가 없어 DieLocation/DieLut 범위로 복원했습니다")
    else:
        raise ValueError("Camtek 스캔 폴더에서 Die 격자 또는 ExportData를 찾지 못했습니다")

    if not merged_dies:
        merged_dies = {(c, r) for r in range(rmin, rmax + 1) for c in range(cmin, cmax + 1)}
        warnings.append("세부 Die 목록이 없어 전체 사각 격자로 생성했습니다")

    dies_sorted = [[c, r] for c, r in sorted(merged_dies, key=lambda p: (p[1], p[0]))]
    cx = _median(cxs)
    cy = _median(cys)
    if cx is None or cy is None:
        cx = (cmin + cmax + 1) * px / 2.0 + ox
        cy = (rmin + rmax + 1) * py / 2.0 + oy
        warnings.append("Wafer2Table.ini가 없어 Die 격자 중심으로 원 중심을 계산했습니다")

    device = _guess_device_name(folder, raw_recipe_name)
    is_tb500 = "TB500" in device.upper()
    k2c = [86.5, 44815.0] if is_tb500 else [0.0, round(py, 2)]

    return {
        "detected": True,
        "eq": "CAMTEK",
        "kind": "scan",
        "slotCount": len(slots),
        "device": device,
        "aliases": [device],
        "eqHint": "MIXED" if is_tb500 else "CAMTEK",
        "pitchX": round(px, 4),
        "pitchY": round(py, 4),
        "offX": round(ox, 4),
        "offY": round(oy, 4),
        "cMin": int(cmin),
        "cMax": int(cmax),
        "rMin": int(rmin),
        "rMax": int(rmax),
        "centerX": round(cx, 3),
        "centerY": round(cy, 3),
        "diamMm": round(diam_mm, 3),
        "flatPos": flat_pos,
        "klaToCam": k2c,
        "dies": dies_sorted,
        "mapDies": _map_dies_of(dies_sorted, cmin, rmax),
        "dieCount": len(dies_sorted),
        "warnings": warnings,
        "summary": f"Camtek 스캔 ({len(slots)}개 Slot, {len(dies_sorted)} Die, Pitch {px:.1f} x {py:.1f} um)",
    }


def _inspect_kla_scan(folder: str, klarfs: list) -> dict:
    warnings: list[str] = []
    px_list, py_list, diam_list = [], [], []
    plan_dies: set[tuple[int, int]] = set()
    raw_dev = ""
    orient = "DOWN"
    for item in klarfs[:_MAX_SCAN_SLOTS]:
        kf = item[0] if isinstance(item, (list, tuple)) else item
        try:
            kl = klamap.parse(klamap.read_text(kf))
            h = klamap.header(kl)
        except (OSError, ValueError):
            continue
        if h.get("device") and not raw_dev:
            raw_dev = h["device"]
        if h.get("orient"):
            orient = h["orient"]
        p = h.get("pitch")
        if p and p[0] > 0 and p[1] > 0:
            px_list.append(float(p[0]))
            py_list.append(float(p[1]))
        if h.get("diameter"):
            d = float(h["diameter"])
            diam_list.append(d / 1000.0 if d > 1000.0 else d)
        for col, row in h.get("plan") or ():
            plan_dies.add((int(col), int(row)))

    px = _median(px_list) or 0.0
    py = _median(py_list) or 0.0
    if not (px > 0 and py > 0):
        raise ValueError("KLA 스캔 파일에서 DiePitch를 읽지 못했습니다")
    if not plan_dies:
        raise ValueError("KLA 스캔 파일에서 SampleTestPlan을 읽지 못했습니다")

    # KLA SampleTestPlan: X 왼->오, Y 아래->위 -> 0-base bottom-up mapDies 및 Camtek top-down dies
    xs = [c for c, _ in plan_dies]
    ys = [r for _, r in plan_dies]
    mx, my = min(xs), min(ys)
    map_dies = sorted({(c - mx, r - my) for c, r in plan_dies}, key=lambda p: (p[1], p[0]))
    cmin = 2 if mx <= 0 else mx
    rmin = 1
    cmax = cmin + max((x for x, _ in map_dies), default=0)
    rmax = rmin + max((y for _, y in map_dies), default=0)
    norm_dies = sorted({(cmin + x, rmax - y) for x, y in map_dies}, key=lambda p: (p[1], p[0]))

    cx = (cmin + cmax + 1) * px / 2.0
    cy = (rmin + rmax + 1) * py / 2.0
    diam_mm = _median(diam_list) or 300.0
    flat_map = {"DOWN": 3, "LEFT": 2, "UP": 1, "TOP": 1, "RIGHT": 0}
    flat_pos = flat_map.get(orient, 3)

    device = _guess_device_name(folder, raw_dev)
    is_tb500 = "TB500" in device.upper()
    k2c = [86.5, 44815.0] if is_tb500 else [0.0, round(py, 2)]
    if not is_tb500:
        warnings.append("KLA 스캔 기반 프로파일입니다. Camtek 스캔이 있다면 함께 스캔하면 좌표 정렬 정밀도가 높아집니다")

    return {
        "detected": True,
        "eq": "KLA",
        "kind": "scan",
        "slotCount": len(klarfs),
        "device": device,
        "aliases": [a for a in dict.fromkeys([device, clean_device_name(raw_dev)]) if a],
        "eqHint": "MIXED" if is_tb500 else "KLA",
        "pitchX": round(px, 4),
        "pitchY": round(py, 4),
        "offX": 0.0,
        "offY": 0.0,
        "cMin": int(cmin),
        "cMax": int(cmax),
        "rMin": int(rmin),
        "rMax": int(rmax),
        "centerX": round(cx, 3),
        "centerY": round(cy, 3),
        "diamMm": round(diam_mm, 3),
        "flatPos": flat_pos,
        "klaToCam": k2c,
        "dies": [[c, r] for c, r in norm_dies],
        "mapDies": [[x, y] for x, y in map_dies],
        "dieCount": len(norm_dies),
        "warnings": warnings,
        "summary": f"KLA 스캔 ({len(klarfs)}개 파일, {len(norm_dies)} Die, Pitch {px:.1f} x {py:.1f} um)",
    }


def _inspect_camtek_txt(folder: str, txts: list[str]) -> dict:
    warnings = ["스캔 메타데이터 없이 리뷰 .txt 맵 파일만 있어 좌표 정렬이 제한될 수 있습니다"]
    map_set: set[tuple[int, int]] = set()
    px_list, py_list = [], []
    raw_dev = ""
    rows_max, cols_max = 0, 0
    for tp in txts[:_MAX_SCAN_SLOTS]:
        try:
            parsed = wafermap.parse_txt(tp)
        except (OSError, ValueError):
            continue
        rows = parsed.get("rows") or []
        n = parsed.get("row_count") or len(rows)
        cols = parsed.get("col_count") or (len(rows[0]) if rows else 0)
        if not rows or not n:
            continue
        rows_max = max(rows_max, n)
        cols_max = max(cols_max, cols)
        for r, row in enumerate(rows):
            for c, t in enumerate(row):
                if t != "___":
                    map_set.add((int(c), int(n - 1 - r)))
        meta = parsed.get("meta") or {}
        if meta.get("DEVICE") and not raw_dev:
            raw_dev = str(meta["DEVICE"]).strip()
        dutms = str(meta.get("DUTMS") or "").strip().lower()
        for kx, ky in (("XDIES", "YDIES"), ("DIEPITCHX", "DIEPITCHY"), ("DIESIZEX", "DIESIZEY")):
            if kx in meta and ky in meta and meta[kx] and meta[ky]:
                try:
                    vx = float(str(meta[kx]).strip())
                    vy = float(str(meta[ky]).strip())
                except ValueError:
                    continue
                if dutms == "mm" or (0 < vx < 500 and 0 < vy < 500):
                    vx *= 1000.0
                    vy *= 1000.0
                if vx > 0 and vy > 0:
                    px_list.append(vx)
                    py_list.append(vy)
                break
    if not map_set:
        raise ValueError("Camtek .txt 맵 파일에서 Die 좌표를 찾지 못했습니다")
    px = _median(px_list)
    py = _median(py_list)
    if not (px and py):
        raise ValueError("Camtek 리뷰 .txt 파일만으로는 Die Pitch를 알 수 없습니다. 스캔 폴더(ProductInfo.ini 포함)를 선택하세요")
    map_dies = sorted(map_set, key=lambda p: (p[1], p[0]))
    cmin, rmin = 0, 0
    cmax = max(0, (cols_max - 1) if cols_max else max((x for x, _ in map_dies), default=0))
    rmax = max(0, (rows_max - 1) if rows_max else max((y for _, y in map_dies), default=0))
    dies_sorted = sorted({(cmin + x, rmax - y) for x, y in map_dies}, key=lambda p: (p[1], p[0]))
    cx = (cmin + cmax + 1) * px / 2.0
    cy = (rmin + rmax + 1) * py / 2.0
    device = _guess_device_name(folder, raw_dev)
    return {
        "detected": True,
        "eq": "CAMTEK",
        "kind": "review",
        "slotCount": len(txts),
        "device": device,
        "aliases": [a for a in dict.fromkeys([device, clean_device_name(raw_dev)]) if a],
        "eqHint": "CAMTEK",
        "pitchX": round(px, 4),
        "pitchY": round(py, 4),
        "offX": 0.0,
        "offY": 0.0,
        "cMin": int(cmin),
        "cMax": int(cmax),
        "rMin": int(rmin),
        "rMax": int(rmax),
        "centerX": round(cx, 3),
        "centerY": round(cy, 3),
        "diamMm": 300.0,
        "flatPos": 3,
        "klaToCam": [0.0, round(py, 2)],
        "dies": [[c, r] for c, r in dies_sorted],
        "mapDies": [[x, y] for x, y in map_dies],
        "dieCount": len(dies_sorted),
        "warnings": warnings,
        "summary": f"Camtek 리뷰 맵 ({len(txts)}개 파일, {len(dies_sorted)} Die, Pitch {px:.1f} x {py:.1f} um)",
    }


def inspect_scan_folder(folder: str) -> dict:
    """Camtek 또는 KLA 스캔 폴더를 읽기 전용으로 분석해 Wafer Map 환경 초안을 만든다."""
    path = os.path.abspath(str(folder or ""))
    if not path or not os.path.isdir(path):
        raise ValueError("선택한 폴더가 존재하지 않습니다")
    if os.path.islink(path):
        raise ValueError("연결(심볼릭 링크) 폴더는 열 수 없습니다")

    cam_slots = _collect_camtek_slots(path)
    if cam_slots:
        return _inspect_camtek_scan(path, cam_slots)

    klarfs, _ = klamap.walk(path)
    if klarfs:
        return _inspect_kla_scan(path, klarfs)

    txts = []
    try:
        for root, dirs, files in os.walk(path, followlinks=False):
            dirs[:] = [d for d in sorted(dirs) if not d.startswith((".", "$", "~"))]
            for fn in sorted(files):
                if fn.lower().endswith(".txt"):
                    txts.append(os.path.join(root, fn))
            if root != path:
                break
    except OSError:
        txts = []
    if txts:
        return _inspect_camtek_txt(path, txts)

    raise ValueError("Camtek 스캔(ProductInfo.ini)이나 KLA(.001/KLARF) 파일을 찾지 못했습니다")


def _normalize_profile(raw: dict, source: str = "custom", path: str = "") -> dict | None:
    if not isinstance(raw, dict):
        return None
    dev = clean_device_name(raw.get("device"))
    if not dev:
        return None
    try:
        px = float(raw.get("pitchX") or 0)
        py = float(raw.get("pitchY") or 0)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(px) and math.isfinite(py) and px > 0 and py > 0):
        return None

    dies_raw = raw.get("dies") if isinstance(raw.get("dies"), list) else []
    dies_seen: set[tuple[int, int]] = set()
    for d in dies_raw:
        if isinstance(d, (list, tuple)) and len(d) >= 2:
            try:
                dies_seen.add((int(d[0]), int(d[1])))
            except (TypeError, ValueError):
                continue
    dies = [[c, r] for c, r in sorted(dies_seen, key=lambda p: (p[1], p[0]))]

    def _int_or(val, default):
        try:
            return int(val)
        except (TypeError, ValueError):
            return default

    def _flt_or(val, default):
        try:
            f = float(val)
            return f if math.isfinite(f) else default
        except (TypeError, ValueError):
            return default

    cmin = _int_or(raw.get("cMin"), min((c for c, _ in dies), default=0))
    cmax = _int_or(raw.get("cMax"), max((c for c, _ in dies), default=0))
    rmin = _int_or(raw.get("rMin"), min((r for _, r in dies), default=0))
    rmax = _int_or(raw.get("rMax"), max((r for _, r in dies), default=0))
    if not dies and cmax >= cmin and rmax >= rmin and (cmax - cmin + 1) * (rmax - rmin + 1) <= 10000:
        dies = [[c, r] for r in range(rmin, rmax + 1) for c in range(cmin, cmax + 1)]

    ox = _flt_or(raw.get("offX"), 0.0)
    oy = _flt_or(raw.get("offY"), 0.0)
    cx = _flt_or(raw.get("centerX"), (cmin + cmax + 1) * px / 2.0 + ox)
    cy = _flt_or(raw.get("centerY"), (rmin + rmax + 1) * py / 2.0 + oy)
    diam = _flt_or(raw.get("diamMm"), 300.0)
    flat = _int_or(raw.get("flatPos"), 3)
    k2c_raw = raw.get("klaToCam")
    if isinstance(k2c_raw, (list, tuple)) and len(k2c_raw) >= 2:
        k2c = [_flt_or(k2c_raw[0], 0.0), _flt_or(k2c_raw[1], round(py, 2))]
    else:
        k2c = [86.5, 44815.0] if "TB500" in dev.upper() else [0.0, round(py, 2)]

    aliases = [clean_device_name(a) for a in (raw.get("aliases") or [])]
    aliases = [a for a in dict.fromkeys([dev] + aliases) if a]

    md_raw = raw.get("mapDies") if isinstance(raw.get("mapDies"), list) else []
    md_seen: set[tuple[int, int]] = set()
    for d in md_raw:
        if isinstance(d, (list, tuple)) and len(d) >= 2:
            try:
                md_seen.add((int(d[0]), int(d[1])))
            except (TypeError, ValueError):
                continue
    map_dies = [[x, y] for x, y in sorted(md_seen, key=lambda p: (p[1], p[0]))] if md_seen else _map_dies_of(dies, cmin, rmax)

    return {
        "device": dev,
        "aliases": aliases,
        "eqHint": str(raw.get("eqHint") or "MIXED"),
        "source": source,
        "builtin": bool(source == "builtin"),
        "path": path,
        "updatedAt": str(raw.get("updatedAt") or ""),
        "pitchX": px,
        "pitchY": py,
        "offX": ox,
        "offY": oy,
        "cMin": cmin,
        "cMax": cmax,
        "rMin": rmin,
        "rMax": rmax,
        "centerX": cx,
        "centerY": cy,
        "diamMm": diam,
        "flatPos": flat,
        "klaToCam": k2c,
        "dies": dies,
        "mapDies": map_dies,
        "dieCount": len(dies),
        "note": str(raw.get("note") or ""),
    }


class ProfileStore:
    """OneDrive ``WaferMap환경`` + 로컬 캐시 사본 기반 디바이스 환경 저장소."""

    def __init__(self, cfg_getter=None, *, share_dir: str | None = None, local_dir: str | None = None):
        self._cfg_getter = cfg_getter
        self._fixed_share = share_dir
        self._fixed_local = local_dir
        self._cache_sig = None
        self._cache_list: list[dict] = []

    def dirs(self) -> tuple[str, str]:
        if self._fixed_share is not None or self._fixed_local is not None:
            return str(self._fixed_share or ""), str(self._fixed_local or "")
        cfg = self._cfg_getter() if callable(self._cfg_getter) else {}
        save_dir = cfg.get("save_dir") or ""
        local_root = cfg.get("local_dir") or localdirs.active_root()
        return profile_share_dir(save_dir), local_profile_dir(local_root)

    def _dir_sig(self, directory: str) -> tuple:
        if not directory or not os.path.isdir(directory):
            return (directory, None)
        try:
            items = []
            with os.scandir(directory) as it:
                for e in sorted(it, key=lambda x: x.name):
                    if not e.name.lower().endswith(".json"):
                        continue
                    try:
                        st = e.stat(follow_symlinks=False)
                        items.append((e.name, st.st_mtime_ns, st.st_size))
                    except OSError:
                        continue
            return (directory, tuple(items))
        except OSError:
            return (directory, None)

    def _scan_dir(self, directory: str, source: str) -> dict[str, dict]:
        found: dict[str, dict] = {}
        if not directory or not os.path.isdir(directory):
            return found
        try:
            with os.scandir(directory) as it:
                entries = sorted(it, key=lambda x: x.name)
        except OSError:
            return found
        for e in entries:
            if not e.name.lower().endswith(".json"):
                continue
            try:
                if e.is_symlink() or not e.is_file(follow_symlinks=False):
                    continue
                data = json.loads(_read_text_ro(e.path))
                prof = _normalize_profile(data, source=source, path=e.path)
                if prof:
                    found[prof["device"].upper()] = prof
            except (OSError, ValueError, json.JSONDecodeError):
                continue
        return found

    def list_profiles(self) -> list[dict]:
        share_dir, local_dir = self.dirs()
        sig = (self._dir_sig(share_dir), self._dir_sig(local_dir))
        if sig == self._cache_sig and self._cache_list:
            return copy.deepcopy(self._cache_list)

        merged: dict[str, dict] = {"TB500": builtin_tb500()}
        local_map = self._scan_dir(local_dir, "local")
        share_map = self._scan_dir(share_dir, "share")

        for key, prof in local_map.items():
            merged[key] = prof
        for key, prof in share_map.items():
            prev = merged.get(key)
            if not prev or prev.get("source") == "builtin" or prof["updatedAt"] >= prev.get("updatedAt", ""):
                merged[key] = prof

        ordered = sorted(
            merged.values(),
            key=lambda p: (0 if p["device"].upper() == "TB500" else 1, p["device"].lower()),
        )
        self._cache_sig = sig
        self._cache_list = ordered
        return copy.deepcopy(ordered)

    def get_profile(self, device: str | None) -> dict | None:
        key = clean_device_name(device).upper()
        if not key:
            return None
        for p in self.list_profiles():
            if p["device"].upper() == key:
                return p
            if any(a.upper() == key for a in p.get("aliases") or ()):
                return p
        return None

    def match_for_lot(
        self,
        lot: str = "",
        layers: list[dict] | None = None,
        selected_device: str | None = None,
        fallback_tb500: bool = True,
    ) -> dict | None:
        if selected_device:
            explicit = self.get_profile(selected_device)
            if explicit:
                return explicit

        profs = self.list_profiles()
        texts = [str(lot or "").upper()]
        for lay in layers or ():
            if isinstance(lay, dict):
                texts.append(str(lay.get("folder") or "").upper())
                texts.append(str(lay.get("lot") or "").upper())
                texts.append(str(lay.get("device") or "").upper())
        blob = " ".join(texts)

        # 비-TB500 등록 디바이스 우선 매칭 후 TB500 확인
        for p in sorted(profs, key=lambda x: (1 if x["device"].upper() == "TB500" else 0, -len(x["device"]))):
            keys = [p["device"].upper()] + [a.upper() for a in (p.get("aliases") or ())]
            for k in keys:
                if len(k) >= 2 and re.search(rf"(?<![A-Z0-9]){re.escape(k)}(?![A-Z0-9])", blob):
                    return p

        if fallback_tb500:
            return self.get_profile("TB500") or builtin_tb500()
        return None

    def save_profile(self, data: dict, overwrite: bool = False) -> dict:
        if not isinstance(data, dict):
            raise ValueError("프로파일 형식이 올바르지 않습니다")
        dev = clean_device_name(data.get("device"))
        if not dev:
            raise ValueError("디바이스 이름을 입력하세요")
        # 처음 한 번만 저장, 같은 이름(내장 TB500 포함)은 사람이 덮어쓰기를 골랐을 때만 바꿈(소유자 12-18)
        prev = next((p for p in self.list_profiles() if p["device"].upper() == dev.upper()), None)
        if prev and not overwrite:
            return {"ok": False, "exists": prev}
        payload = dict(data)
        payload["device"] = dev
        payload["updatedAt"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        norm = _normalize_profile(payload, source="custom")
        if not norm:
            raise ValueError("Die Pitch(X, Y)는 0보다 큰 숫자여야 합니다")

        save_obj = {k: v for k, v in norm.items() if k not in ("source", "builtin", "path")}
        share_dir, local_dir = self.dirs()
        warnings: list[str] = []
        share_path = ""
        local_path = ""

        if share_dir:
            try:
                os.makedirs(share_dir, exist_ok=True)
                sp = os.path.join(share_dir, f"{dev}.json")
                shared_io.write_json(sp, save_obj)
                share_path = sp
            except OSError as exc:
                warnings.append(f"OneDrive 공유 폴더 저장 실패(로컬만 저장): {exc}")
        if local_dir:
            os.makedirs(local_dir, exist_ok=True)
            lp = os.path.join(local_dir, f"{dev}.json")
            atomicfile.write_json(lp, save_obj)
            local_path = lp

        self._cache_sig = None
        saved = self.get_profile(dev) or norm
        return {
            "ok": True,
            "profile": saved,
            "sharePath": share_path,
            "localPath": local_path,
            "warnings": warnings,
        }

    def delete_profile(self, device: str) -> dict:
        dev = clean_device_name(device)
        if not dev:
            raise ValueError("삭제할 디바이스 이름이 없습니다")
        share_dir, local_dir = self.dirs()
        removed = []
        for directory in (share_dir, local_dir):
            if not directory:
                continue
            target = os.path.join(directory, f"{dev}.json")
            if os.path.isfile(target) and not os.path.islink(target):
                try:
                    os.unlink(target)
                    removed.append(target)
                except OSError as exc:
                    raise ValueError(f"프로파일 삭제 실패: {exc}") from exc
        self._cache_sig = None
        if not removed and dev.upper() == "TB500":
            raise ValueError("기본 내장 TB500 프로파일은 삭제할 수 없습니다")
        return {"ok": True, "removed": removed, "profiles": self.list_profiles()}

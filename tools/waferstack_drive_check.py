"""Wafer Stack 실제 자료 점검(읽기만, 결과 = 숫자만, Wafer, Lot ID 를 찍지 않음).

쓰는 법: python3 -I tools/waferstack_drive_check.py <Lot 폴더> <아래 Layer 폴더 이름> <위 Layer 폴더 이름> [Camtek 스캔 폴더]
Lot 폴더 = 세션 임시 폴더에 받아 둔 것(저장소 안에 두지 말 것). 위 Layer 가 FS UBM 이면 앱처럼 좌우 반전해 읽는다.
기록 = docs/feature/WaferStack_Drive검증_status.md
"""
import collections
import glob
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [ROOT, os.path.join(ROOT, 'vendor')]
from param_manager import waferstack as ws, wafermap_profiles as wp  # noqa: E402


def short(r):
    keep = ('detected', 'eq', 'kind', 'slotCount', 'pitchX', 'pitchY', 'cMin', 'cMax', 'rMin', 'rMax', 'flatPos', 'klaToCam', 'dieCount')
    return {k: r.get(k) for k in keep} | {'warnings': len(r.get('warnings') or ())}


def map_bad_vs_photo(folder, r):
    ph = {}
    for d in r['defects']:
        ph.setdefault(d['w'], set()).add(tuple(d['die']))
    nb = nc = 0
    for p in glob.glob(os.path.join(folder, '**', '*.txt'), recursive=True):
        _, _, bad, _ = ws.map_read_detail(p)
        w = os.path.basename(p)[:-4]
        for k in bad:
            c, y = map(int, k.split(','))
            nb += 1
            nc += (c, y) in ph.get(w, set())
    return nb, nc


def main(lot, lo_name, up_name, cam_scan=None):
    lo, up = os.path.join(lot, lo_name), os.path.join(lot, up_name)
    sv = [ws.survey(lo), ws.survey(up)]
    remap, merged = ws.merge_ocr_wafers(sv)
    both = set(sv[0]['wafers']) & set(sv[1]['wafers'])
    print('survey', [(s['eq'], s['sk'], len(s['wafers'])) for s in sv], 'both', len(both), 'ocr merged', len(merged))
    prof = wp.builtin_tb500()
    ra = ws.read_layer(lo, pitch_fallback=(prof['pitchX'], prof['pitchY']), wafer_remap=remap or None)
    live = tuple(ra['pitch']) if ra.get('pitch') else (prof['pitchX'], prof['pitchY'])
    rb = ws.read_layer(up, flip=up_name.split('. ', 1)[-1] in ws.FLIP, pitch_fallback=live, wafer_remap=remap or None)
    L = []
    for name, folder, r, s in ((lo_name, lo, ra, sv[0]), (up_name, up, rb, sv[1])):
        nb, nc = map_bad_vs_photo(folder, r)
        if r['flip']:      # 반전 Layer = 사진 Die 가 반전돼 있어 원래 맵과 바로 비교 못 함, 엔진이 지운 수(맵 불량 - 남은 것)
            nc = nb - sum(len(v) for v in r['bad_bins'].values())
        print(name.split('. ', 1)[-1], 'kind', r['kind'], 'maps', len(r['maps']), 'y100', len(r['y100']), 'defects', len(r['defects']),
              'on wafers', len({d['w'] for d in r['defects']}), 'no photo', len(r['excluded']), 'bad_bins left', sum(len(v) for v in r['bad_bins'].values()),
              'map bad dies', nb, 'on photo die', nc, 'pitch', r.get('pitch'), 'txt_pitch', r.get('txt_pitch'),
              'tools', sorted(collections.Counter(r.get('stations', {}).values()).values()), 'flip', r['flip'])
        print('  inspect_scan_folder', short(wp.inspect_scan_folder(folder)))
        r = dict(r, key=name, has={w: r.get('stations', {}).get(w, '') for w in s['wafers']})
        L.append(r)
    for skip in (False, True):
        out = ws.analyze(L, dict(ws.CFG0), order=sorted(both), skip_map_only=skip)
        for p in out['pairs']:
            print('analyze skip_map_only', skip, 'pair wafers', len(p['wafers']), 'st', p['st'], 'text', p['text'], 'count', p['count'])
    if cam_scan:
        print('camtek scan', short(wp.inspect_scan_folder(cam_scan)))


if __name__ == '__main__':
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    main(*sys.argv[1:5])

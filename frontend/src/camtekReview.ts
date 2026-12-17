import * as R6 from 'virtual:rev6core';

export const UNKNOWN_COLOR = 'F4B183';

export const BIN_COLORS: Record<string, string> = {
  '___': 'FFFFFF', '000': 'DDF3DF', '001': 'EF6C00', '002': 'B71C1C', '003': 'D62728', '004': 'F06292',
  '007': 'D08C00', '009': 'FFB300', '014': 'E53935', '022': '7B1FA2', '023': 'AB47BC', '031': '1565C0',
  '094': '9E9E9E', '091': '6A1B9A', '092': 'CE93D8', '041': '8D6E63', '013': 'B0BEC5', '090': '666666',
  '093': '42A5F5', '042': 'FDD835', '040': '212121', '028': '00897B', '029': '004D40', '030': '26A69A',
  '060': '80CBC4', '050': '00ACC1', '051': '0097A7', '052': '006064', '053': '4DD0E1', '054': 'B2EBF2',
  '055': '00796B', '071': '5D4037', '072': '795548', '073': 'A1887F', '074': '827717', '075': '9E9D24',
  '076': 'C0CA33', '077': 'AFB42B', '078': '3E2723', '079': 'BCAAA4', '080': 'D7CCC8', '081': '6D4C41',
  '082': '2E7D32', '083': '43A047', '084': '1B5E20', '085': '66BB6A', '086': '9CCC65', '087': '558B2F',
  '088': 'BDBDBD',
};

export const BIN_MEAN_KO: Record<string, string> = {
  '000': '양품', '001': '작은 범프', '002': '범프 없음', '003': '금속 잔류물', '004': '범프 붙음(브리지)',
  '007': '범프 모양 불량', '009': '큰 범프', '014': 'RDL 불량', '022': 'Passivation 스크래치',
  '023': 'Passivation 손상', '031': '이물', '094': '기타', '091': '입고 Passivation 손상 - 금속 불량',
  '092': 'Passivation 불량', '041': '변색', '013': '초점 안 맞음', '090': '평탄도(Coplanarity)',
  '093': '입고 이물', '042': '높이', '040': '크랙', '028': 'B R 기타', '029': 'B R 표면 어두움',
  '030': 'B R 범프 없음', '060': 'B R 큰 범프', '050': 'B R 작은 범프', '051': 'B R 높이 하한 미만',
  '052': 'B R 높이 상한 초과', '053': 'B R Coplanarity', '054': 'B R 표면 밝음', '055': 'B R 범프 손상',
  '071': 'CMP TSV 깨짐', '072': 'CMP Passivation 아래 이물', '073': 'CMP Passivation 위 이물',
  '074': 'CMP TSV 원래 불량', '075': 'CMP Via 휨', '076': 'CMP 스크래치',
  '077': 'CMP Passivation 벗겨짐', '078': 'CMP 크랙', '079': 'CMP TSV 변색',
  '080': 'CMP TSV 안 드러남', '081': 'CMP 기타', '082': 'Cu 없음', '083': 'PTN 드러남',
  '084': 'Cu 붙음(Short)', '085': 'Cu 모양 불량', '086': 'Cu 번짐', '087': 'Cu 위 이물',
  '088': '기타', '___': '웨이퍼 외곽 (Die 없음)',
};

export interface TxtMapParsed {
  meta: Record<string, string>;
  rows: string[][];
  rowCount: number;
  colCount: number;
  good: string;
  dies: [number, number][];
  badBins: Map<string, string>;
}

export interface CamtekReviewPhotoMeta {
  X: number;
  Y: number;
  x: number | null;
  y: number | null;
  cls: string;
  engr: boolean;
}

const INT_RE = /^-?\d+$/;
const DEC_RE = /^-?\d+(?:\.\d+)?$/;

export function parseCamtekTxtMap(text: string): TxtMapParsed | null {
  const meta: Record<string, string> = {};
  const rows: string[][] = [];
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^RowData\s*:/i.test(line)) {
      const tokens = line.slice(line.indexOf(':') + 1).trim().split(/\s+/).filter(Boolean);
      if (tokens.length) rows.push(tokens);
      continue;
    }
    const idx = line.indexOf(':');
    if (idx > 0 && !rows.length) {
      meta[line.slice(0, idx).trim().toUpperCase()] = line.slice(idx + 1).trim();
    }
  }
  if (!rows.length) return null;
  const rowCount = rows.length;
  const colCount = Math.max(...rows.map(r => r.length));
  const good = (meta.BCEQU || '000').trim() || '000';
  const dies: [number, number][] = [];
  const badBins = new Map<string, string>();
  for (let r = 0; r < rowCount; r++) {
    const row = rows[r];
    const Y = rowCount - 1 - r;
    for (let c = 0; c < row.length; c++) {
      const code = row[c];
      if (!code || code === '___') continue;
      dies.push([c, Y]);
      if (code !== good) badBins.set(`${c},${Y}`, code);
    }
  }
  return {meta, rows, rowCount, colCount, good, dies, badBins};
}

export function parseCamtekReviewPhoto(fileName: string, wafer = ''): CamtekReviewPhotoMeta | null {
  const base = String(fileName || '').replace(/\.[^.]+$/, '');
  if (!base) return null;
  let tail = '';
  const at = wafer ? base.indexOf(`_${wafer}_`) : -1;
  if (at >= 0) {
    tail = base.slice(at + wafer.length + 2);
  } else {
    const m = /_(-?\d+)_(-?\d+)_/.exec(base);
    if (!m) return null;
    tail = base.slice(m.index + 1);
  }
  const tok = tail.split('_');
  if (tok.length < 3 || !INT_RE.test(tok[0]) || !INT_RE.test(tok[1])) return null;
  const rest = tok.slice(2);
  if (rest.every(t => INT_RE.test(t))) return null;
  const nums = rest.filter(t => DEC_RE.test(t)).map(Number);
  const words = rest.filter(t => !DEC_RE.test(t));
  const engr = words.some(w => w.toLowerCase() === 'engr');
  const cls = words.filter(w => w.toLowerCase() !== 'engr').join('_').trim();
  return {
    X: parseInt(tok[0], 10),
    Y: parseInt(tok[1], 10),
    x: nums.length >= 2 ? nums[0] : null,
    y: nums.length >= 2 ? nums[1] : null,
    cls,
    engr,
  };
}

export function binColorHex(code: string): string {
  const c = String(code || '').trim();
  const hex = BIN_COLORS[c] || BIN_COLORS[c.padStart(3, '0')] || UNKNOWN_COLOR;
  return '#' + hex;
}

export function binMeaningKo(code: string): string {
  const c = String(code || '').trim();
  return BIN_MEAN_KO[c] || BIN_MEAN_KO[c.padStart(3, '0')] || `Bin ${c}`;
}

export function buildCamtekReviewScan({
  id,
  seq,
  name,
  lotPath,
  lotName,
  waferName,
  txtText,
  photos,
  profile,
}: {
  id: number;
  seq: number;
  name: string;
  lotPath: string;
  lotName: string;
  waferName: string;
  txtText: string | null;
  photos: {name: string; file: File}[];
  profile?: any;
}) {
  const txt = txtText ? parseCamtekTxtMap(txtText) : null;
  const parsedPhotos: {name: string; file: File; meta: CamtekReviewPhotoMeta}[] = [];
  for (const p of photos) {
    const meta = parseCamtekReviewPhoto(p.name, waferName);
    if (meta) parsedPhotos.push({name: p.name, file: p.file, meta});
  }
  if (!txt && !parsedPhotos.length) return null;

  let px = Number(profile?.pitchX || 0);
  let py = Number(profile?.pitchY || 0);
  if (!(px > 0 && py > 0) && txt) {
    const vx = parseFloat(txt.meta.XDIES || '');
    const vy = parseFloat(txt.meta.YDIES || '');
    if (isFinite(vx) && isFinite(vy) && vx > 0 && vy > 0) {
      const mul = String(txt.meta.DUTMS || '').toLowerCase() === 'mm' || (vx < 500 && vy < 500) ? 1000 : 1;
      px = vx * mul;
      py = vy * mul;
    }
  }
  if (!(px > 0 && py > 0)) {
    px = 37247.3;
    py = 44903.2;
  }

  const offX = Number(profile?.offX || 0);
  const offY = Number(profile?.offY || 0);
  const flatPos = Number(profile?.flatPos ?? 3);

  let cMin = 0, cMax = 0, rMin = 0, rMax = 0;
  let dieLut: {col: number; row: number}[] = [];
  if (txt) {
    const pw = profile && profile.cMax >= profile.cMin ? (profile.cMax - profile.cMin + 1) : 0;
    const ph = profile && profile.rMax >= profile.rMin ? (profile.rMax - profile.rMin + 1) : 0;
    if (profile && pw === txt.colCount && ph === txt.rowCount) {
      cMin = profile.cMin; cMax = profile.cMax; rMin = profile.rMin; rMax = profile.rMax;
    } else {
      cMin = 0; cMax = Math.max(0, txt.colCount - 1);
      rMin = 0; rMax = Math.max(0, txt.rowCount - 1);
    }
    dieLut = txt.dies.map(([X, Y]) => ({col: cMin + X, row: rMax - Y}));
  } else if (profile && Array.isArray(profile.dies) && profile.dies.length) {
    cMin = profile.cMin; cMax = profile.cMax; rMin = profile.rMin; rMax = profile.rMax;
    dieLut = profile.dies.map((d: [number, number]) => ({col: d[0], row: d[1]}));
  } else {
    const xs = parsedPhotos.map(p => p.meta.X), ys = parsedPhotos.map(p => p.meta.Y);
    cMin = xs.length ? Math.min(...xs) : 0;
    cMax = xs.length ? Math.max(...xs) : 0;
    const y0 = ys.length ? Math.min(...ys) : 0, y1 = ys.length ? Math.max(...ys) : 0;
    rMin = 0; rMax = Math.max(0, y1 - y0);
  }

  const centerX = profile?.centerX ?? ((cMin + cMax + 1) * px / 2 + offX);
  const centerY = profile?.centerY ?? ((rMin + rMax + 1) * py / 2 + offY);
  const cols = cMax - cMin + 1;
  const rows = rMax - rMin + 1;

  const files = new Map<string, File>();
  const colors: any[] = [];
  const defects: any[] = [];
  const photoDieKeys = new Set<string>();
  const clsMap = new Map<number, string>();
  const codeByName = new Map<string, number>();
  for (const [code, desc] of (R6.DEFECT_DESC || []) as [number, string][]) {
    clsMap.set(code, desc);
    codeByName.set(desc.toLowerCase(), code);
  }

  parsedPhotos.forEach((p, idx) => {
    const clean = R6.cleanName(p.name);
    files.set(R6.lower(clean), p.file);
    const {X, Y, x: inX, y: inY, cls} = p.meta;
    const col = cMin + X;
    const row = rMax - Y;
    const wx = offX + col * px + (inX != null ? inX : px / 2);
    const wy = offY + row * py + (inY != null ? inY : py / 2);
    photoDieKeys.add(`${X},${Y}`);
    const code = codeByName.get(cls.toLowerCase()) ?? (cls ? 900 + (idx % 90) : 0);
    if (cls && !clsMap.has(code)) clsMap.set(code, cls);
    colors.push({file: p.name, x: wx, y: wy, col, row, idx});
    defects.push({
      i: idx, id: idx + 1, no: idx + 1,
      x: wx, y: wy, X: wx, Y: wy,
      recipe: 0, reclassify: code, orgReclassify: code,
      area: 0, BlobBreadth: 0, BlobLength: 0, Contrast: null, zone: '',
    });
  });

  // 사진이 없는 불량 Bin Die만 남긴다
  const badBinsNoPhoto = new Map<string, string>();
  if (txt) {
    for (const [key, code] of txt.badBins) {
      if (!photoDieKeys.has(key)) badBinsNoPhoto.set(key, code);
    }
  }

  const product = {
    pitchX: px, pitchY: py, cols, rows, offX, offY,
    waferD: 300000, edge: null, notch: null,
    centerX, centerY,
    exp: {cMin, cMax, rMin, rMax},
    flatPos,
  };

  return {
    id, seq, name, lotPath, lotName, slot: waferName, slotName: waferName,
    files,
    warns: [] as string[],
    errors: [] as string[],
    step: 'Camtek Review',
    tool: '',
    contrast: null,
    defects,
    colors,
    frames: [],
    transforms: new Map(),
    colorByIndex: new Map(),
    product,
    dieLut,
    rv: {cls: clsMap, rcp: new Map(), zn: new Map(), nm: {}},
    geo: null,
    images: parsedPhotos.length,
    isReview: true,
    hasTxtMap: !!txt,
    badBinsNoPhoto,
    _profileFrame: profile || null,
  };
}

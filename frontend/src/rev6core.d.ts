/* eslint-disable @typescript-eslint/no-explicit-any */
// rev6 HTML 의 계산 함수(빌드 때 frontend/rev6core.mjs 가 뽑음). 값 모양은 rev6 그대로라 타입은 느슨하게(any) 둔다.
declare module 'virtual:rev6core' {
  export const planUnits: (entries: {path: string; file: any}[]) => {units: any[]; sum: string};
  export const applyUnit: (w: any, u: any, known: Map<string, any>) => boolean;
  export const buildScan: (name: string, files: any[], opt?: any) => Promise<any>;
  export const natCmp: (a: unknown, b: unknown) => number;
  export const lower: (s: string) => string;
  export const cleanName: (n: string) => string;
  export const CA_RE: RegExp;
  export const mapFrame: (s: any) => any;
  export const mapDie: (X: number, Y: number, s: any) => any;
  export const toMap: (X: number, Y: number, f: any) => [number, number];
  export const flatTag: (vals: Iterable<number>) => {txt: string; down: boolean; ok: boolean};
  export const WAFER_R: number;
  export const DIE_DEF_ALPHA: number;
  export const dieTxt: (m: any) => string;
  export const dieEq: (m: any) => string;
  export const linkColor: (d: any, scan: any, ctol: number) => any;
  export const colorWhy: (d: any, scan: any, ctol: number) => string;
  export const CTOL: number;
  export const geoHit: (G: any, x: number, y: number, r: number, fi: number, xf: number, yf: number) => any;
  export const geoWhy: (G: any) => string;
  export const geoPix: (G: any, r: number) => number;
  export const cgCropSize: (c: any, gp?: number, cp?: number) => {cw: number; ch: number; ow: number; oh: number}|null;
  export const hitW: (h: any) => number;
  export const hitH: (h: any) => number;
  export const cgDefHalf: (gray: {width: number; height: number}, d: any, hit: any) => [number, number];
  export const cgDefBox: (c: CanvasRenderingContext2D, x: number, y: number, hw: number, hh: number, size: number) => number[];
  export const boxK: (d: any) => number;
  export const sizePix: (s: any) => {pix: number; r: number; name: string; from: string};
  export const um2: (s: any) => number;
  export const rvText: (d: any) => string;
  export const codeName: (code: number, m?: any) => string|null;
  export const zoneLbl: (z: number, s: any) => string;
  export const rcpName: (d: any) => string;
  export const DEFECT_DESC: Map<number, string>;
  export const matchBySlot: (A: any[], B: any[], tol: number) => {keep: {a: any; b: any; d: number}[]; gone: any[]; added: any[]};
  export const buildVenn: (ss: any[], P: Map<any, any[]>, o: {tol: number}, prev: any) => {scans: any[]; cl: {X: number; Y: number; slot: string; mask: number; mem: any[]}[]; counts: Map<number, number>};
  export const VENN_SHAPES: Record<number, [number, number, number, number, number][]>;
  export const inEll: (e: {cx: number; cy: number; rx: number; ry: number; r: number}, x: number, y: number) => boolean;
  export const exv: (v: number) => number;
  export const fv: (v: number) => string;
  export const inR: (v: number, lo: number|null, hi: number|null) => boolean;
}

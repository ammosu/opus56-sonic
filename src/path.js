// 賽道曲線：用「段」描述（直線/彎/迴圈/螺旋/缺口），積分後以 1 m 等距重新取樣，得到每一點的 P,T,U,R、寬度、曲率。
// 純數學、不依賴 three，node 也能跑（tools/plot_path.mjs 用它檢查自交）。
const D = Math.PI / 180;
const sm = t => t * t * (3 - 2 * t);
const sm5 = t => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// yaw 正 = 右轉；pitch = 段尾仰角；wave = [振幅度數, 波數] 疊一段波浪丘（先上後下，段尾高度與方向不變）；曲率剖面兩端平滑歸零
const yawS = t => { const r = 0.3; // 梯形曲率的積分（平滑斜坡）
  const I = x => x * x * x / (r * r) - x * x * x * x / (2 * r * r * r); // ∫ smoothstep(x/r)
  const full = 1 - r; let v;
  if (t < r) v = I(t); else if (t < 1 - r) v = r / 2 + (t - r); else v = full - I(1 - t);
  return v / full; };

export const SEGS = [
  // A. 罌粟台地
  { L: 175, name: 'start' },
  { L: 170, yaw: 38, pitch: -3 },
  { L: 190, yaw: -66, pitch: -7, tag: 'leave' },
  { L: 120, pitch: 0, tag: 'preloop' },
  { loop: 25, shift: 21, name: 'loop1' },
  { L: 90, pitch: 1 },
  // B. 瀑布崖
  { L: 330, yaw: -135, pitch: 5, name: 'falls', wave: [6.5, 2] },
  { L: 210, yaw: 24, pitch: 3, name: 'slalom' },
  { L: 80, pitch: 11, tag: 'ramp' },
  { L: 74, pitch: -12, gap: 1, name: 'gap1' },
  { L: 90, pitch: 0 },
  // C. 俯衝貼海
  { L: 120, yaw: 34, pitch: -8 },
  { L: 92, pitch: -26, name: 'dive' },
  { L: 84, pitch: 0 },
  { L: 330, yaw: 62, pitch: 0, name: 'skim' },
  { L: 120, pitch: 19 },
  { L: 110, pitch: 0 },
  // D. 螺旋 + 滑軌
  { cork: 9, L: 190, name: 'cork' },
  { L: 200, yaw: 62, pitch: 4, name: 'rails', wave: [11, 1] },
  { L: 210, yaw: -84, pitch: 0, wave: [14, 2] },
  { L: 130, pitch: 2, wave: [12, 1] },
  // E. 電波望遠鏡島，向上盤旋
  { L: 660, yaw: 292, pitch: 5, name: 'dish', bankMax: 40, wave: [6, 4] },
  { L: 100, pitch: 0, tag: 'pretwin' },
  // F. 雙迴圈
  { loop: 21, shift: -20, name: 'loop2' },
  { L: 70 },
  { loop: 27, shift: 21, name: 'loop3' },
  { L: 110, pitch: -4 },
  // G. 牆面疾馳，穿過瀑布
  { L: 400, yaw: -150, pitch: -2, name: 'wall', bankMax: 68, bankGain: 2.6 },
  { L: 120, pitch: 10 },
  { L: 120, pitch: -17, name: 'crest' },
  { L: 130, pitch: 0 },
  // H. 終點大跳
  { L: 190, yaw: 26, pitch: 0, name: 'sprint' },
  { L: 90, pitch: 14, tag: 'ramp' },
  { L: 88, pitch: -13, gap: 1, name: 'gap2' },
  { L: 80, pitch: 0 },
  { L: 230, pitch: 0, name: 'finish' },
];

export function buildMain({ y0 = 57, width = 14 } = {}) {
  const pts = [], marks = {}, gaps = [], loops = [], segRanges = [];
  let P = [0, y0, 0], psi = 0, th = 0; const step = 0.5; let s = 0;
  const frame = (psi, th) => { const T = [Math.sin(psi) * Math.cos(th), Math.sin(th), -Math.cos(psi) * Math.cos(th)], R = [Math.cos(psi), 0, Math.sin(psi)]; return { T, R, U: cross(R, T) }; };
  const push = (P, U, bank = 0, sticky = 0) => { const q = pts[pts.length - 1]; if (q) s += Math.hypot(P[0] - q.P[0], P[1] - q.P[1], P[2] - q.P[2]); pts.push({ P, U, s, sticky }); };
  push(P, [0, 1, 0]);
  for (const g of SEGS) {
    const s0 = s;
    if (g.loop) {
      const a = g.loop, b = a * 0.42, { T, R, U } = frame(psi, 0); let thq = 0, x = 0, y = 0;
      const N = Math.ceil(2 * Math.PI * a / step), dth = 2 * Math.PI / N, P0 = P;
      let q = P;
      for (let i = 1; i <= N; i++) {
        const tm = thq + dth / 2, r = a + b * Math.cos(tm); x += r * Math.cos(tm) * dth; y += r * Math.sin(tm) * dth; thq += dth;
        const lat = g.shift * sm5(i / N);
        q = add(add(add(P0, T, x), U, y), R, lat);
        const n = add([0, 0, 0], T, -Math.sin(thq)); push(q, norm(add(n, U, Math.cos(thq))), 0, 1);
      }
      P = q; th = 0; loops.push({ s0, s1: s, r: a });
    } else if (g.cork) {
      const { T, R, U } = frame(psi, th), a = g.cork, N = Math.ceil(g.L / step), P0 = P; let q = P;
      for (let i = 1; i <= N; i++) {
        const t = i / N, ph = 2 * Math.PI * sm(t), Up = add([U[0] * Math.cos(ph), U[1] * Math.cos(ph), U[2] * Math.cos(ph)], R, Math.sin(ph));
        q = add(add(P0, T, g.L * t), add([U[0], U[1], U[2]], Up, -1), a); push(q, norm(Up), 0, 1);
      }
      P = q; loops.push({ s0, s1: s, r: 0, cork: 1 });
    } else {
      const N = Math.ceil(g.L / step), yw = (g.yaw || 0) * D, wv = g.wave ? t => g.wave[0] * D * Math.sin(2 * Math.PI * g.wave[1] * t) * sm(Math.min(1, t * 5)) * sm(Math.min(1, (1 - t) * 5)) : () => 0, th1 = g.pitch === undefined ? th : g.pitch * D, th0 = th, psi0 = psi;
      for (let i = 1; i <= N; i++) {
        const tm = (i - 0.5) / N, ps = psi0 + yw * yawS(tm), pi = lerp(th0, th1, sm(tm)) + wv(tm); const f = frame(ps, pi);
        P = add(P, f.T, g.L / N);
        const kap = yw / g.L * (yawS(Math.min(1, tm + .01)) - yawS(Math.max(0, tm - .01))) / .02;
        const bank = Math.max(-1, Math.min(1, kap * 95 * (g.bankGain || 1))) ; const bm = (g.bankMax || 26) * D;
        const f2 = frame(psi0 + yw * yawS(i / N), lerp(th0, th1, sm(i / N)) + wv(i / N)); const ph = Math.tanh(bank) / Math.tanh(1) * bm;
        push(P, norm(add([f2.U[0] * Math.cos(ph), f2.U[1] * Math.cos(ph), f2.U[2] * Math.cos(ph)], f2.R, Math.sin(ph))));
      }
      psi = psi0 + yw; th = th1; if (g.gap) gaps.push([s0, s]);
    }
    if (g.name) marks[g.name] = s0; segRanges.push({ ...g, s0, s1: s });
  }
  return resample(pts, { marks, gaps, loops, segRanges, width, kind: 'road', id: 'main' });
}

export function resample(pts, meta) {
  const L = pts[pts.length - 1].s, n = Math.floor(L) + 1, ds = 1;
  const mk = () => new Float32Array(n * 3), P = mk(), T = mk(), U = mk(), R = mk(), sticky = new Uint8Array(n);
  const kLat = new Float32Array(n), kVert = new Float32Array(n); let j = 0; const Us = [];
  for (let i = 0; i < n; i++) {
    while (j < pts.length - 2 && pts[j + 1].s < i) j++;
    const a = pts[j], b = pts[j + 1], t = Math.min(1, Math.max(0, (i - a.s) / (b.s - a.s || 1)));
    for (let k = 0; k < 3; k++) P[i * 3 + k] = lerp(a.P[k], b.P[k], t);
    Us.push(norm([lerp(a.U[0], b.U[0], t), lerp(a.U[1], b.U[1], t), lerp(a.U[2], b.U[2], t)])); sticky[i] = a.sticky;
  }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const t = norm([P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]]);
    const r = norm(cross(t, Us[i])), u = cross(r, t); T.set(t, i * 3); R.set(r, i * 3); U.set(u, i * 3);
  }
  const g3 = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3), dT = add(g3(T, b), g3(T, a), -1), l = b - a; kLat[i] = dot(dT, g3(R, i)) / l; kVert[i] = dot(dT, g3(U, i)) / l; }
  const path = { ...meta, n, L: n - 1, ds, P, T, U, R, kLat, kVert, sticky };
  path.inGap = s => { for (const g of path.gaps || []) if (s > g[0] && s < g[1]) return true; return false; };
  return path;
}

// 內插取樣，out 為 {p,t,u,r} 陣列（重用、避免 GC）
export const newFrame = () => ({ p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], r: [0, 0, 0], kl: 0, kv: 0, sticky: 0 });
export function frameAt(path, s, o) {
  s = Math.max(0, Math.min(path.L - 1e-3, s)); const i = Math.floor(s), f = s - i, a = i * 3, b = Math.min(path.n - 1, i + 1) * 3;
  for (let k = 0; k < 3; k++) { o.p[k] = lerp(path.P[a + k], path.P[b + k], f); o.t[k] = lerp(path.T[a + k], path.T[b + k], f); o.u[k] = lerp(path.U[a + k], path.U[b + k], f); o.r[k] = lerp(path.R[a + k], path.R[b + k], f); }
  o.kl = lerp(path.kLat[i], path.kLat[b / 3], f); o.kv = lerp(path.kVert[i], path.kVert[b / 3], f); o.sticky = path.sticky[i]; return o;
}

// 滑軌支線：由主線取一段，做高度/側向偏移
export function buildRail(main, s0, s1, fn, id) {
  const pts = [], f = newFrame(); let s = 0;
  for (let x = s0; x <= s1; x += 1) { frameAt(main, x, f); const { d, h } = fn((x - s0) / (s1 - s0), x); const P = add(add(f.p, f.r, d), [0, 1, 0], h);
    const q = pts[pts.length - 1]; if (q) s += Math.hypot(P[0] - q.P[0], P[1] - q.P[1], P[2] - q.P[2]); pts.push({ P, U: [0, 1, 0], s, sticky: 0, ms: x }); }
  const r = resample(pts, { kind: 'rail', id, width: 0.5, gaps: [], ms0: s0, ms1: s1 }); return r;
}
export { lerp, sm, sm5, add, dot, cross, norm };

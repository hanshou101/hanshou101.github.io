import type { Stage } from './stage';
import { TIANQING } from './stage';
import { light } from './engine';
import { type V3, K, K3, mix, clamp, sstep, mix3, easeIO } from '../gl/math';
import { CUPS, SEAT } from './wares';
import { VASE_H, HAND_DAYS, TOTAL_DAYS, HOURS } from '../data/data';
export const hotColor = (t: number): V3 => { t = clamp(t, 0, 1.15); const r = 2.5 * Math.pow(sstep(0.08, 1, t), 1.35) + 0.25 * sstep(0.1, 0.4, t); return [r, r * mix(0.045, 0.425, sstep(0.08, 1, t)), r * 0.095 * t * t * t]; }; // 与 firelight.glsl 的 hotC 同一条
export const hourAt = (S: number) => K(S, [[3.0, 23], [3.2, 23, 'lin'], [3.32, 24, 'lin'], [3.42, 25, 'lin'], [3.52, 26, 'lin'], [3.6, 27], [3.74, 27], [3.82, 28, 'lin'], [3.9, 29, 'lin'], [3.98, 30]]);
const hc = (h: number) => { const a = Math.floor(h), f = h - a; return mix(HOURS[((a % 24) + 24) % 24], HOURS[(a + 1) % 24], sstep(0, 1, f)); };
/** 开场四秒半：画出折线 → 竖起来 → 转成面 → 泥长上来 → 灯亮。 */
export const INTRO = 4.7;
function opening(st: Stage, S: number, port: boolean) {
  const W = st.W, l = st.lines, t = st.intro.t, on = t < INTRO + 0.6 && S < 1.2 ? 1 : 0; const q = (a: number, b: number) => sstep(a, b, t);
  if (!on) { l.on = 0; st.clayCut = [0, 0, 0]; return 1; }
  const up = easeIO(clamp((t - 1.62) / 0.95)), sp = Math.max(0, t - 2.42);
  Object.assign(l, { on: 1 - q(3.7, 4.7), row: 1, H: VASE_H, org: [0, 0, 0], raw: 1 - q(1.5, 2.5), draw: easeIO(clamp((t - 0.05) / 1.6)), up, sx: port ? 0.80 : 1.72, sy: port ? 0.75 : 1.05, cx: 0, cy: port ? 1.3 : 1.05, w: mix(2.6, 1.5, q(2.4, 3.2)), n: Math.round(mix(1, 84, q(2.42, 3.3))), step: mix(0.004, 0.0748, q(2.42, 3.5)), spin: 5.2 * sp * sp * 0.55 + sp * 0.8, k: mix(1.15, 0.26, q(2.5, 3.4)), ink: [1, 0.50, 0.17] });
  const cut = mix(-0.25, 4.3, q(2.85, 4.05)); st.clayCut = [cut, -1, 1 - q(3.6, 4.1)]; if (t > 4.2) st.clayCut = [0, 0, 0];
  const lit = q(2.9, 4.5); W.cam.sx *= q(1.5, 2.7); W.cam.sy *= q(1.5, 2.7);
  for (const L of W.L) L.on *= lit; for (const c of [W.ambT, W.ambB, W.bgT, W.bgB, W.bgG]) for (let i = 0; i < 3; i++) c[i] *= 0.12 + 0.88 * lit; st.dust.k *= lit; W.bloom = 0.10; return lit;
}
export function direct(st: Stage, S: number, asp: number) {
  const W = st.W, c = st.clay, v = st.vase, k = st.kiln, port = asp < 0.8, t = W.time; st.omni.all = 0; st.layers.e = 0; st.nights.k = 0; W.gobo = [0, 0, 0, 0];
  // ---- 进度量
  const handTop = HAND_DAYS / TOTAL_DAYS;
  c.top = S < 1 ? K(S, [[0, 1], [0.26, 1], [0.94, 0.055, 'out']]) : K(S, [[1.0, 0.055], [1.06, 0.06, 'lin'], [1.84, handTop, 'lin'], [1.95, 1]]);
  const hr = hourAt(S), heat = K(S, [[2.95, 0], [3.2, 0.3], [3.5, 0.74], [3.6, 1], [3.74, 1], [3.86, 0.62], [3.945, 0.33], [3.982, 0.05], [4.0, 0]]);
  const inside = K(S, [[3.2, 0], [3.44, 1]]), rise = K(S, [[3.5, 0], [3.64, 1], [3.8, 1], [3.98, 0]]);
  const out = sstep(4.1, 4.62, S), sky = sstep(4.42, 4.85, S);
  // ---- 转
  c.spin += W.dt * (2.2 * (1 - sstep(2.0, 2.4, S)) + W.fly * (1 - 0.6 * sstep(2.0, 2.6, S))); v.spin = c.spin;
  if (S > 2.4) { v.spin = c.spin += W.dt * 0.1; }
  c.wet = K(S, [[0, 1], [2.02, 1], [2.3, 0]]); c.coat = S < 2.12 ? -9 : K(S, [[2.12, -0.2], [2.52, 4.2, 'lin']]);
  c.heat = heat; c.hot = hotColor(heat); c.on = S < 3.66 ? 1 : 0; v.on = 1 - c.on; v.heat = 0; v.hot = hotColor(heat); v.heat = heat > 0 ? Math.min(1, heat * 1.6) * 0.82 : 0;
  c.wob = K(S, [[0.24, 0], [0.9, 0.012], [1.2, 0.004], [1.9, 0.0015], [2, 0]]);
  v.mat = { ...TIANQING, crack: [0.55, 0.35, K(S, [[4.5, 0], [5, 1, 'lin']]), 0.55] };
  // ---- 机位
  const rimY = Math.max(c.top * VASE_H, 0.3), near = K(S, [[0.34, 0], [1.0, 1], [1.8, 1], [1.98, 0]]);
  const az = Math.PI / 2 + (K(S, [[3.36, 0], [3.6, 2], [3.76, 2], [3.98, 3]]) / 24) * Math.PI * 2;
  let dist = port ? mix(13.6, 10.4, near) : mix(12.5, 6.6, near), ty = mix(1.62, port ? rimY * 0.50 : rimY * 0.80 - 0.06, near), py = mix(2.5, port ? rimY * 0.5 + 2.9 : rimY * 0.80 + 1.75, near), fov = port ? 0.52 : 0.365; const back8 = port ? K(S, [[1.72, 0], [1.86, 1], [2.02, 1], [2.14, 0]]) : 0; dist += back8 * 2.5; // 竖屏讲口沿那一拍字多，镜头让一让
  const kd = mix(12.5, 6.4, inside); if (S > 2.4) { dist = kd; ty = mix(K(S, [[2.4, 1.62], [2.95, 1.75]]), 1.75, inside); py = mix(mix(2.5, 1.95, sstep(2.4, 2.95, S)), 1.7, inside); fov = mix(fov, port ? 1.05 : 0.70, inside); }
  dist = mix(dist, 8.8, rise); py = mix(py, 5.9, rise); ty = mix(ty, 1.35, rise);
  if (S > 3.98) { const q = sstep(3.98, 4.12, S); dist = 12.5; py = 2.2; ty = 1.7; fov = port ? 0.52 : 0.365; }
  const a2 = S > 3.98 ? Math.PI / 2 : az;
  W.cam.pos = [Math.cos(a2) * dist, py, Math.sin(a2) * dist]; W.cam.tgt = [0, ty, 0]; W.cam.fov = fov;
  const side = K(S, [[0, 1], [0.7, 1], [0.86, 1.26], [1.1, 1.2], [1.32, 1], [2.45, 1], [2.9, 0.92], [3.2, 0.92], [3.42, 0.62], [3.98, 0.62], [4.0, 0], [4.42, 0], [4.57, 1.02]]); W.cam.sx = port ? 0 : 0.36 * side; W.cam.sy = port ? K(S, [[0, 0.24], [0.9, 0.32], [1.8, 0.32], [2.0, 0.24], [2.6, 0.20], [3.3, 0.24], [3.5, 0.22], [4.0, 0.16], [4.5, 0.24]]) + back8 * 0.10 : 0;
  // ---- 光
  const studio = 1 - sstep(2.35, 2.75, S);
  W.expo = 1; W.ambT = [0.018 * studio, 0.021 * studio, 0.027 * studio]; W.ambB = [0.012 * studio, 0.0095 * studio, 0.0075 * studio];
  W.bgT = [0.0035 * studio, 0.0036 * studio, 0.0042 * studio]; W.bgB = [0.006 * studio, 0.0052 * studio, 0.0046 * studio]; W.bgG = [0.030 * studio, 0.024 * studio, 0.020 * studio]; W.bgGr = 0.012; W.bgP = [0.02, -0.02, -1];
  W.L[0] = light([-4.4, 3.4, 1.7], [0.42, 0, 1.0], [0.3, 2.6, -0.1], [13, 12.6, 12.2], studio); W.L[1] = light([3.9, 2.6, -3.4], [0.22, 0, 0.2], [0, 2.6, 0], [30, 17, 8.6], studio);
  W.L[2] = light([0.8, 7.5, 1.0], [1.8, 0, 0], [0, 0, 1.6], [0.35, 0.4, 0.5], studio); W.L[3] = light([0, 5, 0], [1, 0, 0], [0, 0, 1], [0, 0, 0], 0);
  W.shSoft = 0.035; W.shR = 3.1; W.shTgt = [0, 1.5, 0];
  Object.assign(W.fl, { wheel: 1 - sstep(2.5, 2.8, S), kiln: sstep(2.5, 2.8, S) * (1 - sstep(3.98, 4.06, S)), cyc: 0, wood: 0, spin: c.spin, refl: 0.8, R: 1.5 }); W.fl.cont = [0, 0, 0.5, 0.75];
  // ---- 火
  const fire = K(S, [[2.55, 0], [2.95, 0.75], [3.2, 1], [3.45, 0.85], [3.6, 1.25], [3.74, 1.25], [3.86, 0.5], [3.98, 0.0]]);
  k.on = sstep(2.5, 2.7, S) * (1 - sstep(3.96, 4.02, S)); k.heat = heat; k.flame = fire; k.hour = hr; k.hi = K(S, [[3.4, 0], [3.6, 0.8], [3.76, 0.8], [3.9, 0.4]]);
  st.setFlames(K(S, [[2.55, 0.1], [2.95, 0.8], [3.4, 0.9], [3.6, 1], [3.76, 1], [3.96, 0.15]]) * (1 + 0.16 * W.aud), () => 1);
  W.fire = fire * 0.95; W.fireTemp = heat;
  k.door = S > 2.5 ? sstep(2.6, 2.9, S) : 0; k.hole = K(S, [[2.5, 9], [2.62, 5], [2.92, 0.62]]); k.doorZ = K(S, [[3.2, 5.2, 'in'], [3.38, 14]]); if (S < 2.5 || k.doorZ > dist - 0.06) k.door = 0; else k.door = Math.max(k.door, 0.002);
  const n = S > 2.8 && S < 3.98 ? Math.round(hc(hr)) : 0; st.ember.n = n; st.ember.k = Math.min(1, fire * 1.2); st.ember.size = 0.030; st.ember.speed = 1;
  // ---- 开窑
  if (S > 3.98) {
    const dayc: V3 = [0.93, 1.0, 1.05]; const slit = K(S, [[4.08, 0.006], [4.2, 0.035], [4.45, 0.25], [4.75, 1.5]]);
    W.L[0] = light([K(S, [[4.08, -4.6], [4.45, -3.6], [4.8, -3.9]]), 3.0 + K(S, [[4.38, 0], [4.52, 0.6]]), K(S, [[4.08, -1.6], [4.45, 1.4], [4.8, 3.2]])], [0.55 * slit, 0, 0.8 * slit], [0.1, 3.0, 0], [K(S, [[4.08, 0], [4.18, 26], [4.75, 8.2]]), 0, 0], S > 4.081 ? 1 : 0, sstep(4.55, 4.8, S)); const i = W.L[0].I[0]; W.L[0].I = [i * dayc[0], i * dayc[1], i * dayc[2]];
    W.L[1] = light([4.4, 3.1, -2.6], [0.25, 0, 0.5], [0, 2.5, 0], [7, 7.6, 8.4], sstep(4.3, 4.6, S));
    W.L[2] = light([0, 7.5, 0.6], [2.6, 0, 0], [0, 0, 2.2], [1.7, 1.9, 2.05], sky);
    const bg1: V3 = [0.17, 0.262, 0.290], bg2: V3 = [0.50, 0.578, 0.565];
    W.bgT = mix3([0.001, 0.0012, 0.0015], bg1, sky); W.bgB = mix3([0.0015, 0.0016, 0.002], bg2, sky); W.bgG = mix3([0.004, 0.005, 0.006], [0.16, 0.15, 0.13], sky); W.bgGr = mix(0.02, 0.10, sky); W.bgP = [-0.25, 0.12, -1];
    W.ambT = mix3([0.002, 0.0024, 0.003], [0.155, 0.185, 0.198], sky); W.ambB = mix3([0.001, 0.001, 0.0012], [0.13, 0.138, 0.128], sky);
    W.fl.kiln = 1 - sstep(3.98, 4.0, S); W.fl.wheel = 0; W.fl.cyc = sstep(3.98, 4.0, S); /* 趁全黑把地面换掉，免得黑场里露出一条地平线 */ W.fl.col = [0.62, 0.66, 0.64]; W.fl.refl = 0.5; W.bgFade = 9; W.shSoft = 0.05;
  }
  W.planeY = 0; W.cloud = S > 3.98 ? sky : 0;
  W.bloom = 0.06 + (0.10 + 0.05 * W.aud) * clamp(fire); W.vig = mix(0.55, 0.28, sky); W.grain = mix(0.035, 0.018, sky); W.con = mix(1.2, 1.12, sky); W.sat = mix(1.15, 0.92, sky);
  st.dust.n = S < 2.6 ? 160 : S > 4.1 ? 220 : 0; st.dust.k = S < 2.6 ? studio : (1 - sky) * out; W.focus = dist;
  opening(st, S, port);
  if (S >= 5 - MORPH && S < 11 + MORPH) works(st, S, asp); else { st.ware.on = 0; st.ware.dir = 0; }
  if (S >= 11 + MORPH) mend(st, S, asp); else st.shard.on = 0;
  if (S >= 13.86) table(st, S, asp); else { st.tea.on = 0; st.tea.steam = 0; st.you.on = 0; W.sunK = 0; W.seat[3] = 0; W.dof = 0; W.cups.fill(0); }
  if (c.on) st.buildClay();
}
interface Rig { d: number; y: number; py: number; fov: number; bt: V3; bb: V3; bg: V3; at: V3; ab: V3; k: V3; kc: V3; ku: V3; kv: V3; r: V3; top: V3; fl: V3; vig: number; sat: number; lat: number; cloud: number }
const RIGS: Rig[] = [
  { d: 6.2, y: 0.42, py: 4.9, fov: 0.40, bt: [0.0018, 0.0028, 0.0062], bb: [0.004, 0.0068, 0.0145], bg: [0.012, 0.024, 0.055], at: [0.008, 0.012, 0.022], ab: [0.004, 0.006, 0.010], kc: [-2.6, 5.2, -2.6], ku: [0.9, 0, 0.5], kv: [0, 0.7, 0.9], k: [5.2, 6.0, 7.6], r: [1.1, 1.9, 4.2], top: [0.12, 0.18, 0.34], fl: [0.022, 0.032, 0.055], vig: 0.6, sat: 1.15, lat: 0, cloud: 0 },
  { d: 11.4, y: 1.55, py: 2.1, fov: 0.365, bt: [0.375, 0.325, 0.245], bb: [0.585, 0.520, 0.410], bg: [0.05, 0.045, 0.03], at: [0.235, 0.235, 0.225], ab: [0.17, 0.155, 0.13], kc: [-4.4, 4.4, 4.2], ku: [1.3, 0, 1.1], kv: [0.5, 1.8, 0], k: [8.2, 8.0, 7.6], r: [3.4, 3.4, 3.5], top: [0.9, 0.9, 0.88], fl: [0.56, 0.50, 0.40], vig: 0.25, sat: 1.05, lat: 0.85, cloud: 0 },
  { d: 9.6, y: 1.40, py: 2.35, fov: 0.365, bt: [0.115, 0.042, 0.016], bb: [0.40, 0.175, 0.062], bg: [0.18, 0.085, 0.03], at: [0.10, 0.07, 0.05], ab: [0.14, 0.075, 0.035], kc: [-4.2, 4.6, 2.8], ku: [0.6, 0, 1.0], kv: [0.4, 2.0, 0], k: [11.5, 10.2, 8.6], r: [13, 7.6, 3.6], top: [0.5, 0.45, 0.4], fl: [0.52, 0.27, 0.115], vig: 0.5, sat: 1.15, lat: 0, cloud: 0 },
  { d: 11.6, y: 1.62, py: 2.0, fov: 0.365, bt: [0.075, 0.255, 0.60], bb: [0.46, 0.68, 0.84], bg: [0.14, 0.12, 0.10], at: [0.20, 0.24, 0.29], ab: [0.17, 0.19, 0.17], kc: [-4.4, 4.6, 3.4], ku: [1.1, 0, 1.2], kv: [0.5, 1.9, 0], k: [6.6, 6.3, 5.8], r: [4.4, 4.5, 4.8], top: [0.9, 0.95, 1.0], fl: [0.58, 0.68, 0.72], vig: 0.25, sat: 1.1, lat: 0, cloud: 1 },
  { d: 8.2, y: 0.66, py: 2.7, fov: 0.40, bt: [0.0042, 0.0030, 0.0036], bb: [0.0085, 0.0058, 0.0050], bg: [0.016, 0.010, 0.007], at: [0.010, 0.010, 0.014], ab: [0.008, 0.006, 0.005], kc: [-4.2, 4.2, 1.2], ku: [0.5, 0, 0.8], kv: [0.4, 1.8, 0], k: [2.1, 2.3, 2.9], r: [0.9, 1.1, 1.5], top: [0.05, 0.05, 0.07], fl: [0.16, 0.13, 0.11], vig: 0.6, sat: 1.1, lat: 0, cloud: 0 },
  { d: 11.4, y: 1.62, py: 2.4, fov: 0.365, bt: [0.115, 0.145, 0.085], bb: [0.345, 0.385, 0.265], bg: [0.10, 0.10, 0.06], at: [0.12, 0.14, 0.11], ab: [0.11, 0.12, 0.085], kc: [-4.3, 4.0, 3.0], ku: [0.6, 0, 0.9], kv: [0.4, 2.2, 0], k: [9.6, 9.4, 8.8], r: [7.5, 7.6, 6.6], top: [0.6, 0.64, 0.55], fl: [0.40, 0.44, 0.31], vig: 0.35, sat: 1.05, lat: 0, cloud: 0 },
];
const lerpR = (a: Rig, b: Rig, t: number): Rig => { const o: any = {}; for (const k in a) { const x = (a as any)[k], y = (b as any)[k]; o[k] = Array.isArray(x) ? mix3(x as V3, y as V3, t) : mix(x, y, t); } return o; };
/** 出窑六件：同一根轴上，一件转着变成下一件。 */
export const MORPH = 0.13;
function works(st: Stage, S: number, asp: number) {
  const W = st.W, w = st.ware, port = asp < 0.8, t = W.time, x = S - 5; // 0..6
  st.vase.on = 0; st.clay.on = 0; w.on = 1;
  const near = Math.round(x), u = (x - near) / MORPH; // 以整数为中心的变形窗口
  let i = clamp(Math.floor(x), 0, 5);
  if (Math.abs(u) < 1 && near <= 6) { const k = (u + 1) / 2; w.a = near - 1; w.b = near > 5 ? -1 : near; w.k = sstep(0.12, 0.88, k); w.dir = 1; w.cut = mix(3.9, -0.3, sstep(0.05, 0.95, k)); w.glow = Math.sin(Math.PI * clamp(k)) * 1.0; }
  else { w.a = w.b = i; w.k = 0; w.dir = 0; w.glow = 0; }
  const f = Math.abs(u) < 1 ? sstep(-0.9, 0.9, u) : u < 0 ? 0 : 1, ra = RIGS[clamp(near - 1, 0, 5)], rb = RIGS[clamp(near, 0, 5)];
  const R = Math.abs(x - near) <= MORPH && near > 0 && near < 6 ? lerpR(ra, rb, f) : RIGS[i];
  const p = x - i; // 本件内进度
  let d = R.d, py = R.py, ty = R.y;
  const omniTop = i === 5 ? sstep(0.30, 0.58, p) * (1 - sstep(0.86, 0.98, p)) : 0;
  const zz = mix(1, 0.10, omniTop);
  const PD = [11.8, 14.6, 12.8, 14.9, 12.9, 14.6], pd = Math.abs(x - near) <= MORPH && near > 0 && near < 6 ? mix(PD[near - 1], PD[near], f) : PD[i]; if (port) { const q = pd / d; py = ty + (py - ty) * q; d = pd; }
  const sideTo = (k: number) => (k % 2 === 0 ? 1 : -1); const sx = Math.abs(x - near) <= MORPH && near > 0 && near < 6 ? mix(sideTo(near - 1), sideTo(near), f) : sideTo(i);
  d = mix(d, 9.5, omniTop); py = mix(py, port ? 17.5 : 11.6, omniTop); ty = mix(ty, 1.2, omniTop);
  W.cam.pos = [0, py, d * zz]; W.cam.tgt = [0, ty, 0]; W.cam.fov = port ? 0.52 : R.fov; W.cam.sx = port ? 0 : (0.36 + 0.03 * omniTop) * sx; W.cam.sy = port ? K(S, [[4.87, 0.24], [5.1, 0.42], [10.9, 0.42], [11.13, 0.2]]) : 0;
  w.pos = [0, 0, 0]; w.tilt = 0;
  // 转速：换器时猛转一把，静下来时按各件脾气
  const burst = Math.abs(u) < 1.3 ? Math.exp(-u * u * 1.4) : 0;
  W.bgT = R.bt; W.bgB = R.bb; W.bgG = R.bg; W.bgGr = 0.06; W.bgP = [sx * 0.10, -0.03, -1]; W.ambT = R.at; W.ambB = R.ab; W.cloud = R.cloud; W.bgFade = 9;
  W.L[0] = light(R.kc, R.ku, R.kv, R.k, 1, R.lat); W.L[1] = light([4.2, 2.6, -2.8], [0.26, 0, 0.4], [0, 2.4, 0], R.r); W.L[2] = light([0, 7.6, 0.4], [2.4, 0, 0], [0, 0, 2.0], R.top); W.L[3] = light([0, 5, 0], [1, 0, 0], [0, 0, 1], [0, 0, 0], 0);
  Object.assign(W.fl, { wheel: 0, kiln: 0, cyc: 1, wood: 0, refl: 0.55, col: R.fl }); W.fl.cont = [0, 0, 0.45, 0.7]; W.shTgt = [0, 1.2, 0]; W.shSoft = 0.045; W.vig = R.vig; W.sat = R.sat; W.bloom = 0.06; W.grain = 0.022; W.con = 1.15; W.fire = 0; st.kiln.on = st.kiln.door = st.kiln.flame = 0; st.ember.n = 0; st.dust.n = 0;
  const base = [0.10, 0.0, 0, 0.12, 0.05, 0.10][i];
  if (i === 2 && burst < 0.05) { st.zoe += W.dt * (6.4 + W.vel * 10) ; w.spin = Math.floor(st.zoe) * (Math.PI * 2 / 5) + st.zoeBase; }
  else if ((i === 1 || i === 3) && burst < 0.05) { st.faceOff = i === 1 ? 0 : -0.25; const q = Math.PI / 2; const goal = Math.round((w.spin - st.faceOff) / (Math.PI * 2)) * Math.PI * 2 + st.faceOff + Math.sin(t * 0.35) * (i === 1 ? 0.22 : 0.4); w.spin += (goal - w.spin) * (1 - Math.exp(-W.dt * 3.2)); }
  else if (i === 5 && omniTop > 0.02) { const q = Math.PI / 4, goal = Math.round(w.spin / q) * q; w.spin += (goal - w.spin) * (1 - Math.exp(-W.dt * 6)); }
  else { w.spin += W.dt * (base + burst * 9 + W.fly * 0.7); st.zoeBase = w.spin; st.zoe = 0; }
  st.radar.sweep = t * 1.15; st.nights.k = i === 4 ? sstep(0.36, 0.44, p) * (1 - sstep(0.82, 0.885, p)) : 0; st.nights.n = i === 4 ? K(p, [[0.42, 0], [0.80, 76, 'lin']]) : 0; W.gobo = [0, 1.62, st.nights.n, st.nights.k]; W.fl.spin = w.spin;
  st.layers.e = i === 3 ? sstep(0.34, 0.6, p) * (1 - sstep(0.80, 0.90, p)) : 0; st.omni.all = omniTop;
}

/** 碎，与金缮。 */
export const HIT_S = [11.27, 11.42, 11.57, 11.74];
function mend(st: Stage, S: number, asp: number) {
  const W = st.W, s = st.shard, port = asp < 0.8, t = W.time; st.vase.on = 0; st.clay.on = 0; s.on = 1; st.sh.portrait = port;
  const after = HIT_S.map((h) => S - h);
  s.t = K(S, [[11.74, 0], [11.80, 0.30, 'lin'], [12.02, 0.46, 'lin'], [12.26, 2.96]]); s.back = K(S, [[12.92, 0], [13.42, 1.0, 'lin']]);
  const g = after.map((a) => K(a, [[0, 0], [0.012, 1], [0.05, 0.8]])); s.gaps = g; for (let i = 0; i < 4; i++) { s.crack[i] = S < 11.76 ? K(after[i], [[0, 0], [0.05, i === 3 ? 1 : 0.62, 'out']]) : 0; s.flow[i] = K(S, [[13.34 + i * 0.13, 0], [13.50 + i * 0.13, 1, 'lin']]); s.glow[i] = K(S, [[13.36 + i * 0.14, 0], [13.42 + i * 0.14, 1], [13.50 + i * 0.14, 1], [13.56 + i * 0.14, 0.0]]) * 0.5; }
  s.patch = K(S, [[13.30, 0], [13.46, 1, 'lin']]); s.hl = K(S, [[12.24, 0], [12.4, 1], [12.86, 1], [12.96, 0]]) * (0.75 + 0.25 * Math.sin(t * 2));
  if (S < 11.74) s.spin += W.dt * (0.10 + W.fly * 0.35); else if (S < 13.3) s.spin += (Math.round(s.spin / (Math.PI * 2)) * Math.PI * 2 - s.spin) * (1 - Math.exp(-W.dt * 9)); else s.spin += W.dt * (0.05 + W.fly * 0.25);
  const shake = after.reduce((a, d, i) => a + (d > 0 && d < 0.03 ? (1 - d / 0.03) * (i === 3 ? 1 : 0.5) : 0), 0), sx = Math.sin(t * 71) * shake * 0.05, sy = Math.cos(t * 83) * shake * 0.05;
  const low = K(S, [[11.8, 0], [12.25, 1], [12.92, 1], [13.35, 0]]), close = K(S, [[13.40, 0], [13.56, 1]]);
  let d = mix(11.6, 7.2, low), py = mix(2.3, 4.7, low), ty = mix(1.72, 0.12, low), tz = mix(0, 1.05, low), sh = mix(0.34, 0.0, low); d = mix(d, port ? 11.2 : 7.6, close); py = mix(py, 2.0, close); if (port) d = mix(d, 13.2, (1 - low) * (1 - close)); ty = mix(ty, K(S, [[13.42, 2.15], [13.56, 1.2], [13.70, 1.75], [13.84, 2.45]]), close); sh = mix(sh, 0.36, sstep(12.94, 13.12, S));
  W.cam.pos = [sx, py + sy, d + tz * 0.6]; W.cam.tgt = [sx, ty + sy, tz]; W.cam.fov = port ? 0.52 : 0.365; W.cam.sx = port ? 0 : sh; W.cam.sy = port ? mix(mix(0.2, 0.26, low), 0.34, close) : 0;
  const lit = K(S, [[11.1, 1], [11.7, 0.75], [11.8, 1], [12.3, 1], [13.0, 0.8], [13.5, 1]]);
  W.bgT = [0.0075, 0.0100, 0.0125]; W.bgB = [0.0190, 0.0235, 0.0260]; W.bgG = [0.030, 0.034, 0.034]; W.bgGr = 0.05; W.bgP = [0.12, -0.02, -1]; W.ambT = [0.022, 0.028, 0.034]; W.ambB = [0.020, 0.019, 0.017]; W.bgFade = 9; W.cloud = 0;
  W.L[0] = light([-3.9, 4.4, 2.7], [0.5, 0, 0.9], [0.5, 1.9, 0], [10.5 * lit, 10.2 * lit, 9.6 * lit]); W.L[1] = light([4.1, 2.7, -2.7], [0.24, 0, 0.36], [0, 2.4, 0], [15, 10.4, 6.4]); W.L[2] = light([0, 7.4, 0.4], [2.2, 0, 0], [0, 0, 1.9], [0.7, 0.75, 0.8]); W.L[3] = light([0, 5, 0], [1, 0, 0], [0, 0, 1], [0, 0, 0], 0);
  Object.assign(W.fl, { wheel: 0, kiln: 0, cyc: 1, wood: 0, refl: 0.55, col: [0.135, 0.15, 0.155] }); W.fl.cont = [0, 0, 0.45, 0.7 * (s.t > 0 ? 1 - sstep(0, 0.5, s.t) + s.back : 1)]; W.shTgt = [0, 1.0, 0.4]; W.shR = 3.6; W.shSoft = 0.04; W.vig = 0.55; W.sat = 1.08; W.bloom = 0.07; W.grain = 0.028; W.con = 1.18; W.fire = 0; W.gobo = [0, 0, 0, 0];
  st.vase.mat = { ...TIANQING, crack: [0.55, 0.35, 1, 0.55] }; st.kiln.on = st.kiln.door = st.kiln.flame = 0; st.ember.n = 0; st.dust.n = 160; st.dust.k = 0.8;
}

/** 茶席：竹影、晨光、五只盏，和给你留的那一只。 */
export const cupS = (i: number) => 14.20 + i * 0.135;
const Z0 = CUPS.map((c) => c.pos[1]);
function table(st: Stage, S: number, asp: number) {
  const W = st.W, port = asp < 0.8, t = W.time, s = st.shard, T = st.tea, Y = st.you;
  const day = sstep(13.9, 14.06, S); st.shard.on = 1; s.t = 0; s.back = 1; s.patch = 1; s.hl = 0; for (let i = 0; i < 4; i++) { s.flow[i] = 1; s.glow[i] *= 1 - day; }
  T.on = S > 13.98 ? 1 : 0; T.steam = sstep(14.08, 14.2, S) * 0.9; T.level = sstep(14.06, 14.18, S); W.seat = [SEAT[0], SEAT[1], 0.235, T.on * (1 - sstep(15.12, 15.2, S))];
  // 机位：先仰到瓶口，天亮，再落到案上，顺着五只盏一路平移到空位
  const up = sstep(13.86, 13.98, S), dn = sstep(14.0, 14.2, S);
  // 走近时隔得开，收尾时一起围拢过来
  const near = sstep(17.0, 17.42, S), gap = mix(2.2 * Math.max(1, asp / 1.7), port ? 0.86 : 1.04, near), fwd = port ? 0.85 * near : 0; CUPS.forEach((c, i) => { c.pos[0] = SEAT[0] - (5 - i) * gap; c.pos[1] = Z0[i] + (i & 1) * fwd; }); Y.pos[2] = SEAT[1] + fwd; // 竖屏窄：前后错开坐，六只都要在画里
  const cx = K(S, [...CUPS.flatMap((c, i) => [[cupS(i) - 0.030, c.pos[0]], [cupS(i) + 0.044, c.pos[0]]] as [number, number][]), [14.90, SEAT[0]]]);
  const wide = K(S, [[14.0, 1], [14.17, 0]]);
  let pos: V3 = [0, 2.0, 7.6], tgt: V3 = [0, 2.45, 0]; pos = mix3(pos, port ? [0.3, 3.2, 9.4] : [0.3, 3.1, 5.6], up); tgt = mix3(tgt, [0, 3.35, 0], up);
  const cd = port ? 4.7 : 3.9; const cp: V3 = [cx + 0.15, 1.62, 1.5 + cd], ct: V3 = [cx, 0.30, 1.5]; const wp: V3 = [-0.4, 2.5, 9.6], wt: V3 = [-0.4, 1.15, 0]; pos = mix3(pos, mix3(wp, cp, 1 - wide), dn); tgt = mix3(tgt, mix3(wt, ct, 1 - wide), dn);
  // 你的盏：成形、上釉、翻过来看底、放回去
  const y1 = sstep(15.02, 15.2, S), flip = K(S, [[15.80, 0], [16.02, 1], [16.92, 1], [17.12, 0]]), end = sstep(17.0, 17.42, S);
  pos = mix3(pos, [SEAT[0] + 0.05, 1.18, SEAT[1] + (port ? 4.3 : 3.5)], y1); tgt = mix3(tgt, [SEAT[0], 0.32, SEAT[1]], y1); pos = mix3(pos, [SEAT[0], 1.30, SEAT[1] + (port ? 4.5 : 2.9)], flip); tgt = mix3(tgt, [SEAT[0], 0.92, SEAT[1]], flip);
  pos = mix3(pos, port ? [0.98, 4.6, 26.6] : [1.0, 2.75, 14.6], end); tgt = mix3(tgt, port ? [0.98, 1.30, 0.4] : [1.0, 1.42, 0], end);
  W.cam.pos = pos; W.cam.tgt = tgt; W.cam.fov = port ? mix(0.52, 0.46, dn) : 0.365; const sh = mix(0.36, mix(0.30, 0.34, y1), dn) * (1 - end); W.cam.sx = port ? 0 : sh + end * 0.15; W.cam.sy = port ? mix(mix(0.34, 0.24, dn), 0.40, flip) * (1 - end) + end * 0.46 : end * 0.06;
  // 访客那条线：飞进来，转起来，泥顺着它长上去
  const l = st.lines, ln = sstep(15.0, 15.05, S) * (1 - sstep(15.28, 15.36, S)); if (ln > 0) { const z = sstep(15.0, 15.12, S); Object.assign(l, { on: ln, row: 15, H: Y.h + 0.02, org: [SEAT[0] + (1 - z) * 1.6, 0.0 + (1 - z) * 0.25, SEAT[1]], raw: 0, draw: 1, up: 1, w: mix(2.6, 1.5, z), n: Math.round(mix(1, 70, sstep(15.09, 15.2, S))), step: mix(0.004, 0.0898, sstep(15.09, 15.22, S)), spin: l.spin + W.dt * mix(1.5, 16, sstep(15.05, 15.2, S)), k: mix(1.3, 0.34, sstep(15.1, 15.2, S)), ink: [1, 0.42, 0.12] }); }
  Y.on = S > 15.12 ? 1 : 0; Y.rise = K(S, [[15.13, -0.12], [15.30, 0.95, 'lin'], [15.31, 9, 'hold']]); Y.lift = flip * 0.62 + 0; Y.flip = flip; Y.cut = K(S, [[15.46, 1.25], [15.60, -1.2]]); Y.glow = Math.sin(Math.PI * clamp((S - 15.46) / 0.14)); Y.wet = 1; Y.mark = 1; Y.tea = sstep(17.14, 17.26, S);
  if (flip < 0.02) Y.spin += W.dt * (K(S, [[15.12, 13], [15.46, 9], [15.66, 0.4]]) + W.vel * 3); else Y.spin += (Math.round(Y.spin / (Math.PI * 2)) * Math.PI * 2 - Y.spin) * (1 - Math.exp(-W.dt * 8));
  for (let i = 0; i < 5; i++) { const n = Math.exp(-(((S - cupS(i)) / 0.045) ** 2)); T.lift[i] += (n * 0.0 - T.lift[i]) * 0.1; T.ripple[i] *= Math.exp(-W.dt * 1.4); W.cups.set([CUPS[i].pos[0], CUPS[i].pos[1], CUPS[i].shape.foot.r, T.on], i * 4); }
  W.cups.set([SEAT[0], Y.pos[2], Y.foot, Y.on * (1 - flip) * clamp(Y.rise / 0.25)], 20); W.cups.set([0, 0, 0.47, 1], 24);
  // 光：左边一扇窗
  const m3 = (a: V3, b: V3) => mix3(a, b, day); W.bgT = m3(W.bgT, [0.245, 0.225, 0.195]); W.bgB = m3(W.bgB, [0.350, 0.318, 0.270]); W.bgG = m3(W.bgG, [0.05, 0.045, 0.035]); W.ambT = m3(W.ambT, [0.120, 0.128, 0.140]); W.ambB = m3(W.ambB, [0.085, 0.068, 0.052]);
  W.sunD = [-0.62, 0.50, 0.44]; W.sunC = [4.6, 3.75, 2.75]; W.sunK = day; W.sunX = -0.15 + K(S, [[14, 0.5], [17, -0.3]]);
  const L: V3 = [-6.2, 5.0, 4.4]; W.L[0] = light([mix(W.L[0].C[0], L[0], day), mix(W.L[0].C[1], L[1], day), mix(W.L[0].C[2], L[2], day)], [0.9, 0, 1.3], [0.7, 1.4, 0.3], m3(W.L[0].I, [3.7, 3.9, 4.2]), 1, 0.9 * day); W.L[1] = light([4.6, 2.9, -2.2], [0.3, 0, 0.6], [0, 1.9, 0], m3(W.L[1].I, [2.6, 2.5, 2.4])); W.L[2] = light([0, 7.4, 0.8], [2.4, 0, 0], [0, 0, 2.0], m3(W.L[2].I, [0.75, 0.8, 0.9]));
  W.shTgt = [mix(mix(0, cx, dn), 0.9, end), 0.7, 0.8]; W.shR = mix(4.1, 3.4, dn * (1 - end)); W.shSoft = mix(0.04, 0.016, day); Object.assign(W.fl, { cyc: 1 - day, wood: day, refl: 0.55 }); W.fl.cont[3] *= 1 - day;
  W.vig = mix(0.55, 0.34, day); W.sat = mix(1.08, 1.06, day); W.con = mix(1.18, 1.14, day); W.grain = mix(0.028, 0.02, day); W.bloom = 0.07; st.dust.n = 200; st.dust.k = 0.5 + day * 1.4; st.vase.mat = { ...TIANQING, crack: [0.55, 0.35, 1, 0.55] };
  W.focus = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]); W.dof = 6.5 * dn * (1 - sstep(0, 0.6, end)); st.far = end > 0.35; // 收尾退到远处，本来就全在焦内：不再算景深，盏换低模 s.spin += W.dt * 0.03 * day;
}

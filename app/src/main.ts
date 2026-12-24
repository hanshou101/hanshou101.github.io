import { initGL } from './gl/gl';
import { clamp, sstep, lstep, type V3 } from './gl/math';
import { Stage, YOU_GLAZE } from './scene/stage';
import { direct, hourAt, cupS, INTRO, HIT_S } from './scene/direct';
import { STARS, LINE, NAMES, CUPS } from './scene/wares';
import { VASE_H, HOURS, genR, dayDate, cum, ymd, TOTAL_DAYS, HAND_DAYS, counts } from './data/data';
import { Scroll } from './ui/scroll';
import { YouLine, glazeByHour } from './ui/you';
import { hitLathe, dayAt, project, ray } from './ui/pick';
import { sectionIcon } from './ui/icons';
import { initSheets, onSheet } from './ui/sheets';
import * as api from './ui/api';
import type { Sound } from './audio';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!; const root = document.documentElement;
const cv = $<HTMLCanvasElement>('#gl'); const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; const coarse = matchMedia('(pointer: coarse)').matches;
initSheets(); const sc = new Scroll(); const you = new YouLine(); let paused = false; onSheet.open = () => { paused = true; sc.setAuto(false); sound?.duck(true); }; onSheet.close = () => { paused = false; sound?.duck(false); };
let sound: Sound | null = null; const hit = (k: string, v = 1, p = 0) => sound?.hit(k, v, p);

// ---- 图形
const g = initGL(cv); let st: Stage | null = null; let scale = 1, maxScale = 1, W = 1, H = 1;
function plain() { sc.plain = true; root.classList.add('plain', 'lit'); document.querySelectorAll<HTMLElement>('.beat').forEach((b) => (b.inert = false)); }
if (!g) plain(); else { try { st = new Stage(g.gl, g.caps); } catch (e) { console.warn(e); plain(); } }
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st = null; plain(); }); cv.addEventListener('webglcontextrestored', () => location.reload());
function size() { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; const budget = g?.caps.mobile ? 1.15e6 : 2.75e6; maxScale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (W * H))); scale = Math.min(scale || maxScale, maxScale); apply(); }
function apply() { if (!st) return; cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); st.E.scale = scale; st.E.resize(cv.width, cv.height); }
scale = 9; size(); addEventListener('resize', () => { const m = maxScale, k = scale / m; size(); scale = Math.min(maxScale, maxScale * k); apply(); });
document.fonts?.ready.then(() => { st?.paintVerse(); drawSign(); sc.measure(); });
if (st) { const rows = [4, 5, 6, 7, 8, 9]; document.querySelectorAll<HTMLElement>('.work .ware').forEach((w, i) => w.prepend(sectionIcon(st!.prof, rows[i]))); document.querySelectorAll<HTMLElement>('.friend .ware').forEach((w, i) => w.prepend(sectionIcon(st!.prof, 10 + i))); }

// ---- 指针
const ptr = { x: -1, y: -1, nx: -9, ny: -9, on: false, touch: false, down: false };
const setP = (e: PointerEvent) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.nx = (e.clientX / W) * 2 - 1; ptr.ny = 1 - (e.clientY / H) * 2; ptr.on = true; ptr.touch = e.pointerType === 'touch'; };
addEventListener('pointermove', (e) => { setP(e); if (penOn) pen(e); }, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = false; }); addEventListener('blur', () => { ptr.on = false; });
const isUI = (e: Event) => !!(e.target as HTMLElement).closest?.('a,button,input,textarea,.sheet,#guests'); let downAt = [0, 0, 0];
addEventListener('pointerdown', (e) => { setP(e); if (isUI(e)) return; ptr.down = true; downAt = [e.clientX, e.clientY, performance.now()]; if (sc.S > 15.98 && sc.S < 16.98) penStart(e); });
addEventListener('pointerup', (e) => { ptr.down = false; if (penOn) { penOn = false; root.style.touchAction = ''; return; } if (isUI(e)) return; if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 9 && performance.now() - downAt[2] < 450) { setP(e); tap(); } if (ptr.touch) setTimeout(() => (ptr.on = false), 900); }); addEventListener('pointercancel', () => { ptr.down = false; ptr.on = false; penOn = false; });
const tip = $('#tip'); let tipOn = false; const showTip = (h: string, x: number, y: number) => { tip.innerHTML = h; const w = tip.offsetWidth; tip.style.transform = `translate(${clamp(x + 18, 8, W - w - 12)}px, ${clamp(y - 44, 8, H - 60)}px)`; if (!tipOn) { tip.classList.add('on'); tipOn = true; } }; const hideTip = () => { if (tipOn) { tip.classList.remove('on'); tipOn = false; } };

// ---- 轮子上的东西
const near = (p: V3, r: number) => { const q = project(st!, p, W, H); return q[2] > 0 && Math.hypot(q[0] - ptr.x, q[1] - ptr.y) < r; };
let ringT = 9;
function tap() {
  if (!st) return; const S = sc.S;
  if (S < 2.3 && st.clay.on) { const h = hitLathe(st, 0, ptr.nx, ptr.ny, st.clay.spin); if (h) { hit('clay', 1, h.p[1] / VASE_H); if (ptr.touch) poke(h.p[1], -0.07); } return; }
  if (S > 4.3 && S < 4.92) { const h = hitLathe(st, 1, ptr.nx, ptr.ny, st.vase.spin); if (h) { ringT = 0; st.vase.ring = [h.p[1], 0, 1, 0]; hit('bell', 1, h.p[1] / VASE_H); } return; }
  if (S > 5.1 && S < 5.9) { guess(); return; }
  if (S > 6.1 && S < 6.9) { const h = hitLathe(st, 5, ptr.nx, ptr.ny, st.ware.spin); if (h) { manual = true; dropNext(); } return; }
  if (S >= 5 && S < 11) { const i = Math.floor(S), h = hitLathe(st, 4 + i - 5, ptr.nx, ptr.ny, st.ware.spin); if (h) hit('bell', 0.9, 0.2 + ((i * 3) % 5) / 5); return; }
  if (S > 13.3 && S < 14) { hit('bell', 0.8, 0.4); return; }
  if (S > 14.08 && S < 17.99) for (let i = 0; i < 5; i++) if (near([CUPS[i].pos[0], 0.28, CUPS[i].pos[1]], W < 700 ? 60 : 90)) { st.tea.ripple[i] = 1; hit('cup', 1, i); return; }
}
const poke = (y: number, d: number, w = 0.055) => { const D = st!.dent, n = D.length; for (let i = 0; i < n; i++) { const g0 = Math.exp(-(((i / (n - 1) - y / VASE_H) / w) ** 2)), g1 = Math.exp(-(((i / (n - 1) - y / VASE_H) / (w * 2.3)) ** 2)); D[i] += d * (g0 - 0.33 * g1); } };
function press(dt: number, S: number) {
  const D = st!.dent, n = D.length, c = st!.clay; const relax = Math.exp(-dt / 1.9); for (let i = 0; i < n; i++) D[i] *= relax; let tz = 0;
  if (ptr.on && !ptr.touch && S < 2.02 && st!.intro.t > INTRO - 0.4 && !overUI) {
    const { o, d } = ray(st!, ptr.nx, ptr.ny), t = -o[2] / d[2], px = o[0] + d[0] * t, py = o[1] + d[1] * t; const top = Math.max(c.top * VASE_H, 0.3);
    if (py > 0.12 && py < top - 0.02) { const r0 = genR(py / VASE_H), ax = Math.abs(px); if (ax < r0 * 1.34) { const goal = ax > r0 * 0.60 ? clamp(ax, r0 * 0.68, r0 * 1.24) - r0 : -0.052; const yc = py / VASE_H, w = 0.050, k = 1 - Math.exp(-dt * 7); for (let i = 0; i < n; i++) { const e = (i / (n - 1) - yc) / w; if (Math.abs(e) > 3.2) continue; const q = Math.exp(-e * e); D[i] += (goal * q - D[i]) * k * q; } tz = 1; c.touch[0] = py; } } }
  c.touch[1] = 0.09; c.touch[2] += (tz - c.touch[2]) * (1 - Math.exp(-dt * 8)); if (tz) hit('rub', c.touch[2] * (0.35 + Math.min(1, Math.abs(sc.fly) / 6)));
}

// 降智雷达：十七颗星，有一颗悄悄暗了
const rd = { t: 0, state: 0 }; const radarMsg = $('#play-radar span'); const RADAR0 = radarMsg.textContent!;
const starPos = (i: number): V3 => { const s = st!, P = s.prof, b = 4 * 512 * 4, r = STARS[i * 4 + 1] * 1.31; let y = 0.2; for (let k = 341; k < 486; k++) if (P[b + k * 4] <= r) { y = P[b + k * 4 + 1]; break; } const a = STARS[i * 4] - s.ware.spin; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
function radar(dt: number, S: number) {
  const r = st!.radar; if (S < 5.12 || S > 5.92) { if (rd.state) { rd.state = 0; rd.t = 0; r.dim = -1; r.dimK = 0; r.found = -1; radarMsg.textContent = RADAR0; } return; }
  rd.t += dt; if (rd.state === 0 && rd.t > 0.9) { rd.state = 1; rd.t = 0; const front = [...Array(17).keys()].filter((i) => STARS[i * 4 + 1] > 0.32 && STARS[i * 4 + 1] < 0.78); r.dim = front[Math.floor(Math.random() * front.length)]; r.found = -1; }
  if (rd.state === 1) r.dimK = sstep(0, 1.6, rd.t); if (rd.state === 2) { r.pulse = clamp(rd.t / 1.5); r.dimK = 1 - sstep(0.1, 0.9, rd.t); if (rd.t > 5.5) { rd.state = 0; rd.t = 0; r.found = -1; r.pulse = 0; radarMsg.textContent = '又有一颗暗了。它们从来不打招呼。'; } }
}
function guess() { const r = st!.radar; if (rd.state !== 1) return; let b = -1, bd = W < 700 ? 40 : 52; for (let i = 0; i < 17; i++) { const q = project(st!, starPos(i), W, H), d = Math.hypot(q[0] - ptr.x, q[1] - ptr.y); if (d < bd) { bd = d; b = i; } } if (b < 0) return; if (b === r.dim) { rd.state = 2; rd.t = 0; r.found = b; hit('star', 1, 1); radarMsg.textContent = '抓到了。眼力不错，来看火吧。'; } else { hit('star', 0.6, 0); radarMsg.textContent = '这颗好好的。看扫过去的时候，哪颗不亮。'; } }

// 笔落方块
const chips = $('#play-biluo .chars'), res = $('#play-biluo .res'); let manual = false; const RES0 = res.textContent!;
LINE.forEach((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = d.ch; b.setAttribute('aria-label', `${d.ch}，${d.n} 画`); b.addEventListener('click', () => { if (!st) return; manual = true; const bd = st.board, settle = () => { for (let k = 0; k < 4 && (bd.fall || bd.flash > 0); k++) bd.tick(9); }; settle(); if (i < bd.next) resetBoard(); while (bd.next < i) { if (!dropNext()) break; settle(); } dropNext(); }); chips.append(b); });
function resetBoard() { st?.board.reset(); chips.querySelectorAll('.done').forEach((e) => e.classList.remove('done')); res.textContent = RES0; }
function dropNext() { const b = st!.board; if (b.next >= LINE.length && !b.fall && b.flash <= 0) { resetBoard(); return false; } const d = LINE[b.next]; if (!b.drop()) return false; chips.children[b.next - 1].classList.add('done'); res.textContent = `「${d.ch}」${d.n} 画，除以七余 ${d.n % 7}，落「${NAMES[d.id]}」。`; return true; }
if (st) { st.board.onLand = (d) => hit('block', 1, d.id / 6); st.board.onClear = (n) => { hit('clear', 1, n); if (n > 1) res.textContent = '最后一个字落下，连消两行。诗酒趁年华。'; }; }
function biluo(dt: number, S: number) { const b = st!.board; if (S < 5.95 || S > 7.05) { if (b.next) { resetBoard(); manual = false; } return; } if (!manual) { const want = clamp(Math.floor((S - 6.24) / 0.088) + 1, 0, LINE.length); if (b.next < want) dropNext(); } b.tick(dt); }

// 落款：在盏底写字
const pad = document.createElement('canvas'); pad.width = pad.height = 512; const pc = pad.getContext('2d', { willReadFrequently: false })!; const strokes: [number, number, number][][] = []; let penOn = false; const form = $<HTMLFormElement>('#gb');
function drawSign() {
  pc.globalCompositeOperation = 'source-over'; pc.fillStyle = '#000'; pc.fillRect(0, 0, 512, 512); pc.globalCompositeOperation = 'lighter'; pc.strokeStyle = '#f00'; pc.fillStyle = '#f00'; pc.lineCap = pc.lineJoin = 'round';
  for (const [r, w] of [[236, 7], [217, 4]]) { pc.lineWidth = w; pc.beginPath(); pc.arc(256, 256, r, 0, 7); pc.stroke(); }
  if (strokes.length) for (const s of strokes) { for (let i = 1; i < s.length; i++) { pc.lineWidth = s[i][2]; pc.beginPath(); pc.moveTo(s[i - 1][0], s[i - 1][1]); pc.lineTo(s[i][0], s[i][1]); pc.stroke(); } if (s.length === 1) { pc.beginPath(); pc.arc(s[0][0], s[0][1], 6, 0, 7); pc.fill(); } }
  else { const n = [...((form.elements.namedItem('nickname') as HTMLInputElement).value.trim() || '丙午')].slice(0, 6), k = n.length, two = k > 3, fs = k <= 1 ? 230 : k <= 2 ? 150 : k === 3 ? 116 : k === 4 ? 128 : 104; pc.font = `${fs}px "Zhuque", "Songti SC", serif`; pc.textAlign = 'center'; pc.textBaseline = 'middle'; const latin = n.every((c) => c.charCodeAt(0) < 256); if (latin) { let f = 120; const t = n.join(''); pc.font = `${f}px "Zhuque", serif`; while (pc.measureText(t).width > 340 && f > 20) { f -= 6; pc.font = `${f}px "Zhuque", serif`; } pc.fillText(t, 256, 262); } else n.forEach((c, i) => { const rows = two ? Math.ceil(k / 2) : k, col = two ? Math.floor(i / rows) : 0, r = i - col * rows; pc.fillText(c, two ? 256 + (col ? -1 : 1) * fs * 0.56 : 256, 262 + (r - (rows - 1) / 2) * fs * 1.06); }); }
  st?.setSign(pad);
}
function penStart(e: PointerEvent) { const r = ray(st!, ptr.nx, ptr.ny), p = st!.you2d(r.o, r.d); if (!p || Math.hypot(p[0] - 0.5, p[1] - 0.5) > 0.5) return; penOn = true; if (e.pointerType === 'touch') { root.style.touchAction = 'none'; } strokes.push([]); addPen(p); }
function pen(e: PointerEvent) { for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const r = ray(st!, (q.clientX / W) * 2 - 1, 1 - (q.clientY / H) * 2), p = st!.you2d(r.o, r.d); if (p) addPen(p); } }
function addPen(p: [number, number]) { const s = strokes[strokes.length - 1], x = p[0] * 512, y = p[1] * 512; if (Math.hypot(x - 256, y - 256) > 205) return; const l = s[s.length - 1], d = l ? Math.hypot(x - l[0], y - l[1]) : 0; if (l && d < 1.5) return; const w = clamp(17 - d * 0.42, 5, 17); s.push([x, y, l ? l[2] * 0.7 + w * 0.3 : 11]); drawSign(); hit('write', 0.6); }
document.addEventListener('touchmove', (e) => { if (penOn) e.preventDefault(); }, { passive: false }); $('#sig-clear').addEventListener('click', () => { strokes.length = 0; drawSign(); }); form.elements.namedItem('nickname') && (form.elements.namedItem('nickname') as HTMLInputElement).addEventListener('input', () => { if (!strokes.length) drawSign(); });
const state = $('#gb-state'); let entered = false; const gl0 = glazeByHour(new Date().getHours()); $('#glaze-note').textContent = gl0.say;
form.addEventListener('submit', async (e) => {
  e.preventDefault(); const v = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim(); const message = v('message'); if ([...message].length < 2) { state.textContent = '再多写一个字吧，两个字起。'; (form.elements.namedItem('message') as HTMLElement).focus(); return; } let website = v('website'); if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
  const b = form.querySelector<HTMLButtonElement>('.pri')!; b.disabled = true; state.textContent = '正在入窑。'; const r = await api.sign({ nickname: v('nickname'), message, website, tag: gl0.name + '盏', hp: v('hp') }); b.disabled = false;
  if (r?.ok) { state.textContent = '烧好了，留在这一窑了。'; hit('cup', 1, 5); (form.elements.namedItem('message') as HTMLTextAreaElement).value = ''; void loadGuests(true); } else state.textContent = r ? (r.error || '没收下，过一会儿再试。') : '这会儿连不上，话先替你留在框里。';
});
async function loadGuests(force = false) { if (entered && !force) return; entered = true; const r = await api.guests(); if (!r?.items?.length) return; const ul = $('#guests ul'); ul.textContent = ''; for (const it of r.items) { const li = document.createElement('li'), i = document.createElement('i'), p = document.createElement('p'), s = document.createElement('small'); const n = it.nickname || '过路人'; i.textContent = [...n][0]; let ok = false; try { ok = !!it.website && /^https?:$/.test(new URL(it.website).protocol); } catch { /* 网址不对就只留名字 */ } if (ok) { const a = document.createElement('a'); a.href = it.website!; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = n; s.append(a); } else s.textContent = n; const d = new Date(it.createdAt); if (!isNaN(+d)) s.append(`　${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`); p.append(it.message, s); li.append(i, p); ul.append(li); } $('#guests').hidden = false; }
$('#take').addEventListener('click', () => void takeAway());
async function takeAway() {
  if (!st) return; const s = st, C = 1080, HH = 1440, out = document.createElement('canvas'); out.width = C; out.height = HH; const x = out.getContext('2d')!; x.fillStyle = '#e9e3d6'; x.fillRect(0, 0, C, HH); const dt = s.W.dt; s.W.dt = 0; cv.width = C; cv.height = C; s.E.resize(C, C);
  const shot = (S: number, dy: number, h: number) => { s.portraitShot = true; direct(s, S, 1); s.W.cam.sx = 0; s.W.cam.sy = 0; s.E.render(s.W, s, C, C); s.portraitShot = false; x.drawImage(cv, 0, 0, C, C, (C - h) / 2, dy, h, h); };
  shot(15.76, 0, C); x.fillStyle = '#e9e3d6'; x.fillRect(0, 960, C, HH - 960); x.save(); x.beginPath(); x.arc(850, 1190, 132, 0, 7); x.clip(); direct(s, 16.5, 1); s.W.cam.sx = 0; s.W.cam.sy = 0; const q0 = s.youMatrix(); const R = s.you.foot - 0.03; s.E.render(s.W, s, C, C); const c0 = project(s, [q0[12] + q0[4] * 0.02, q0[13] + q0[5] * 0.02, q0[14] + q0[6] * 0.02], C, C), c1 = project(s, [q0[12] + q0[0] * R, q0[13] + q0[1] * R, q0[14] + q0[2] * R], C, C), rr = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) * 1.06; x.drawImage(cv, c0[0] - rr, c0[1] - rr, rr * 2, rr * 2, 850 - 132, 1190 - 132, 264, 264); x.restore(); s.W.dt = dt; apply();
  x.fillStyle = '#1d1a16'; x.textBaseline = 'alphabetic'; x.font = '62px "Zhuque", serif'; x.fillText(`我转了 ${you.minutes}，`, 76, 1092); x.fillText('拉成了这只盏。', 76, 1176); const d = new Date(); x.font = '30px "Zhuque", serif'; x.fillStyle = '#4a443c'; x.fillText(`${gl0.name}盏　${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}　丙午第三窑`, 78, 1250); x.fillText('严崇文 · 新火　hanshou101.github.io', 78, 1300);
  out.toBlob((b) => { if (!b) return; const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = '新火-我的盏.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); state.textContent = '包好了，拿稳。'; hit('cup', 0.8, 2); }, 'image/png');
}

// ---- 电话：点了才拼出来
$('#tel').addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement; const n = [12, 29, 25, 42, 80, 48, 65, 82, 92, 88, 70].map((c, i) => (c - 5 - i * 3) / 7).join(''); const a = document.createElement('a'); a.href = 'tel:+86' + n; a.textContent = `${n.slice(0, 3)} ${n.slice(3, 7)} ${n.slice(7)}`; b.replaceWith(a); a.focus(); });
const statEl = $('#stats'); const showStats = (s: api.Stats | null) => { if (s && typeof s.views === 'number') statEl.textContent = `${s.views.toLocaleString('en-US')} 人来看过窑，添了 ${s.likes.toLocaleString('en-US')} 把火`; };
const likeB = $<HTMLButtonElement>('#like'); let feed = 0; likeB.addEventListener('click', async () => { feed = 1; hit('fire', 1); const r = await api.like(); if (!r) { likeB.querySelector('span')!.textContent = '火收到了'; return; } showStats(r); likeB.querySelector('span')!.textContent = r.ok === false || r.remainingLikesToday === 0 ? '今天添满了，明天再来' : '再添一把'; likeB.classList.toggle('out', r.remainingLikesToday === 0); });
setTimeout(() => void api.stats().then(showStats), 2600); let left = false; addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && !left) { left = true; api.stay(you.total); } });

// ---- 顶栏
const bS = $<HTMLButtonElement>('#btn-sound'), bA = $<HTMLButtonElement>('#btn-auto'); bS.addEventListener('click', async () => { if (!sound) { bS.disabled = true; sound = (await import('./audio/engine')).createSound(); bS.disabled = false; } const on = await sound.toggle(); bS.setAttribute('aria-pressed', String(on)); bS.querySelector('em')!.textContent = on ? '开' : '关'; });
bA.addEventListener('click', () => sc.setAuto(!sc.auto)); sc.onAuto = (on) => { bA.setAttribute('aria-pressed', String(on)); bA.querySelector('span')!.textContent = on ? '停一停' : '自己转'; };
addEventListener('keydown', (e) => { if (e.code === 'Space' && !(e.target as HTMLElement).closest('input,textarea,button,a,.sheet')) { e.preventDefault(); sc.setAuto(!sc.auto); } });
if (coarse) bA.title = '';

// ---- 每一帧
const leadP = $<SVGPathElement>('#lead path'), leadC = $<SVGCircleElement>('#lead circle'), readB = $('#readout b'), readS = $('#readout span'), read = $('#readout'); const leads = sc.beats.filter((b) => b.el.dataset.lead); const t23 = $('#tag23'), t03 = $('#tag03'), tags = [...document.querySelectorAll<HTMLElement>('.shard-tag')], rad = [...document.querySelectorAll<HTMLElement>('#radial li')], navs = [...document.querySelectorAll<HTMLAnchorElement>('#wheel li a')], note = $('#wheel-note'), wheel = $('#wheel'), endSec = $('#end'), meta = $<HTMLMetaElement>('meta[name=theme-color]');
const introE = $('#intro'), introB = $('#intro b'), introS = $('#intro span'); const navS = navs.map((a) => sc.secs.findIndex((s) => '#' + s.id === a.getAttribute('href'))); const nY = $('#n-year'), nC = $('#n-count'); let tone = '', nowNav = -1, noteT = 0, last = performance.now(), overUI = false, frozen = false, ready = false, wasS = 0, prevHit = 0; const put = (e: HTMLElement, x: number, y: number, o: number) => { e.style.opacity = o.toFixed(2); if (o > 0.004) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
const toneAt = (S: number) => (S < 4.6 ? 'dark' : S < 4.985 ? 'light' : S < 11 ? (Math.floor(S) % 2 === 0 ? 'light' : 'dark') : S < 13.985 ? 'dark' : 'light');
addEventListener('pointerover', (e) => { overUI = isUI(e); });
function lay(S: number) {
  const s = st!, desk = W > 820; const tn = toneAt(S); if (tn !== tone) { tone = tn; root.dataset.tone = tn; meta.content = tn === 'dark' ? '#0b0a09' : '#cfc8ba'; }
  // 年份引线
  const lb = leads.find((b) => b.o > 0.02); s.clay.mark[2] *= 0.86;
  if (lb && S < 2) { const f = +lb.el.dataset.lead!, y = f * VASE_H, vis = s.clay.top > f - 0.012 ? lb.o : 0; s.clay.mark[0] = y; s.clay.mark[2] = vis * 0.8; if (desk) { const el = lb.el.querySelector<HTMLElement>('.yr, h2')!, r = el.getBoundingClientRect(), a = project(s, [-genR(f) * 1.0, y, 0], W, H); const x0 = r.left + Math.min(r.width, el.classList.contains('yr') ? 1e4 : r.width) * 0 + (el.classList.contains('yr') ? measureW(el) : measureW(el)) + 18, y0 = r.top + r.height * 0.52; leadP.setAttribute('d', `M${x0} ${y0}H${Math.max(x0 + 10, a[0] - 70)}L${a[0]} ${a[1]}`); leadC.setAttribute('cx', String(a[0])); leadC.setAttribute('cy', String(a[1])); leadP.style.opacity = leadC.style.opacity = String(vis); } } else leadP.style.opacity = leadC.style.opacity = '0';
  // 读数
  let ro = 0; if (S > 1.05 && S < 1.99) { const d = Math.min(HAND_DAYS - 1, Math.max(0, Math.floor(s.clay.top * TOTAL_DAYS))); readB.textContent = cum[d + 1].toLocaleString('en-US') + (s.clay.top > 0.9285 ? '' : ''); const dd = dayDate(Math.min(TOTAL_DAYS - 1, Math.floor(s.clay.top * (TOTAL_DAYS - 1)))); readS.textContent = `次提交　${dd.getUTCFullYear()}.${String(dd.getUTCMonth() + 1).padStart(2, '0')}.${String(dd.getUTCDate()).padStart(2, '0')}`; ro = sstep(1.05, 1.1, S) * (1 - sstep(1.94, 1.99, S)); }
  else if (S > 3.02 && S < 3.97) { const h = Math.floor(hourAt(S) + 0.02) % 24; readB.textContent = String(h).padStart(2, '0') + ':00'; readS.textContent = `这个钟头 ${HOURS[h]} 单`; ro = sstep(3.3, 3.36, S) * (1 - sstep(3.93, 3.97, S)); } read.style.opacity = ro.toFixed(2);
  // 火口标签
  const fo = sstep(3.555, 3.6, S) * (1 - sstep(3.75, 3.79, S)); for (const [e, h] of [[t23, 23], [t03, 3]] as const) { const a = (((h - 5 + 24) % 24) / 24) * Math.PI * 2, p = project(s, [Math.cos(a) * 2.35, 0.35 + (HOURS[h] / 224) * 2.75, Math.sin(a) * 2.35], W, H); put(e, p[0] - (h === 23 ? e.offsetWidth + 8 : -8), p[1] - 40, fo); }
  // 过期的三片
  const so = sstep(12.28, 12.42, S) * (1 - sstep(12.86, 12.95, S)); if (so <= 0) tags.forEach((e) => { if (e.style.opacity !== '0') { e.style.opacity = '0'; e.classList.remove('live'); } });
  else {
    const box = tags.map((_, i) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const q of s.sh.extent(s.sh.expired[i] ?? 1)) { const p = project(s, q, W, H); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } return b; });
    const col = Math.max(...box.map((b) => b[2])) + 16; tags.forEach((e, i) => { const b = box[i], w = e.offsetWidth, left = desk && b[2] + 22 + w > W - 70; e.classList.toggle('left', left); put(e, desk ? (left ? b[0] - 22 - w : b[2] + 22) : Math.min(col, W - w - 24), (b[1] + b[3]) / 2 - e.offsetHeight / 2, so); e.classList.toggle('live', so > 0.6); });
  }
  // 八方向轮盘
  const all = s.omni.all; const c = all > 0.02 ? project(s, [0, 1.0, 0], W, H) : null; let face = -1; if (c && all > 0.6 && ptr.on && Math.hypot(ptr.x - c[0], ptr.y - c[1]) < Math.min(W, H) * 0.46 && Math.hypot(ptr.x - c[0], ptr.y - c[1]) > 26) face = ((Math.round((Math.atan2(ptr.y - c[1], ptr.x - c[0]) + Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8; if (face !== lastFace) { if (face >= 0) hit('tick', 0.7, face / 8); lastFace = face; }
  rad.forEach((e, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr = desk ? 1.36 : 1.24, p = c ? project(s, [Math.cos(a) * rr, 0.9, Math.sin(a) * rr], W, H) : [0, 0]; put(e, clamp(p[0] - e.offsetWidth * (0.5 - Math.cos(a) * 0.5), 10, W - e.offsetWidth - (desk ? 8 : 24)), p[1] - e.offsetHeight * (0.5 - Math.sin(a) * 0.35), all * (all > 0.5 ? 1 : 0.6)); e.classList.toggle('on', i === face); });
  if (face >= 0) { const a = -Math.PI / 2 + (face * Math.PI) / 4 + s.ware.spin; s.omni.face = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; } s.omni.k += ((face >= 0 ? 1 : 0) - s.omni.k) * 0.18;
  if (S > 9 && S < 10) { nY.textContent = S > 9.4 ? '2024' : '1976'; const n = Math.round(s.nights.n); if (nC.textContent !== String(n)) { nC.textContent = String(n); if (n > 0 && n % 2 === 0) hit('drop', 0.5, n / 76); } }
  // 右侧那条线
  let cur = -1; for (let i = 0; i < navS.length; i++) if (S >= navS[i] - 0.02) cur = i; if (cur !== nowNav) { navs[nowNav]?.classList.remove('now'); navs[cur]?.classList.add('now'); nowNav = cur; } const wo = 1 - sstep(15.0, 15.06, S); wheel.style.setProperty('opacity', ready ? wo.toFixed(2) : '0'); wheel.style.transform = S > 14.98 ? `translateX(${(-sstep(14.98, 15.06, S) * W * 0.22).toFixed(0)}px)` : ''; wheel.inert = wo < 0.1;
  endSec.style.setProperty('--fo', sstep(17.40, 17.62, S).toFixed(2));
}
/** 开演前把每一幕先在后台画一遍，显卡管线就都热了，进窑那一下不会顿。 */
const WARM = [0.1, 2.7, 3.1, 3.7, 4.6, 5.02, 6.02, 7.02, 8.7, 9.6, 10.6, 11.6, 12.4, 13.6, 14.5, 15.25, 15.52, 16.5]; let warm = 0; let lastFace = -1; const wCache = new WeakMap<HTMLElement, number>(); function measureW(el: HTMLElement) { let w = wCache.get(el); if (w === undefined) { const r = document.createRange(); r.selectNodeContents(el); w = Math.max(...[...r.getClientRects()].map((q) => q.width), 0); wCache.set(el, w); } return w; } addEventListener('resize', () => navs.length && leads.forEach((b) => { const e = b.el.querySelector<HTMLElement>('.yr, h2')!; wCache.delete(e); }));
function hover(S: number) {
  const s = st!; let cur = ''; if (!ptr.on || overUI || (ptr.touch && !ptr.down)) { hideTip(); document.body.style.cursor = ''; return; }
  const clay = S < 2.05 && s.clay.on && s.intro.t > INTRO, vase = S > 4.55 && S < 4.87;
  if (clay || vase) { const h = hitLathe(s, clay ? 0 : 1, ptr.nx, ptr.ny, clay ? s.clay.spin : s.vase.spin); const d = h && dayAt(h.u, h.p[1]); if (h && d) { showTip(`${ymd(dayDate(d.d))}　${d.n ? `提交 <b>${d.n}</b> 次` : '这天没提交'}`, ptr.x, ptr.y); (clay ? s.clay.mark : s.vase.mark).splice(0, 3, h.p[1], 0.006, 0.7); cur = clay ? 'grab' : 'pointer'; } else { hideTip(); if (h && h.p[1] > (HAND_DAYS / TOTAL_DAYS) * VASE_H) { showTip('口沿：代理接手之后，按每月单数画', ptr.x, ptr.y); } } } else hideTip();
  if (!vase) s.vase.mark[2] *= 0.85; if (S > 5.12 && S < 5.9 && rd.state === 1) for (let i = 0; i < 17; i++) if (near(starPos(i), 30)) cur = 'pointer'; if (S > 14.08 && S < 17.9) CUPS.forEach((c, i) => { if (near([c.pos[0], 0.28, c.pos[1]], 80)) cur = 'pointer'; }); if (S > 16 && S < 16.95) { const r = ray(s, ptr.nx, ptr.ny), p = s.you2d(r.o, r.d); if (p && Math.hypot(p[0] - 0.5, p[1] - 0.5) < 0.44) cur = 'crosshair'; } document.body.style.cursor = cur;
}
function gov(ms: number) { if (ms > 250) return; frames.push(ms); if (frames.length < 50) return; const late = frames.filter((x) => x > 21).length; frames.length = 0; if (cool > 0) { cool--; return; } if (late > 8 && scale > maxScale * 0.45) { scale = Math.max(maxScale * 0.45, scale * (late > 25 ? 0.80 : 0.9)); cool = 1; apply(); } } const frames: number[] = []; let cool = 2;
// 事件：越过某个进度时响一下
const cues: [number, () => void][] = [...HIT_S.map((s, i) => [s, () => hit(i === 3 ? 'shatter' : 'strike', 1, i)] as [number, () => void]), ...CUPS.map((_, i) => [cupS(i), () => { hit('cup', 0.75, i); if (st) st.tea.ripple[i] = 0.8; }] as [number, () => void]), ...[0, 1, 2, 3].map((i) => [13.36 + i * 0.14, () => hit('gold', 0.8, i)] as [number, () => void]), [2.9, () => hit('brick', 1)], [4.10, () => hit('door', 1)], [15.47, () => hit('glaze', 1)], ...[1, 2, 3, 4, 5].map((i) => [4.5 + i * 0.075, () => hit('crackle', 1, i / 5)] as [number, () => void])];
function loop(now: number) {
  requestAnimationFrame(loop); const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; sc.tick(dt); const S = sc.S; if (!paused && document.visibilityState === 'visible') { if (sc.idle < 25) you.add(S, dt); you.draw(S, dt, wheel.clientHeight, wheel.clientWidth); }
  if (!st) { root.classList.add('lit'); return; } if (paused) return; const s = st;
  if (!ready) { if (s.E.poll() < 1) return; if (warm < WARM.length) { const t1 = performance.now(); while (warm < WARM.length && performance.now() - t1 < 24) { s.W.dt = 0; direct(s, WARM[warm++], W / H); s.E.render(s.W, s, cv.width, cv.height, true); } return; } s.clay.spin = 0; ready = true; root.classList.add('ready'); if (reduce || S > 0.3) s.intro.t = 99; }
  s.intro.t += dt * (sc.y > sc.vh * 0.04 && s.intro.t < INTRO ? 3.2 : 1); if (s.intro.t > 2.85 && !root.classList.contains('lit')) { root.classList.add('lit'); setTimeout(() => { if (!sound?.on) bS.classList.add('call'); }, 3800); }
  s.W.time += dt; s.W.dt = dt; s.W.vel = sc.vel; s.W.aud += ((sound?.level() ?? 0) - s.W.aud) * 0.22; s.W.fly = reduce ? sc.fly * 0.3 : sc.fly; if (!frozen && S > 14.93) { frozen = true; s.setYou(you.shape()); s.you.mat = YOU_GLAZE[gl0.key]; } if (frozen && S < 14.6) frozen = false; if (S > 15.45 && wasS <= 15.45) $('#stay').textContent = you.minutes; if (S > 17 && wasS <= 17) $('#stay2').textContent = you.minutes; if (S > 13.5) void loadGuests();
  if (s.intro.t < 3) { const d = clamp((s.intro.t - 0.05) / 1.6), e = d < 0.5 ? 4 * d * d * d : 1 - (-2 * d + 2) ** 3 / 2, k = Math.min(HAND_DAYS - 1, Math.floor(e * (TOTAL_DAYS - 1))), dd = dayDate(Math.max(4, k)); introB.textContent = cum[k + 1].toLocaleString('en-US'); introS.textContent = `次提交　${dd.getUTCFullYear()}.${String(dd.getUTCMonth() + 1).padStart(2, '0')}.${String(dd.getUTCDate()).padStart(2, '0')}`; introE.style.opacity = (sstep(0.05, 0.4, s.intro.t) * (1 - sstep(1.75, 2.25, s.intro.t))).toFixed(2); } else if (introE.style.opacity !== '0') introE.style.opacity = '0';
  if (S !== wasS) for (const [c, f] of cues) if (wasS < c && S >= c && S - wasS < 0.5) f(); wasS = S;
  press(dt, S); radar(dt, S); biluo(dt, S); ringT += dt; s.vase.ring[1] = ringT * 2.2; s.vase.ring[2] = Math.exp(-ringT * 2.4) * (ringT < 3 ? 1 : 0); feed *= Math.exp(-dt * 0.8);
  if (noteT < 9 && S > 0.9 && S < 3) { noteT += dt; note.classList.toggle('on', noteT > 0.6 && noteT < 7.5); } else if (noteT > 0 && noteT < 9 && S >= 3) { note.classList.remove('on'); }
  direct(s, S, W / H); s.W.expo *= 1 + feed * 0.10; if (sc.cut > 0.002) s.W.fade = [0.043, 0.039, 0.035, sc.cut]; else s.W.fade = [0, 0, 0, 0]; lay(S); hover(S); s.E.render(s.W, s, cv.width, cv.height); sound?.update(S, dt, { vel: sc.vel, fly: sc.fly, hour: hourAt(S), intro: s.intro.t }); gov(raw);
}
drawSign(); requestAnimationFrame(loop);
if (import.meta.env.DEV) { const t9 = setInterval(() => { if (ready) { clearInterval(t9); (window as any).__tready = performance.now(); } }, 4); const q = new URLSearchParams(location.search); Object.assign(window, { __st: st, __sc: sc, __you: you }); const s0 = q.get('s'); if (s0) { const go = () => { sc.measure(); scrollTo(0, sc.yOf(+s0)); sc.S = sc.target = sc.sOf(scrollY); if (st) st.intro.t = +(q.get('i') ?? 99); }; setTimeout(go, 350); setTimeout(() => ((window as any).__ready = true), 1500 + +(q.get('w') ?? 0)); } else setTimeout(() => ((window as any).__ready = true), +(q.get('w') ?? 6000)); }

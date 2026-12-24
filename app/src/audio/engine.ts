// 编曲。没有音轨，只有一张随全片进度 S 展开的谱：和声、配器、力度都在滚动里现场排。
import type { Sound } from './index';
import { mtof, type Buf } from './dsp';
import { K, clamp, sstep, mix } from '../gl/math';
import { HOURS } from '../data/data';

const BPM = 72, BEAT = 60 / BPM, SIX = BEAT / 4;
/** 主旋律：七年的提交数由小到大排成 D E F G A C F，再按年份顺序弹出来。 */
const THEME = [62, 67, 77, 72, 69, 65, 64], THEME_MAJ = [62, 67, 78, 73, 69, 66, 64, 62];
const YEAR_S = [1.015, 1.125, 1.255, 1.405, 1.55, 1.69, 1.80];
type Ch = number[];
const OPEN: Ch[] = [[38, 45, 53, 60, 64], [34, 46, 53, 57, 62], [33, 45, 53, 60, 67], [33, 45, 52, 57, 62]];
const FIRE: Ch[] = [[38, 50, 53, 57, 62], [38, 50, 53, 57, 62], [34, 46, 53, 58, 62], [33, 45, 55, 57, 61]];
const DAWN: Ch[] = [[38, 50, 57, 64, 66], [31, 43, 59, 61, 66], [30, 42, 57, 62, 69], [33, 45, 57, 62, 64]];
const WORK: Ch[][] = [
  [[34, 46, 57, 60, 62], [33, 45, 55, 60, 64]], [[31, 43, 59, 62, 64], [36, 43, 60, 64, 67]], [[38, 45, 54, 57, 62], [38, 45, 55, 58, 63]],
  [[29, 41, 57, 64, 71], [28, 40, 55, 60, 67]], [[33, 45, 55, 60, 62], [29, 41, 57, 60, 64]], [[36, 48, 55, 62, 64], [35, 47, 55, 59, 62]]];
const DARK: Ch[] = [[26, 38, 44, 50]], COLD: Ch[] = [[33, 45, 52, 57]];
const GOLD: Ch[] = [[34, 46, 53, 58, 62], [36, 48, 55, 60, 64], [38, 50, 57, 62, 65], [33, 45, 57, 60, 65], [31, 43, 58, 62, 65], [33, 45, 57, 62, 64]];
const HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74], GONG5 = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], YU5 = [62, 65, 67, 69, 72, 74, 77, 79, 81];
const chordsAt = (S: number): Ch[] => (S < 3 ? OPEN : S < 4.08 ? FIRE : S < 5 - 0.06 ? DAWN : S < 10.98 ? WORK[clamp(Math.floor(S + 0.06) - 5, 0, 5)] : S < 11.98 ? DARK : S < 13.0 ? COLD : S < 13.98 ? GOLD : DAWN);
interface PlayOpt { g?: number; pan?: number; send?: number; at?: number; hold?: number; rel?: number; lp?: number; loop?: boolean; bus?: string; off?: number }
export class Score {
  bank = new Map<string, AudioBuffer>(); buses: Record<string, GainNode> = {}; master: GainNode; pre: GainNode; muff: BiquadFilterNode; rev: ConvolverNode; revIn: GainNode; dly: DelayNode; duckG: GainNode; comp: DynamicsCompressorNode; an: AnalyserNode;
  private next = 0; private n = 0; private lastCh = -1; private wasS = -1; private loops: Record<string, { g: GainNode; f: BiquadFilterNode }> = {}; private rs = 1; private melo = -1; private lastHour = -1; private padV: { g: GainNode; s: AudioBufferSourceNode }[] = []; private mute = 0; private pingT = 0; private crk = 0; private drops = 0;
  constructor(public ctx: BaseAudioContext) {
    const c = ctx; const G = (v: number) => { const g = c.createGain(); g.gain.value = v; return g; };
    this.master = G(0); this.comp = c.createDynamicsCompressor(); Object.assign(this.comp.threshold, { value: -15 }); this.comp.ratio.value = 2.6; this.comp.knee.value = 18; this.comp.attack.value = 0.012; this.comp.release.value = 0.26;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3.5; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.002; lim.release.value = 0.09; this.an = c.createAnalyser(); this.an.fftSize = 256;
    this.pre = G(0.66); const sub = c.createBiquadFilter(); sub.type = 'highpass'; sub.frequency.value = 34; const shelf = c.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 170; shelf.gain.value = -5.5; const airy = c.createBiquadFilter(); airy.type = 'highshelf'; airy.frequency.value = 3600; airy.gain.value = 2.5; this.muff = c.createBiquadFilter(); this.muff.type = 'lowpass'; this.muff.frequency.value = 19000; this.muff.Q.value = 0.5; this.duckG = G(1);
    this.pre.connect(sub).connect(shelf).connect(airy).connect(this.muff).connect(this.duckG).connect(this.comp).connect(lim).connect(this.master).connect(this.an).connect(c.destination);
    this.rev = c.createConvolver(); this.rev.normalize = false; this.revIn = G(1); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 170; const rg = G(0.62); this.revIn.connect(hp).connect(this.rev).connect(rg).connect(this.pre);
    this.dly = c.createDelay(2); this.dly.delayTime.value = BEAT * 0.75; const fb = G(0.36), dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600; this.dly.connect(dl).connect(fb).connect(this.dly); const dg = G(0.5); dl.connect(dg).connect(this.pre); dg.connect(this.revIn);
    for (const k of ['pad', 'choir', 'keys', 'bowl', 'perc', 'synth', 'amb', 'fx']) { this.buses[k] = G(k === 'fx' ? 1 : 0); this.buses[k].connect(this.pre); }
  }
  add(k: string, b: Buf) { const a = this.ctx.createBuffer(b.length, b[0].length, this.ctx.sampleRate); b.forEach((c, i) => a.copyToChannel(c as Float32Array<ArrayBuffer>, i)); if (k === 'ir') this.rev.buffer = a; else this.bank.set(k, a); }
  private r() { this.rs = (this.rs * 16807) % 2147483647; return this.rs / 2147483647; }
  play(k: string, t: number, rate: number, o: PlayOpt = {}) {
    const b = this.bank.get(k); if (!b) return null; const c = this.ctx, s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = c.createGain(), v = o.g ?? 1, at = o.at ?? 0.003; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); let x: AudioNode = s;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.4; x.connect(f); x = f; } x.connect(g); let out: AudioNode = g; if (o.pan) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); out = p; }
    const bus = this.buses[o.bus ?? 'fx']; out.connect(bus); if (o.send) { const sg = c.createGain(); sg.gain.value = o.send; out.connect(sg); sg.connect(this.sendOf(o.bus ?? 'fx')); }
    s.loop = !!o.loop; if (o.loop) s.start(t, this.r() * b.duration * 0.9); else s.start(t, o.off ?? 0); if (o.hold !== undefined) { g.gain.setValueAtTime(v, t + at + o.hold); g.gain.setTargetAtTime(0, t + at + o.hold, (o.rel ?? 0.5) / 3); s.stop(t + at + o.hold + (o.rel ?? 0.5) * 2.2); } return { s, g };
  }
  /** 每条总线各有一路混响发送，跟着总线推子一起动。 */
  private sends: Record<string, GainNode> = {}; private sendOf(b: string) { let g = this.sends[b]; if (!g) { g = this.ctx.createGain(); g.gain.value = b === 'fx' ? 1 : this.buses[b].gain.value; g.connect(this.revIn); this.sends[b] = g; } return g; }
  private near(p: string, set: number[], m: number): [string, number] { let b = set[0]; for (const x of set) if (Math.abs(x - m) < Math.abs(b - m)) b = x; return [p + b, 2 ** ((m - b) / 12)]; }
  key(m: number, t: number, g = 0.5, o: PlayOpt = {}) { const [k, r] = this.near('piano', [38, 45, 52, 57, 62, 67, 72, 77], m); return this.play(k, t, r, { g, bus: 'keys', send: 0.5, pan: (m - 62) / 60, ...o }); }
  bowl(m: number, t: number, g = 0.4, o: PlayOpt = {}) { const [k, r] = this.near('bowl', [62, 69, 76, 83], m); return this.play(k, t, r, { g, bus: 'bowl', send: 0.85, pan: this.r() * 1.0 - 0.5, ...o }); }
  qin(m: number, t: number, g = 0.5, o: PlayOpt = {}) { const [k, r] = this.near('qin', [43, 50, 57, 64], m); return this.play(k, t, r, { g, bus: 'keys', send: 0.6, ...o }); }
  oud(m: number, t: number, g = 0.5, o: PlayOpt = {}) { const [k, r] = this.near('oud', [50, 57, 64], m); return this.play(k, t, r, { g, bus: 'keys', send: 0.28, pan: 0.18, ...o }); }
  /** 夜班的机器声：锯齿波过一只会眨眼的滤波器。 */
  saw(m: number, t: number, g: number, d: number, fc: number, pan = 0, type: OscillatorType = 'sawtooth') { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); o.type = type; o2.type = type; o.frequency.value = mtof(m); o2.frequency.value = mtof(m) * 1.006; f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(fc * 2.6, t); f.frequency.exponentialRampToValueAtTime(Math.max(90, fc * 0.45), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0008, t + d); p.pan.value = pan; o.connect(f); o2.connect(f); f.connect(a).connect(p).connect(this.buses.synth); const s = c.createGain(); s.gain.value = 0.35; p.connect(s); s.connect(this.dly); o.start(t); o2.start(t); o.stop(t + d + 0.02); o2.stop(t + d + 0.02); }
  private pads(ch: Ch, t: number, S: number) {
    for (const v of this.padV) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.75); v.s.stop(t + 4.5); } this.padV = []; const br = S > 3.3 && S < 3.9 ? 5200 : S > 13.2 && S < 14.2 ? 5600 : S > 4.4 && S < 5 ? 5200 : 2100;
    ch.forEach((m, i) => { const [k, r] = this.near('str', [34, 41, 48, 55, 62, 69], m); const v = this.play(k, t + i * 0.03, r, { g: 0.30 / (1 + i * 0.12), at: 1.1, loop: true, bus: 'pad', send: 0.55, pan: (i / (ch.length - 1 || 1) - 0.5) * 0.9, lp: br }); if (v) this.padV.push(v); });
    ch.slice(2).forEach((m, i) => { const mm = m < 57 ? m + 12 : m, [k, r] = this.near('choir', [57, 64, 71], mm); const v = this.play(k, t + 0.1, r, { g: 0.26, at: 1.5, loop: true, bus: 'choir', send: 0.9, pan: i * 0.6 - 0.6, lp: 3400 }); if (v) this.padV.push(v); });
  }
  private step(n: number, t: number, S: number, vel: number) {
    const s = n % 16, bar = Math.floor(n / 16), cs = chordsAt(S), id = cs === OPEN ? 0 : cs === FIRE ? 100 : cs === DAWN ? 200 : cs === GOLD ? 300 : cs === DARK ? 400 : cs === COLD ? 500 : 600 + Math.floor(S + 0.06) * 10, ci = bar % cs.length, ch = cs[ci], r = () => this.r();
    if (id + ci !== this.lastCh && (s === 0 || Math.floor(this.lastCh / 10) !== Math.floor((id + ci) / 10)) && s % 4 === 0) { this.lastCh = id + ci; if (this.mute <= 0) this.pads(ch, t, S); }
    if (this.mute > 0) return; const up = ch.slice(2);
    if (S < 2.4) { // 拉坯
      if (s === 0 || s === 10) this.qin(ch[0] + 12, t, 0.34 * (s ? 0.6 : 1)); if (s === 4 && r() < 0.5) this.qin(ch[1] + 12, t, 0.22); if (S > 1.05 && s === 0) this.play('taiko', t, 0.92, { g: 0.20, bus: 'perc', send: 0.35 }); if (S > 1.3 && s === 8) this.play('taiko', t, 1.05, { g: 0.13, bus: 'perc', send: 0.35 });
      if (s % 4 === 2 && r() < 0.24 + vel * 0.4) this.bowl(YU5[Math.floor(r() * YU5.length)] + 12, t + r() * 0.05, 0.10 + r() * 0.08); if (S > 1.12 && s % 8 === 4 && r() < 0.6) this.key(up[Math.floor(r() * up.length)] + 12, t, 0.13);
    } else if (S < 3.02) { if (s === 0 || s === 3) this.play('taiko', t, 0.66, { g: s ? 0.20 : 0.34, bus: 'perc', send: 0.4 }); }
    else if (S < 4.02) { // 看火：机器接手
      const h = K(S, [[3.0, 23], [3.2, 23, 'lin'], [3.32, 24, 'lin'], [3.42, 25, 'lin'], [3.52, 26, 'lin'], [3.6, 27], [3.74, 27], [3.82, 28, 'lin'], [3.9, 29, 'lin'], [3.98, 30]]), hi = Math.floor(h + 0.02) % 24, d = HOURS[hi] / 224, peak = sstep(3.5, 3.62, S) * (1 - sstep(3.76, 3.84, S)); if (hi !== this.lastHour) { this.lastHour = hi; this.play('wood', t, 0.92, { g: 0.55, bus: 'perc', send: 0.8, pan: -0.3 }); this.play('wood', t + SIX * 1.5, 1.09, { g: 0.42, bus: 'perc', send: 0.8, pan: -0.22 }); this.play('gong', t, 0.75, { g: 0.24, bus: 'perc', send: 0.4 }); }
      const pat = [0, 11, 6, 13, 3, 9, 14, 5, 1, 10, 7, 12, 2, 8, 15, 4]; if (pat[s] < 2 + d * 15) { const pool = [...up, ...up.map((x) => x + 12)], m = pool[(n * 5 + (bar % 3)) % pool.length]; this.saw(m + (peak > 0.5 && s % 3 === 0 ? 12 : 0), t, 0.085 * (s % 4 === 0 ? 1.3 : 0.85), 0.19, 900 + 2600 * d + 1500 * peak, ((s * 7) % 16) / 10 - 0.75, 'sawtooth'); }
      if (s % 2 === 0 && (d > 0.5 || s % 8 === 0)) this.saw(ch[0] - (ch[0] > 36 ? 12 : 0) + (s === 14 ? 12 : 0), t, 0.19 * (s % 8 === 0 ? 1.2 : 0.8) * (0.5 + d * 0.6), 0.26, 260 + 300 * peak, 0, 'square');
      if (d > 0.5) { if (s === 0 || s === 6 || s === 10) this.play('taiko', t, s ? 1.02 : 0.86, { g: (s ? 0.34 : 0.54) * (0.55 + 0.45 * peak), bus: 'perc', send: 0.3 }); if (peak > 0.5 && (s === 3 || s === 13 || s === 15)) this.play('taiko', t, 1.32, { g: 0.24, bus: 'perc', send: 0.3, pan: s === 3 ? -0.5 : 0.5 }); if (peak > 0.3 && s % 4 === 2) this.play('crackles', t, 1.6, { g: 0.16, hold: 0.03, rel: 0.05, off: 0.3 + s * 0.31, bus: 'perc' }); }
      if (peak > 0.4 && s % 8 === 0) { const i = (n / 8) % 8; if (i < 7) for (const [o, g] of [[-12, 0.34], [0, 0.30]]) { const [k, q] = this.near('str', [34, 41, 48, 55, 62, 69], THEME[i] + o); this.play(k, t, q, { g, at: 0.07, hold: i === 6 ? BEAT * 3 : BEAT * 1.7, rel: 0.7, loop: true, bus: 'pad', send: 0.5, lp: 6500 }); } }
    } else if (S < 4.44) { if (s % 8 === 0 && r() < 0.8) this.bowl(GONG5[4 + Math.floor(r() * 6)], t + r() * 0.1, 0.16); }
    else if (S < 4.94) this.dawn(n, t, 1, r);
    else if (S < 10.98) { // 六件，一件一副嗓子
      const w = clamp(Math.floor(S + 0.06) - 5, 0, 5);
      if (w === 0) { if (s % 8 === 0) this.saw(ch[0], t, 0.13, 0.9, 170, 0, 'triangle'); if (s % 4 === 2 && r() < 0.6) this.saw(up[Math.floor(r() * 3)] + 24, t, 0.022, 0.5, 2600, r() * 1.6 - 0.8, 'triangle'); if (s === 0) this.key(ch[0] + 12, t, 0.20); if (s === 6) this.key(up[1] + 12, t, 0.15); }
      if (w === 1) { const g5 = [55, 57, 59, 62, 64, 67, 69, 71]; if (s % 4 === 0 ? r() < 0.75 : s % 2 === 0 && r() < 0.34) this.qin(g5[Math.floor(r() * 5) + (s === 0 ? 0 : 2)], t + r() * 0.02, 0.30 + r() * 0.16, { pan: r() * 0.5 - 0.25 }); if (s === 0) this.qin(ch[0] + 12, t, 0.36); }
      if (w === 2) { const dum = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], tek = [0, 0, 1, 0, 0.5, 0, 0, 0.4, 0, 0, 0, 0.4, 1, 0, 0.5, 0], riff = [0, -1, 1, 2, -1, 1, 0, -1, 4, -1, 3, 2, 3, 2, 1, -1], rf2 = [4, -1, 5, 4, -1, 3, 2, -1, 3, -1, 2, 1, 2, 1, 0, -1]; if (dum[s]) this.play('taiko', t, 1.55, { g: 0.42 * dum[s], bus: 'perc', send: 0.16, hold: 0.16, rel: 0.1 }); if (tek[s]) this.play('wood', t, 0.72 + (s % 3) * 0.05, { g: 0.17 * tek[s], bus: 'perc', send: 0.2, pan: 0.3 }); const d = (bar % 2 ? rf2 : riff)[s]; if (d >= 0 && bar % 4 !== 3) this.oud(HIJAZ[d], t + (s % 2) * 0.012, 0.33 + (s % 4 === 0 ? 0.1 : 0)); if (s === 0) this.oud(50, t, 0.36); }
      if (w === 3) { const seq = [0, 2, 1, 3, 2, 4, 3, 1], al = [...ch.slice(1), ch[2] + 12]; if (s % 2 === 0) this.key(al[seq[s / 2] % al.length] + 12, t + r() * 0.012, 0.17 + (s === 0 ? 0.09 : 0) + r() * 0.03); if (s === 0) this.key(ch[0] + 12, t, 0.24); if (s === 8 && r() < 0.7) this.bowl(up[2] + 12, t, 0.10); }
      if (w === 4) { if (s === 0) this.key(ch[0] + 12, t, 0.22); if (s === 6 || s === 11) this.key(up[(bar + s) % 3], t, 0.13); }
      if (w === 5) { const p8 = [0, 4, 7, 12, 11, 7, 4, 2]; if (s % 2 === 0) this.play('wood', t, 2 ** ((p8[s / 2] - 9) / 12) * 0.75, { g: 0.12, bus: 'perc', send: 0.4, pan: s / 10 - 0.75 }); if (s % 4 === 0) this.bowl(72 + p8[(s / 4) * 2 + (bar % 2)], t, 0.11, { hold: 0.12, rel: 0.4 }); if (s === 0) this.key(ch[0] + 12, t, 0.24); if (s === 10) this.key(up[1], t, 0.16); }
    } else if (S < 11.75) { if (s === 0 || s === 2) this.play('taiko', t, 0.60, { g: (s ? 0.18 : 0.30) * (0.6 + sstep(11, 11.7, S)), bus: 'perc', send: 0.5 }); }
    else if (S < 13.02) { if (S > 12.2 && s === 0) this.key([57, 53, 52, 50][bar % 4], t, 0.26, { send: 1 }); if (S > 12.3 && s === 8 && bar % 2) this.bowl([76, 74][(bar >> 1) % 2], t, 0.07, { send: 1.2 }); }
    else if (S < 13.98) { // 金缮：一级一级往上走
      const u = sstep(13.05, 13.95, S), al = [...ch.slice(1), ...ch.slice(2).map((x) => x + 12), ch[2] + 24]; if (s % 2 === 0) this.bowl(al[(s / 2) % al.length] + (u > 0.6 ? 12 : 0), t, 0.08 + 0.12 * u, { hold: 0.5, rel: 1.2 }); if (s === 0) { this.key(ch[0] + 12, t, 0.28 + 0.2 * u); this.key(ch[0], t, 0.20 + 0.2 * u); } if (s % 4 === 0 && s) this.key(up[(s / 4) % 3] + 12, t, 0.13 + 0.12 * u); if (u > 0.35 && (s === 0 || s === 6 || s === 12)) this.play('taiko', t, 0.88, { g: 0.24 + 0.34 * u, bus: 'perc', send: 0.4 }); if (u > 0.82) this.play('taiko', t, 1.05 + s * 0.012, { g: 0.12 + 0.20 * (s / 16), bus: 'perc', send: 0.4 });
    } else this.dawn(n, t, S < 14.16 ? 1 : S > 17.1 ? 0.75 : 0.34, r);
    if (S > 5.02 && S < 5.94) { this.pingT -= SIX; if (this.pingT <= 0) { this.pingT = (Math.PI * 2) / 1.15; const v = this.bowl(86, t, 0.16, { pan: 0.4, send: 1.4 }); if (v) { const x = this.ctx.createGain(); x.gain.value = 0.8; v.g.connect(x); x.connect(this.dly); } } }
  }
  /** 天亮了：主题转大调。 */
  private dawn(n: number, t: number, f: number, r: () => number) {
    const s = n % 16, bar = Math.floor(n / 16), ch = DAWN[bar % 4], up = ch.slice(2); const seq = [1, 2, 3, 4, 3, 2, 4, 3]; if (s % 2 === 0) this.key(ch[seq[s / 2]] + (s > 7 ? 12 : 0), t + r() * 0.012, (0.10 + 0.06 * f) * (s % 8 === 0 ? 1.3 : 1)); if (s === 0) { this.key(ch[0] + 12, t, 0.18 + 0.2 * f); if (f > 0.6) this.key(ch[0], t, 0.26 * f); }
    if (s % 8 === 0) { const i = (n / 8) % 8; const m = THEME_MAJ[i]; this.key(m, t, 0.30 + 0.16 * f, { send: 0.7 }); this.bowl(m + 12, t, 0.10 + 0.08 * f); if (f > 0.6) { const [k, q] = this.near('str', [34, 41, 48, 55, 62, 69], m); this.play(k, t, q, { g: 0.26 * f, at: 0.16, hold: BEAT * 1.6, rel: 0.9, loop: true, bus: 'pad', send: 0.6, lp: 5200 }); } }
    if (f > 0.6 && s === 0) this.play('taiko', t, 0.80, { g: 0.40 * f, bus: 'perc', send: 0.5 }); if (f > 0.6 && s === 0 && bar % 4 === 0) this.play('gong', t, 1.5, { g: 0.16 * f, bus: 'perc', send: 0.6 });
  }
  private loop(k: string, buf: string, type: BiquadFilterType, f: number, q = 0.5) { if (this.loops[k] || !this.bank.has(buf)) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.bank.get(buf)!; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.buses.amb); if (k !== 'wheel' && k !== 'slip') { const sg = c.createGain(); sg.gain.value = 0.25; g.connect(sg); sg.connect(this.revIn); } s.start(); this.loops[k] = { g, f: fl }; }
  /** 每帧推进：排未来一小段的音，同时推各条总线的推子。 */
  pump(now: number, S: number, dt: number, o: { vel: number; fly: number; intro: number }, ahead = 0.2) {
    // 天亮、三点、晨光：跨过去的那一刻强行落在强拍上，光和和弦一起到
    if (this.wasS >= 0) for (const c of [3.575, 4.46, 13.985]) if (this.wasS < c && S >= c && S - this.wasS < 0.4) { this.n = 0; this.next = now + 0.03; this.lastCh = -1; if (c > 4) { this.play('taiko', now + 0.03, 0.80, { g: 0.62, send: 0.7 }); this.play('gong', now + 0.03, 1.5, { g: 0.26, send: 0.7 }); [74, 81, 86, 90].forEach((m, i) => this.bowl(m, now + 0.05 + i * 0.05, 0.20, { bus: 'fx' })); } }
    if (this.next < now) { this.next = now + 0.06; } while (this.next < now + ahead) { this.step(this.n, this.next, S, o.vel); this.n++; this.next += SIX; }
    this.mute = Math.max(0, this.mute - dt); const b = (k: string, v: number, tc = 0.18) => { const q = this.mute > 0 && k !== 'fx' ? 0 : v; this.buses[k].gain.setTargetAtTime(q, now, this.mute > 0 ? 0.012 : tc); this.sends[k]?.gain.setTargetAtTime(q, now, this.mute > 0 ? 0.012 : tc); };
    b('pad', K(S, [[0, 0.34], [1.1, 0.5], [1.9, 0.62], [2.5, 0.55], [2.95, 0.7], [3.3, 0.55], [3.6, 0.85], [3.76, 0.85], [3.92, 0.35], [4.02, 0.0], [4.36, 0.0], [4.50, 0.62], [4.62, 0.95], [4.9, 0.7], [5.1, 0.30], [10.9, 0.34], [11.15, 0.5], [11.74, 0.95], [11.76, 0], [12.4, 0.10], [13.02, 0.24], [13.95, 1.0], [14.08, 0.95], [14.25, 0.36], [17.0, 0.40], [17.5, 0.72]])); b('choir', K(S, [[2.4, 0], [2.95, 0.34], [3.5, 0.2], [3.64, 0.55], [3.76, 0.5], [3.9, 0], [4.42, 0], [4.62, 0.75], [4.9, 0.4], [5.1, 0], [7.95, 0], [8.3, 0.22], [8.9, 0], [11.1, 0], [13.4, 0], [13.95, 0.8], [14.1, 0.7], [14.3, 0.08], [17.1, 0.1], [17.5, 0.5]]));
    b('keys', K(S, [[0, 0.8], [3, 0.5], [4.02, 0.1], [4.45, 0.9], [18, 0.9]])); b('bowl', K(S, [[0, 0.8], [2.9, 0.3], [4.0, 0.5], [4.1, 0.9], [18, 0.85]])); b('perc', K(S, [[0, 0.8], [3.98, 1.0], [4.02, 0], [4.4, 0.7], [18, 0.75]])); b('synth', K(S, [[2.95, 0], [3.1, 0.8], [3.6, 1], [3.8, 0.75], [3.96, 0.2], [4.02, 0], [4.95, 0], [5.05, 1], [5.95, 0.6], [6.05, 0]])); b('amb', 1, 0.1);
    this.muff.frequency.setTargetAtTime(K(S, [[2.62, 19000], [2.95, 480], [3.2, 620], [3.38, 19000]]), now, 0.09);
    this.loop('wheel', 'brown', 'lowpass', 190, 0.8); this.loop('slip', 'pink', 'bandpass', 950, 0.9); this.loop('fire', 'brown', 'lowpass', 640); this.loop('crk', 'crackles', 'bandpass', 2300, 0.45); this.loop('wind', 'brown', 'bandpass', 420, 0.8); this.loop('birds', 'birds', 'highpass', 1200);
    const L = (k: string, g: number, f?: number, tc = 0.15) => { const l = this.loops[k]; if (!l) return; l.g.gain.setTargetAtTime(this.mute > 0 ? 0 : g, now, this.mute > 0 ? 0.02 : tc); if (f) l.f.frequency.setTargetAtTime(f, now, tc); }; const clay = S < 2.35 ? 1 - sstep(2.05, 2.35, S) : 0, w = Math.min(1, Math.abs(o.fly) / 9), rub = this.rub; this.rub *= Math.exp(-dt * 7);
    L('wheel', clay * (0.030 + 0.085 * w), 150 + 210 * w); L('slip', clay * (0.010 + 0.040 * w + rub * 0.09), 760 + 900 * w + rub * 300, 0.06); const fi = K(S, [[2.6, 0], [2.95, 0.55], [3.2, 0.6], [3.36, 0.8], [3.62, 1], [3.76, 1], [3.92, 0.35], [4.0, 0.0]]); L('fire', fi * 0.20, 420 + 700 * fi); L('crk', fi * 0.30); L('wind', K(S, [[4.4, 0], [4.7, 0.14], [5, 0], [7.95, 0], [8.2, 0.34], [8.85, 0.3], [9, 0], [11.9, 0], [12.4, 0.26], [13.1, 0], [13.9, 0]]), 380 + 160 * Math.sin(now * 0.37)); L('birds', K(S, [[13.98, 0], [14.2, 0.11], [18, 0.13]]));
    if (this.wasS >= 0 && this.wasS !== S) YEAR_S.forEach((y, i) => { if (this.wasS < y && S >= y && S - this.wasS < 0.3) { const t = now + 0.03; this.key(THEME[i], t, 0.62, { send: 0.9 }); this.key(THEME[i] - 12, t, 0.34); this.bowl(THEME[i] + 12, t, 0.26); } }); if (this.wasS < 1.9 && S >= 1.9 && this.wasS > 1.4) for (let k = 0; k < 8; k++) this.saw([69, 76, 81, 88][k % 4], now + 0.05 + k * SIX, 0.05 + k * 0.008, 0.2, 1200 + k * 300, k / 5 - 0.7);
    if (S > 4.5 && S < 5.0) { this.crk -= dt; if (this.crk <= 0) { this.crk = 0.10 + this.r() * 0.75 * (1.25 - sstep(4.6, 4.95, S)); this.ting(now + 0.02, 0.05 + this.r() * 0.10); } } this.wasS = S;
  }
  rub = 0;
  ting(t: number, g: number) { const m = GONG5[Math.floor(this.r() * GONG5.length)] + 24; this.play('bowl83', t, 2 ** ((m - 83) / 12) * (1 + (this.r() - 0.5) * 0.01), { g, pan: this.r() * 1.7 - 0.85, send: 0.7, hold: 0.18 + this.r() * 0.3, rel: 0.5 }); }
  hit(k: string, v: number, p: number, now: number) {
    const t = now + 0.008; switch (k) {
      case 'rub': this.rub = Math.max(this.rub, v); break;
      case 'clay': this.play('thud', t, 1.5 + p * 0.5, { g: 0.32, lp: 900, send: 0.2 }); break;
      case 'bell': this.bowl(GONG5[Math.floor(clamp(p, 0, 0.999) * 9)], t, 0.55 * v, { bus: 'fx' }); break;
      case 'star': if (p) [74, 78, 81, 86].forEach((m, i) => this.bowl(m, t + i * 0.075, 0.34, { bus: 'fx' })); else this.bowl(61, t, 0.22, { bus: 'fx', hold: 0.1, rel: 0.3 }); break;
      case 'block': this.play('wood', t, 0.5 + p * 0.3, { g: 0.42, send: 0.4 }); this.qin([55, 57, 59, 62, 64, 67, 69][Math.round(p * 6)], t, 0.42, { bus: 'fx' }); break;
      case 'clear': [67, 71, 74, 79, 83].slice(0, 2 + p * 1.5).forEach((m, i) => this.bowl(m, t + i * 0.06, 0.36, { bus: 'fx' })); break;
      case 'tick': this.play('wood', t, 1.1 + p * 0.7, { g: 0.24, send: 0.35 }); break;
      case 'drop': this.bowl(YU5[Math.floor(p * 8.99)] + 12, t, 0.13, { bus: 'fx', hold: 0.15, rel: 0.7 }); break;
      case 'strike': this.play('taiko', t, 0.98 + p * 0.05, { g: 0.80, send: 0.6 }); this.play('thud', t, 1.05, { g: 0.42, send: 0.4 }); this.play('gong', t, 1.9 + p * 0.2, { g: 0.22, send: 0.6 }); for (let i = 0; i < 6; i++) this.ting(t + 0.03 + this.r() * 0.28, 0.12); break;
      case 'shatter': this.mute = 3.4; for (const x of this.padV) { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, 0.01); x.s.stop(t + 0.3); } this.padV = []; this.lastCh = -1; this.play('shatter', t, 1, { g: 1.0, send: 0.42 }); this.play('taiko', t, 0.86, { g: 0.85, send: 0.5 }); this.play('thud', t, 0.9, { g: 0.5 }); { const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.frequency.value = 3140; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.028, t + 0.5); a.gain.setTargetAtTime(0, t + 1.1, 1.1); o.connect(a).connect(this.buses.fx); o.start(t); o.stop(t + 6); } break;
      case 'cup': { const m = [62, 64, 66, 69, 71, 74][Math.round(p) % 6]; this.bowl(m + 12, t, 0.44 * v, { bus: 'fx' }); this.key(m, t, 0.28 * v, { bus: 'fx', send: 0.7 }); break; }
      case 'gold': [0, 1, 2, 3, 4, 5, 6].forEach((i) => this.bowl([62, 65, 69, 74, 77, 81, 86][i] + (p % 2 ? 2 : 0) + (p > 1 ? 3 : 0), t + i * 0.052, 0.15 + i * 0.012, { bus: 'fx', hold: 0.4, rel: 1.4 })); break;
      case 'brick': [0, 0.16, 0.36].forEach((d, i) => this.play('thud', t + d, 0.95 - i * 0.07, { g: 0.42 + i * 0.14, send: 0.5 })); break;
      case 'door': this.play('thud', t, 0.45, { g: 0.7, send: 0.9 }); this.play('gong', t + 0.1, 0.5, { g: 0.24, send: 0.9 }); this.play('pink', t, 0.7, { g: 0.10, at: 0.6, hold: 0.8, rel: 2, lp: 1600, send: 0.5 }); this.bowl(93, t + 1.1, 0.30, { bus: 'fx', send: 1.4 }); break;
      case 'glaze': this.play('pink', t, 1.2, { g: 0.12, at: 0.5, hold: 0.3, rel: 1.2, lp: 2400, send: 0.7 }); [74, 78, 81, 85, 90].forEach((m, i) => this.bowl(m, t + 0.35 + i * 0.09, 0.2, { bus: 'fx' })); break;
      case 'crackle': for (let i = 0; i < 3 + p * 5; i++) this.ting(t + this.r() * 0.9, 0.10 + this.r() * 0.12); break;
      case 'write': if (this.r() < 0.4) this.play('pink', t, 1.6, { g: 0.05, hold: 0.02, rel: 0.06, lp: 5000 }); break;
      case 'fire': this.play('brown', t, 1.5, { g: 0.5, at: 0.09, hold: 0.15, rel: 1.1, lp: 900, send: 0.3 }); this.play('crackles', t, 1.1, { g: 0.5, hold: 0.7, rel: 0.5, off: 1 }); [62, 69, 74, 78].forEach((m, i) => this.bowl(m, t + 0.1 + i * 0.07, 0.24, { bus: 'fx' })); break;
    }
  }
}
export function createSound(): Sound {
  const AC = window.AudioContext ?? (window as any).webkitAudioContext; const ctx: AudioContext = new AC({ latencyHint: 'balanced' }), sc = new Score(ctx); let last = 0; const w = new Worker(new URL('./bank.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e) => { if (!e.data) { w.terminate(); return; } sc.add(e.data[0], e.data[1]); }; w.postMessage(ctx.sampleRate); const lv = new Uint8Array(256);
  const s: Sound = { on: false,
    async toggle() { s.on = !s.on; if (s.on) { await ctx.resume(); sc.master.gain.setTargetAtTime(0.92, ctx.currentTime, 0.5); setTimeout(() => s.on && [62, 69, 76, 81].forEach((m, i) => sc.bowl(m + 12, ctx.currentTime + 0.05 + i * 0.09, 0.26, { bus: 'fx' })), 260); } else { sc.master.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => { if (!s.on) void ctx.suspend(); }, 900); } return s.on; },
    update(S, _dt, o) { if (!s.on || ctx.state !== 'running') return; const n = ctx.currentTime, dt = Math.min(0.1, Math.max(0, n - last)); last = n; sc.pump(n, S, dt, o); }, hit(k, v = 1, p = 0) { if (s.on && ctx.state === 'running') sc.hit(k, v, p, ctx.currentTime); }, level() { if (!s.on) return 0; sc.an.getByteTimeDomainData(lv); let e = 0; for (const v of lv) e += (v - 128) ** 2; return Math.min(1, Math.sqrt(e / lv.length) / 34); }, duck(on) { sc.duckG.gain.setTargetAtTime(on ? 0.35 : 1, ctx.currentTime, 0.4); } };
  document.addEventListener('visibilitychange', () => { if (!s.on) return; if (document.hidden) { sc.master.gain.setTargetAtTime(0, ctx.currentTime, 0.1); setTimeout(() => document.hidden && void ctx.suspend(), 500); } else { void ctx.resume(); sc.master.gain.setTargetAtTime(0.92, ctx.currentTime, 0.4); } }); return s;
}

// 滚动就是转轮子：把页面位置换算成全片进度 S，并给轮子一点惯性。
import { clamp, sstep } from '../gl/math';
interface Beat { el: HTMLElement; pin: HTMLElement; sec: number; p: number; a: number; hold: number; live: boolean; o: number; f: number }
export class Scroll {
  secs = [...document.querySelectorAll<HTMLElement>('section[data-s]')]; top: number[] = []; hgt: number[] = []; beats: Beat[] = [];
  y = 0; S = 0; target = 0; vel = 0; fly = 0; dir = 1; vh = 1; auto = false; cut = 0; jumping = false; private ly = 0; private carry = 0; onAuto: (on: boolean) => void = () => {}; plain = false; idle = 0;
  constructor() {
    this.secs.forEach((s, i) => s.querySelectorAll<HTMLElement>('.beat').forEach((el) => this.beats.push({ el, pin: el.querySelector('.pin')!, sec: i, p: parseFloat(getComputedStyle(el).getPropertyValue('--p')) || 0, a: 0, hold: 0, live: false, o: -1, f: el.classList.contains('last') ? 0.08 : el.classList.contains('foot') ? 0.10 : el.classList.contains('hit') ? 0.115 : el.classList.contains('friend') || el.classList.contains('year') ? 0.17 : 0.235 })));
    addEventListener('resize', () => this.measure()); this.measure(); this.y = this.ly = scrollY; this.S = this.target = this.sOf(this.y);
    const stop = () => this.setAuto(false); addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', stop, { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) stop(); });
    document.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null; if (!a || a.classList.contains('skip') || this.plain) return; const t = document.querySelector<HTMLElement>(a.getAttribute('href')!); if (!t) return; e.preventDefault(); this.go(t.id); });
  }
  measure() { this.vh = innerHeight; const y0 = scrollY; this.secs.forEach((s, i) => { const r = s.getBoundingClientRect(); this.top[i] = r.top + y0; this.hgt[i] = r.height; }); for (const b of this.beats) { b.a = this.top[b.sec] + b.p * this.hgt[b.sec]; b.hold = Math.max(0, b.el.offsetHeight - b.pin.offsetHeight); } }
  sOf(y: number) { const n = this.secs.length; let i = 0; while (i < n - 1 && y >= this.top[i + 1]) i++; const last = i === n - 1 ? this.vh : 0; return i + clamp((y - this.top[i]) / Math.max(1, this.hgt[i] - last), 0, 0.99999); }
  yOf(S: number) { const i = clamp(Math.floor(S), 0, this.secs.length - 1), last = i === this.secs.length - 1 ? this.vh : 0; return this.top[i] + (S - i) * (this.hgt[i] - last); }
  /** 跳到某一章：先熄灯，换场，再亮。 */
  go(id: string) { const i = this.secs.findIndex((s) => s.id === id); if (i < 0) return; const first = this.beats.find((b) => b.sec === i && b.p > 0.02), y = i === 0 ? 0 : first ? first.a + 2 : this.top[i] + 2; this.setAuto(false); if (Math.abs(y - scrollY) < this.vh * 1.2) { scrollTo({ top: y, behavior: 'smooth' }); return; } this.jumping = true; setTimeout(() => { scrollTo(0, y); this.S = this.target = this.sOf(y); this.ly = this.y = y; this.jumping = false; }, 230); }
  setAuto(on: boolean) { if (on === this.auto) return; this.auto = on; this.carry = 0; this.onAuto(on); }
  tick(dt: number) {
    if (this.auto) { this.carry += dt * this.vh * 0.142; const k = Math.floor(this.carry); if (k) { this.carry -= k; scrollBy(0, k); } if (scrollY + this.vh >= document.documentElement.scrollHeight - 2) this.setAuto(false); }
    this.y = scrollY; const dy = this.y - this.ly; this.ly = this.y; const v = dy / this.vh / Math.max(dt, 0.004);
    this.vel += (Math.min(1, Math.abs(v) / 2.6) - this.vel) * (1 - Math.exp(-dt * (Math.abs(v) > 0.02 ? 9 : 2.6))); if (dy) { this.dir = Math.sign(dy); this.idle = 0; } else this.idle += dt;
    this.fly += (dy / this.vh) * 5.2; this.fly *= Math.exp(-dt * 1.35); this.fly = clamp(this.fly, -15, 22);
    this.cut += ((this.jumping ? 1 : 0) - this.cut) * (1 - Math.exp(-dt * (this.jumping ? 22 : 4.2)));
    this.target = this.sOf(this.y); const d = this.target - this.S; this.S += d * (1 - Math.exp(-dt * 8.5)); if (Math.abs(d) < 1e-5) this.S = this.target;
    if (this.plain) return;
    for (const b of this.beats) { const f1 = this.vh * b.f, f0 = f1 * 0.2; const e = this.y < b.a ? b.a - this.y : this.y > b.a + b.hold ? this.y - b.a - b.hold : 0, live = e < f1; if (live !== b.live) { b.live = live; b.el.classList.toggle('live', live); b.el.inert = !live; } if (!live) { b.o = 0; continue; } const o = Math.round((1 - sstep(f0, f1, e)) * 200) / 200; if (o !== b.o) { b.o = o; b.pin.style.setProperty('--o', String(o)); b.pin.style.setProperty('--d', this.y < b.a ? '1' : '-1'); } }
  }
}

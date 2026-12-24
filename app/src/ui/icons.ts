// 考古线图：左半剖面，右半外形。直接从三维器物的母线画出来。
import { PN } from '../scene/profile';
export function sectionIcon(prof: Float32Array, row: number): SVGSVGElement {
  const b = row * PN * 4, at = (i: number): [number, number] => [prof[b + i * 4], prof[b + i * 4 + 1]]; let H = 0, R = 0; for (let i = 0; i < PN; i++) { H = Math.max(H, prof[b + i * 4 + 1]); R = Math.max(R, prof[b + i * 4]); }
  const s = 60 / Math.max(H, R * 1.1), X = (x: number) => (R * s + x * s).toFixed(1), Y = (y: number) => ((H - y) * s).toFixed(1); let cut = '', out = '';
  for (let i = 0; i < PN; i += 3) { const [r, y] = at(i); cut += `${i ? 'L' : 'M'}${X(-r)} ${Y(y)}`; } for (let i = 25; i < 330; i += 3) { const [r, y] = at(i); out += `${i > 25 ? 'L' : 'M'}${X(r)} ${Y(y)}`; }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 ${(R * 2 * s).toFixed(1)} ${(H * s).toFixed(1)}`); svg.setAttribute('aria-hidden', 'true'); const [fr] = at(25);
  svg.innerHTML = `<path class="cut" d="${cut}Z"/><path d="${out}M${X(0)} 0V${Y(0)}M${X(0)} ${Y(0)}H${X(fr)}M${X(0)} ${Y(H * 0.995)}H${X(at(318)[0])}"/>`; return svg;
}

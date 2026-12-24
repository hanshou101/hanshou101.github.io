import * as D from './dsp';
/** 要烧的音色清单，由近到远。worker 与离线渲染共用。 */
export const RECIPES: [string, (sr: number) => D.Buf][] = [
  ['ir', (s) => D.impulse(s)], ['brown', (s) => D.noise(s, 'brown')], ['pink', (s) => D.noise(s, 'pink')],
  ...[62, 69, 76, 83].map((m): [string, (s: number) => D.Buf] => ['bowl' + m, (s) => D.bowl(s, D.mtof(m), 3.6, 0.55, m)]),
  ...[38, 45, 52, 57, 62, 67, 72, 77].map((m): [string, (s: number) => D.Buf] => ['piano' + m, (s) => D.piano(s, m, m < 50 ? 6.5 : 5)]),
  ...[34, 41, 48, 55, 62, 69].map((m): [string, (s: number) => D.Buf] => ['str' + m, (s) => D.strings(s, m)]),
  ['taiko', (s) => D.taiko(s)], ['crackles', (s) => D.crackles(s)], ['wood', (s) => D.wood(s)], ['gong', (s) => D.gong(s)], ['thud', (s) => D.thud(s)],
  ...[57, 64, 71].map((m): [string, (s: number) => D.Buf] => ['choir' + m, (s) => D.choir(s, m)]),
  ...[43, 50, 57, 64].map((m): [string, (s: number) => D.Buf] => ['qin' + m, (s) => D.pluck(s, m, 4, 0.32, 0.010)]),
  ...[50, 57, 64].map((m): [string, (s: number) => D.Buf] => ['oud' + m, (s) => D.pluck(s, m, 1.7, 0.72, 0.016, 5)]),
  ['shatter', (s) => D.shatter(s)], ['birds', (s) => D.birds(s)],
];

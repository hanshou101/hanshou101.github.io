// 只打包页面真正用到的字。仿宋分两片：站内文字一片，常用字另一片（留言里才会用到，按需加载）。
import fs from 'node:fs'; import path from 'node:path'; import subset from 'subset-font';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'src/assets/fonts'); fs.mkdirSync(out, { recursive: true });
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = [path.join(root, 'index.html'), ...walk(path.join(root, 'src')).filter((f) => /\.(ts|css)$/.test(f) && !/generated\.ts$/.test(f))];
const used = new Set(files.map((f) => fs.readFileSync(f, 'utf8')).join('')); for (let i = 0x20; i < 0x7f; i++) used.add(String.fromCharCode(i));
for (const c of '零一二三四五六七八九十百千万年月日时分秒点画单夜次颗位，。、；：？！“”‘’（）《》「」『』·…—–×−→↗　') used.add(c);
const common = new Set(); for (let h = 0xb0; h < 0xd8; h++) for (let l = 0xa1; l < 0xff; l++) { try { const s = new TextDecoder('gb2312', { fatal: true }).decode(new Uint8Array([h, l])); if (!used.has(s)) common.add(s); } catch {} }
const range = (set) => { const a = [...set].map((c) => c.codePointAt(0)).sort((x, y) => x - y), r = []; for (const c of a) { const l = r.at(-1); if (l && c === l[1] + 1) l[1] = c; else r.push([c, c]); } return r.map(([x, y]) => 'U+' + x.toString(16) + (y > x ? '-' + y.toString(16) : '')).join(','); };
const zq = fs.readFileSync(path.join(root, 'fonts-src/ZhuqueFangsong-Regular.ttf')), hw = fs.readFileSync(path.join(root, 'fonts-src/Huiwen-mincho-gb1.ttf'));
// 汇文明朝只用于大字：扫样式里用到它的文案
const ming = new Set('0123456789:,. 不做AI玩诗酒趁年华库房'); 
const a = [...used].filter((c) => c.charCodeAt(0) >= 0x20).join('');
const [f1, f2, f3] = await Promise.all([subset(zq, a, { targetFormat: 'woff2' }), subset(zq, [...common].join(''), { targetFormat: 'woff2' }), subset(hw, [...ming].join(''), { targetFormat: 'woff2' })]);
fs.writeFileSync(path.join(out, 'zhuque-site.woff2'), f1); fs.writeFileSync(path.join(out, 'zhuque-common.woff2'), f2); fs.writeFileSync(path.join(out, 'huiwen.woff2'), f3);
fs.writeFileSync(path.join(root, 'src/styles/fonts.css'), `/*! 朱雀仿宋 Copyright 2023 JadeFoci（璇玑造字），SIL Open Font License 1.1, http://scripts.sil.org/OFL，子集；汇文明朝体，公有领域，子集。由 scripts/build-fonts.mjs 生成。 */
@font-face { font-family: 'Zhuque'; src: url('../assets/fonts/zhuque-site.woff2') format('woff2'); font-display: swap; unicode-range: ${range(new Set([...used].filter((c) => c.charCodeAt(0) >= 0x20)))} }
@font-face { font-family: 'Zhuque'; src: url('../assets/fonts/zhuque-common.woff2') format('woff2'); font-display: swap; unicode-range: ${range(common)} }
@font-face { font-family: 'Huiwen'; src: url('../assets/fonts/huiwen.woff2') format('woff2'); font-display: swap; unicode-range: ${range(ming)} }
`);
console.log('site glyphs', used.size, 'common', common.size, 'KB', [f1, f2, f3].map((f) => Math.round(f.length / 1024)));

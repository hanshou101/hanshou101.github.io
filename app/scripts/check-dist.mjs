// 上线前总检查。默认渐进模式：硬红线必过，内容缺项只提醒；--full 时缺项也算失败。
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch { return n(s + ".ts", c); } } });
const full = process.argv.includes("--full"), dist = fileURLToPath(new URL("../../dist-site/", import.meta.url));
const fail = [], warn = [], need = (ok, msg, hard = true) => ok || (hard || full ? fail : warn).push(msg);
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(dist), text = files.filter((f) => /\.(html|js|css|txt|xml|svg|json)$/.test(f)).map((f) => [relative(dist, f), readFileSync(f, "utf8")]);
const html = readFileSync(join(dist, "index.html"), "utf8");

// 1 根目录白名单
const allow = new Set(["index.html", "app-assets", "shots", "llms.txt", "favicon.svg", "og-card.jpg", "sitemap.xml"]);
for (const n of readdirSync(dist)) need(allow.has(n), `根目录多出 ${n}`);
for (const n of ["llms.txt", "og-card.jpg", "sitemap.xml"]) need(existsSync(join(dist, n)), `还缺 ${n}`, false);
// 2 敏感词
const banned = [/MarkDown-Notion-Bak/, /2A-META-Personal/, /demo-ant-design-pro/, /\bAME-\d+/, /Multica/i, /studio-workbench/, /ai-advisor-studio/, /poem-tetris/, /hkmpn9s6dh/, /上海期货/, /一米厨房/, /羊毛/, /公益站/, /中转站/, /Character\.ai/i, /31 个 Agent/, /1324946\d{4}|132[\s-]?4946[\s-]?\d{4}/, /671577065/, /\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?\b(?=[:/"' ])/,
  ...["grow-me", "ARTEX", "rea", "Reims-Go", "PerkRadar", "Claude-Guardian", "Riot", "uu-enhance", "wechat-intelligence-hub", "qq-chat-exporter", "P2PCLI"].map((r) => new RegExp(`hanshou101/${r}(?![\\w-])`))];
for (const [f, s] of text) for (const b of banned) { const m = b.exec(s); if (m) fail.push(`${f} 命中禁词「${m[0]}」`); }
// 3 元信息与预渲染
for (const k of ['rel="canonical"', 'property="og:image"', "application/ld+json", "/favicon.svg", '<h1 class="hero-title">', "不做 AI，玩 AI。"]) need(html.includes(k), `index.html 缺 ${k}`);
JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
for (const m of html.matchAll(/(?:src|href|srcset)="\/([^"#?\s]+)/gi)) need(existsSync(join(dist, m[1])), `页面引用了不存在的文件 /${m[1]}`, m[1] !== "llms.txt");
// 4 外链
for (const m of html.matchAll(/<a\b[^>]*href="https?:[^>]*>/g)) need(/target="_blank"/.test(m[0]) && /noopener noreferrer/.test(m[0]), `外链缺 target 或 rel：${m[0].slice(0, 90)}`);
// 5 字表
const { headingTexts } = await import("../src/data/headings.ts");
const covered = new Set(JSON.parse(readFileSync(new URL("../src/assets/fonts/covered.json", import.meta.url), "utf8")));
const miss = [...new Set(headingTexts().join(""))].filter((c) => c.trim() && !covered.has(c) && !/[\u0600-\u06ff]/.test(c));
need(!miss.length, `刀宋缺字：${miss.join("")}（跑 npm run fonts）`);
// 自省必须与长文原文逐字一致
const { selves } = await import("../src/data/selves.ts"), { essays } = await import("../src/data/essays.ts");
const gen = JSON.parse(readFileSync(new URL("../src/data/essays.gen.json", import.meta.url), "utf8"));
for (const e of essays) need(gen[e.file].self === selves[e.slug], `自省与原文不一致：${e.slug}`);
need((html.match(/class="diagram"/g) ?? []).length === 4 && (html.match(/class="tablewrap"/g) ?? []).length === 5, "流程图或对比表数量不对");
// 6 内容齐全：数据层每一条都要出现在页面里
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, "");
const page = strip(html), { manifest } = await import("./content-manifest.mjs"), gone = (await manifest()).filter((t) => !page.includes(strip(t)));
need(!gone.length, `页面还没出现 ${gone.length} 条内容，例如：${gone.slice(0, 4).map((t) => t.slice(0, 26)).join("｜")}`, false);

const kb = (n) => (n / 1024).toFixed(0) + "KB", gz = (re) => kb(files.filter((f) => re.test(f)).reduce((a, f) => a + gzipSync(readFileSync(f)).length, 0)), raw = (re) => kb(files.filter((f) => re.test(f)).reduce((a, f) => a + statSync(f).size, 0));
console.log(`体积 HTML ${gz(/index\.html$/)} · JS ${gz(/\.js$/)} · CSS ${gz(/\.css$/)} · 刀宋 ${raw(/chongwen.*woff2$/)} · 桌面四版 ${raw(/\/d\d-\w+\.avif$/)}（1440 屏另有轻版 ${raw(/\/d\d-1440.*avif$/)}） · 手机四版 ${raw(/\/m\d.*avif$/)}`);
// 首屏预算：1920 屏不滚动时会下载的全部东西
const size = (re, zip) => files.filter((f) => re.test(f)).reduce((a, f) => a + (zip ? gzipSync(readFileSync(f)).length : statSync(f).size), 0);
const first = size(/index\.html$/, 1) + size(/index-[\w-]+\.(js|css)$/, 1) + size(/\/(Section|Works)-[\w-]+\.js$/, 1) + size(/chongwen.*woff2$|\/sky-.*webp$|anti-ota-bench\.webp$/) + files.filter((f) => /\/d\d-(?!1440-).*avif$/.test(f)).reduce((a, f) => a + statSync(f).size, 0);
need(first <= 450 * 1024, `首屏 ${kb(first)}，超过 450KB 预算`);
console.log(`首屏合计 ${kb(first)} / 预算 450KB`);
warn.forEach((w) => console.log("待补 ·", w));
if (fail.length) { console.error("未通过：\n- " + [...new Set(fail)].join("\n- ")); process.exit(1); }
console.log(full ? "全量检查通过" : "硬红线通过（渐进模式）");

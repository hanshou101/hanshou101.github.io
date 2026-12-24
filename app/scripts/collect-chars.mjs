// 收集所有用刀宋排的字，交给 build_fonts.py。Node 24 可直接读 TS。
import { mkdirSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch { return n(s.endsWith(".json") ? s : s + ".ts", c); } } });
const { headingTexts } = await import("../src/data/headings.ts");
const extra = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz，。、：；！？「」『』《》【】（）·—–…%°×→−-./+#&@_≤≥ ";
const chars = [...new Set([...headingTexts().join(""), ...extra])].filter((c) => c.codePointAt(0) > 31 && !/[\u0600-\u06ff]/.test(c)).sort();
mkdirSync(new URL("./.cache/", import.meta.url), { recursive: true });
writeFileSync(new URL("./.cache/heading-chars.txt", import.meta.url), chars.join(""));
console.log("标题用字", chars.length);

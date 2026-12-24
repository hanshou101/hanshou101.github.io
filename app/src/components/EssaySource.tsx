import gen from "../data/essays.gen.json";
import type { Essay } from "../data/essays";

type Part = { kind: string; head: string; lead: string; sections: { head: string; html: string }[] };
type Full = { title: string; date: string; note: string; thesis: string; self: string; parts: Part[] };
const all = gen as unknown as Record<string, Full>;

/** 全文 HTML。只在预渲染时运行，不进浏览器脚本；阅读器直接取页面里的这一份 */
export function essayHtml(e: Essay) {
  const f = all[e.file], id = (p: number, s: number) => `${e.slug}-${p}-${s}`;
  const head = `<header><p class="field">${e.field} · ${f.date.replaceAll("-", ".")}</p><h1>${f.title.replace(/「[^」]{1,9}」/g, (q) => `<span class="nw">${q}</span>`)}</h1><p class="note">${f.note}</p>${f.thesis ? `<p class="thesis">${f.thesis}</p>` : ""}</header>`;
  return head + f.parts.map((p, i) => `<section class="part ${p.kind}"><h2 id="${id(i, 0)}">${p.head.replace(/^[一二三四]、/, "")}</h2>${p.lead}${p.sections.map((s, k) => `<h3 id="${id(i, k + 1)}">${s.head}</h3>${s.html}`).join("")}</section>`).join("");
}
export const essaySelf = (e: Essay) => all[e.file].self;

// 长文 Markdown → 分节 HTML。只在构建时运行，正文一字不改。
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { Marked } from "marked";
import { diagram } from "./diagrams.mjs";
const dir = new URL("../content/articles/", import.meta.url);
const out = {};
for (const file of readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
  const md = readFileSync(new URL(file, dir), "utf8");
  const diagrams = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      code({ text, lang }) {
        if (!lang?.startsWith("mermaid")) return false;
        const title = /title="([^"]+)"/.exec(lang)?.[1] ?? "";
        diagrams.push({ title, source: text });
        return diagram(file.slice(0, 2), title, text);
      },
      link({ href, text }) {
        return `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      },
      table(t) {
        // 每格带上列名，手机上改成逐条对照
        const cell = (c) => this.parser.parseInline(c.tokens), heads = t.header.map(cell), plain = heads.map((h) => h.replace(/<[^>]+>/g, ""));
        return `<div class="tablewrap"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${t.rows
          .map((r) => `<tr>${r.map((c, i) => (i ? `<td data-k="${plain[i]}">${cell(c)}</td>` : `<th scope="row">${cell(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>\n`;
      },
    },
  });
  const title = /^# (.+)$/m.exec(md)[1].trim();
  const date = /\*\*日期\*\*：([\d-]+)/.exec(md)?.[1] ?? "";
  const note = /\*\*策展说明\*\*：(.+)$/m.exec(md)?.[1] ?? "";
  const thesis = /\*\*核心论点\*\*：(.+)$/m.exec(md)?.[1] ?? "";
  // 以二级标题切成四大块：长文、自省、实验、溯源
  const parts = md.split(/^## /m).slice(1).map((p) => {
    const [head, ...rest] = p.split("\n");
    const body = rest.join("\n").replace(/(^|\n)---\s*(?=\n|$)/g, "\n").trim();
    const kind = /自省/.test(head) ? "self" : /实验|作业/.test(head) ? "lab" : /溯源/.test(head) ? "refs" : "essay";
    const chunks = body.split(/^### /m), lead = chunks.shift().trim();
    return {
      kind, head: head.trim(), lead: lead ? marked.parse(lead) : "",
      sections: chunks.map((c) => { const [h, ...r] = c.split("\n"); return { head: h.trim(), html: marked.parse(r.join("\n").trim()) }; }),
    };
  });
  // 表内与溯源里的裸网址补成可点链接已由渲染器处理；这里只取自省原文
  const self = md.split(/^## .*自省.*$/m)[1].split(/^---$/m)[0].trim();
  out[file.replace(/\.md$/, "")] = { title, date, note, thesis: thesis ? marked.parseInline(thesis) : "", self, parts, diagrams };
}
writeFileSync(new URL("../src/data/essays.gen.json", import.meta.url), JSON.stringify(out));
console.log("长文", Object.entries(out).map(([k, v]) => `${k}: ${v.parts.map((p) => p.kind + p.sections.length).join("/")} 图${v.diagrams.length}`).join(" | "));

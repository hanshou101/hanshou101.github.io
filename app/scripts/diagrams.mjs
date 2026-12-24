// 四张流程图：把长文里的 Mermaid 源重画成同一套墨色的 HTML，语义是嵌套列表，读屏也能顺着读。
// 节点文字逐字取自原文；构建时会核对原文每个节点都在图里，少一个就报错。
const flows = {
  "01": { top: ["A"], fork: [{ nodes: ["B", "C"], end: "dead" }, { nodes: ["D", "E", "F", "G"], end: "live" }] },
  "02": { top: ["A"], fork: [{ nodes: ["B", "D"] }, { nodes: ["C", "E"] }], then: { top: ["F", "G"], fork: [{ nodes: ["H", "I"], loop: ["I", "G"] }, { via: ["G", "J"], nodes: ["J"], end: "dead" }] } },
  "03": { top: ["A", "?B"], fork: [{ via: ["B", "C"], nodes: ["C", "D", "E"], end: "dead" }, { via: ["B", "F"], nodes: ["F", "G", "H"], end: "live" }] },
  "04": { top: ["A", "?B"], fork: [{ via: ["B", "C"], nodes: ["C", "D", "E", "?F"], fork: [{ via: ["F", "G"], nodes: ["G"], end: "live" }, { via: ["F", "H"], nodes: ["H"], loop: ["H", "A"], end: "dead" }] }, { via: ["B", "I"], nodes: ["I", "J"], end: "live" }] },
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function diagram(key, title, source) {
  const text = {}, edge = {};
  for (const m of source.matchAll(/\b([A-J])(?:\["([^"]+)"\]|\{"([^"]+)"\})/g)) text[m[1]] ??= m[2] ?? m[3];
  for (const m of source.matchAll(/\b([A-J])(?:\[[^\]]*\]|\{[^}]*\})?\s*-\.?->\|"([^"]+)"\|\s*([A-J])/g)) edge[m[1] + m[3]] = m[2];
  const used = new Set();
  const node = (n, end) => { const ask = n[0] === "?", k = ask ? n[1] : n; used.add(k); return `<li class="node${ask ? " ask" : ""}${end ? " " + end : ""}">${esc(text[k])}</li>`; };
  const chain = (ns, end) => ns.map((n, i) => node(n, i === ns.length - 1 ? end : "")).join("");
  const branch = (b) => `<ol class="branch">${b.via ? `<li class="via">${esc(edge[b.via.join("")])}</li>` : ""}${chain(b.nodes, b.end)}${b.fork ? fork(b.fork) : ""}${b.loop ? `<li class="loop">${esc(edge[b.loop.join("")])}，回到「${esc(text[b.loop[1]].split(/[（(]/)[0].trim())}」</li>` : ""}</ol>`;
  const fork = (bs) => `<li class="fork">${bs.map(branch).join("")}</li>`;
  const body = (f) => `${chain(f.top)}${fork(f.fork)}${f.then ? body(f.then) : ""}`;
  const html = `<figure class="diagram"><figcaption>${esc(title)}</figcaption><ol class="flow">${body(flows[key])}</ol></figure>\n`;
  const gone = Object.keys(text).filter((k) => !used.has(k));
  if (gone.length) throw new Error(`流程图 ${key} 漏了节点 ${gone.join("、")}`);
  return html;
}

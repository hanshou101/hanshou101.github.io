// 把整页写进 index.html：没有脚本也能读完全站。顺手补上字体与天空图的预加载。
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
const dist = new URL("../../dist-site/", import.meta.url), ssr = new URL("../.ssr/", import.meta.url);
const { render } = await import(new URL("entry-server.js", ssr).href);
const page = new URL("index.html", dist), html = readFileSync(page, "utf8"), body = await render();
if (!html.includes("<!--app-html-->")) throw new Error("index.html 里找不到预渲染占位");
const font = readdirSync(new URL("app-assets/", dist)).find((f) => /^chongwen-knife-song.*\.woff2$/.test(f));
if (/<template id="B:|hidden id="S:/.test(body)) throw new Error("有段落被挪进隐藏块，禁用脚本时会读不到");
if (!font) throw new Error("产物里没有刀宋");
writeFileSync(page, html.replace("<!--app-html-->", () => body).replace("</head>", `<link rel="preload" as="font" type="font/woff2" href="/app-assets/${font}" crossorigin />\n</head>`));
rmSync(ssr, { recursive: true, force: true });
console.log(`预渲染 ${(body.length / 1024).toFixed(0)} KB`);

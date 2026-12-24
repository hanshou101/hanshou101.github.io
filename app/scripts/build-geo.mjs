// llms.txt 与 sitemap.xml 由数据层生成，改内容不会漏改它们。手机号不写入。
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch { return n(s + ".ts", c); } } });
const load = (n) => import(`../src/data/${n}.ts`);
const [{ site }, { works }, { repoGroups, coBuild }, { tableWorks }, { era1, era2 }, { axiom, zeroed, lasting, record }, { essays }, { lines }, { friends, duo }, { contact }, { quotes }] =
  await Promise.all(["site", "works", "repos", "tables", "telemetry", "archive", "essays", "lines", "friends", "contact", "quotes"].map(load));
const n = (x) => x.toLocaleString("en-US");
const txt = `# ${site.name}（${site.handle} / ${site.nick}）

> ${site.roles.join(" · ")}。${site.claimFull}${site.sub.join("")}

主页：${site.url}
本版有效期至 ${site.expiry}，过期重写。最近更新 ${site.updated}。整页已预渲染，不运行脚本也能读到全部正文，包括四篇长文。

## 定价公理
${axiom.join("")}

## 四类不折旧资产
${lasting.map((l) => `- ${l.name}：${l.text}`).join("\n")}

## 点得开的作品
${works.map((w) => `- [${w.name}](${w.url})（${w.season}）：${w.headline}。${w.lede}${w.credit ? ` ${w.credit}` : ""}`).join("\n")}

## 原创开源仓
${repoGroups.flatMap((g) => g.repos.map((r) => `- [${r.name}](${r.url})：${r.what}${r.zero ? `（${r.zero} 归零，留作战史）` : ""}`)).join("\n")}

## 共创，不是本人原创
- [${coBuild.name}](${coBuild.url})：${coBuild.lede}

## 两把尺
- 量年：${era1.from} 到 ${era1.to}，${n(era1.spanDays)} 天里 ${n(era1.commits)} 次提交，${era1.activeDays} 天有提交，约隔一天一次。
- 量夜：${era2.from} 到 ${era2.to}，跨机多代理派出 ${n(era2.tasks)} 单任务，${era2.closureRate}% 已完成或在评审。23:00 人交棒 ${era2.handoff.n} 单，03:00 无人夜班 ${era2.unattended.n} 单。

## 会归零的
${zeroed.map((z) => `- ${z.made} 做成，${z.zero} 归零：${z.what}`).join("\n")}

## 战史
${record.map((r) => `- ${r.what}`).join("\n")}

## 半公开主线与实验
${lines.map((l) => `- ${l.name}${l.lab ? "（原型）" : ""}：${l.one}。${l.body.join("")}`).join("\n")}

## 清台：94 条赛道里跨界的十件
${tableWorks.map((t) => `- ${t.name}，${t.event}：${t.line}`).join("\n")}

## 书房：四篇长文
${essays.map((e, i) => `${i + 1}. [${e.title}](${site.url}#read/${e.slug})：${e.field}。${e.hook}。`).join("\n")}

## 原声
${Object.values(quotes).map((q) => `- ${q.text}${q.from ? ` ${q.from}` : ""}`).join("\n")}

## 工作室与朋友
- ${duo.name}：${duo.state}，${duo.lede}
${friends.map((f) => `- [${f.name}](${f.url})：${f.who}`).join("\n")}

## 联络
- 邮箱：${contact.email}
- GitHub：${contact.github.url}
`;
writeFileSync(new URL("../public/llms.txt", import.meta.url), txt);
const urls = [[site.url, "1.0"], [site.url + "biluo/", "0.8"], [site.url + "hekaya/", "0.7"]];
writeFileSync(new URL("../public/sitemap.xml", import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `  <url><loc>${u}</loc>${u === site.url ? `<lastmod>${site.updated}</lastmod>` : ""}<priority>${p}</priority></url>`).join("\n")}\n</urlset>\n`);
console.log("llms.txt", txt.length, "字");

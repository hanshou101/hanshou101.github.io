// 13 个原创开源仓，2026-12-24 逐个核对过：公开，且都不是 Fork。
const gh = "https://github.com/hanshou101/";
export type Repo = { name: string; url: string; what: string; lang: string; pushed: string; stars?: number; zero?: string };
export const repoGroups: { title: string; repos: Repo[] }[] = [
  { title: "当季旗舰", repos: [{ name: "omni-assistant-win", url: gh + "omni-assistant-win", what: "万能助手，Windows 原生跨软件超级面板", lang: "Rust", pushed: "2026-12-23" }] },
  { title: "Obsidian 维护三件", repos: [
    { name: "Easy-Git-Maintained", url: gh + "Easy-Git-Maintained", what: "独立维护的 Easy Git，在 Obsidian 里管版本", lang: "TypeScript", pushed: "2026-12-19" },
    { name: "obsidian-git-Maintained", url: gh + "obsidian-git-Maintained", what: "深修安卓后台断网与 Capacitor 时序", lang: "TypeScript", pushed: "2026-12-19", stars: 1 },
    { name: "note-refactor-Maintained", url: gh + "note-refactor-Maintained", what: "拆分笔记，适配 Obsidian 1.15+，改用 Vite 构建", lang: "TypeScript", pushed: "2026-12-02" },
  ] },
  { title: "公开知识", repos: [{ name: "Obsidian_PublicGitHubShare_InsteadOf_FeiShu", url: gh + "Obsidian_PublicGitHubShare_InsteadOf_FeiShu", what: "分形上下文方法论，用公开仓库分享文档", lang: "Python", pushed: "2026-12-12" }] },
  { title: "海外黑客松", repos: [
    { name: "proof-before-pay", url: gh + "proof-before-pay", what: "没有交付凭证就不付款的应付代理，PayPal AI Hackathon", lang: "TypeScript", pushed: "2026-11-03" },
    { name: "dinner-tower", url: gh + "dinner-tower", what: "按上菜时间倒排每道菜，Amazon Alexa+ Hackathon", lang: "TypeScript", pushed: "2026-10-20" },
    { name: "echo-mcp-apps-sim", url: gh + "echo-mcp-apps-sim", what: "在网页里模拟 Echo Show，测 MCP 服务", lang: "TypeScript", pushed: "2026-10-20" },
  ] },
  { title: "其他原创", repos: [
    { name: "biluo", url: gh + "biluo", what: "笔落方块的线上发布仓", lang: "网页", pushed: "2026-11-09" },
    { name: "all-human-company-site", url: gh + "all-human-company-site", what: "全人公司", lang: "HTML", pushed: "2026-02-05" },
    { name: "fractal-triangle-replit", url: gh + "fractal-triangle-replit", what: "分形三角形演示，开箱即跑", lang: "TypeScript", pushed: "2026-04-23" },
    { name: "LongZu_6_writing", url: gh + "LongZu_6_writing", what: "《龙族 6》自动续写实验", lang: "Python", pushed: "2025-04-29", stars: 2 },
  ] },
  { title: "已归零", repos: [{ name: "codex-fast-patch-kit", url: gh + "codex-fast-patch-kit", what: "研究和修补 macOS 版 Codex.app 的 fast 模式入口", lang: "Python", pushed: "2026-05-08", stars: 4, zero: "2026.08" }] },
];
export const coBuild = {
  name: "P2PCLI", url: "https://github.com/ILoveBingLu/P2PCLI", owner: "Forrest",
  title: "P2PCLI，我是共创者，不是作者",
  lede: "作者是 Forrest，做的是端到端加密的远程终端。我参与了三波深度打磨，公开合入 16 个 PR（2026-12-24 查），现在一起做宣传片。",
  waves: ["远控系统键与手感", "IPv6 双层体检", "自建与好友中继", "文件树拖放", "九平台 CI 试打包"],
  merged: 16,
};

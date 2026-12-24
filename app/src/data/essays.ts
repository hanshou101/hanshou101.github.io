// 四篇长文的封面信息。正文由 scripts/build-articles.mjs 从 content/articles 生成。
export type Essay = { slug: string; file: string; title: string; field: string; minutes: number; refs: number; motif: "ruler" | "grove" | "leap" | "orbit"; hook: string };
export const essaysIntro = "来自我自己的「每日认知破界」管线：每天让 AI 拿一部百年跨学科原典，正面撞我的盲区。这四篇是真正打痛过我的，全文、溯源和我的自省都在。";
export const essays: Essay[] = [
  { slug: "rule-maker", file: "01-rule-maker", title: "从「最强解题手」到「造尺者」", field: "制度经济学 × 经济社会学 × 资本定价权", minutes: 8, refs: 6, motif: "ruler", hook: "凡是能写出评分表的赛道，超额利润都正在归零" },
  { slug: "legibility-trap", file: "02-legibility-trap", title: "清晰化的陷阱：从「标准树」到「压制偏误」", field: "政治人类学 × 森林生态学 × 控制论", minutes: 9, refs: 5, motif: "grove", hook: "把小火掐得越死，崩溃来得越猛" },
  { slug: "curse-of-cheapness", file: "03-curse-of-cheapness", title: "廉价的诅咒：为什么「丝滑与省力」正在摧毁信任", field: "演化生物学 × 信息经济学 × 战略博弈论", minutes: 9, refs: 9, motif: "leap", hook: "瞪羚逃命前，为什么要原地起跳" },
  { slug: "protective-belt", file: "04-protective-belt", title: "保护带的幻觉：为什么越会复盘，越难察觉前提已死", field: "科学哲学 × 情报分析学 × 认知心理学", minutes: 9, refs: 7, motif: "orbit", hook: "一颗从未存在的行星，被追了 56 年" },
];

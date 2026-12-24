// 全站身份、段落与原声。改有效期只动 expiry 与 expiresOn 两行。
export const site = {
  name: "严崇文", nick: "小严同学", handle: "hanshou101",
  url: "https://hanshou101.github.io/",
  updated: "2026-12-24", expiry: "2027.03", expiresOn: "2027-03-31",
  claim: ["不做 AI", "玩 AI"], claimFull: "不做 AI，玩 AI。",
  sub: ["这行三个月一次改朝换代，", "我每次都在第一批。"],
  roles: ["古法全栈开发", "古法全栈安全", "维新派 AI 小学生", "量化小学生"],
  rolesNote: "其实句句属实，甚至还过于谦虚。",
  hint: ["往下翻，", "是山里的一整天。"],
  /** 页脚署名开关 */
  showColophon: true,
  colophon: "本版由 Claude Opus 5.6 执笔，严崇文评审。",
};

export type Tone = "dark" | "light";
export type SectionMeta = { id: string; hour: number; clock: string; light: string; title: string; nav: string; brief: string; tone: Tone };

/** hour 从日出 5.67 点起算，过了子夜继续往上加，天色尺靠它定位 */
export const sections: SectionMeta[] = [
  { id: "top", hour: 5.67, clock: "05:40", light: "日出", title: "不做 AI，玩 AI。", nav: "日出", brief: "是谁，什么态度，五个入口", tone: "dark" },
  { id: "works", hour: 7, clock: "07:00", light: "清晨", title: "点得开的才算数", nav: "作品", brief: "五件在线作品，每件先让你上手一小块", tone: "light" },
  { id: "gear", hour: 10, clock: "10:00", light: "上午", title: "装备清单", nav: "装备", brief: "13 个原创开源仓，外加 P2PCLI 共创", tone: "light" },
  { id: "tables", hour: 13, clock: "13:00", light: "正午", title: "清台", nav: "清台", brief: "94 条赛道，挑十件跨界的给你看", tone: "dark" },
  { id: "years", hour: 17, clock: "17:00", light: "向晚", title: "开头那座山，不是插画。", nav: "日课", brief: "5.6 年，2,764 次提交堆出来的", tone: "dark" },
  { id: "sunset", hour: 19, clock: "19:00", light: "日落", title: "会归零的，都标日期", nav: "归零", brief: "三条断掉的，四条不断的", tone: "dark" },
  { id: "study", hour: 21, clock: "21:00", light: "灯下", title: "打痛过我的四篇", nav: "书房", brief: "四篇长文，每篇约九分钟", tone: "dark" },
  { id: "night", hour: 23, clock: "23:00", light: "三更", title: "三更灯火五更鸡", nav: "夜班", brief: "2,067 单任务，23 点与 3 点两座尖峰", tone: "dark" },
  { id: "lines", hour: 27, clock: "03:00", light: "五更", title: "夜里还在跑的", nav: "主线", brief: "九条半公开主线，含两块实验田", tone: "dark" },
  { id: "rope", hour: 29, clock: "05:00", light: "破晓前", title: "同一根绳上的人", nav: "绳队", brief: "五位朋友，还有哥俩聊 AI", tone: "dark" },
  { id: "summit", hour: 29.67, clock: "05:40", light: "次日日出", title: "翻到这里的，签个名", nav: "登顶簿", brief: "添块石头，留句话，找到我", tone: "dark" },
];
export const section = (id: string) => sections.find((s) => s.id === id)!;

// 八年双股绳：明线是人生仓库，暗线是日课。只有公开仓给链接。
const gh = "https://github.com/hanshou101/";
export type Knot = { at: number; when: string; name: string; text: string; url?: string; end?: boolean };
export const knots: Knot[] = [
  { at: 2018.25, when: "2018.04", name: "YCW-s_Auto_Life_Game", text: "把人生的抉择全部汇聚为一个主干的游戏，若人在则游戏在，人的更新对应版本的更新。", url: gh + "YCW-s_Auto_Life_Game" },
  { at: 2018.26, when: "2018.04", name: "YCW-s_Life_Before_2018.04.02", text: "记录一些快速成长的三观。", url: gh + "YCW-s_Life_Before_2018.04.02" },
  { at: 2018.7, when: "2018.09 – 2020.01", name: "The_Game_Of_Life", text: "关于生命的游戏。", url: gh + "The_Game_Of_Life" },
  { at: 2020.2, when: "2020", name: "MyStepByStepLife", text: "一步又一步，似蜗牛，似蜗牛。" },
  { at: 2020.6, when: "2020", name: "memorial", text: "人生、思想、经历，备忘录。" },
  { at: 2026.05, when: "2026", name: "life-task-system", text: "人生任务系统。" },
  { at: 2026.08, when: "2026", name: "dao-logos-site", text: "循环道统。" },
  { at: 2026.1, when: "2026.02", name: "all-human-company-site", text: "全人公司。", url: gh + "all-human-company-site" },
  { at: 2026.3, when: "2026", name: "2A-META《知元纪》", text: "八年执念的收口：一套面向 AI 完全开放的知识文明系统。", end: true },
];
export const handoff = { at: 2026.58, when: "2026.08", text: "从这里起，全面转入跨机多代理协同。" };
export const cockpit = ["目标树", "积分账本", "番茄流水", "复盘日记", "复盘素材", "候选区", "资讯收件箱"];
export const plugins = "自研 6 款 Obsidian 插件，包括《不贰过》多模态错题搜寻、人生驾驶舱、Embed Workbench。";

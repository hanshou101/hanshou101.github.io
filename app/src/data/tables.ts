// 清台作战：94 条赛道，挑十件跨界的。
export const tableGroups = [
  { label: "工业与文创", n: 36 }, { label: "软硬黑客松", n: 22 }, { label: "AIGC", n: 14 }, { label: "量子算法 5 条以上与其余", n: 22 },
];
export type TableWork = { id: string; name: string; event: string; line: string; facts: string[]; links?: { t: string; u: string }[]; big?: boolean };
export const tableWorks: TableWork[] = [
  { id: "mo", name: "《魔数》", event: "Kaggle · Google Quantum AI，15 万美元赛", line: "把量子电路的总成本再压掉 7.35%", big: true, facts: ["invsqrt 电路压到 258 比特、7,193 个 Toffoli", "总成本 −7.35%", "3,133,452 组输入在官方验证器上全部通过"] },
  { id: "deg", name: "《25°》", event: "The Pudding Cup 2026", line: "全球 22 城「睡不着的夜」", facts: ["取自 NOAA 五十年气象观测", "开罗 1976 年 0 夜，2024 年 76 夜", "0.29 MB 手写 SVG，中英双语", "139 条数据断言加 26 条端到端测试全部通过"] },
  { id: "wang", name: "《望楼》", event: "2026 海丝泉州数字文创大赛", line: "让一栋老银行自己讲故事", facts: ["中山南路刘胜裕总行历史建筑", "五分钟以内的光影投影叙事方案"] },
  { id: "chao", name: "《潮耳》", event: "2026「越来越好」国际设计大赛 BDA", line: "便宜到可以密集布设的海上耳朵", facts: ["未来设计专业概念组", "低成本声学浮标，监测沿海噪声"] },
  { id: "bing", name: "《冰裂纹》", event: "咪咕 · 南通崇川 AIGC 创作大赛", line: "漫画风的叙事漫剧", facts: ["3–5 分钟，1080P"] },
  { id: "qing", name: "《一叠青》", event: "2026 芜湖繁昌窑青白瓷创意设计大赛", line: "一人份温茶器，三件同一条母线", big: true, facts: ["注子、温碗、盏由同一条母线转出", "附三视图与烧成工艺验证"] },
  { id: "fugue", name: "《赋格 FUGUE》", event: "第二十七届（2027）真皮标志杯", line: "三只包，像三个声部互相追", facts: ["箱包皮具设计大赛女包类", "「蛰变 · 复调协奏」三件系列"] },
  { id: "runs", name: "《它不跑》", event: "Button Shy「The 18 Card Challenge: Fear」", line: "18 张牌，装进钱包的恐怖", facts: ["It Never Runs，美国 Button Shy Games", "钱包式恐怖博弈桌游"] },
  { id: "zong", name: "《总机》", event: "第三届巴黎 Artefact AI Film Festival", line: "一部关于断线的生成式短片", facts: ["主题 (Dis)Connection", "不超过 314 秒"] },
  { id: "proof", name: "《Proof Before Pay》《Dinner Tower》", event: "PayPal 与 Amazon Alexa+ 国际黑客松", line: "两个都开源了的代理", facts: ["一个管付款凭证，一个管上菜时间"], links: [{ t: "proof-before-pay", u: "https://github.com/hanshou101/proof-before-pay" }, { t: "dinner-tower", u: "https://github.com/hanshou101/dinner-tower" }] },
];

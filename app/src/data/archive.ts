// 会归零的，都标日期。
export const axiom = ["一项能力的现值 = 0，", "当一个新手加 AI 在一个下午内能复现它；", "能力半衰期约三个月。"];
export const zeroed = [
  { from: 2025.96, to: 2026.21, made: "2025.12", zero: "2026.03", what: "一周从零交付一整套 SaaS", note: "那时 Codex 还被严重低估" },
  { from: 2025.21, to: 2025.71, made: "2025.03", zero: "2025.09", what: "6 小时完成 2,000 道题、400 页识别", note: "连同标准化与复校验一起封装" },
  { from: 2026.21, to: 2026.62, made: "2026.03", zero: "2026.08", what: "研究和修补 macOS 版 Codex.app 的 fast 模式入口", note: "开源成工具包", url: "https://github.com/hanshou101/codex-fast-patch-kit" },
];
export const lasting = [
  { from: 2018, name: "审美与评审权", text: "十年写代码，五年红蓝攻防，磨出一双眼睛。AI 吐出来的东西，我一眼看得出是好是坏。在人人都能生产的时代，评审权比生产权贵。" },
  { from: 2018, name: "演进斜率", text: "每三个月重算一次资产折旧表。「那个我三个月前就不用了」，这句话我得一直说得出口。" },
  { from: 2018, name: "活体作品", text: "不用形容词，点开就能跑。", href: "#works" },
  { from: 2018, name: "不可压缩的时间", text: "八年九仓同一个执念，五年半隔日手写提交，再加 2026 下半年的跨机多代理接力。", href: "#years" },
];
export const record = [
  { when: "2021–2025", what: "15 场国家级与省市级护网重保、攻防演练，至今未丢一分，其中一次坐在裁判组。", lead: true },
  { when: "长期", what: "自建企业级 CodeQL 规则库与四代代码审计工具链：正则 → AST → AST+QL → AI。", lead: true },
  { when: "2021–2025", what: "11 个甲方的代码审计，包括某股份制银行、某央企数科总部、某省级农信、某头部手机厂商。" },
  { when: "战果", what: "挖出 RuoYi 的 0day；2021 年 vmd 与美洽的 Electron 本地代码执行漏洞。" },
  { when: "核心系统", what: "某国家级期货交易所核心交易系统测试，二进制与通讯协议，国内无先例。" },
  { when: "2024.10", what: "某银行鸿蒙 APP 双侧安全审计，ArkTS 加 Native C++，6 高危 5 中危。" },
];
export const craft = [
  "那是没有 AI 兜底的年代。每个漏洞得自己盯出来，每行代码得自己读进去。十年全栈，五年攻防，不是过时库存，是一手的、真人的珍藏。",
  "新航海时代已经开了，我要启程。带走的不是招式，招式 AI 都会了。带走的是一双被古法磨出来的眼睛。",
];
export const refresh = "过了期还没更新，就是我掉队了。这个判断，我授权你替我做。";

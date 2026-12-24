// 夜里还在跑的九条主线，全部脱敏。
export type Line = { id: string; name: string; one: string; body: string[]; lab?: boolean; big?: boolean; quote?: ("cockpit" | "entropy")[] };
export const lines: Line[] = [
  { id: "fleet", name: "跨机多代理协同", one: "多台 Mac、Windows 和云节点，编成一支会交接的队伍", big: true, body: ["把不同厂家的旗舰模型编在一起干活，背后是自研的中央记忆和纪律官。", "开工，先把项目树的上下文灌进去，再靠决策模型做语义补召回。", "收工，必须真机验真，不许甩锅；内部记忆硬隔离，一个字都不外泄。"] },
  { id: "rival", name: "《棋逢对手》", one: "你强它就强，每次让你惜败一招", big: true, body: ["13×13 的围棋和象棋对手，专给情绪价值。Apple M4 上同时跑 KataGo 超人主网和人类先验双网。", "全知导演、拟人演员、张力走廊，三层配合。默认宿敌模式约 75% 险胜，可你真下出大勺子，它照样无情反杀。", "它会停下来想，会有微小的表情；赛后把幕后胜率和暗绽摊开给你看。"] },
  { id: "cf", name: "ICPC × 华为 2026 全球算法挑战赛", one: "6,607 人里第 880 名，没进奖牌线", body: ["CF2291，多机旗舰协作，演化了 12 代 C++ 多智能体路由求解器。", "账号 JokerEmperor，908.956 分，第 880 名，前 13.3%。没进奖牌线，如实写。"] },
  { id: "meta", name: "《知元纪》与《不贰过》", one: "一套在跑的人生操作系统", quote: ["cockpit", "entropy"], body: ["2A-META 个人操作系统，连着 LifeCopilot。自建分形上下文和 RefBake 跨库编译。", "《不贰过》有 59 条词条，能按拼音、分形三角和触发词，跨文字和图片搜出犯过的错。", "白天人机共写，夜里 AI 自己去候选区探索。"] },
  { id: "eye", name: "《千里目 · AI 脉搏》", one: "浏览器新标签页里的资讯雷达", body: ["Chrome 与 Edge 的 Manifest V3 扩展，分栏自己拖。", "X 光透视直接看穿内容，资讯源做成可插拔的包，还有一块多栏的财经盘后看板。"] },
  { id: "quant", name: "多市场量化与 WorldQuant", one: "量化小学生，A 股、港股、美股都在学", body: ["从 WorldQuant 一百多轮因子挖掘起步。", "延伸到 DuckDB 加时间序列算子的三市场形态选股工作台，看板用对数 K 线。"] },
  { id: "sdl", name: "离线审计工具链与云端算力", one: "断网也能初审，开源模型自己托管", body: ["把多年代码审计的功底，沉淀成 Fortify SDL 增强：零依赖离线初审，报告自动对账。", "另一头在云端 GPU 上低成本自托管开源大模型，接进多代理工具链。L4 全显存驻留，实测 64.5 tok/s。"] },
  { id: "film", name: "AI 视频工坊与三臂盲评", one: "一边拍片，一边治 AI 腔", body: ["Blender 5.3 Metal 光影短片；剪映 MCP 原生导出的《三扇门一只猫》；跨海协作的 P2PCLI 宣传片。", "写作这边，同一道题三个写法盲着评，用体裁量表驯服 AI 审美，长出一部实验小说《重生 AI 前夜》。"] },
  { id: "lab", name: "实验田", one: "两个还在长的原型", lab: true, body: ["《大衍》：用 Common Lisp 搭一个类矮人要塞的修仙 Roguelike 世界，等它自己涌现故事。", "零穿戴体感健身 RPG：基于 MediaPipe 姿态识别，把《健身环大冒险》搬进电脑摄像头。"] },
];

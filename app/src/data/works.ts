// 五件点得开的作品。
import { entries } from "./entries";

export type Work = {
  id: string; name: string; short: string; url: string; cta: string; season: string; ground: string; ink: string;
  headline: string; lede: string; facts: { k: string; v: string }[]; stack: string[]; credit?: string; story?: string;
};
export const works: Work[] = [
  {
    ...entries[0], cta: "打开降智雷达",
    season: "2026.12 当季旗舰 · v6.0", ground: "#0D1B33", ink: "#E6EEF6",
    headline: "专治大模型偷偷降智", lede: "每天一套防背题的随机考卷，答案在本地算好。把模型的回复贴回来，一眼看出它今天有没有缩水。",
    facts: [
      { k: "三轨统考", v: "物理承托链、零标点套娃、暗度陈仓的需求伪装，参数每天换，背题没用" },
      { k: "粘贴验伤", v: "整段回复直接贴，自动剥掉废话，提出源码或截图" },
      { k: "本地真值", v: "鸽巢矩阵与沃森四卡先算好标准答案，再拿来对照" },
      { k: "双模型 PK", v: "同一张卷子，两个模型并排交，出一份战报" },
      { k: "监测站导航", v: "收着 17 个查模型降智的站" },
    ],
    stack: ["React 19", "Tailwind v4", "Convex"],
  },
  {
    ...entries[1], cta: "去落一句诗",
    season: "2026.11 当季旗舰", ground: "#A9341F", ink: "#FBEFDC",
    headline: "一首诗，落成一盘俄罗斯方块", lede: "2024 年 6 月 10 日我想出来的规则：数一个字的笔画，除以七取余，余几就落哪一块。口诀是「一一一二二二四」。",
    facts: [
      { k: "游心 · 闭眼听弈", v: "戴上耳机闭上眼，五根弦报盘面，说话或手势落子，车上吵也能玩" },
      { k: "四档", v: "练习、标准、盲算、心算，从看着盘面到全在脑子里" },
      { k: "样子", v: "宣纸水墨，盖一方「崇文」红印" },
    ],
    stack: ["原创规则", "严崇文 2024-06-10"],
  },
  {
    ...entries[2], cta: "看仓库与安装包",
    season: "2026.12 当季旗舰 · v0.2.5", ground: "#2E6F8E", ink: "#FFFFFF",
    headline: "右键一按，八个方向", lede: "Windows 上跨软件的超级面板，还有一个 Obsidian 兄弟插件，两边互不绑死。",
    facts: [
      { k: "八方向轮盘", v: "右键长按、中键、侧键都能叫出来" },
      { k: "跨段落选字", v: "选多长都不截断" },
      { k: "并排小窗", v: "Chrome 或 Edge 以应用模式并排打开，看完一点别处就收，还复用登录态" },
      { k: "微动作浮窗", v: "识字、扫二维码，一点都不挡画面" },
    ],
    stack: ["Rust", "Tauri v2", "2026-12-23 发布"],
  },
  {
    ...entries[3], cta: "进工作台",
    season: "2026.07 前季经典", ground: "#7D5F1A", ink: "#FFF3D6",
    headline: "从一句话，到一部短剧", lede: "حكاية 是阿拉伯语的「故事」。面向中东、北非和拉美的 AI 短剧全流程工作台，八条路由全部静态预渲染。",
    facts: [{ k: "一条产线", v: "剧本、分镜、3D 导演台、方言配音、逐国合规预检" }],
    stack: ["Next.js 14", "three.js", "xyflow"],
    story: "署名：导演。这是我指挥 Fable 5 做的。我的活儿是知道该派谁去，以及看一眼就知道它做得好不好。能认出好，是我从古法时代带出来的东西。源码不公开，只开放这座静态站。",
  },
  {
    ...entries[4], cta: "进展馆",
    season: "Code2Video", ground: "#B4566F", ink: "#FFFFFF",
    headline: "60 秒动画，全是代码画的", lede: "18 个 Python 文件，一共 89.5 KB，画出一分钟 1080p 的新海诚风春天。我把它拆开，做成了能动手看的展馆。",
    facts: [
      { k: "镜头时间轴", v: "六段镜头，逐段讲怎么画的" },
      { k: "图层舞台", v: "2.5D 视差，每一层都能拖" },
      { k: "钢琴原声", v: "48kHz 物理建模合成，页面里直接播" },
    ],
    stack: ["Python", "OpenGL 3.3", "Apple M4 复现"],
    credit: "原提示词与动画代码：LINUX DO #3349216 · Cat3795（周同学）。我做的是源码深度解析、Apple M4 本机复现和互动解剖展馆。",
  },
];
export const hekayaRoutes = [
  { path: "", label: "首页", desc: "从一句话，到一部短剧", shot: "home" },
  { path: "studio/canvas", label: "画布工作流", desc: "剧本到成片的节点编排", shot: "studio-canvas" },
  { path: "studio/director", label: "3D 导演台", desc: "镜位与走位", shot: "studio-director" },
  { path: "studio/cast", label: "主体库", desc: "角色一致性管理", shot: "studio-cast" },
  { path: "studio/dubbing", label: "配音间", desc: "方言配音与字幕", shot: "studio-dubbing" },
  { path: "studio", label: "创作工作台", desc: "项目总览", shot: "studio" },
  { path: "app", label: "观众端", desc: "消费侧体验", shot: "app" },
  { path: "console", label: "运营驾驶舱", desc: "产能与投放", shot: "console" },
];
/** 笔落方块的规则：笔画数除以 7 取余，对应七种方块（x 向右，y 向下） */
export const strokeShapes: Record<number, { name: string; cells: [number, number][] }> = {
  1: { name: "一左", cells: [[0, 0], [1, 0], [2, 0], [0, 1]] },
  2: { name: "一中", cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  3: { name: "一右", cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  4: { name: "二左", cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  5: { name: "二中", cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  6: { name: "二右", cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  0: { name: "四竖", cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
};
export const strokeLine = [["白", 5], ["日", 4], ["依", 8], ["山", 3], ["尽", 6]] as [string, number][];
export const strokeName = [["严", 7], ["崇", 11], ["文", 4]] as [string, number][];

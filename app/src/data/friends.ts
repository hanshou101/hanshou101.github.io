// 五位朋友。lamp 取自各自站点的主色。
export type Friend = { id: string; name: string; url: string; host: string; lamp: string; who: string; tie: string };
export const friends: Friend[] = [
  { id: "alskai", name: "小开 ALSKai", url: "https://alskai.com/", host: "alskai.com", lamp: "#F08A2C", who: "船舶工程师转跨境电商，又转成 AI Agent 创作者。133 篇长文、7 个开源工具、4 部代码与 AI 动画。", tie: "GPT-6 发布夜那篇实测长稿，我也在场出了力。这次改版，就是被他的站逼出来的。" },
  { id: "yanbo", name: "Yanbo", url: "https://yanbo.dev/", host: "yanbo.dev", lamp: "#4C8DF6", who: "五年剪辑师转独立开发，把个人站盖成了一栋像素大楼。", tie: "我兵器谱里的新工具多半来自 Yanbo 的推荐，信条是「谁好用用谁，不绑定」。Yanbo 站里二楼的橘猫画框，装着写给我的一封千字长信，说我「自称小学生，却把硬骨头啃透、把善意留给朋友的同行者」，也没忘了说我的主页「偶尔落了灰」。" },
  { id: "forrest", name: "Forrest", url: "https://www.ilovebinglu.cn/", host: "ilovebinglu.cn", lamp: "#F4F7FB", who: "开源加密远控 P2PCLI 的作者。", tie: "「登山者」这个标签，是 Forrest 先贴给我的。我给 P2PCLI 做过三波打磨，正在一起做宣传片。" },
  { id: "falcon", name: "Falcon · Cortex", url: "https://www.yscopy.cn/", host: "yscopy.cn", lamp: "#7BE33A", who: "摄影家兼独立开发者，死磕本地优先的个人数字大脑 Cortex。", tie: "我给 Cortex 做过一轮功能与安全审计，还通宵打通了 Windows 兼容层。Falcon 也大方借过我机器。" },
  { id: "digua", name: "地瓜", url: "https://digua.moe/", host: "digua.moe", lamp: "#4FC38A", who: "写了十一年博客。开源作品有 ChatLab（5,700+ Stars）、CODE996、vue-danmaku。", tie: "DeepSeek Harness 的内测先锋，身上有早期互联网那股纯粹的极客气。" },
];
/** 哥俩聊 AI：保持克制 */
export const duo = {
  name: "哥俩聊 AI", state: "正在孵化", lede: "与拍档共创的早期 AI 实践与内容探索。",
  lines: [
    { t: "内容与实践", d: "用大白话拆前沿模型，做创意整活，也替大家实测避坑。" },
    { t: "顺手自研", d: "给远端协作做的频道协同，还有视频逐秒画笔批注的审片台，框住画面里要改的地方，意见直接喂给 AI。" },
  ],
  accounts: [{ k: "抖音", v: "78107616007" }, { k: "小红书", v: "94475045940" }],
};

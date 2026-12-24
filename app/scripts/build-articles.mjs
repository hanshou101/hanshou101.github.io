// 把四篇长文编译成站内阅读版。正文一字不改；mermaid 图改成手排的因果链。
import fs from 'node:fs'; import path from 'node:path'; import { marked } from 'marked';
const root = path.resolve(import.meta.dirname, '..');
const lane = (cls, items) => `<div class="lane ${cls}">${items.map((t) => `<p>${t}</p>`).join('')}</div>`;
const FLOW = [
  { cap: 'AI 降本下的价值分化：奈特风险层与奇异品评判装置', html: lane('lead', ['AI 算力与自动验证：执行成本每年 4× 坍缩']) + '<div class="fork">' + lane('cold', ['可验证赛道：规格书、评分表、历史回测', '压缩成奈特风险（Risk）', '供给泛滥，超额利润趋近于 0']) + lane('warm', ['奇异品领域：多维、品质不确定、不可通约', '买方筛选焦虑剧增：信任成本远高于生产成本', '五大评判装置：网络、称谓、向导、榜单、汇流场域', '结构性权力：定价权、收租与超额利润']) + '</div>' },
  { cap: '过度清晰化与僵化陷阱的因果闭环', html: lane('lead', ['高度可读性追求：单一指标优化']) + '<div class="fork">' + lane('cold', ['暴力多样性衰减：压缩噪声', '现场智慧萎缩：Mētis 被 Technē 取代']) + lane('cold', ['零容错即时清零：上午 10 点原则', '压制偏误，加上隐性燃料累积']) + '</div>' + lane('lead', ['第一代周期大胜：工程韧性极大化、效率飙升', '跌入僵化陷阱：系统变呆板、失去自适应力', '打上森林卫生学补丁（挂鸟箱、养蚂蚁），进一步锁死多样性，回到上一步']) + lane('warm', ['遇上结构性环境相变：第二代系统性崩溃（森林死亡、树冠大火）']) },
  { cap: 'AI 零成本冲击下的信号均衡分叉', html: lane('lead', ['AI 将表层成品成本压向零', '是否仍满足单交条件？']) + '<div class="fork">' + lane('cold', ['否：真专家与模仿者成本趋同', '混同均衡：外观高度雷同', '买方触发柠檬折价与 AI 味排斥', '流量贬值、信任流失、被迫卷低价']) + lane('warm', ['是：对自身低成本、对模仿者极高成本', '分离均衡：非对称昂贵信号', '触发人脑 CREDs 信任更新', '建立稀缺溢价与长期合作护城河']) + '</div>' },
  { cap: '保护带自锁，与进步纲领、退化纲领的分叉', html: lane('lead', ['现实反馈未达预期（反常信号）', '归因分叉口：迪昂–蒯因困境']) + '<div class="fork">' + lane('cold', ['高能力实干派的肌肉记忆：锁定硬核不动', '深挖局部根因：查日志、找 Bug、调参数、补规则', '保护带打上补丁，局部指标回升', '只会事后解释上次为何没成：退化纲领自锁，叠加 AI 100x 修补速度，再来一圈']) + lane('warm', ['制度化硬核审讯（ACH 矩阵）', '列出互斥竞争假设，专找高诊断性证伪证据', '在预设阈值下暂停保护带施工，重审硬核', '涌现计划外的新奇事实：进步纲领，你找到了海王星']) + '</div>' },
];
const META = [
  { id: 'ruler', short: '从「最强解题手」到「造尺者」', hit: '奈特', year: '1921' }, { id: 'legibility', short: '清晰化的陷阱', hit: '斯科特', year: '1998' },
  { id: 'cheapness', short: '廉价的诅咒', hit: '扎哈维', year: '1975' }, { id: 'belt', short: '保护带的幻觉', hit: '拉卡托斯', year: '1970' }];
const files = fs.readdirSync(path.join(root, 'materials/articles')).filter((f) => f.endsWith('.md')).sort();
const out = files.map((f, i) => {
  let md = fs.readFileSync(path.join(root, 'materials/articles', f), 'utf8');
  const title = md.match(/^# (.+)$/m)[1]; const field = md.match(/跨学科切入\*\*[：:]\s*([^｜]+)/)[1].trim(); const date = md.match(/日期\*\*[：:]\s*([\d-]+)/)[1];
  md = md.replace(/^# .+$/m, '').replace(/^> \*\*跨学科切入.+$/m, '');
  md = md.replace(/```mermaid[\s\S]*?```/g, () => `<figure class="flow">${FLOW[i].html}<figcaption>${FLOW[i].cap}</figcaption></figure>`);
  md = md.replace(/(\n---\s*){2,}/g, '\n---\n').replace(/^\s*---\s*$/m, (m) => m);
  // CommonMark 的强调规则认不出紧贴中文标点的星号，这里先手动换掉
  md = md.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/gm, '$1<em>$2</em>');
  let html = marked.parse(md, { gfm: true });
  html = html.replace(/^\s*(<hr>\s*)+/, '').replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>').replace(/<code>https?:\/\/([^<]+)<\/code>/g, (_, u) => `<a href="https://${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  const words = md.replace(/[\s\p{P}]/gu, '').length;
  return { ...META[i], title, field, date, min: Math.max(5, Math.round(words / 620)), html };
});
const meta = out.map(({ html, ...m }) => m);
fs.writeFileSync(path.join(root, 'src/data/articles.ts'), `// 由 scripts/build-articles.mjs 生成，勿手改。\nexport const HTML: string[] = ${JSON.stringify(out.map((o) => o.html))};\n`);
fs.writeFileSync(path.join(root, 'src/data/articles-meta.ts'), `// 由 scripts/build-articles.mjs 生成，勿手改。\nexport const ARTICLES = ${JSON.stringify(meta, null, 1)};\n`);
console.log(meta);

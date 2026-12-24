// 所有用「崇文刀宋」排的文字。重做字体与构建检查都从这里取字表。
import { axiom, craft, lasting, zeroed } from "./archive";
import { essays } from "./essays";
import { duo, friends } from "./friends";
import { knots } from "./lineage";
import { lines } from "./lines";
import { coBuild, repoGroups } from "./repos";
import { quotes } from "./quotes";
import { sections, site } from "./site";
import { tableGroups, tableWorks } from "./tables";
import { works } from "./works";
export const headingTexts = (): string[] => [
  site.name, site.nick, site.claimFull, ...site.claim, ...site.sub, ...site.hint, ...site.roles, site.rolesNote, site.colophon,
  ...sections.flatMap((s) => [s.title, s.nav, s.light, s.clock]), ...Object.values(quotes).flatMap((q) => [q.text, q.from]),
  ...works.flatMap((w) => [w.name, w.headline, w.short]), ...repoGroups.map((g) => g.title), coBuild.title,
  ...tableGroups.map((g) => g.label), ...tableWorks.flatMap((t) => [t.name, t.line]), ...knots.map((k) => k.name),
  ...axiom, ...lasting.map((a) => a.name), ...zeroed.map((z) => z.what), ...essays.flatMap((e) => [e.title, e.hook]),
  ...lines.flatMap((l) => [l.name, l.one]), ...friends.map((f) => f.name), duo.name, duo.state,
  "白日依山尽EK89", "交出去的，收得回来每月派出多少后半夜谁在干活找到我人单", "一根绳，两股拧成", "会归零的不折旧的战史，用过去时写", ...craft, knots[0].text, "一更二更三更四更五更子丑寅卯辰巳午未申酉戌亥时", "目录路线图看准数单灯石头添块今天已有还能明天再来簿子第一行留给你签上了从头读直接看自省归零不折旧战史原型示意",
];

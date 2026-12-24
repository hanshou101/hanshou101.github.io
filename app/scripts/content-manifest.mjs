// 零遗漏清单：从数据层取出每一条该上屏的文字。
const load = (n) => import(`../src/data/${n}.ts`);
export async function manifest() {
  const [site, works, repos, tables, lineage, archive, essays, lines, friends, contact, tele, q] = await Promise.all(["site", "works", "repos", "tables", "lineage", "archive", "essays", "lines", "friends", "contact", "telemetry", "quotes"].map(load));
  const n = (x) => x.toLocaleString("en-US");
  return [
    ...site.site.roles, site.site.rolesNote, site.site.colophon, ...site.sections.map((s) => s.title), ...Object.values(q.quotes).flatMap((q) => [q.text, q.from]),
    ...works.works.flatMap((w) => [w.name, w.headline, w.lede, ...w.facts.flatMap((f) => [f.k, f.v]), ...w.stack, w.credit ?? "", w.story ?? ""]), ...works.hekayaRoutes.map((r) => r.label),
    ...repos.repoGroups.flatMap((g) => [g.title, ...g.repos.flatMap((r) => [r.name, r.what])]), repos.coBuild.title, repos.coBuild.lede, ...repos.coBuild.waves,
    ...tables.tableGroups.map((g) => g.label), ...tables.tableWorks.flatMap((t) => [t.name, t.event, t.line, ...t.facts]),
    ...lineage.knots.flatMap((k) => [k.name, k.text]), lineage.handoff.text, ...lineage.cockpit, lineage.plugins,
    ...archive.axiom, ...archive.zeroed.flatMap((z) => [z.what, z.made, z.zero, z.note]), ...archive.lasting.flatMap((l) => [l.name, l.text]), ...archive.record.map((r) => r.what), ...archive.craft, archive.refresh,
    essays.essaysIntro, ...essays.essays.flatMap((e) => [e.title, e.field, e.hook]), ...lines.lines.flatMap((l) => [l.name, l.one, ...l.body]),
    ...friends.friends.flatMap((f) => [f.name, f.who, f.tie]), friends.duo.name, friends.duo.lede, ...friends.duo.lines.flatMap((l) => [l.t, l.d]), ...friends.duo.accounts.map((a) => a.v),
    contact.contact.email, ...tele.era1.byYear.flatMap((y) => [n(y.n), y.note]), n(tele.era1.commits), String(tele.era1.activeDays), String(tele.era1.tools), String(tele.era1.files),
    n(tele.era2.tasks), n(tele.era2.closed), "81.2%", "16.9%", "32.6%", tele.era2.weekPeak.week, ...tele.era2.monthly.map((m) => String(m.n)), ...tele.hours.map(String),
  ].filter(Boolean);
}

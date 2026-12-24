import { lazy, Suspense, useEffect, type ComponentType } from "react";

/** 元素快到眼前（提前约一屏半）才放行；地址直接指向它时立刻放行 */
const near = (id: string) => new Promise<void>((go) => {
  const el = document.getElementById(id);
  if (!el || typeof IntersectionObserver === "undefined") { go(); return; }
  const aimed = () => location.hash.startsWith(`#${id}/`) || (id === "study" && location.hash.startsWith("#read/"));
  const done = () => { io.disconnect(); removeEventListener("hashchange", check); go(); };
  const check = () => { if (aimed()) done(); };
  const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) done(); }, { rootMargin: "150% 0px" });
  io.observe(el);
  addEventListener("hashchange", check);
  check();
});
/** 段落脚本下载失败：放弃折叠态，让预渲染好的内容全部展开，继续可读 */
const unfold = () => { document.documentElement.classList.remove("js"); return new Promise<never>(() => {}); };

/** 脚本接管后在段落上留个记号，验收时靠它判断可以操作了 */
function Ready({ id }: { id: string }) {
  useEffect(() => { document.getElementById(id)?.setAttribute("data-ready", ""); }, [id]);
  return null;
}
/** 预渲染时直接出全文；浏览器里先显示那份内容，等读者靠近再下载脚本接管 */
export function island(id: string, load: () => Promise<ComponentType>) {
  const Part = lazy(() => (import.meta.env.SSR ? load() : near(id).then(load).catch(unfold)).then((C) => ({ default: C })));
  return function Island() { return <Suspense fallback={null}><Part /><Ready id={id} /></Suspense>; };
}

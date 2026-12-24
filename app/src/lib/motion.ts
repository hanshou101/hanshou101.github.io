import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (f: () => void) => {
  const m = matchMedia(query);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
/** 是否要求减少动态。服务端按「不减少」渲染，默认态本来就是终态 */
export const useCalm = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);

/** 元素进入视野（可提前若干像素）。不支持观察器时直接当作已进入 */
export function useNear<T extends Element>(margin = "0px", once = true) {
  const ref = useRef<T>(null), [near, set] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { set(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { set(true); if (once) io.disconnect(); } else if (!once) set(false);
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin, once]);
  return [ref, near] as const;
}

/** 滚动或缩放时每帧至多回调一次 */
export function onFrame(cb: () => void) {
  let id = 0;
  const ask = () => { if (!id) id = requestAnimationFrame(() => { id = 0; cb(); }); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  cb();
  return () => { cancelAnimationFrame(id); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
}

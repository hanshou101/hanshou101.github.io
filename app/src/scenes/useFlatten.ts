import { useEffect, type RefObject } from "react";
import { counts } from "../data/telemetry";
import { onFrame } from "../lib/motion";
import { buildMountain, canPaint } from "./build";
import { cameras, inks, type Camera, type V3 } from "./inks";
import type { Mountain } from "./mountain";
import { LX } from "./terrain";

/** 立面底图的取景：上下各看到多少世界高度。静态图与画布共用，标注才能对得上 */
export const VIEW = { mid: 1.5, half: 14.65 / (1080 / 470) / 2.9 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 从首屏机位到立面图：镜头转正、拉远、收窄视角，立体的山就被压平成图表 */
function cameraAt(e: number, canvas: DOMRect, box: DOMRect): Camera {
  const h = cameras.desktop, fov0 = h.fov!, off = h.eye.map((v, i) => v - h.to[i]) as V3, dist = Math.hypot(...off);
  const unit = LX / box.width, stretch1 = (box.height / (VIEW.half * 2)) * unit;
  const cx = (canvas.width / 2 - (box.left - canvas.left + box.width / 2)) * unit;
  const cy = VIEW.mid + ((box.top - canvas.top + box.height / 2 - canvas.height / 2) * unit) / stretch1;
  const view0 = 2 * dist * Math.tan((fov0 * Math.PI) / 360), view1 = canvas.height * unit;
  const dir = off.map((v, i) => mix(v / dist, i === 2 ? 1 : 0, e)) as V3, len = Math.hypot(...dir);
  const fov = Math.exp(mix(Math.log(fov0), Math.log(2), e)), view = Math.exp(mix(Math.log(view0), Math.log(view1), e));
  const far = view / 2 / Math.tan((fov * Math.PI) / 360), to: V3 = [mix(h.to[0], cx, e), mix(h.to[1], cy, e), 0];
  return { eye: to.map((v, i) => v + (dir[i] / len) * far) as V3, to, fov, stretch: mix(1, stretch1, e) };
}

/** 量年的放平转场。画不了就什么都不做，页面保持标注完整的静态立面图 */
export function useFlatten(pin: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>, hill: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const P = pin.current, S = stage.current, B = hill.current, C = canvas.current;
    if (!P || !S || !B || !C) return;
    if (!canPaint()) { P.dataset.flat = ""; return; }
    let m: Mountain | null = null, stop = () => {}, last = -1, live = false, dead = false;
    const paint = () => {
      const r = P.getBoundingClientRect(), room = r.height - innerHeight;
      if (!m || r.bottom < -40 || r.top > innerHeight + 40) return;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, room)));
      // 读者正停在中间时先不接管，免得画面突然跳一下
      if (!live) { if (p > 0.02 && p < 0.98) return; live = true; S.dataset.live = ""; }
      const dpr = Math.min(devicePixelRatio, 1.5), w = Math.round(S.clientWidth * dpr), h = Math.round(S.clientHeight * dpr);
      const resized = C.width !== w || C.height !== h;
      if (!resized && Math.abs(p - last) < 0.0006) return;
      if (resized) { C.width = w; C.height = h; }
      last = p;
      const e = ease(0.08, 0.62, p);
      m.draw({ camera: cameraAt(e, S.getBoundingClientRect(), B.getBoundingClientRect()), ink: inks.dusk, haze: 0.5 * (1 - e) });
      S.style.setProperty("--axis", ease(0.6, 0.86, p).toFixed(3));
    };
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      buildMountain(C, "years", counts).then((built) => {
        if (dead) { built?.dispose(); return; }
        if (!built) { P.dataset.flat = ""; return; }
        m = built;
        C.addEventListener("webglcontextlost", () => { m = null; delete S.dataset.live; S.style.removeProperty("--axis"); P.dataset.flat = ""; }, { once: true });
        stop = onFrame(paint);
      });
    }, { rootMargin: "200% 0px" });
    io.observe(P);
    return () => { dead = true; io.disconnect(); stop(); m?.dispose(); };
  }, [pin, stage, hill, canvas]);
}

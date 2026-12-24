import { useEffect, useRef, type RefObject } from "react";
import { hours } from "../data/telemetry";
import { buildMountain, canPaint } from "./build";
import { cameras, type Ink, type V3 } from "./inks";
import { lampRoute } from "./lamps";
import type { Mountain } from "./mountain";

/** 夜景取景的上下范围，标注与静态图共用 */
export const NVIEW = { mid: 1.55, half: 14.65 / (1296 / 470) / 2.6 };
const base = { sun: [-0.4, 0.7, 0.6] as V3, snow: 1.3, mist: [0.12, 0.62] as [number, number], far: "#1E3D53" };
const looks: Record<string, Ink> = {
  night: { ...base, paper: "#9FB9C4", lit: "#3F6A7D", mid: "#1F4259", dark: "#0E2236" },
  dawn: { ...base, paper: "#FCE3D4", lit: "#D9756A", mid: "#50658A", dark: "#17304F" },
  day: { ...base, paper: "#DCEBE7", lit: "#79ABA8", mid: "#3A6E7B", dark: "#173F50" },
  dusk: { ...base, paper: "#F0D2C9", lit: "#B5606F", mid: "#5D5480", dark: "#232247" },
};
const keys: [number, keyof typeof looks][] = [[0, "night"], [4, "night"], [5.6, "dawn"], [7.6, "day"], [16.6, "day"], [18.6, "dusk"], [20.4, "night"], [24, "night"]];
/** 某个钟点的天色由哪两档墨按什么比例调出来 */
export function skyAt(h: number) {
  const i = Math.max(0, keys.findIndex(([t], k) => h >= t && h <= (keys[k + 1]?.[0] ?? 24))), [t0, a] = keys[i], [t1, b] = keys[Math.min(i + 1, keys.length - 1)];
  return { a, b, t: t1 > t0 ? (h - t0) / (t1 - t0) : 0 };
}
const blend = (x: string, y: string, t: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(x.slice(i, i + 2), 16) * (1 - t) + parseInt(y.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const inkAt = (h: number): Ink => { const { a, b, t } = skyAt(h), p = looks[a], q = looks[b]; return { ...base, paper: blend(p.paper, q.paper, t), lit: blend(p.lit, q.lit, t), mid: blend(p.mid, q.mid, t), dark: blend(p.dark, q.dark, t) }; };

/** 夜山画布。k 是从正午数起的第几个钟头；now 控制点亮到哪一刻 */
export function useNight(box: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, k: number, onReady: () => void) {
  const api = useRef<{ paint: (hour: number, pick: number, now?: number) => void } | null>(null), want = useRef(k);
  want.current = k;
  useEffect(() => {
    const B = box.current, C = canvas.current;
    if (!B || !C || !canPaint()) return;
    let m: Mountain | null = null, dead = false, last: [number, number, number] = [0, -1, 99];
    const paint = (hour: number, pick: number, now = 99) => {
      if (!m) return;
      last = [hour, pick, now];
      const dpr = Math.min(devicePixelRatio, 1.75), w = Math.round(B.clientWidth * dpr), h = Math.round(B.clientHeight * dpr);
      if (C.width !== w || C.height !== h) { C.width = w; C.height = h; }
      m.draw({ camera: { ...cameras.night, stretch: 14.65 / (w / h) / NVIEW.half }, ink: inkAt(hour), lampSize: 3.5 * dpr * Math.min(1.35, B.clientWidth / 1296), now, pick });
    };
    const resize = () => paint(...last);
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      buildMountain(C, "hours", hours).then((built) => {
        if (dead) { built?.dispose(); return; }
        if (!built) return;
        m = built;
        m.setLamps(lampRoute(hours));
        C.addEventListener("webglcontextlost", () => { m = null; api.current = null; delete B.dataset.live; }, { once: true });
        api.current = { paint };
        paint((want.current + 12) % 24, want.current);
        B.dataset.live = "";
        addEventListener("resize", resize);
        onReady();
      });
    }, { rootMargin: "150% 0px" });
    io.observe(B);
    return () => { dead = true; io.disconnect(); removeEventListener("resize", resize); m?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return api;
}

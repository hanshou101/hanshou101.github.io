import { createMountain, type Mountain } from "./mountain";

/** 后台算地形，再建一座山。任何一步不成就返回 null，页面继续用静态底图 */
export function buildMountain(canvas: HTMLCanvasElement, kind: "years" | "hours", data: number[]): Promise<Mountain | null> {
  return new Promise((done) => {
    try {
      const w = new Worker(new URL("./terrain.worker.ts", import.meta.url), { type: "module" });
      const end = (m: Mountain | null) => { clearTimeout(t); w.terminate(); done(m); };
      const t = setTimeout(() => end(null), 15000);
      w.onerror = () => end(null);
      w.onmessage = (e: MessageEvent<Float32Array>) => {
        const m = createMountain(canvas);
        m?.setTerrain(e.data);
        end(m);
      };
      w.postMessage({ kind, data });
    } catch { done(null); }
  });
}
/** 只在够宽、允许动态、支持 WebGL2 且没开省流时启用画布 */
export const canPaint = (minWidth = 1000) =>
  innerWidth >= minWidth && !matchMedia("(prefers-reduced-motion: reduce)").matches && typeof Worker !== "undefined" && "WebGL2RenderingContext" in window &&
  !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

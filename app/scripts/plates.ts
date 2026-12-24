// 拍版画用的取景页：与站内共用同一套地形、着色器、墨色与机位。
import heat from "../src/data/heat.json";
import { cameras, inks } from "../src/scenes/inks";
import { createMountain } from "../src/scenes/mountain";
import { hourPeaks, raise, yearPeaks } from "../src/scenes/terrain";
import { hours } from "../src/data/telemetry";
import { lampRoute } from "../src/scenes/lamps";

const q = new URLSearchParams(location.search), view = (q.get("view") ?? "desktop") as keyof typeof cameras;
const cv = document.getElementById("c") as HTMLCanvasElement;
if (view as string === "sky") {
  // 天空：横向木纹的四段晕染，压成窄图后横向拉伸使用
  const x = cv.getContext("2d")!, w = (cv.width = innerWidth), h = (cv.height = innerHeight);
  const stops: [number, string][] = [[0, "#17304F"], [0.2, "#1F3A5C"], [0.46, "#50658A"], [0.56, "#6F7391"], [0.64, "#DE9A8E"], [0.76, "#E3B7A9"], [1, "#E3B7A9"]];
  const g = x.createLinearGradient(0, 0, 0, h);
  stops.forEach(([a, c]) => g.addColorStop(a, c));
  const s = Math.sin, r = (n: number) => { const v = s(n * 91.7) * 43758.5; return v - Math.floor(v); };
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    const fade = y < h * 0.7 ? 1 : 0.55, n = r(y) * 0.6 + r(Math.floor(y / 3)) * 0.4;
    x.globalAlpha = Math.abs(n - 0.5) * 0.075 * fade; x.fillStyle = n > 0.5 ? "#fff" : "#0b1a2e";
    const x0 = r(y + 7) * w * 0.7 - w * 0.2; x.fillRect(x0, y, w * (0.5 + r(y + 3) * 0.9), 1 + (r(y + 5) > 0.7 ? 1 : 0));
  }
} else {
  const dpr = devicePixelRatio; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const m = createMountain(cv, 1)!, night = view === "night";
  m.setTerrain(raise(night ? hourPeaks(hours) : yearPeaks(heat.counts), night ? 1.9 : 1.02));
  if (night) m.setLamps(lampRoute(hours));
  m.draw({ camera: cameras[view], ink: inks[(q.get("ink") ?? "dawn") as keyof typeof inks], plate: +(q.get("plate") ?? 0), lampSize: night ? 4.6 * dpr : 0 });
}
document.title = "ready";

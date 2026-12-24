import { useEffect, useRef, useState } from "react";
import { sections } from "../data/site";
import { hours } from "../data/hours";
import { onFrame } from "../lib/motion";

const DAWN = sections[0].hour, H = 480;
const at = (h: number) => ((h - DAWN) / 24) * 100;
const ticks = Array.from({ length: 24 }, (_, i) => i + 6);

/** 天色尺：导航。24 根刻度的长短，是那个钟点真实派出的任务数。每一笔都按自己脚下的底色换墨 */
export function HourRuler({ onMap }: { onMap: () => void }) {
  const nav = useRef<HTMLElement>(null), lamp = useRef<HTMLElement>(null);
  const [here, setHere] = useState(0), [on, setOn] = useState(false);
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id));
    const theme = document.querySelector('meta[name="theme-color"]'), grounds = [...document.querySelectorAll<HTMLElement>("main [data-tone],footer[data-tone],footer [data-tone]")];
    const strokes = [...nav.current!.querySelectorAll<HTMLElement>("button,a,path")];
    return onFrame(() => {
      const mid = innerHeight * 0.45, tops = els.map((e) => (e ? e.getBoundingClientRect().top : Infinity));
      let i = 0;
      tops.forEach((t, k) => { if (t <= mid) i = k; });
      const next = tops[i + 1] ?? document.documentElement.getBoundingClientRect().bottom;
      const p = Math.min(1, Math.max(0, (mid - tops[i]) / Math.max(1, next - tops[i])));
      const h = sections[i].hour + ((sections[i + 1]?.hour ?? DAWN + 24) - sections[i].hour) * p;
      if (lamp.current) lamp.current.style.top = `${at(h)}%`;
      setHere(i);
      setOn(scrollY > innerHeight * 0.72);
      const el = els[i];
      if (el) theme?.setAttribute("content", getComputedStyle(el).getPropertyValue("--bar").trim() || "#17304F");
      if (innerWidth < 1200) return; // 窄屏没有尺身，「目录」自带实底
      const under = grounds.map((g) => ({ tone: g.dataset.tone, r: g.getBoundingClientRect() })).filter(({ r }) => r.right > innerWidth * 0.97);
      for (const s of strokes) {
        const b = s.getBoundingClientRect(), y = (b.top + b.bottom) / 2;
        const tone = under.filter(({ r }) => r.top <= y && r.bottom > y).pop()?.tone ?? "light"; // 没登记的只有首屏底部那片雾
        if (s.dataset.tone !== tone) s.dataset.tone = tone;
      }
    });
  }, []);
  return (
    <nav ref={nav} className="ruler" data-on={on || undefined} aria-label="天色尺" inert={!on}>
      <button type="button" className="ruler-map" onClick={onMap}>目录</button>
      <div className="ruler-body">
        <svg viewBox={`0 0 40 ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {ticks.map((h) => {
            const n = hours[h % 24], y = (at(h) / 100) * H;
            return <path key={h} d={`M${(34 - (n / 224) * 26).toFixed(1)} ${y.toFixed(1)}H40`} stroke="currentColor" strokeWidth={n > 170 ? 2.6 : 1.3} />;
          })}
        </svg>
        <ul>
          {sections.slice(1).map((s, i) => (
            <li key={s.id} style={{ top: `${s.id === "summit" ? 102 : at(s.hour)}%` }}>
              <a href={`#${s.id}`} aria-current={here === i + 1 ? "location" : undefined}><span>{s.clock}</span> {s.nav}</a>
            </li>
          ))}
        </ul>
        <i ref={lamp} className="ruler-lamp" />
      </div>
    </nav>
  );
}

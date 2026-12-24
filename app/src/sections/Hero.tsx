import { useEffect, useRef } from "react";
import sky from "../assets/plates/sky.webp";
import { Carved, Mark } from "../components/Mark";
import { Expiry } from "../components/Expiry";
import { sections, site } from "../data/site";
import { entries } from "../data/entries";

const files = import.meta.glob<string>("../assets/plates/[dm]*.{avif,webp}", { eager: true, query: "?url", import: "default" });
const src = (n: string, x: string) => files[`../assets/plates/${n}.${x}`];
const NAV = ["works", "years", "study", "night", "rope", "summit"];

/** 四块版叠成的山。页脚的次日日出用的是同一组图 */
export const Range = ({ lazy }: { lazy?: boolean }) => (
  <>
        {[1, 2, 3, 4].map((i) => (
          <picture key={i} className="plate" style={{ "--i": i } as React.CSSProperties}>
            <source media="(max-width: 899px), (max-aspect-ratio: 1/1)" srcSet={src(`m${i}`, "avif")} type="image/avif" />
            <source media="(max-width: 899px), (max-aspect-ratio: 1/1)" srcSet={src(`m${i}`, "webp")} type="image/webp" />
            <source srcSet={`${src(`d${i}-1440`, "avif")} 1440w, ${src(`d${i}`, "avif")} 1920w`} sizes="100vw" type="image/avif" />
        <source srcSet={`${src(`d${i}-1440`, "webp")} 1440w, ${src(`d${i}`, "webp")} 1920w`} sizes="100vw" type="image/webp" />
            <img src={src(`d${i}`, "webp")} alt="" width={1920} height={1200} loading={lazy ? "lazy" : undefined} fetchPriority={lazy ? "low" : i < 3 ? "high" : "auto"} />
          </picture>
        ))}
  </>
);

/** 首屏：山尖就是「不做 AI，玩 AI」中间那个逗号。四块版依次叠印 */
export function Hero({ onMap }: { onMap: () => void }) {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // 指针移动时版画轻微错动，像还没压实的纸
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let id = 0;
    const move = (e: PointerEvent) => {
      if (id || scrollY > innerHeight) return;
      id = requestAnimationFrame(() => {
        id = 0;
        scene.current?.style.setProperty("--px", (e.clientX / innerWidth - 0.5).toFixed(3));
        scene.current?.style.setProperty("--py", (e.clientY / innerHeight - 0.5).toFixed(3));
      });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(id); removeEventListener("pointermove", move); };
  }, []);
  return (
    <header className="hero" id="top" data-sec="top">
      <img className="hero-sky" src={sky} alt="" width={120} height={1200} decoding="async" />
      <h1 className="hero-title">
        <span className="vh">{site.claimFull}</span>
        <Carved line="left" className="wide" /><Carved line="right" className="wide" />
        <Carved line="leftM" className="tall" /><Carved line="rightM" className="tall" />
      </h1>
      <div className="hero-scene" ref={scene} aria-hidden="true">
        <Range />
      </div>
      <div className="hero-top">
        <a className="brand" href="#top" aria-label={site.name}><Mark /><Carved line="name" /></a>
        <Expiry className="hero-expiry" />
        <nav aria-label="主导航">
          {NAV.map((id) => <a key={id} href={`#${id}`}>{sections.find((s) => s.id === id)!.nav}</a>)}
        </nav>
        <a className="map-link" href="#map" onClick={(e) => { e.preventDefault(); onMap(); }}>目录</a>
      </div>
      <p className="hero-sub">{site.sub[0]}<br />{site.sub[1]}</p>
      <p className="hero-hint">{site.hint[0]}<br />{site.hint[1]}</p>
      <div className="hero-foot">
        <div className="hero-id">
          <p className="who">{site.name} · {site.nick}</p>
          <p>{site.roles[0]} · {site.roles[1]}<br />{site.roles[2]} · {site.roles[3]}</p>
          <p className="note">{site.rolesNote}</p>
        </div>
        <ul className="hero-go">
          {entries.map((w) => (
            <li key={w.id}><a href={w.url} target="_blank" rel="noopener noreferrer"><b>{w.name}</b><span>{w.short}</span></a></li>
          ))}
        </ul>
      </div>
    </header>
  );
}

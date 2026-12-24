import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Shot } from "../components/Shot";
import { quotes } from "../data/quotes";
import { works } from "../data/works";
import { FilmStrip } from "../demos/FilmStrip";
import { Layers } from "../demos/Layers";
import { RadialMenu } from "../demos/RadialMenu";
import { StrokeTetris } from "../demos/StrokeTetris";
import { Wason } from "../demos/Wason";
import "../styles/works.css";
import { Section } from "./Section";

const stage: Record<string, (url: string) => ReactNode> = {
  radar: () => <><Shot name="anti-ota-bench" alt="降智雷达实机画面：左边是随机考卷，右边是本地算好的标准答案" w={1120} h={700} /><Wason /></>,
  biluo: () => <><Shot name="biluo" alt="笔落方块实机画面：宣纸水墨界面，右上一方崇文红印" w={1120} h={700} /><StrokeTetris /></>,
  omni: () => <RadialMenu />,
  hekaya: (url) => <FilmStrip base={url} />,
  wind: () => <><Shot name="wind-tree" alt="风经过的地方动画截帧：蓝天下开满花的樱树" w={1028} h={348} /><Layers /></>,
};

/** 五条屏：一次展开一扇。没有脚本时五扇依次排开，全部可读 */
export function Works() {
  const [open, setOpen] = useState(0), tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const go = () => {
      const i = works.findIndex((w) => location.hash === `#works/${w.id}`);
      if (i >= 0) { setOpen(i); document.getElementById("works")?.scrollIntoView(); }
    };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  const pick = (i: number) => { setOpen(i); history.replaceState(null, "", `#works/${works[i].id}`); };
  const key = (e: KeyboardEvent, i: number) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const to = (i + d + works.length) % works.length;
    pick(to); tabs.current[to]?.focus({ preventScroll: true });
  };
  return (
    <Section id="works" lede="五件作品，全部真的在线。每一件都留了一小块，让你先上手。">
      <div className="screens">
        {works.map((w, i) => (
          <article key={w.id} className="screen" data-open={open === i ? "" : undefined} data-tone="dark" style={{ "--g": w.ground, "--k": w.ink } as React.CSSProperties}>
            <h3><button ref={(el) => { tabs.current[i] = el; }} type="button" aria-expanded={open === i} aria-controls={`screen-${w.id}`} onClick={() => pick(i)} onKeyDown={(e) => key(e, i)}><span className="screen-name">{w.name}</span><small>{w.short}</small></button></h3>
            <div className="screen-body" id={`screen-${w.id}`}>
              <div className="screen-in">
                <p className="season">{w.season}</p>
                <h4 className="screen-title">{w.headline}</h4>
                {w.credit && <p className="credit"><a href="https://linux.do/t/topic/3349216" target="_blank" rel="noopener noreferrer">{w.credit.split("。")[0]}</a>。{w.credit.split("。").slice(1).join("。")}</p>}
                <p className="screen-lede">{w.lede}</p>
                <div className={`stage-row ${w.id}`}>{stage[w.id](w.url)}</div>
                <dl className="facts">{w.facts.map((f) => <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>)}{w.story && <div className="story"><dt className="vh">导演手记</dt><dd>{w.story}</dd></div>}</dl>
                {w.id === "radar" && <blockquote><p>{quotes.dumb.text}</p><cite>{quotes.dumb.from}</cite></blockquote>}
                <p className="screen-go"><a className="btn" href={w.url} target="_blank" rel="noopener noreferrer">{w.cta} ↗</a><span>{w.stack.join(" · ")}</span></p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { essays } from "../data/essays";
import "../styles/read-font.css";
import "../styles/reader.css";

type Head = { id: string; text: string; sub: boolean };
const PAPER = "ycw-reader-paper";
const paper0 = () => { try { const p = localStorage.getItem(PAPER); if (p) return p; } catch { /* 隐私模式下忽略 */ } return matchMedia("(prefers-color-scheme: dark)").matches ? "lamp" : "day"; };

/** 全屏阅读器。正文取自页面里已预渲染的那一份，不另外请求 */
export default function Reader({ slug, self, onGone }: { slug: string; self: boolean; onGone: () => void }) {
  const box = useRef<HTMLDialogElement>(null), scroll = useRef<HTMLDivElement>(null), body = useRef<HTMLElement>(null), bar = useRef<HTMLElement>(null);
  const [heads, setHeads] = useState<Head[]>([]), [here, setHere] = useState(""), [paper, setPaper] = useState(paper0);
  const essay = useMemo(() => essays.find((e) => e.slug === slug)!, [slug]);
  const go = (id: string) => { const el = body.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`); if (el && scroll.current) { scroll.current.scrollTop = el.offsetTop - 18; el.focus({ preventScroll: true }); } };

  useEffect(() => {
    const d = box.current!, src = document.querySelector(`#full-${slug} .prose`);
    if (!d.open) d.showModal();
    let gone = false;
    const fill = (html: string) => {
      if (gone || !body.current) return;
      body.current.innerHTML = html;
      const hs = [...body.current.querySelectorAll<HTMLElement>("h2,h3")];
      hs.forEach((h) => { h.tabIndex = -1; h.id = "r-" + h.id; });
      setHeads(hs.map((h) => ({ id: h.id, text: h.textContent ?? "", sub: h.tagName === "H3" })));
      scroll.current!.scrollTop = 0;
      if (self) { const s = body.current.querySelector<HTMLElement>(".part.self h2"); if (s) go(s.id); }
    };
    if (src?.innerHTML) fill(src.innerHTML);
    else if (import.meta.env.DEV) import("./EssaySource").then((m) => fill(m.essayHtml(essay))); // 只有开发环境会走到这里
    return () => { gone = true; };
  }, [slug, self, essay]);

  const leave = () => {
    // 从本页点进来的就退一步；直接打开链接进来的，把地址改回书房
    if (history.state?.ycw === "read" || document.referrer.startsWith(location.origin)) history.back();
    else { history.replaceState(null, "", "#study"); onGone(); document.getElementById("study")?.scrollIntoView(); }
  };
  useEffect(() => { const d = box.current!; return () => { if (d.open) d.close(); }; }, []);
  const track = () => {
    const s = scroll.current!, room = s.scrollHeight - s.clientHeight;
    bar.current?.style.setProperty("--p", String(room > 0 ? Math.min(1, s.scrollTop / room) : 1));
    let now = "";
    body.current?.querySelectorAll<HTMLElement>("h2,h3").forEach((h) => { if (h.offsetTop - 120 <= s.scrollTop) now = h.id; });
    setHere(now);
  };
  const flip = () => { const p = paper === "day" ? "lamp" : "day"; setPaper(p); try { localStorage.setItem(PAPER, p); } catch { /* 隐私模式下忽略 */ } };
  const selfId = heads.find((h) => h.text.includes("自省"))?.id;
  return (
    <dialog ref={box} className="reader" data-paper={paper} aria-label={essay.title} onCancel={(e) => { e.preventDefault(); leave(); }}>
      <header className="reader-bar">
        <div className="reader-doors"><button type="button" onClick={() => { scroll.current!.scrollTop = 0; }}>从头读</button><button type="button" onClick={() => selfId && go(selfId)}>直接看自省</button></div>
        <button type="button" onClick={flip} aria-label={`换成${paper === "day" ? "灯下" : "日间"}纸色`}>{paper === "day" ? "灯下" : "日间"}</button>
        <button type="button" className="reader-close" onClick={leave}>合上</button>
        <i ref={bar} className="reader-progress" aria-hidden="true" />
      </header>
      <div className="reader-scroll" ref={scroll} onScroll={track} tabIndex={-1}>
        <nav className="reader-toc" aria-label="本文目录"><ol>{heads.map((h) => <li key={h.id} className={h.sub ? "sub" : undefined}><button type="button" aria-current={here === h.id ? "location" : undefined} onClick={() => go(h.id)}>{h.text}</button></li>)}</ol></nav>
        <article ref={body} className="prose" />
      </div>
    </dialog>
  );
}

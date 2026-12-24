import type { ReactNode } from "react";
import { section } from "../data/site";

/** 段落外壳：底色、钟点、大标题。每段正文自己排版 */
export function Section({ id, lede, children, className = "" }: { id: string; lede?: ReactNode; children?: ReactNode; className?: string }) {
  const s = section(id);
  return (
    <section id={id} data-sec={id} data-tone={s.tone} className={`sec ${className}`} aria-labelledby={`${id}-title`}>
      <header className="sec-head">
        <p className="sec-clock"><span>{s.clock}</span> {s.light}</p>
        <h2 id={`${id}-title`}>{s.title}</h2>
        {lede && <p className="lede">{lede}</p>}
      </header>
      {children}
    </section>
  );
}

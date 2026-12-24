import { lazy, Suspense, useEffect, useState } from "react";
import { covers } from "../components/Covers";
import { essayHtml } from "../components/EssaySource";
import { essays, essaysIntro } from "../data/essays";
import { selves } from "../data/selves";
import { quotes } from "../data/quotes";
import "../styles/study.css";
import { Section } from "./Section";

const Reader = lazy(() => import("../components/Reader"));
const wanted = () => { const m = /^#read\/([\w-]+)(\/self)?$/.exec(location.hash); return m && essays.some((e) => e.slug === m[1]) ? { slug: m[1], self: !!m[2] } : null; };

/** 书房：封面下直接放自省；全文已在页面里，阅读器只是更舒服的读法 */
export function Study() {
  const [at, setAt] = useState<ReturnType<typeof wanted>>(null);
  useEffect(() => {
    const sync = () => setAt(wanted());
    sync();
    addEventListener("hashchange", sync);
    addEventListener("popstate", sync);
    return () => { removeEventListener("hashchange", sync); removeEventListener("popstate", sync); };
  }, []);
  return (
    <Section id="study" lede={essaysIntro}>
      <blockquote className="study-quote"><p>{quotes.surface.text}</p><cite>{quotes.surface.from}</cite></blockquote>
      <blockquote className="study-quote small"><p>{quotes.why.text}</p><cite>{quotes.why.from}</cite></blockquote>
      <ul className="shelf">
        {essays.map((e) => (
          <li key={e.slug} className="book">
            <a className="book-cover" href={`#read/${e.slug}`} tabIndex={-1} aria-hidden="true">{covers[e.motif]()}</a>
            <h3><a href={`#read/${e.slug}`}>{e.title.split(/(「[^」]{1,9}」)/).map((t, i) => (i % 2 ? <span key={i} className="nw">{t}</span> : t))}</a></h3>
            <p className="hook">{e.hook}</p>
            <p className="field">{e.field}<br />约 {e.minutes} 分钟，{e.refs} 条一手溯源</p>
            <p className="self">{selves[e.slug]}</p>
            <p className="book-go"><a className="btn" href={`#read/${e.slug}`}>读全文</a></p>
          </li>
        ))}
      </ul>
      <div className="fulltexts">
        {essays.map((e) => (
          <details key={e.slug} id={`full-${e.slug}`}>
            <summary>{e.title}（全文）</summary>
            <div className="prose" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: import.meta.env.SSR ? essayHtml(e) : "" }} />
          </details>
        ))}
      </div>
      {at && <Suspense fallback={null}><Reader slug={at.slug} self={at.self} onGone={() => setAt(null)} /></Suspense>}
    </Section>
  );
}

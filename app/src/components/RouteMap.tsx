import type { Ref } from "react";
import { sections, site } from "../data/site";
import { entries } from "../data/entries";
import { Expiry } from "./Expiry";

/** 目录路线图：一屏看完整个站，也就是 30 秒版 */
export function RouteMap({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const close = (e: { currentTarget: Element }) => e.currentTarget.closest("dialog")?.close();
  return (
    <dialog ref={ref} className="routemap" aria-labelledby="map-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="routemap-in">
        <header>
          <h2 id="map-title">路线图</h2>
          <p>{site.name}，{site.nick}。{site.claimFull}<br /><Expiry /></p>
          <button type="button" onClick={close} autoFocus>合上</button>
        </header>
        <ol>
          {sections.slice(1).map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} onClick={close}><span className="clock">{s.clock}</span><b>{s.title}</b><span className="brief">{s.brief}</span></a>
            </li>
          ))}
        </ol>
        <p className="routemap-go">现在就点开：{entries.map((w) => <a key={w.id} href={w.url} target="_blank" rel="noopener noreferrer">{w.name}</a>)}</p>
      </div>
    </dialog>
  );
}

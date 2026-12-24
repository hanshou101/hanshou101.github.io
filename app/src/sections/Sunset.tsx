import { Expiry } from "../components/Expiry";
import { axiom, craft, lasting, record, refresh, zeroed } from "../data/archive";
import { section } from "../data/site";
import "../styles/sunset.css";

const X = (y: number) => `${(((y - 2018) / 9) * 100).toFixed(2)}%`;
const years = Array.from({ length: 9 }, (_, i) => 2018 + i);

/** 归零：同一把尺上，三条断掉的墨带，四条一路往前、没有断口的 */
export function Sunset() {
  const m = section("sunset");
  return (
    <section id="sunset" data-sec="sunset" data-tone="dark" className="sec sunset" aria-labelledby="sunset-title">
      <i className="ground" data-tone="light" style={{ top: 0, height: 88 }} />
      <p className="sec-clock"><span>{m.clock}</span> {m.light}</p>
      <h2 id="sunset-title">{m.title}</h2>
      <p className="axiom">{axiom.map((a) => <span key={a}>{a}</span>)}</p>
      <div className="bands">
        <div className="scale" aria-hidden="true">{years.map((y) => <span key={y}>{y}</span>)}</div>
        <h3>会归零的</h3>
        <ul className="zeroed">
          {zeroed.map((z) => (
            <li key={z.made}>
              <div className="z-text"><b>{z.what}</b><span>{z.note}{z.url && <>，<a href={z.url} target="_blank" rel="noopener noreferrer">仓库还在 ↗</a></>}</span></div>
              <div className="z-band" style={{ left: X(z.from), width: `${(((z.to - z.from) / 9) * 100).toFixed(2)}%`, "--m": Math.round((z.to - z.from) * 12) } as React.CSSProperties} aria-hidden="true" />
              <p className="z-dates num" style={{ "--end": X(z.to) } as React.CSSProperties}><time>{z.made} 做成</time><span className="stamp">{z.zero} 归零</span></p>
            </li>
          ))}
        </ul>
        <h3>不折旧的</h3>
        <ul className="lasting">
          {lasting.map((l) => (
            <li key={l.name}><div className="l-band"><b>{l.name}</b></div><p>{l.text}{l.href && <> <a href={l.href}>{l.href === "#works" ? "去点开看" : "去看那座山"}</a></>}</p></li>
          ))}
        </ul>
      </div>
      <div className="record">
        <h3>战史，用过去时写</h3>
        <ul>{record.map((r) => <li key={r.what} className={r.lead ? "lead" : undefined}><span>{r.when}</span><p>{r.what}</p></li>)}</ul>
      </div>
      <div className="craft">
        <p>{craft[0]}</p><p className="eyes">{craft[1]}</p>
        <p className="keep"><Expiry />。{refresh}</p>
      </div>
    </section>
  );
}

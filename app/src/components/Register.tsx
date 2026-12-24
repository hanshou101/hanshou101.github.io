import { useEffect, useState, type FormEvent } from "react";
import { contact } from "../data/contact";
import { getNotes, markSigned, safeUrl, sign, signsLeft, type Note } from "../lib/api";
import { copy } from "../lib/clipboard";
import { useNear } from "../lib/motion";
import { beijingDate } from "../lib/time";

const TAGS = ["路过", "同路人", "来约饭", "挑个刺"], KEEP = "ycw-draft";
const count = (s: string) => [...s.trim()].length;

/** 登顶簿：留言。写到一半断了也不丢字 */
export function Register() {
  const [ref, near] = useNear<HTMLDivElement>("600px"), [notes, setNotes] = useState<Note[] | null>(null), [off, setOff] = useState(false);
  const [name, setName] = useState(""), [tag, setTag] = useState(TAGS[0]), [site, setSite] = useState(""), [text, setText] = useState(""), [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "lost">("idle"), [why, setWhy] = useState(""), [left, setLeft] = useState(3), [copied, setCopied] = useState("");
  useEffect(() => { try { setText(sessionStorage.getItem(KEEP) ?? ""); } catch { /* 隐私模式下忽略 */ } setLeft(signsLeft()); }, []);
  useEffect(() => { if (near) getNotes().then((r) => (r.ok ? setNotes(r.data.items) : setOff(true))); }, [near]);
  const write = (v: string) => { setText(v); try { sessionStorage.setItem(KEEP, v); } catch { /* 隐私模式下忽略 */ } };
  const n = count(text), badSite = site.trim() !== "" && !safeUrl(site.trim());
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (n < 2 || n > 280) { setWhy(n < 2 ? "至少写两个字。" : "太长了，最多 280 字。"); return; }
    if (badSite) { setWhy("网址要以 http 或 https 开头，不填也行。"); return; }
    setWhy(""); setState("sending");
    const r = await sign({ nickname: name.trim() || undefined, message: text.trim(), website: site.trim() || undefined, tag, hp });
    if (r.ok) { markSigned(); setLeft(signsLeft()); setNotes((o) => [r.data.item, ...(o ?? [])]); write(""); setState("done"); }
    else if (r.why === "offline") setState("lost");
    else { if (r.why === "limit") setLeft(0); else setWhy(r.message ?? "这条没通过，改改再试。"); setState("idle"); }
  };
  return (
    <div className="register" ref={ref}>
      <form onSubmit={send} noValidate>
        <div className="pair">
          <label>怎么称呼<input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="不写就是匿名访客" autoComplete="nickname" /></label>
          <label>你的网站（可不填）<input value={site} maxLength={200} onChange={(e) => setSite(e.target.value)} placeholder="https://" inputMode="url" autoComplete="url" aria-invalid={badSite || undefined} /></label>
        </div>
        <fieldset><legend>你是来</legend>{TAGS.map((t) => <label key={t} className="chip"><input type="radio" name="tag" value={t} checked={tag === t} onChange={() => setTag(t)} /><span>{t}</span></label>)}</fieldset>
        <label>留句话<textarea value={text} rows={4} onChange={(e) => write(e.target.value)} aria-describedby="note-count" aria-invalid={n > 280 || undefined} /></label>
        <label className="vh" aria-hidden="true">请留空<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
        <div className="send"><button className="btn" type="submit" disabled={state === "sending" || !left}>{state === "sending" ? "正在签" : "签上"}</button><span id="note-count" className="num">{n} / 280</span>
          <p role="status">{why || (!left ? "这一小时签满三条了，歇会儿再来。" : state === "done" ? "签上了，就在下面第一行。" : state === "lost" ? "没送出去，字给你留着。" : "")}</p></div>
        {state === "lost" && <p className="rescue"><button type="button" onClick={async () => setCopied((await copy(text)) ? "已复制" : "复制不了，请手动选中上面的字")}>复制这段话</button><a href={`mailto:${contact.email}?subject=${encodeURIComponent("登顶簿留言")}&body=${encodeURIComponent(text)}`}>改用邮件发</a><span role="status">{copied}</span></p>}
      </form>
      <ol className="notes" aria-label="登顶簿">
        {notes?.map((x) => { const u = safeUrl(x.website); return <li key={x.id}><p className="by"><b>{u ? <a href={u} target="_blank" rel="noopener noreferrer nofollow ugc">{x.nickname}</a> : x.nickname}</b>{x.tag && <span>{x.tag}</span>}<time dateTime={x.createdAt}>{beijingDate(x.createdAt)}</time></p><p>{x.message}</p></li>; })}
        {notes?.length === 0 && <li className="blank">簿子还是空的，第一行留给你。</li>}
        {!notes && <li className="blank">{off ? "簿子这会儿翻不开，写好的字可以直接发邮件给我。" : "正在翻簿子。"}</li>}
      </ol>
    </div>
  );
}

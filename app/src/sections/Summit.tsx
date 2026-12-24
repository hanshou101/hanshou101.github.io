import { useState } from "react";
import { Cairn } from "../components/Cairn";
import { Register } from "../components/Register";
import { contact } from "../data/contact";
import { quotes } from "../data/quotes";
import { copy } from "../lib/clipboard";
import { phone } from "../lib/phone";
import "../styles/summit.css";
import { Section } from "./Section";

/** 登顶：添石头、签名、找到我 */
export function Summit() {
  const [num, setNum] = useState<string[] | null>(null), [mail, setMail] = useState("");
  return (
    <Section id="summit" lede="登山的人会在山顶添一块石头，再在簿子上签个名。都不用登录。">
      <blockquote className="summit-quote"><p>{quotes.present.text}</p><cite>{quotes.present.from}</cite></blockquote>
      <div className="top-two"><Cairn /><Register /></div>
      <div className="reach">
        <h3>找到我</h3>
        <dl>
          <div><dt>邮箱</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a><button type="button" onClick={async () => { setMail((await copy(contact.email)) ? "已复制" : "复制不了，请手动选中"); setTimeout(() => setMail(""), 2200); }}>{mail || "复制"}</button></dd></div>
          <div><dt>GitHub</dt><dd><a href={contact.github.url} target="_blank" rel="noopener noreferrer me">@{contact.github.label}</a></dd></div>
          <div><dt>手机</dt><dd>{num ? <a className="num" href={`tel:+86${num.join("")}`}>{num.join(" ")}</a> : <button type="button" onClick={() => setNum(phone())}>点一下看号码</button>}</dd></div>
          {contact.social.map((s) => <div key={s.k}><dt>{s.k}</dt><dd>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer me">{s.v}</a> : <span className="sel">{s.v}</span>}</dd></div>)}
        </dl>
      </div>
    </Section>
  );
}

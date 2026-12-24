import { useState } from "react";

const cards = [{ c: "E", need: false }, { c: "8", need: true }, { c: "9", need: false }, { c: "K", need: true }];

/** 沃森四卡：降智雷达里的一道真题型，先测测读者自己 */
export function Wason() {
  const [picked, setPicked] = useState<string[]>([]), [done, setDone] = useState(false);
  const right = cards.every((x) => x.need === picked.includes(x.c));
  const toggle = (c: string) => { setDone(false); setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c])); };
  return (
    <div className="demo wason">
      <h4>先测测你自己</h4>
      <p>规则：一面是辅音字母，另一面就必须是奇数。要查规则有没有被违反，<b>必须翻哪几张？</b></p>
      <div className="wason-cards" role="group" aria-label="四张卡，可多选">
        {cards.map((x) => (
          <button key={x.c} type="button" aria-pressed={picked.includes(x.c)} data-mark={done ? (x.need ? "need" : "skip") : undefined} onClick={() => toggle(x.c)}>{x.c}</button>
        ))}
      </div>
      <div className="demo-foot">
        <button type="button" className="demo-go" disabled={!picked.length} onClick={() => setDone(true)}>就翻这几张</button>
        <p role="status">{!done ? "点卡片选，可以选几张" : right ? "对，翻 8 和 K。你没降智。" : "不对，该翻 8 和 K。只有它们能推翻规则，很多人会错翻 9。"}</p>
      </div>
    </div>
  );
}

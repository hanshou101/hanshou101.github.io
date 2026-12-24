import { useEffect, useRef } from "react";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./styles/hero.css";
// 段落样式随首屏一起到：预渲染的内容在脚本接管前就必须是排好版的
import "./styles/works.css";
import "./styles/gear.css";
import "./styles/tables.css";
import "./styles/years.css";
import "./styles/sunset.css";
import "./styles/study.css";
import "./styles/night.css";
import "./styles/lines.css";
import "./styles/ropeteam.css";
import "./styles/summit.css";
import { HourRuler } from "./components/HourRuler";
import { RouteMap } from "./components/RouteMap";
import { island } from "./lib/island";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";

const Works = island("works", () => import("./sections/Works").then((m) => m.Works));
const Gear = island("gear", () => import("./sections/Gear").then((m) => m.Gear));
const Tables = island("tables", () => import("./sections/Tables").then((m) => m.Tables));
const Years = island("years", () => import("./sections/Years").then((m) => m.Years));
const Sunset = island("sunset", () => import("./sections/Sunset").then((m) => m.Sunset));
const Study = island("study", () => import("./sections/Study").then((m) => m.Study));
const Night = island("night", () => import("./sections/Night").then((m) => m.Night));
const Lines = island("lines", () => import("./sections/Lines").then((m) => m.Lines));
const Rope = island("rope", () => import("./sections/Rope").then((m) => m.Rope));
const Summit = island("summit", () => import("./sections/Summit").then((m) => m.Summit));

export default function App() {
  const map = useRef<HTMLDialogElement>(null);
  const openMap = () => map.current?.showModal();
  // 告诉页头那段脚本：应用已接管，折叠态可以保留
  useEffect(() => { document.documentElement.dataset.up = ""; }, []);
  return (
    <>
      <a className="skip" href="#works">跳到正文</a>
      <Hero onMap={openMap} />
      <main>
        <Works /><Gear /><Tables /><Years /><Sunset /><Study /><Night /><Lines /><Rope /><Summit />
      </main>
      <Footer />
      <HourRuler onMap={openMap} />
      <RouteMap ref={map} />
    </>
  );
}

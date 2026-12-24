import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import App from "./App";

/** 等全部段落就绪后一次写出。不许把大段内容挪到隐藏块里再用脚本搬回来，否则禁用脚本就读不到 */
export async function render() {
  const { prelude } = await prerenderToNodeStream(<StrictMode><App /></StrictMode>, { progressiveChunkSize: Infinity });
  let html = "";
  for await (const part of prelude) html += part;
  return html;
}

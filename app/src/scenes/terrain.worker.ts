// 在后台线程堆山，主线程零卡顿。
import { hourPeaks, raise, yearPeaks } from "./terrain";

self.onmessage = (e: MessageEvent<{ kind: "years" | "hours"; data: number[] }>) => {
  const { kind, data } = e.data;
  const h = kind === "years" ? raise(yearPeaks(data)) : raise(hourPeaks(data), 1.9);
  (self as unknown as Worker).postMessage(h, [h.buffer]);
};

import { useEffect, useSyncExternalStore } from "react";
import { getStats, type Stats } from "./api";

type State = { data: Stats | null; off: boolean };
let state: State = { data: null, off: false }, asked = false;
const none: State = state, subs = new Set<() => void>();
export const setStats = (data: Stats | null, off = false) => { state = { data: data ?? state.data, off }; subs.forEach((f) => f()); };

/** 全页共用一份统计，只问一次。连不上时 off 为真，界面照常可用 */
export function useStats() {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state, () => none);
  useEffect(() => {
    if (asked) return;
    asked = true;
    getStats().then((r) => (r.ok ? setStats(r.data) : setStats(null, true)));
  }, []);
  return s;
}

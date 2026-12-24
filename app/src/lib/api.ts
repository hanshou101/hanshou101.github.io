// 点赞与留言的接口层。原则：不发注定失败的请求；失败一次，本次会话就不再打扰。
const BASE = "https://site-api.geeksuper.top";
const HOME = "hanshou101.github.io";
const OFF = "ycw-api-off";

export type Stats = { views: number; likes: number; avgStaySec: number; likedByMe: boolean; myLikesToday: number; remainingLikesToday: number; guestbookCount: number };
export type Note = { id: string; nickname: string; message: string; website?: string | null; tag?: string | null; createdAt: string };
export type Draft = { nickname?: string; message: string; website?: string; tag?: string; hp?: string };
export type Result<T> = { ok: true; data: T } | { ok: false; why: "offline" | "limit" | "invalid"; message?: string };

const host = () => (typeof location === "undefined" ? "" : location.hostname);
const isHome = () => host() === HOME;
const session = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* 隐私模式下忽略 */ } },
};
/** 只在正式域名和本机、在线、且没有断过的情况下才发请求 */
export const reachable = () =>
  typeof navigator !== "undefined" && navigator.onLine !== false && (isHome() || ["localhost", "127.0.0.1"].includes(host())) && !session.get(OFF);

async function call<T>(path: string, init?: RequestInit, ms = 2500): Promise<Result<T>> {
  if (!reachable()) return { ok: false, why: "offline" };
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
  try {
    const r = await fetch(BASE + path, { ...init, signal: stop.signal });
    const body = await r.json().catch(() => null);
    if (r.ok && body) return { ok: true, data: body as T };
    if (r.status === 429) return { ok: false, why: "limit", message: body?.error };
    if (r.status === 400) return { ok: false, why: "invalid", message: body?.error };
    session.set(OFF, "1");
  } catch {
    session.set(OFF, "1");
  } finally {
    clearTimeout(timer);
  }
  return { ok: false, why: "offline" };
}
const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const getStats = () => call<Stats>(`/api/stats${isHome() ? "?visit=1" : ""}`);
export const like = () => call<Stats>("/api/like", post({}));
export const getNotes = (limit = 30) => call<{ items: Note[]; total: number }>(`/api/guestbook?limit=${limit}`);
export const sign = (d: Draft) => call<{ item: Note; guestbookCount: number }>("/api/guestbook", post(d), 6000);

/** 离开页面时上报停留秒数，只在正式域名 */
export function trackStay() {
  if (!isHome()) return () => {};
  const t0 = Date.now();
  let sent = false;
  const send = () => {
    const seconds = Math.round((Date.now() - t0) / 1000);
    if (sent || document.visibilityState !== "hidden" || seconds < 3 || !reachable()) return;
    sent = navigator.sendBeacon(BASE + "/api/stay", JSON.stringify({ seconds: Math.min(seconds, 3600) }));
  };
  document.addEventListener("visibilitychange", send);
  return () => document.removeEventListener("visibilitychange", send);
}

/** 每小时最多签三条：前端先数着，不等后端拒绝 */
const HOURLY = "ycw-signed";
const recent = () => { try { return (JSON.parse(localStorage.getItem(HOURLY) ?? "[]") as number[]).filter((t) => Date.now() - t < 36e5); } catch { return []; } };
export const signsLeft = () => Math.max(0, 3 - recent().length);
export const markSigned = () => { try { localStorage.setItem(HOURLY, JSON.stringify([...recent(), Date.now()])); } catch { /* 隐私模式下忽略 */ } };
export const safeUrl = (u?: string | null) => { try { const x = new URL(u ?? ""); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };

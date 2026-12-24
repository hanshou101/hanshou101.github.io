// 留言与添火。后端在就热闹，不在就安安静静当它没有。
const BASE = 'https://site-api.geeksuper.top';
export interface Stats { views: number; likes: number; avgStaySec: number; remainingLikesToday: number; guestbookCount: number }
export interface Guest { id: string; nickname: string; message: string; website: string | null; tag: string | null; createdAt: string }
let dead = false, alive = false, n = 0, w: Worker | null = null; const wait = new Map<number, (r: any) => void>();
function call<T>(path: string, post = false, body?: unknown, ms = 7000): Promise<T | null> {
  if ((dead && !post) || !navigator.onLine) return Promise.resolve(null); // 读接口断过一次就不再打扰，访客主动提交时才重试
  if (!w) { w = new Worker(new URL('./api.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e) => { const f = wait.get(e.data.id); wait.delete(e.data.id); dead = !e.data.r; alive ||= !!e.data.r; f?.(e.data.r); }; w.onerror = (e) => { e.preventDefault(); dead = true; wait.forEach((f) => f(null)); wait.clear(); }; }
  const id = ++n; return new Promise((ok) => { wait.set(id, ok); w!.postMessage({ id, url: BASE + path, post, body, ms }); });
}
export const stats = () => call<Stats>('/api/stats?visit=1');
export const like = () => call<Stats & { ok: boolean; error?: string }>('/api/like', true);
export const guests = () => call<{ items: Guest[]; total: number }>('/api/guestbook?limit=30&offset=0');
export const sign = (b: { nickname: string; message: string; website: string; tag: string; hp: string }) => call<{ ok: boolean; item?: Guest; error?: string }>('/api/guestbook', true, b);
export const stay = (s: number) => { if (!alive || dead || !navigator.onLine || s < 3) return; void fetch(BASE + '/api/stay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seconds: Math.min(3600, Math.round(s)) }), keepalive: true, credentials: 'omit' }).catch(() => {}); };

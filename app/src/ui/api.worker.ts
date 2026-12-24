// 网络放在这里跑：后端不在的时候，页面那头安安静静。
self.onmessage = async (e: MessageEvent<{ id: number; url: string; body?: unknown; post: boolean; ms: number }>) => {
  const { id, url, body, post, ms } = e.data, c = new AbortController(), t = setTimeout(() => c.abort(), ms); let r: unknown = null;
  try { const q = await fetch(url, { method: post ? 'POST' : 'GET', headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: c.signal, credentials: 'omit' }); r = await q.json(); } catch { r = null; }
  clearTimeout(t); (self as unknown as Worker).postMessage({ id, r });
};

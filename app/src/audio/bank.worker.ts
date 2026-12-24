import { RECIPES } from './bank';
self.onmessage = (e: MessageEvent<number>) => { for (const [k, f] of RECIPES) { const b = f(e.data); (self as unknown as Worker).postMessage([k, b], b.map((c) => c.buffer as ArrayBuffer)); } (self as unknown as Worker).postMessage(null); };

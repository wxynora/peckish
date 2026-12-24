/* 自带的认字：模型比较大，第一次拍照才加载；闲一分钟就从内存里放掉 */
import { load } from './assets.js';
export const OCR = ['ocr-reader', 'ocr-wasm', 'ocr-det', 'ocr-rec', 'ocr-chars'];
let W, off, n = 0; const wait = new Map();
const close = e => { clearTimeout(off); W?.then(w => w.terminate(), () => { }); W = null; for (const { no } of wait.values()) no(e); wait.clear(); };
async function boot(base) {
  const url = URL.createObjectURL(new Blob([await load(base, 'ocr-reader')], { type: 'text/javascript' })), w = new Worker(url);
  w.onmessage = ({ data: d }) => { URL.revokeObjectURL(url); const p = wait.get(d.id); wait.delete(d.id); if (!p) return; if (d.error) { p.no(new Error('认字出错：' + d.error)); return close(new Error('认字出错')); } p.ok(d); if (!wait.size) { clearTimeout(off); off = setTimeout(() => close(), 60000); } };
  w.onerror = e => { e.preventDefault?.(); URL.revokeObjectURL(url); w.dead = new Error('认字没跑起来：' + (e.message || '浏览器太旧，或者页面不让用 blob 的 worker')); close(w.dead); }; return w;
}
/** { photo } 或 { lines }（别的 OCR 认出来的字）→ 草稿 */
export async function scan(base, job) {
  clearTimeout(off); W ??= boot(base).catch(e => { W = null; throw e; }); const w = await W; let model, move = [];
  if (job.photo && !w.model) { const [wasm, det, rec, chars] = await Promise.all(OCR.slice(1).map(k => load(base, k, true))); if (!w.model) { model = { wasm, det, rec, chars }; move = Object.values(model); w.model = true; } }
  const t = new Date(), today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5, id = ++n; const { label: d, lines } = await new Promise((ok, no) => { if (w.dead) return no(w.dead); wait.set(id, { ok, no }); w.postMessage({ id, ...job, model, today }, move); });
  if (!d.names.length && !d.choices.length && !d.shelfDays) return { say: '没认出标签上的字，离近一点、避开反光再拍一张试试', lines };
  return { ...d, name: d.names[0] || '', lines, hint: d.expires ? '认出来啦，确认一下' : d.choices.length ? '认到了日期，但拿不准是哪一个，挑一下' : '没找到日期，看看包装上写在哪' };
}

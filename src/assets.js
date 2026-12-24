/* 模型和字体一样一个 js 文件，用到才加载。用 <script> 而不是 fetch：直接双击打开、WebView 的本地文件都能用 */
import LIST from './assets.json';
const pend = {}, BIN = () => (globalThis.PECKISH_ASSET ||= {});
export const assetUrls = (base, more = []) => [...LIST, ...more].map(k => slash(base) + k + '.js');
export const slash = b => b.endsWith('/') ? b : b + '/';
export function load(base, k, once) {        // once：大文件，用完不留在内存里
  const url = slash(base) + k + '.js';
  return pend[url] ??= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = url; s.async = true; const end = () => s.remove();
    s.onload = () => { end(); const b = BIN()[k]; delete BIN()[k]; if (!b) return no(new Error('文件不对：' + url)); const t = atob(b), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); ok(a.buffer); };
    s.onerror = () => { end(); no(new Error('读不到 ' + url)); }; document.head.append(s);
  }).then(b => { if (once) delete pend[url]; return b; }, e => { delete pend[url]; throw e; });
}
let face; export const font = base => face ??= load(base, 'font').then(b => new FontFace('Mai', b).load()).then(f => { document.fonts.add(f); }).catch(e => { face = null; throw e; });

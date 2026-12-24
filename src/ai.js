/* 接识图模型：任何 OpenAI 格式、能看图的接口，或者自己写的 ask 函数。提示词和 App 的 Ai.kt 一致 */
import { when } from './data.js';
const esc = n => String(n).replace(/\s+/g, ' ').slice(0, 24), pad = n => String(n).padStart(2, '0');
export const readAsk = (now = new Date()) => `照片里是一样要放进冰箱的东西，今天是 ${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}。只回一个 JSON，不要别的字：
{"name":"简短的中文品名，不带品牌和重量","names":["另外可能的叫法，最多3个"],"count":个数,"made":"生产日期 YYYY-MM-DD","expires":"到期日 YYYY-MM-DD","shelf_days":标签写的保质期折成天数}
日期和保质期只写照片上真的看得清的，看不清或没有就写 null，不要推测。有好几样时只写最主要的一样；数不清个数就写 1。`;
const shelfAsk = name => `没开封、买来新鲜的「${esc(name)}」在家里大概能放几天？按食品安全往短了估。只回一个 JSON，不要别的字：
{"c":冷藏天数,"f":冷冻天数,"r":常温天数,"st":"平时最合适的放法，c、f 或 r"}
不适合的放法写 null。`;

export function endpoint(text) {
  let u; try { u = new URL(String(text ?? '').trim().replace(/\/+$/, ''), document.baseURI); } catch { } if (!u || !/^https?:$/.test(u.protocol) || !String(text ?? '').trim()) throw new Error('地址要写全，比如 https://…/v1');
  if (u.protocol === 'http:' && u.origin !== location.origin && !/^(localhost|127\..*|10\..*|192\.168\..*|172\.(1[6-9]|2\d|3[01])\..*|.*\.local)$/.test(u.hostname)) throw new Error('外网地址要用 https，不然密钥会被人看见');
  if (!u.pathname.endsWith('/chat/completions')) u.pathname = u.pathname.replace(/\/+$/, '') + '/chat/completions'; return u;
}
const why = (code, text) => { let d = ''; try { const e = JSON.parse(text).error; d = String(e?.message ?? '').slice(0, 120); } catch { } return ({ 401: '密钥不对，或者没有权限', 403: '密钥不对，或者没有权限', 404: '地址或模型名不对', 429: '用得太频繁，或者额度用完了' }[code] || `接口报错 ${code}`) + (d && `：${d}`); };

/* 照片缩到 1568 以内再发，方向摆正，也顺手去掉照片里的位置信息 */
async function jpeg(photo) {
  const url = URL.createObjectURL(photo); try {
    const i = new Image(); i.src = url; await i.decode().catch(() => { throw new Error('照片读不出来'); }); const s = Math.min(1, 1568 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .86);
  } finally { URL.revokeObjectURL(url); }
}
async function talk(o, text, image) {
  const stop = new AbortController(); let t; const late = new Promise((_, no) => { t = setTimeout(() => { no(new Error('等太久了，没有回音')); stop.abort(); }, o.timeout || 45000); });
  const go = async () => {
    if (o.ask) return o.ask({ text, image, signal: stop.signal });
    let r; const body = JSON.stringify({ model: o.model, messages: [{ role: 'user', content: [{ type: 'text', text }, ...(image ? [{ type: 'image_url', image_url: { url: image } }] : [])] }] }), at = endpoint(o.url);
    try { r = await fetch(at, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(o.key && { Authorization: 'Bearer ' + o.key }), ...o.headers }, body, signal: stop.signal, redirect: 'error', credentials: at.origin === location.origin ? 'same-origin' : 'omit', referrerPolicy: 'no-referrer' }); } catch { throw new Error('连不上，看看网络和地址，还有接口让不让网页直接访问（CORS）'); }
    const s = await r.text(); if (!r.ok) throw new Error(why(r.status, s)); let c; try { c = JSON.parse(s).choices[0].message.content; } catch { } return Array.isArray(c) ? c.map(p => p?.text || '').join('') : c;
  };
  try { const a = await Promise.race([go(), late]); if (a && typeof a === 'object') return JSON.stringify(a); if (typeof a !== 'string') throw new Error('接口回的不是 OpenAI 格式，看看地址对不对'); if (!a.trim()) throw new Error('模型什么都没说'); return a; } finally { clearTimeout(t); }
}
/* 模型爱在 JSON 外面包一层代码块或客套话 */
const json = s => { try { return JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch { throw new Error('没按格式回答'); } };
const date = v => { const t = String(v ?? '').trim(), m = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(t), d = m && new Date(+m[1], m[2] - 1, +m[3]); return d && d.getDate() === +m[3] && +m[1] >= 2010 && +m[1] <= 2049 ? t : null; }, days = v => v !== null && +v >= 1 && +v <= 3650 ? Math.floor(+v) : null;

/** 看照片 → 草稿 */
export async function see(o, photo) {
  const a = json(await talk(o, readAsk(), await jpeg(photo))), word = v => { const t = String(v ?? '').trim().slice(0, 24); return t === 'null' ? '' : t; }, names = [...new Set([a.name, ...(Array.isArray(a.names) ? a.names : [])].map(word).filter(Boolean))].slice(0, 4);
  const produced = date(a.made), shelfDays = days(a.shelf_days); let expires = date(a.expires); if (expires && produced && expires < produced) expires = null; if (!expires && produced && shelfDays) { const d = new Date(when(produced)); d.setDate(d.getDate() + shelfDays); expires = d.getTime(); }
  if (!names.length && !expires) throw new Error('没认出来'); return { name: names[0] || '', names, count: Math.min(99, Math.max(1, Math.round(+a.count) || 1)), produced, expires, shelfDays };
}
/** 能放几天 */
export async function keeps(o, name) {
  const a = json(await talk(o, shelfAsk(name))), d = { fridge: days(a.c ?? null), freezer: days(a.f ?? null), room: days(a.r ?? null) }; if (!d.fridge && !d.freezer && !d.room) throw new Error('没说能放几天'); return { storage: { c: 'fridge', f: 'freezer', r: 'room' }[a.st], days: d };
}
/** 真的发一张小图试试通不通 */
export async function trial(o) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffe473'; g.fillRect(0, 0, 64, 64); await talk(o, '图里主要是什么颜色？用一个词回答。', c.toDataURL('image/jpeg', .9)); }

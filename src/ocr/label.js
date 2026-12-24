/* 认出来的字 → 名字、个数、到期日。拿不准的留空，不乱填。规则与 App 的 LabelParser.kt 一致 */
import { pick as names } from './name.js';
const MADE = 'made', EXPIRY = 'expiry', { abs, max, min } = Math;
const expiryWord = /保质期[至到]|有效期[至到]?|有效日期|到期|过期|赏味期限|消费期限|最佳食用|最佳赏味|限用|限期|使用期限|食用期限|此日期前|E\s?X\s?P|BEST|BB[DE]?\b|USE BY|BEFORE/gi;
const madeWord = /生产|制造|包装日|灌装|加工日|分装|出厂|屠宰|制作日|上架|M\s?F\s?[DG]|P\s?R\s?D|PROD|PACKED|\bP[BD]\b/gi;
const shelfWord = /保.?质?期|质期|保存期|保鲜期|赏味期/, seeElsewhere = /见|标示|标识|喷码|瓶盖|封口|打印/;
const end = (re, s) => { let k = -1; for (const m of s.matchAll(re)) k = m.index + m[0].length - 1; return k; }, has = (re, s) => s.search(re) >= 0;

/* 日期用「从 1970 年起第几天」算，不受时区影响 */
const day = (y, m, d) => { y = +y; m = +m; d = +d; if (y < 100) y += 2000; const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t / 864e5 : null; };
const parts = n => { const t = new Date(n * 864e5); return [t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()]; }, iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const months = (n, k) => { const [y, m, d] = parts(n), last = new Date(Date.UTC(y, m + k + 1, 0)).getUTCDate(); return Date.UTC(y, m + k, min(d, last)) / 864e5; };
const later = (s, n) => s.unit === '年' ? months(n, s.n * 12) : s.unit === '月' ? months(n, s.n) : n + s.n * (s.unit === '周' ? 7 : 1), span = s => ({ 年: 365, 月: 30, 周: 7 }[s.unit] || 1) * s.n;

const tidy = t => [...t].map(c => ({ '\u3000': ' ', '：': ':', '。': '.', '，': ',', '（': '(', '）': ')' }[c] || (c >= '！' && c <= '～' ? String.fromCharCode(c.charCodeAt(0) - 0xFEE0) : c))).join('').trim();
const Y = '(20[1-4]\\d)', MON = 'JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC', R = (s, f = 'g') => new RegExp(s, f);
const ymd = R(`(?<!\\d)${Y}\\s*[-./,:年·_~\\s]\\s*(\\d{1,2})\\s*[-./,:月·_~\\s]\\s*(\\d{1,2})(?!\\d)`), packed = R(`(?<!\\d)${Y}(0[1-9]|1[0-2])[./-]?([0-3]\\d)(?!\\d(?!\\d?:))`), dmy = R(`(?<!\\d)(\\d{1,2})\\s*[-./\\s]\\s*(\\d{1,2})\\s*[-./\\s]\\s*${Y}(?!\\d)`);
const dMon = R(`(?<!\\d)(\\d{1,2})[\\s./-]*(${MON})[A-Z]*[\\s.,/-]*(20\\d{2}|\\d{2})(?!\\d)`, 'gi'), monD = R(`(${MON})[A-Z]*[\\s./-]*(\\d{1,2})[\\s.,/-]+(20\\d{2})(?!\\d)`, 'gi');
const short = /(?<![\d./-])(\d{2})\s*[-./年]\s*(\d{1,2})\s*[-./月]\s*(\d{1,2})(?![\d./-])/g, shortPacked = /(?<!\d)(2\d)(0[1-9]|1[0-2])([0-3]\d)(?!\d)/g, monthDay = /(?<![\d年])(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/g;
const monthYear = R(`(?<![\\d./-])(\\d{1,2})\\s*[./-]\\s*${Y}(?![\\d./-])`), yearMonth = R(`(?<!\\d)${Y}\\s*[年./-]\\s*(\\d{1,2})(?:\\s*月|(?![\\d./-]))`), month = s => MON.split('|').indexOf(s.toUpperCase()) + 1;

/* 喷码里的 0 常被认成 O，1 认成 l：只在挨着数字时改回来，长度不变 */
function digits(text) {
  const o = text.split(''), num = c => c >= '0' && c <= '9', near = (i, s) => { const c = o[i + s]; return c !== undefined && (num(c) || './-'.includes(c) && o[i + 2 * s] !== undefined && num(o[i + 2 * s])); };
  for (let r = 0; r < 2; r++) for (let i = 0; i < o.length; i++) if (near(i, -1) || near(i, 1)) { if ('OoQD〇'.includes(o[i])) o[i] = '0'; else if ('lI|丨'.includes(o[i])) o[i] = '1'; } return o.join('');
}
function lastRole(before) {        // 「保质期: 2027-01-05」这种，后面直接跟日期就是到期日
  const e = end(expiryWord, before), m = end(madeWord, before), q = /保质期\s*:?\s*$/.exec(before), s = q ? before.length - 1 : -1, k = max(e, m, s); return k < 0 ? null : k === m ? MADE : EXPIRY;
}
function dates(line, today) {
  const text = digits(line.text), expiry = has(expiryWord, line.text), hinted = expiry || has(madeWord, line.text), found = [], [ty] = parts(today), y = ty % 100;
  const scan = (re, f) => { for (const m of text.matchAll(re)) { const a = m.index, b = a + m[0].length - 1; if (found.some(g => g.a <= b && a <= g.b)) continue; const d = f(m); if (d === null) continue; const yy = parts(d)[0]; if (yy >= ty - 8 && yy <= ty + 12) found.push({ date: d, line, a, b, role: null }); } };
  scan(ymd, m => day(m[1], m[2], m[3])); scan(packed, m => day(m[1], m[2], m[3])); scan(dmy, m => day(m[3], m[2], m[1]) ?? day(m[3], m[1], m[2])); scan(dMon, m => day(m[3], month(m[2]), m[1])); scan(monD, m => day(m[3], month(m[1]), m[2]));
  const ok = n => +n >= y - 4 && +n <= y + 8; scan(short, m => ok(m[1]) ? day(m[1], m[2], m[3]) : ok(m[3]) ? day(m[3], m[2], m[1]) : null); if (hinted) scan(shortPacked, m => day(m[1], m[2], m[3]));
  scan(monthDay, m => [ty - 1, ty, ty + 1].map(q => day(q, m[1], m[2])).filter(d => d !== null).sort((p, q) => abs(p - today) - abs(q - today))[0] ?? null);
  const whole = (yy, m) => { const d = day(yy, m, 1); return d === null ? null : expiry ? months(d, 1) - 1 : d; }; if (hinted) { scan(yearMonth, m => whole(m[1], m[2])); scan(monthYear, m => whole(m[2], m[1])); }        // 只写到月份：到期算那个月最后一天
  found.sort((p, q) => p.a - q.a); found.forEach((f, i) => {
    const before = line.text.slice(i ? found[i - 1].b + 1 : 0, f.a), after = line.text.slice(f.b + 1, min(line.text.length, f.b + 6, found[i + 1]?.a ?? Infinity));
    f.role = /^日?\s*(之|以)?前/.test(after) || after.includes('到期') ? EXPIRY : lastRole(before) ?? (/^日?\s*(生产|制造|包装)/.test(after) ? MADE : null);
  }); return found;
}
/* 右边同一行，或者正下方：离得越近越可能是一对 */
function reach(k, v) {
  const h = max(min(k.h, v.h), 1), dy = (v.y - k.y) / h, kr = k.x + k.w / 2, kl = k.x - k.w / 2, vr = v.x + v.w / 2, vl = v.x - v.w / 2, gap = (vl - kr) / h;
  if (abs(dy) < .8 && gap > -1.5 && gap < 25) return max(gap, 0) * .15 + abs(dy); return dy > 0 && dy < 3.2 && vl < kr && vr > kl ? .8 + dy : null;
}
function assign(lines, D, shelf, today) {
  const taken = new Set(D.map(d => d.line)), pairs = [];
  for (const l of lines) { if (taken.has(l) || seeElsewhere.test(l.text)) continue; const role = lastRole(l.text); if (role) for (const f of D) if (!f.role) { const r = reach(l, f.line); if (r !== null) pairs.push([r, f, role]); } }
  for (const [, f, role] of pairs.sort((a, b) => a[0] - b[0])) if (!f.role && !D.some(d => d.role === role)) f.role = role;
  /* 没写是什么日期的，按常理猜；说不通就留给人自己选 */
  const free = D.filter(d => !d.role).filter((d, i, a) => a.findIndex(e => e.date === d.date) === i).sort((a, b) => a.date - b.date), made = D.find(d => d.role === MADE), exp = D.find(d => d.role === EXPIRY); if (!free.length || made && exp) return;
  if (made) { if (!shelf) { const f = free.filter(d => d.date > made.date).at(-1); if (f) f.role = EXPIRY; } } else if (exp) { const f = free.find(d => d.date < exp.date && d.date <= today); if (f) f.role = MADE; }
  else if (free.length === 1) free[0].role = free[0].date <= today ? MADE : EXPIRY; else if (free.length === 2 && free[0].date <= today) { free[0].role = MADE; free[1].role = EXPIRY; }
}

/* ---- 保质期 ---- */
const duration = /(?<![\d.第-])(\d{1,4}|[一二两三四五六七八九十]{1,3}|半)\s*(个?月|個月|天|日|年|周)(?!内)/g;
function shelfOf(lines, D) {
  for (const k of lines) { const at = shelfWord.exec(k.text), s = at && pickSpan(blank(k, D).slice(at.index + at[0].length)); if (s) return s; }
  for (const k of lines) { if (!shelfWord.test(k.text) || seeElsewhere.test(k.text)) continue; let best = null; for (const v of lines) { if (v === k) continue; const s = pickSpan(blank(v, D)), r = s && reach(k, v); if (s && r !== null && (!best || r < best[0])) best = [r, s]; } if (best) return best[1]; } return null;
}
/* 把已经认作日期的部分挖掉，免得「12月20日」被当成 12 个月 */
const blank = (l, D) => { const o = digits(l.text).split(''); for (const f of D) if (f.line === l) for (let i = f.a; i <= min(f.b + 1, o.length - 1); i++) o[i] = ' '; return o.join(''); };
function pickSpan(text) {
  const all = [...text.matchAll(duration)].filter(m => !/开[封启盖袋]/.test(text.slice(max(0, m.index - 10), m.index))), m = all.find(q => text.slice(max(0, q.index - 8), q.index).includes('冷藏')) || all[0]; if (!m) return null;        // 写了好几种放法时用冷藏的
  const unit = m[2].at(-1); if (m[1] === '半') return unit === '年' ? { n: 6, unit: '月' } : null; const n = number(m[1]), s = { n, unit: unit === '日' ? '天' : unit }; return n > 0 && span(s) <= 3650 ? s : null;
}
function number(raw) {
  if (/^\d+$/.test(raw)) return +raw; const d = c => '一二三四五六七八九'.indexOf(c === '两' ? '二' : c) + 1, t = raw.indexOf('十'); if (t < 0) return raw.length === 1 ? d(raw) : 0; return (t ? d(raw[t - 1]) : 1) * 10 + (t === raw.length - 1 ? 0 : d(raw[t + 1]));
}
/* 只有明说了几枚、几盒装才填，别的数字一律不当个数 */
const packs = /(?:[x×X*]|共|内[含装])\s*(\d{1,2})\s*(?:枚|个|袋|包|盒|瓶|罐|杯|支|条|粒|片|只|块|听)|(?<![\d./-])(\d{1,2})\s*(?:枚|(?:个|袋|包|盒|瓶|罐|杯|支|条|粒|片|只|块|听)\s*[装入])/;
const countOf = lines => { for (const l of lines) { if (/[每约]|营养|能量/.test(l.text)) continue; const m = packs.exec(l.text), n = m && +(m[1] || m[2]); if (m) return n >= 1 && n <= 99 ? n : 1; } return 1; };

/** 每行 { text, score, x, y, w, h }：x、y 是中心。today 是第几天 */
export function parse(raw, today) {
  const lines = raw.map(l => ({ ...l, text: tidy(l.text) })).filter(l => l.text), D = lines.flatMap(l => dates(l, today)), shelf = shelfOf(lines, D); assign(lines, D, shelf, today);
  const made = D.find(d => d.role === MADE)?.date ?? null; let exp = D.find(d => d.role === EXPIRY)?.date ?? null; if (exp !== null && made !== null && exp < made) exp = null; if (exp === null && made !== null && shelf) exp = later(shelf, made);
  const seen = [...new Set(D.map(d => d.date))], choices = seen.flatMap(d => [...(shelf && !D.some(f => f.date === d && f.role === EXPIRY) ? [{ e: later(shelf, d), p: d }] : []), { e: d }]).filter((c, i, a) => a.findIndex(q => q.e === c.e) === i).slice(0, 6);
  return { names: names(lines, reach), count: countOf(lines), expires: exp === null ? null : iso(exp), produced: made === null ? null : iso(made), shelfDays: shelf ? span(shelf) : null, choices: choices.map(c => ({ expires: iso(c.e), ...(c.p !== undefined && { produced: iso(c.p) }) })) };
}
/** 别的 OCR 给的：一整段文字、一行行的文字，或者带位置的 */
export function rows(x) {
  const L = (typeof x === 'string' ? x.split(/\r?\n/) : Array.isArray(x) ? x : []).map(l => typeof l === 'string' ? { text: l } : l).filter(l => l && String(l.text ?? '').trim());
  return L.map((l, i) => { const text = String(l.text), h = +l.h || 20, w = +l.w || text.length * h; return { text, h, w, x: Number.isFinite(l.x) ? l.x : w / 2, y: Number.isFinite(l.y) ? l.y : i * h * 1.5, score: Number.isFinite(l.score) ? l.score : 1 }; }).slice(0, 400);
}

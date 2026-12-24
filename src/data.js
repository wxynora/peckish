/* 不碰画面的部分：物品的样子、注入给 AI 的文字、提醒、动作。node 里也能用 */
import { FOOD, CATS, guess } from './foods.js';
import { shelf } from './shelf.js';

const DAY = 864e5, HOUR = 36e5, ST = { c: 'fridge', f: 'freezer', r: 'room' }, TS = { fridge: 'c', freezer: 'f', room: 'r' };
const eod = t => new Date(t).setHours(23, 59, 59, 999);
/* 日期随便给：毫秒、Date、ISO；只写到天的算那天结束 */
export function when(v) {
  if (v === null || v === undefined || v === '') return 0; if (v instanceof Date) return v.getTime(); if (typeof v === 'number') return v;
  const d = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(v).trim()); return d ? new Date(+d[1], d[2] - 1, +d[3], 23, 59, 59, 999).getTime() : Date.parse(v) || 0;
}
export const newId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** 名字 → 该长什么样、能放几天 */
export function estimate(name, kind) {
  const k = FOOD[kind] ? kind : guess(name) || 'cat_other', r = shelf(name, k);
  return { kind: k, category: CATS[FOOD[k].cat], unknown: !!r.ask, storage: ST[r.st], days: { fridge: r.c, freezer: r.f, room: r.r } };
}
/* 外面给的 → 里面用的 */
export function inward(x, now = Date.now()) {
  const name = String(x.name ?? '').trim().slice(0, 24), g = estimate(name, x.kind), i = { id: String(x.id || newId()), name: name || FOOD[g.kind].name, count: Math.min(99, Math.max(1, Math.round(+x.count) || 1)), key: g.kind, exp: when(x.expires), est: x.estimated ? 1 : 0, st: TS[x.storage], from: when(x.since) };
  if (!i.exp) { const s = x.storage && g.days[x.storage] ? x.storage : g.storage, from = i.from || now; i.st = TS[s]; i.est = 1; i.from = from; i.exp = eod(from + (g.days[s] || 3) * DAY); }
  if (x.extra !== undefined) i.extra = x.extra; return i;
}
/* 里面用的 → 外面看的 */
export const outward = i => ({ id: i.id, name: i.name, count: i.count, expires: i.exp, kind: i.key, category: CATS[FOOD[i.key]?.cat ?? 10], estimated: !!i.est, ...(i.st && { storage: ST[i.st] }), ...(i.from && { since: i.from }), ...(i.extra !== undefined && { extra: i.extra }) });

export const leftText = (exp, now = Date.now()) => { const h = Math.floor((exp - now) / HOUR), a = h < 0 ? -h : h, t = a < 48 ? a + '小时' : Math.floor(a / 24) + '天'; return h < 0 ? '过期' + t : '还剩' + t; };

/** 冰箱里有什么 → 一段放进提示词的文字。items 用公开格式 */
export function cardText(items, o = {}, logs = []) {
  const now = o.now || Date.now(), all = items.map(i => ({ ...i, expires: when(i.expires), left: leftText(when(i.expires), now) })).sort((a, b) => a.expires - b.expires);
  if (o.format) return String(o.format(all, logs) ?? '');
  const soon = o.soonDays ?? 2, max = o.max ?? 20, line = o.item || (i => `${i.name}×${i.count}（${i.estimated ? '大概' : ''}${i.left}）`), say = l => l.map(line).join('，'), out = [];
  const near = all.filter(i => i.expires - now < soon * DAY).slice(0, max), rest = o.only === 'soon' ? [] : all.filter(i => i.expires - now >= soon * DAY), shown = rest.slice(0, Math.max(0, max - near.length));
  if (o.before) out.push(o.before); out.push(`${o.title ?? '冰箱里现在有'}（共 ${all.length} 样）`);
  if (!all.length) out.push(o.empty ?? '空的，该去买菜了'); if (near.length) out.push(`先吃：${say(near)}`); if (shown.length) out.push(`还有：${say(shown)}${rest.length > shown.length ? ` 等 ${rest.length} 样` : ''}`);
  const n = o.logs ?? 3; if (n && logs.length) out.push('最近吃掉：' + logs.slice(0, n).map(l => { const d = new Date(when(l.at)); return `${l.name}×${l.count}（${d.getMonth() + 1}月${d.getDate()}日）`; }).join('，'));
  if (o.after) out.push(o.after); return out.join('\n');
}

/** 告诉 AI 怎么发「吃了啥」卡片的规则，放进固定的系统提示词 */
export const askRules = (o = {}) => o.text || `### 小冰箱卡片\n- 想问${o.user || '对方'}今天吃了冰箱里的什么、让${o.user || '对方'}顺手勾选扣掉库存时，在回复末尾单独写一行 [${o.tag || 'fridge'}:想问的话]，比如 [${o.tag || 'fridge'}:今天吃了冰箱里的啥？]。\n- 这一行会变成一张卡片，正文里不要解释或复述它；不是想问这个的时候不要写。`;
/** 从 AI 的回复里取出卡片标记。流式输出时传 streaming，没写完的标记先藏起来 */
export function splitAsk(text, o = {}) {
  const tag = (o.tag || 'fridge').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), asks = []; let t = String(text ?? '').replace(new RegExp(`[ \\t]*\\[${tag}(?:[:： ]([^\\]\\n]*))?\\][ \\t]*`, 'gi'), (_, q) => { asks.push((q || '').trim()); return ''; });
  if (o.streaming) { const at = t.lastIndexOf('['), tail = at < 0 ? '' : t.slice(at + 1).toLowerCase(), g = (o.tag || 'fridge').toLowerCase(); if (at >= 0 && !tail.includes('\n') && (g.startsWith(tail) || tail.startsWith(g))) t = t.slice(0, at); }
  return { text: asks.length || o.streaming ? t.replace(/\n{3,}/g, '\n\n').trimEnd() : t, asks };
}

/** 下一次该提醒的时间和内容：提前 days 天起，每天 time（当天第几分钟）一条。没有要提醒的返回 null */
export function nextReminder(items, o = {}) {
  if (o.on === false || !items.length) return null; const now = o.now || Date.now(), days = o.days ?? 2, time = o.time ?? 600, day0 = t => new Date(t).setHours(0, 0, 0, 0), L = items.map(i => ({ ...i, expires: when(i.expires) }));
  const at = k => { const d = new Date(now); d.setDate(d.getDate() + k); d.setHours(0, time, 0, 0); return d.getTime(); }, gap = (i, t) => Math.round((day0(i.expires) - day0(t)) / DAY);
  let k = at(0) > now ? 0 : 1; const first = Math.min(...L.map(i => Math.max(0, gap(i, now) - days))); if (!Number.isFinite(first)) return null; k = Math.max(k, first);
  const t = at(k), due = L.filter(i => gap(i, t) <= days).sort((a, b) => a.expires - b.expires); if (!due.length) return null;
  const w = i => { const g = gap(i, t); return g < 0 ? '已过期' : g === 0 ? '今天' : g === 1 ? '明天' : `${g}天后`; };
  return { at: t, title: due.length > 1 ? `有 ${due.length} 样东西快到期了` : `${due[0].name}快到期了`, text: due.slice(0, 5).map(i => `${i.name}（${w(i)}）`).join('、') + (due.length > 5 ? ' 等' : ''), items: due };
}

/** 给模型用的工具说明（JSON Schema）；模型填好的参数直接交给 fridge.act() */
export const TOOL = {
  name: 'fridge', description: '操作小冰箱：放进去、吃掉、扔掉、改信息，或者打开、拿起某样给对方看。',
  parameters: { type: 'object', required: ['do'], properties: {
    do: { type: 'string', enum: ['add', 'eat', 'toss', 'edit', 'show', 'open', 'close'], description: 'add 放进去，eat 吃掉，toss 扔掉，edit 修改，show 把一样东西拿到面前，open 打开某一层，close 关门' },
    name: { type: 'string', description: '食物名字' }, count: { type: 'integer', minimum: 1, maximum: 99, description: '个数，不写算 1 个' },
    expires: { type: 'string', description: '到期日 YYYY-MM-DD；不知道就不写，会按常识估' }, storage: { type: 'string', enum: ['fridge', 'freezer', 'room'], description: '冷藏、冷冻还是常温' },
    where: { type: 'string', enum: ['fridge', 'freezer', 'drawer', 'door'], description: 'open 时打开哪里' } } },
};
/** 按编号或名字找一样；同名的先挑快到期的 */
export function find(items, q) {
  const s = String(q ?? '').trim(); if (!s) return null; const L = [...items].sort((a, b) => a.expires - b.expires);
  return L.find(i => i.id === s) || L.find(i => i.name === s) || L.find(i => i.name.includes(s) || s.includes(i.name)) || null;
}

import { createScene } from './scene.js';
import { FOOD, CATS, guess } from './foods.js';
import { shelf, opens } from './shelf.js';
import { english, SLOGAN } from './en.js';
import { STICKERS, ICON } from './art.js';
import { createBook, tidyGame } from './stickers.js';

/* 画面和操作都在这里。安卓版（app.js）和网页组件（../web/src）共用这一份：
   root 是装着页面的 document 或 shadow root；host 管存数据，收 post(消息)；opts 见两个入口 */
export function start(root, host, opts) {
const THUMB = opts.thumb, can = opts.can || {}, frame = opts.frame;
const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s), U = n => `calc(${n}*var(--u))`, DAY = 864e5, H = 36e5;
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
$$('[data-i]').forEach(n => { n.insertAdjacentHTML('afterbegin', ICON[n.dataset.i]); });
const PAINTS = [['小鸡黄', '#ffe473', '#fff0b0'], ['樱花粉', '#ffb3c9', '#ffd6e2'], ['奶油白', '#fff4e2', '#ffd9e4'], ['香芋紫', '#c6b0f0', '#e2d6fa'], ['薄荷绿', '#a4dfc8', '#d3f1e5'], ['天空蓝', '#a3cdf3', '#d5e8fb']];

/* 东西存在 host 那边，这里只管画和操作 */
const send = m => { if (!dead) host.post(m); };
let now = Date.now(), logs = [], items = [], dead = false;

const left = i => i.exp - now;
const chip = i => { const h = Math.floor(left(i) / H); return h < 0 ? [`过期${-h < 48 ? -h + '小时' : Math.floor(-h / 24) + '天'}`, 'gone'] : h < 48 ? [`还剩${h}小时`, 'soon'] : [`还剩${Math.floor(h / 24)}天`, 'ok']; };
const byExp = () => [...items].sort((a, b) => a.exp - b.exp);
const dstr = t => { const d = new Date(t), y = d.getFullYear() - new Date().getFullYear(); return `${y === 1 ? '明年' : y ? d.getFullYear() + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日`; };

let S, note, toastT, amount = 1, cur = null, undo = null;
function toast(t, fn) { const n = $('#toast'); n.innerHTML = `<span>${esc(t)}</span>` + (fn ? '<button>撤销</button>' : ''); if (fn) n.querySelector('button').onclick = () => { fn(); n.classList.remove('on'); }; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), fn ? 4200 : 2000); }
async function sync() {
  await S.setItems(items); if (cur && !items.includes(cur)) { busy = false; showTag(null); } drawNote(); $('#count').textContent = items.length ? `${items.length} 样好吃的` : '空空的'; keepSpots();
}

/* ---------- 和 App 对接 ---------- */
let prefs = { paint: 0, spots: {}, keep: {} };        // keep：每样东西怎么放(st)、日期是不是估的(est)、从哪天算起(from)
const savePrefs = () => { const s = JSON.stringify(prefs); if (s === savePrefs.last) return; savePrefs.last = s; send({ type: 'prefs', data: s }); };
function keepSpots() {        // 记住每样东西摆在哪；吃掉的先留着位置，撤销时能放回原处
  if (!items.length) return; for (const i of S.state().items) prefs.spots[i[0]] = [i[1], i[2], i[3]]; savePrefs();
}
const place = i => { const p = prefs.spots?.[i.id]; return Array.isArray(p) && ZN[p[0]] && Number.isFinite(p[1]) && Number.isFinite(p[2]) ? { ...i, zone: p[0], x: p[1], z: p[2] } : i; };
const known = i => ({ st: undefined, est: 0, from: 0, ...i, ...prefs.keep[i.id], key: FOOD[i.key] ? i.key : guess(i.name) || 'cat_other' });
let first = true, want = null;
/* 从提醒点进来：直接把那样东西拿到手里，已经不在冰箱里就算了；还没摆进去就等摆好（receive 之后会再来一次） */
function grab() { if (!want || !ready || !S) return; const id = want; if (items.some(i => i.id === id) && !S.zoneOf(id)) return; want = null; if (!items.some(i => i.id === id) || cur?.id === id || busy) return; close(); calShut(); sw.classList.remove('on'); S.hold(id); }

/* 新模型出来以前，这些东西借的是谁的样子 */
const WAS = Object.fromEntries('water_spinach leafy_greens|baby_cabbage cabbage|zucchini cucumber|tangerine orange|durian pork|duck chicken|goose pork|lamb beef|fried_chicken chicken|luncheon sausage can|hairtail fish|cod fish|eel salmon ricebag fish|crayfish shrimp|crabstick crab pork|razor_clam clam|scallop clam|oyster clam|abalone clam|fishball shrimp beef pork|squid fish|milkpowder ricenoodle|soymilk milk|youtiao sauce|shaomai bun|zongzi pork|sandwich toast|onigiri ricebag|pizza frozen|burger bread bun pork|cereal ricebag|guoba chips cookie|pudding milk|jerky beef|mooncake cookie|popcorn chips|water soda juice|coffee soda|milktea milk|beer soda|wine sauce|popsicle ice_cream|tangyuan dumplings|soysauce sauce|oil sauce|honey sauce|jam sauce choco|spice ricenoodle pasta|hotpot noodlecup|pickles sauce|medicine mushroom|petcan can'.split('|').map(r => { const [k, ...o] = r.split(' '); return [k, o]; }));
function receive(d) {         // App 每次给整份清单，按 id 合并，手里拿着的不会断
  now = Date.now(); logs = d.logs || []; book.data({ items: d.items.map(i => ({ ...i })), logs }); const old = new Map(items.map(i => [i.id, i]));
  items = d.items.map(known).map(n => { const o = old.get(n.id); return o ? Object.assign(o, n) : place(n); }).sort((a, b) => !a.zone - !b.zone);
  if (first && items.length) { first = false; for (const k in prefs.spots) if (!items.some(i => i.id === k)) delete prefs.spots[k]; for (const k in prefs.keep) if (!items.some(i => i.id === k)) delete prefs.keep[k]; }
  if (prefs.pack !== 3 && items.length) { const old = prefs.pack !== 2; prefs.pack = 3; for (const i of items) { const k = guess(i.name); if (k && k !== i.key && (!k.startsWith('cat_') || i.key === 'cat_other') && (i.key.startsWith('cat_') || old && WAS[k]?.includes(i.key))) { i.key = k; send({ type: 'edit', id: i.id, name: i.name, count: i.count, exp: i.exp, key: k }); } } savePrefs(); }        // 补了一批新模型：原来用保鲜盒或别的东西顶替的换成自己的样子，只换这一次
  if (cur && !busy && items.includes(cur)) showTag(cur.id); return sync().then(grab);
}
let layer = ''; const layers = () => { const l = $('#app').matches('.holding,.sheeting') || $('#cal').classList.contains('on') || $('#paints').classList.contains('on') || book.on; if (l !== layer) { layer = l; send({ type: 'layer', on: l }); } };
let ready = false, waiting = null;
const api = {
  data(d) { if (ready) receive(d); else waiting = d; },
  insets(t, b, k) { const s = frame.style; s.setProperty('--st', t + 'px'); s.setProperty('--sb', b + 'px'); s.setProperty('--ime', k + 'px'); },
  back() { if (book.back()) return true; if ($('#cal').classList.contains('on')) calShut(); else if ($('#paints').classList.contains('on')) $('#paints').classList.remove('on'); else if ($('#app').classList.contains('sheeting')) close(); else if (cur) { if (!busy) S.putBack(); } else return false; return true; },
  tell(t) { toast(t); }, reading(on) { reading = on; $('#busy').classList.toggle('on', on); },
  draft(d) { form(null, d); }, hold(id) { want = id; grab(); }, meal() { if (cur && !busy) S.putBack(); close(); meal(); },
  remind(r) { remind = r; if ($('#sheet').matches('.on.set')) settings(true); }, ask(b) { restoreAsk(b); }, ai(a) { ai = a; const on = $('#sheet').matches('.on.ais'); if (on) aiSheet(true); }, guessed(g) { asked.set(g.name, g); refit?.(g); },
  forget(id) { delete prefs.keep[id]; }, form() { close(); form(); }, go(v) { S?.go(v === 'fridge' ? 'main' : v); }, paint(k) { if (ready) paint(k); }, view: () => S?.state().view, sort: byExp, zone: id => ZN[S?.zoneOf(id)] || '',
  get points() { return book.points; }, book() { if (ready) book.open(); }, destroy() { dead = true; book.stop(); clearInterval(tick); clearTimeout(toastT); seen.disconnect(); S?.destroy(); }, wake() { now = Date.now(); if (ready) { drawNote(); S.wake(); } },
};
let reading = false, remind = { on: true, days: 2, time: 600, allowed: true }, ai = {}, refit = null, tick = 0; const asked = new Map(), seen = new MutationObserver(layers);        // asked：问过 AI 的保质期

/* 冰箱上的便利贴：最快到期的那样 */
function drawNote() {
  const g = note.canvas.getContext('2d'), i = byExp()[0]; g.clearRect(0, 0, 320, 320); g.save(); g.shadowColor = 'rgba(120,70,110,.28)'; g.shadowBlur = 12; g.shadowOffsetY = 6;
  g.fillStyle = '#ffdfea'; g.beginPath(); g.moveTo(24, 34); g.lineTo(296, 30); g.lineTo(292, 262); g.quadraticCurveTo(262, 286, 236, 292); g.lineTo(28, 292); g.fill(); g.restore();
  g.fillStyle = '#ffc3d6'; g.beginPath(); g.moveTo(292, 262); g.quadraticCurveTo(256, 256, 244, 258); g.lineTo(236, 292); g.quadraticCurveTo(262, 286, 292, 262); g.fill();
  g.save(); g.translate(160, 32); g.rotate(-.05); g.fillStyle = 'rgba(201,184,245,.88)'; g.fillRect(-56, -15, 112, 32); g.fillStyle = 'rgba(255,255,255,.55)'; for (let k = -48; k < 56; k += 18) g.fillRect(k, -15, 7, 32); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#c9688f'; g.font = '30px Mai'; g.fillText('先吃我', 160, 96); g.fillStyle = '#d63f78'; const nm = i ? i.name : '去买菜'; g.font = `${Math.min(66, 236 / Math.max(2, nm.length))}px Mai`; g.fillText(nm, 160, 172);
  if (i) { g.font = '31px Mai'; const c = chip(i)[0], w = g.measureText(c).width + 40; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(160 - w / 2, 204, w, 46, 23); g.fill(); g.fillStyle = '#c9688f'; g.fillText(c, 160, 238); } S.retex(note);
}

/* ---------- 拿在手里：拼贴海报 ---------- */
const wavy = (n, r, a) => { let d = ''; for (let i = 0; i <= n * 20; i++) { const t = i / (n * 20) * Math.PI * 2, q = r + a * Math.abs(Math.sin(t * n / 2)); d += (i ? 'L' : 'M') + (200 + q * Math.cos(t)).toFixed(1) + ' ' + (200 + q * Math.sin(t)).toFixed(1); } return d + 'Z'; };
const spiky = (n, r, a) => { let d = ''; for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI, q = i % 2 ? r : r + a; d += (i ? 'L' : 'M') + (100 + q * Math.cos(t)).toFixed(1) + ' ' + (100 + q * Math.sin(t)).toFixed(1); } return d + 'Z'; };
$('#flower').innerHTML = `<path d="${wavy(14, 170, 26)}" fill="#ffb3cb"/><path d="${wavy(14, 150, 24)}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`;
$('.price svg').innerHTML = `<path d="${spiky(18, 80, 15)}" fill="var(--p)" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`;
[['.s1', 'bow'], ['.s2', 'heart'], ['.s3', 'star']].forEach(([s, k]) => { $('.st' + s).innerHTML = STICKERS[k]; });
$('#orbit').innerHTML = ['heart', 'star', 'bow', 'heart', 'star', 'bow', 'heart', 'star'].map((k, i) => `<i style="--a:${i * 45}deg;animation-delay:${i % 2 * .05}s">${STICKERS[k]}</i>`).join('');
/* 英文大标题：一两行，尽量铺满海报宽；字母一个个歪着贴，底下错开一层黄 */
const ruler = document.createElement('canvas').getContext('2d');
function bigTitle(lines) {
  ruler.font = '100px Mai'; const W = 326, two = lines.length > 1, tall = two ? 86 : 126, out = []; let y = 0; $('#app').classList.toggle('two', two);
  lines.forEach((l, n) => {
    const ws = [...l].map(c => ruler.measureText(c).width / 100), w = ws.reduce((a, b) => a + b, 0), fs = Math.min(tall / .74, W / (w + .1)), sx = Math.min(1.12, Math.max(1, W / (w + .1) / fs)); y += fs * .74 + (n ? 13 : 8); let x = two && n ? 358 - w * fs * sx : two ? 32 : 195 - w * fs * sx / 2;
    [...l].forEach((c, i) => { const g = ws[i] * fs * sx; out.push([c, x + g / 2, y + (i % 2 ? 3 : -2), fs, sx, [-4, 3, -2, 5][(i + n) % 4]]); x += g; });
  });
  const lay = (a, dx = 0, dy = 0) => `<g ${a} stroke-linejoin="round" text-anchor="middle" font-family="Mai">${out.map(([c, x, y, f, s, r]) => `<text font-size="${f.toFixed(1)}" transform="translate(${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}) rotate(${r}) scale(${s.toFixed(2)} 1)">${esc(c)}</text>`).join('')}</g>`;
  const s = $('#ptitle svg'); s.setAttribute('viewBox', '0 0 390 190'); s.innerHTML = lay('fill="#fff" stroke="#fff" stroke-width="27"') + lay('fill="#ffd24d" stroke="#ffd24d" stroke-width="7"', 4, 4) + lay('fill="#ff5f95" stroke="#ff5f95" stroke-width="7"');
}
function showTag(id) {
  const same = cur?.id === id; cur = items.find(i => i.id === id) || null; if (!same) send({ type: 'hold', id: cur?.id || '' }); $('#app').classList.toggle('holding', !!cur); if (!cur) return; now = Date.now(); amount = same ? Math.min(amount, cur.count) : 1;
  bigTitle(english(cur.name, cur.key)); $('.slo').textContent = `♥ ${SLOGAN[FOOD[cur.key].cat]}`; const nm = $('#pfront .nm'); nm.textContent = cur.name; nm.style.fontSize = U(cur.name.length > 8 ? 1.65 : Math.min(2.9, 18.6 / (cur.name.length * 1.14)).toFixed(3));
  const [t, k] = chip(cur), m = t.match(/^(\D+)(\d+)(\D+)$/), b = $('.price b'); $('.price').className = 'price ' + k; $('.price .a').textContent = m[1]; b.textContent = m[2]; b.className = m[2].length > 2 ? 'long' : ''; $('.price .u').textContent = m[3];
  $('.tk .date b').textContent = dstr(cur.exp); $('.tk .date i').hidden = !cur.est; $('.tk .sub').textContent = `放在${ZN[S.zoneOf(id)] || '冰箱里'} · 共 ${cur.count} 个`; amt();
}
/* 海报的描边和阴影第一次画很重：趁冰箱还没露面先悄悄画一遍，免得第一次定格时卡住。页面在后台时不会出帧，所以最多等一小会儿 */
async function warm() { const k = items[0]?.key || 'milk', c = $('#app').classList; bigTitle(english(items[0]?.name || FOOD[k].name, k)); c.add('warm'); await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))), new Promise(r => setTimeout(r, 250))]); c.remove('warm'); }
const amt = () => { $('#pfront .n').textContent = amount; $('#pfront .step').hidden = cur.count < 2; $('#app').classList.toggle('many', cur.count > 1); $('#eat b').textContent = cur.count > 1 ? `吃掉 ${amount} 个` : '吃掉'; };
/* 场景按节拍喊：起手 → 开花 → 定格（字和卡片同一下出来）→ 收回 */
function stage(s) {
  const c = $('#app').classList; if (s === 'off') return c.remove('staged', 'bloom', 'frozen', 'closing'); if (s === 'start') { c.remove('bloom', 'frozen', 'closing'); c.add('staged'); }
  if (s === 'bloom') c.add('bloom'); if (s === 'freeze') { c.add('bloom', 'frozen'); send({ type: 'haptic' }); } if (s === 'close') { c.remove('frozen', 'bloom'); c.add('closing'); }
}
$('#pfront .dec').onclick = () => { amount = Math.max(1, amount - 1); amt(); }; $('#pfront .inc').onclick = () => { amount = Math.min(cur.count, amount + 1); amt(); };
let busy = false;
function burst(n, set) { const b = $('#burst'); for (let k = 0; k < n; k++) { const e = el(`<i>${set[k % set.length]}</i>`), a = Math.random() * 6.28, r = 5 + Math.random() * 9; e.style.cssText = `--x:${U((Math.cos(a) * r).toFixed(2))};--y:${U((Math.sin(a) * r - 4).toFixed(2))};--r:${Math.random() * 300 - 150}deg;--s:${.6 + Math.random() * .8};animation-delay:${Math.random() * .12}s`; b.append(e); setTimeout(() => e.remove(), 1200); } }
const HEART = '<svg viewBox="8 12 84 76"><path d="M50 84C20 62 12 46 14 32 16 18 34 12 50 30 66 12 84 18 86 32 88 46 80 62 50 84Z" fill="#ff8db3"/></svg>', DOT = '<svg viewBox="0 0 10 10"><rect width="10" height="10" rx="2" fill="#ffd968"/></svg>', DOT2 = '<svg viewBox="0 0 10 10"><rect width="10" height="10" rx="2" fill="#c9b4f5"/></svg>';
const restore = () => send({ type: 'undo' });
$('#eat').onclick = () => { if (busy || !cur) return; busy = true; const it = cur; let n = amount; burst(16, [HEART, DOT, DOT2]); S.nibble(() => { busy = false; n = Math.min(n, it.count); send({ type: 'eat', amounts: { [it.id]: n } }); it.count -= n; if (it.count <= 0) items = items.filter(q => q !== it); else S.putBack(); showTag(null); sync(); toast(`吃掉 ${it.name} ×${n}`, () => restore()); }); };
$('#toss').onclick = () => { if (busy || !cur) return; busy = true; const it = cur; S.toss(() => { busy = false; send({ type: 'toss', id: it.id }); items = items.filter(q => q !== it); showTag(null); sync(); toast(`${it.name} 扔掉了`, () => restore()); }); };
$('#edit').onclick = () => { if (busy || !cur) return; const it = cur; S.putBack(); form(it); };

/* ---------- 纸片面板 ---------- */
const sheet = (html, cls = '') => { const s = $('#sheet'); s.className = 'on ' + cls; s.querySelector('.in').innerHTML = html; s.querySelector('.in').scrollTop = 0; $('#app').classList.add('sheeting'); return s.querySelector('.in'); };
const close = () => { $('#sheet').className = ''; $('#app').classList.remove('sheeting'); };
$('#sheet .x').onclick = close; $('#dim').onclick = close;
const ZN = { freezer: '冷冻层', s0: '下层', s1: '中层', s2: '上层', drawer: '抽屉', b0: '门下格', b1: '门中格', b2: '门上格' };
function list() {
  const b = sheet(`<h2>冰箱清单</h2><p class="hint">按到期先后排，点一样就拿到手里</p><div class="rows">${byExp().map(i => { const [t, k] = chip(i); return `<button class="row" data-id="${i.id}"><img src="${THUMB[i.key]}" alt=""><span><b>${esc(i.name)}<em>×${i.count}</em></b><small>${ZN[S.zoneOf(i.id)] || ''} · ${due(i)}</small></span><i class="chip ${k}">${t}</i></button>`; }).join('') || '<p class="hint">还没有东西</p>'}</div>${logs.length ? `<h3>最近吃掉</h3><ul class="logs">${logs.map(l => `<li>${dstr(l.at)}　${esc(l.name)} ×${l.n}</li>`).join('')}</ul>` : ''}`);
  b.querySelectorAll('.row').forEach(r => r.onclick = () => { close(); S.hold(r.dataset.id); });
}
const due = i => `${i.est ? '大概 ' : ''}${dstr(i.exp)} 到期`, KEEP = { c: '冷藏', f: '冷冻', r: '常温' };
const span = n => n < 60 ? `${n}天` : n < 730 && n % 365 ? `${Math.round(n / 30)}个月` : `${Math.floor(n / 365)}年`;
const eod = t => new Date(t).setHours(23, 59, 59, 999);
function form(it, got) {      // got：拍照认出来的草稿，没认出日期就留空让人自己选
  now = Date.now(); const d = it ? { ...it } : got ? { name: got.name, count: got.count, exp: got.exp || 0, key: FOOD[got.key] ? got.key : guess(got.name) || 'cat_other' } : { key: 'tomato', name: '', count: 1, exp: 0 }; let manual = !!it;
  const st0 = it && (it.st || (S.zoneOf(it.id) === 'freezer' ? 'f' : 'c')), made = got?.made && got.made <= now ? got.made : 0; let picked = !!it, src = it ? (it.est ? 'est' : 'own') : got?.exp ? 'label' : 'est', rule; d.st = st0;
  /* 怎么放、放几天：没自己选过放法就跟着食物习惯走；日期只在「估的」时候跟着变 */
  const calc = () => {
    rule = shelf(d.name || FOOD[d.key].name, d.key); const a = !rule.ask && asked.get(d.name); if (a) rule = { ...a, ai: 1 }; if (!it && (!picked || (!rule.ask && !rule[d.st]))) { d.st = rule.st; picked = false; }
    if (src !== 'est') return; const n = got?.days && d.st === rule.st ? got.days : rule[d.st]; d.from = it && d.st === st0 && it.from || made || now; d.days = n; d.exp = n ? eod(d.from + n * DAY) : 0;
  };
  const say = () => src === 'label' ? '按标签上的日期' : src === 'own' ? '' : !d.exp ? (rule.ask ? '这个猜不得，看包装上的日期' : `${KEEP[d.st]}放不住，换个放法或者自己选日期`) : d.exp < now ? '算下来已经过了，看看实物再决定' : `${got?.days && d.days === got.days ? '标签写的' : (rule.ai ? 'AI 说' : '') + KEEP[d.st] + '大概能放'}${span(d.days)}，${made && d.from === made ? '从生产日期算' : it && d.from < now - DAY ? '从放进来那天算' : '从今天算'}${opens(d.key) && !/开|剩|喝/.test(d.name) && rule[d.st] > 7 ? '；开过的话名字里写上「开封」' : ''}`;
  const b = sheet(`<h2>${it ? '改一改' : '放进冰箱'}</h2>${got?.hint ? `<p class="hint">${esc(got.hint)}</p>` : ''}<div class="pic"><img alt=""><div><label>叫什么<input maxlength="24" placeholder="比如 番茄"></label><div class="ln"><span>有几个</span><div class="step"><button class="dec" aria-label="少一个">${ICON.dec}</button><b class="n"></b><button class="inc" aria-label="多一个">${ICON.inc}</button></div></div></div></div>${got?.names?.length > 1 ? `<div class="seen who"><span>名字不对？点对的那个</span>${got.names.map(n => `<button><b>${esc(n)}</b></button>`).join('')}</div>` : ''}
  <div class="ln"><span>怎么放</span><div class="keep">${Object.entries(KEEP).map(([k, n]) => `<button data-s="${k}">${n}</button>`).join('')}</div></div><div class="ln"><span>哪天过期</span><button class="date"></button></div><p class="hint say"></p>${got?.choices?.length ? `<div class="seen day"><span>标签上认到的，点一下就用它</span>${got.choices.map((c, k) => `<button data-k="${k}">${c.from ? `${dstr(c.from)}生产，放到 ` : ''}<b>${dstr(c.exp)}</b></button>`).join('')}</div>` : ''}<div class="quick"><button class="auto">按常识</button>${can.guess && (opts.guess || ai.on) ? '<button class="aia">问 AI</button>' : ''}${[3, 7, 14, 30].map(q => `<button data-d="${q}">${q}天后</button>`).join('')}</div><h3>长什么样</h3><div class="cats">${CATS.map((c, k) => `<button data-c="${k}">${c}</button>`).join('')}</div><div class="grid"></div><button class="go">放好啦</button>`, 'tall');
  const q = s => b.querySelector(s), nm = q('label input'), dt = q('.date');
  const iso = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  let cat = -1; const tab = c => { if (c !== cat) { cat = c; b.querySelectorAll('.cats button').forEach(x => x.classList.toggle('on', +x.dataset.c === c)); q('.grid').innerHTML = Object.keys(FOOD).filter(k => FOOD[k].cat === c).map(k => `<button data-k="${k}"><img src="${THUMB[k]}" alt=""><span>${FOOD[k].name}</span></button>`).join(''); } mark(); };
  const mark = () => b.querySelectorAll('.grid button').forEach(x => x.classList.toggle('on', x.dataset.k === d.key)); b.querySelectorAll('.cats button').forEach(x => x.onclick = () => tab(+x.dataset.c));
  const up = () => { q('.pic img').src = THUMB[d.key]; q('.n').textContent = d.count; dt.textContent = d.exp ? (src === 'est' ? '大概 ' : '') + dstr(d.exp) : '点我选日期'; dt.classList.toggle('none', !d.exp); q('.say').textContent = say(); b.querySelectorAll('.keep button').forEach(x => { x.classList.toggle('on', x.dataset.s === d.st); x.classList.toggle('no', !rule.ask && !rule[x.dataset.s]); }); q('.quick .auto').classList.toggle('on', src === 'est' && !!d.exp); q('.go').disabled = !d.exp; b.querySelectorAll('.day button').forEach(x => x.classList.toggle('on', !!d.exp && iso(got.choices[x.dataset.k].exp) === iso(d.exp))); b.querySelectorAll('.who button').forEach(x => x.classList.toggle('on', x.textContent === d.name)); mark(); b.querySelectorAll('.quick [data-d]').forEach(x => x.classList.toggle('on', src === 'own' && !!d.exp && iso(now + x.dataset.d * DAY) === iso(d.exp))); };
  nm.value = d.name; nm.oninput = () => { d.name = nm.value.trim(); const g = guess(d.name) || (d.name ? 'cat_other' : 'tomato'); if (!manual) d.key = g; calc(); up(); if (!manual) tab(FOOD[g].cat); }; q('.dec').onclick = () => { d.count = Math.max(1, d.count - 1); up(); }; q('.inc').onclick = () => { d.count = Math.min(99, d.count + 1); up(); };
  b.querySelectorAll('.who button').forEach(x => x.onclick = () => { nm.value = x.textContent; nm.oninput(); });
  const own = t => { d.exp = t; src = 'own'; up(); }; b.querySelectorAll('.day button').forEach(x => x.onclick = () => { d.exp = got.choices[x.dataset.k].exp; src = 'label'; up(); }); q('.quick .auto').onclick = () => { src = 'est'; calc(); up(); };
  b.querySelectorAll('.keep button').forEach(x => x.onclick = () => { if (x.classList.contains('no')) return toast(`${d.name || FOOD[d.key].name}不适合${KEEP[x.dataset.s]}`); d.st = x.dataset.s; picked = true; calc(); up(); });
  dt.onclick = () => { nm.blur(); calendar(d.exp || now + 7 * DAY, t => own(eod(t))); }; b.querySelectorAll('.quick [data-d]').forEach(x => x.onclick = () => own(eod(now + x.dataset.d * DAY)));
  q('.grid').onclick = e => { const x = e.target.closest('button'); if (!x) return; const old = d.name; manual = true; if (!old || (FOOD[d.key].name === old && !it)) nm.value = d.name = FOOD[x.dataset.k].name; d.key = x.dataset.k; calc(); up(); };
  q('.go').onclick = async () => { d.name = nm.value.trim() || FOOD[d.key].name; close(); const keep = { st: d.st, est: src === 'est' ? 1 : 0, from: src === 'est' ? d.from : 0 }; if (it) { const { name, count, exp, key } = d, was = S.zoneOf(it.id) === 'freezer'; Object.assign(it, { name, count, exp, key }, keep); prefs.keep[it.id] = keep; if (d.st !== st0 && was !== (d.st === 'f')) { S.rezone(it.id, d.st); it.zone = S.zoneOf(it.id); } send({ type: 'edit', id: it.id, name, count, exp, key, ...keep }); sync(); toast('改好啦'); } else { const n = { name: d.name, count: d.count, exp: d.exp, key: d.key, ...keep, id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), pop: 1 }; prefs.keep[n.id] = keep; send({ type: 'add', id: n.id, name: n.name, count: n.count, exp: n.exp, key: n.key, ...keep }); items.push(n); await sync(); const z = S.zoneOf(n.id) || 's0'; S.go(z === 'drawer' ? 'drawer' : z[0] === 'b' ? 'door' : z === 'freezer' ? 'freezer' : 'main'); toast(`${n.name} 放进${ZN[z]}啦`); } }; calc(); up(); tab(FOOD[d.key].cat);
  const aia = q('.aia'); if (aia) { aia.onclick = () => { const n = d.name || FOOD[d.key].name; if (rule.ask) return toast('这个猜不得，看包装上的日期'); if (!d.name) nm.value = d.name = n; aia.disabled = true; aia.textContent = '在想…'; send({ type: 'guess', name: n }); }; refit = g => { if (!b.contains(aia)) return; aia.disabled = false; aia.textContent = '问 AI'; if (g.fail) { asked.delete(g.name); return toast('AI 没回话，先按常识来'); } if (g.name === d.name) { src = 'est'; d.st = g.st; picked = false; calc(); up(); } }; }
}
/* ---------- 日历 ---------- */
const calShut = () => $('#cal').classList.remove('on');
function calendar(at, done) {
  const c = $('#cal'), box = c.querySelector('section'), pick = new Date(at), today = new Date(); let y = pick.getFullYear(), m = pick.getMonth();
  const same = (a, d) => a.getFullYear() === y && a.getMonth() === m && a.getDate() === d;
  const draw = () => {
    const pad = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), t0 = new Date().setHours(0, 0, 0, 0);
    box.innerHTML = `<div class="hd"><button data-m="-12" aria-label="上一年">«</button><button data-m="-1" aria-label="上个月">‹</button><b>${y}年${m + 1}月</b><button data-m="1" aria-label="下个月">›</button><button data-m="12" aria-label="下一年">»</button></div><div class="wk">${[...'一二三四五六日'].map(w => `<span>${w}</span>`).join('')}</div><div class="dd">${'<i></i>'.repeat(pad)}${Array.from({ length: n }, (_, k) => `<button data-d="${k + 1}" class="${same(pick, k + 1) ? 'on ' : ''}${same(today, k + 1) ? 'today ' : ''}${new Date(y, m, k + 1) < t0 ? 'past' : ''}">${k + 1}</button>`).join('')}</div><button class="no">算了</button>`;
  };
  c.onclick = e => {
    const b = e.target.closest('button'); if (e.target === c || b?.className === 'no') return calShut(); if (!b) return;
    if (b.dataset.m) { const d = new Date(y, m + +b.dataset.m, 1); if (d.getFullYear() > 2000 && d.getFullYear() < 2100) { y = d.getFullYear(); m = d.getMonth(); draw(); } } else { calShut(); done(new Date(y, m, +b.dataset.d, 12).getTime()); }
  };
  draw(); c.classList.add('on');
}

/* ---------- 设置：接 AI、提醒、备份；只有提醒时按钮就叫「提醒」 ---------- */
const more = !!(can.ai || can.backup);        // 提醒那一段：can.remind 是 false 就不出现
const hm = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
function settings(keep) {
  const old = keep ? $('#sheet .in').scrollTop : 0, r = remind, AHEAD = [[0, '当天'], [1, '1天'], [2, '2天'], [3, '3天'], [7, '7天']];
  const b = sheet(`<h2>${more ? '设置' : '到期提醒'}</h2>${can.ai ? `<h3>接 AI</h3><p class="hint">${ai.on ? `现在用 ${esc(ai.model)} 认照片` : '不接也能用。接了以后，没有标签的菜也能拍照认'}</p><div class="quick"><button class="ai">${ai.on ? '改一改' : '填接口'}</button></div>` : ''}${can.remind === false ? '' : `${more ? '<h3>到期提醒</h3>' : ''}<p class="hint">快到期的合成一条，每天只提醒一次</p>
  <div class="ln"><span>提醒我</span><button class="sw ${r.on ? 'on' : ''}" role="switch" aria-checked="${!!r.on}" aria-label="提醒我"></button></div>
  <div class="${r.on ? '' : 'off'}"><div class="ln"><span>提前几天</span></div><div class="quick ahead">${AHEAD.map(([d, n]) => `<button data-n="${d}" class="${r.days === d ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="ln"><span>几点提醒</span><div class="step"><button class="dec" aria-label="早半小时">${ICON.dec}</button><b class="n">${hm(r.time)}</b><button class="inc" aria-label="晚半小时">${ICON.inc}</button></div></div>
  ${r.allowed ? `${can.system ? '<div class="note ok">通知已经打开。要是到点没响，多半是手机把 peckish 关掉了：在系统设置里允许它自启动，电池选「不限制」。</div>' : ''}<div class="quick">${can.try ? '<button class="try">试发一条</button>' : ''}${can.system ? '<button class="auto2">打开系统设置</button>' : ''}</div>` : '<div class="note">还没有允许通知，到期了也没法告诉你。</div><button class="go allow">打开通知</button>'}</div>`}
  ${can.backup ? '<h3>备份</h3><p class="hint">东西只存在这台手机里。换手机或者卸载之前，先存一份。</p><div class="quick"><button class="out">存一份</button><button class="in2">从备份恢复</button></div>' : ''}${opts.legal ? '<button class="tiny">开源许可</button>' : ''}`, 'tall set');
  b.scrollTop = old; const put = o => { remind = { ...remind, ...o }; send({ type: 'remind', on: remind.on, days: remind.days, time: remind.time }); settings(true); }, on = (s, f) => { const n = b.querySelector(s); if (n) n.onclick = f; };
  on('.sw', () => put({ on: !remind.on })); b.querySelectorAll('.ahead button').forEach(x => x.onclick = () => put({ days: +x.dataset.n }));
  on('.dec', () => put({ time: (remind.time + 1410) % 1440 })); on('.inc', () => put({ time: (remind.time + 30) % 1440 }));
  on('.try', () => send({ type: 'try' })); on('.auto2', () => send({ type: 'system' })); on('.allow', () => send({ type: 'allow' }));
  on('.out', () => send({ type: 'export' })); on('.in2', () => send({ type: 'import' })); on('.tiny', legal); on('.ai', () => aiSheet());
}
async function legal() { const t = await opts.legal(); sheet(`<h2>开源许可</h2><p class="hint">字体：荆南麦圆体。画面：three.js。认字：PP-OCRv6 和 ONNX Runtime。</p><div class="legal">${esc(t)}</div>`, 'tall'); }
/* 接自己的 AI：密钥只交给 App 存，不会再传回页面 */
function aiSheet(keep) {
  const was = keep ? [...$$('#sheet input')].map(i => i.value) : [ai.url || '', '', ai.model || ''];
  const b = sheet(`<h2>接 AI</h2><p class="hint">可以不填。填了以后，拍照和「问 AI」会用你自己的接口${can.ocr ? '；连不上就自动换回本机认字' : ''}。</p><label>接口地址<input class="u" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="https://…/v1"></label><label>密钥<input class="k" type="password" autocomplete="off" placeholder="${ai.key ? '已经存好了，不改就空着' : 'sk-…（没有就空着）'}"></label><label>模型<input class="m" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="要能看图的模型"></label>
  <div class="note${ai.ok ? ' ok' : ''}" ${ai.say ? '' : 'hidden'}>${esc(ai.say || '')}</div><div class="note">照片和食物名字会发给你填的这个接口，按它自己的价格收费。${opts.aiNote || ''}</div><button class="go">${ai.busy ? '正在试…' : '试一下并保存'}</button>${ai.on ? '<button class="tiny">不用 AI 了</button>' : ''}`, 'set ais');
  const [u, k, m] = b.querySelectorAll('input'); [u.value, k.value, m.value] = was; const go = b.querySelector('.go'), ok = () => { go.disabled = !!ai.busy || !u.value.trim() || !m.value.trim(); }; u.oninput = m.oninput = ok; ok();
  go.onclick = () => { ai = { ...ai, busy: true, say: '' }; send({ type: 'ai', url: u.value.trim(), key: k.value.trim(), model: m.value.trim() }); aiSheet(true); }; const off = b.querySelector('.tiny'); if (off) off.onclick = () => { send({ type: 'aiOff' }); close(); toast(can.ocr ? '换回本机认字啦' : '不用 AI 啦'); };
}
function restoreAsk(b) {
  const s = sheet(`<h2>用这份备份？</h2><p class="hint">${b.at ? dstr(b.at) + ' 存的，' : ''}里面有 ${b.n} 样东西。现在冰箱里的 ${items.length} 样会被换掉，换完不能撤销。</p><button class="go">换成备份</button><button class="tiny">算了</button>`, 'set');
  s.querySelector('.go').onclick = () => { close(); send({ type: 'restore' }); }; s.querySelector('.tiny').onclick = close;
}
$('#b-bell').onclick = () => settings();
function meal() {
  if (!items.length) return toast('冰箱是空的'); const pickd = {};
  const b = sheet(`<h2>今天吃了啥</h2><p class="hint">点图片加一个，记下来就从冰箱里减掉</p><div class="grid big">${byExp().map(i => `<button data-id="${i.id}"><img src="${THUMB[i.key]}" alt=""><span>${esc(i.name)}</span><u></u></button>`).join('')}</div><button class="go" disabled>记下来</button>`, 'tall');
  const go = b.querySelector('.go'); b.querySelectorAll('.grid button').forEach(x => x.onclick = () => { const i = items.find(q => q.id === x.dataset.id); pickd[i.id] = ((pickd[i.id] || 0) + 1) % (i.count + 1); x.classList.toggle('on', !!pickd[i.id]); x.querySelector('u').textContent = pickd[i.id] || ''; const n = Object.values(pickd).reduce((a, c) => a + c, 0); go.disabled = !n; go.textContent = n ? `记下来（${n} 个）` : '记下来'; });
  go.onclick = () => { let n = 0; send({ type: 'eat', amounts: pickd }); for (const i of items) { n += pickd[i.id] || 0; i.count -= pickd[i.id] || 0; } items = items.filter(i => i.count > 0); close(); sync(); toast(`记下 ${n} 个`, () => restore()); };
}
/* 手指按下时是冰箱画面，抬起时按钮才冒出来（定格、放回去）：这一下不算点按钮 */
let onScene = false; root.addEventListener('pointerdown', e => { onScene = e.target.id === 'cv'; }, true);
root.addEventListener('click', e => { if (onScene && e.detail && e.target.id !== 'cv') { e.stopPropagation(); e.preventDefault(); } }, true);
$('#b-list').onclick = list; $('#b-add').onclick = () => form(); $('#b-meal').onclick = meal; $('#b-cam').onclick = () => { if (!reading) send({ type: 'camera' }); };

/* ---------- 换颜色 ---------- */
const book = createBook({ $, el, sheet, close, toast, send, on: opts.game !== false, g: () => prefs.game ??= tidyGame(), save: savePrefs, color: () => (PAINTS[prefs.paint] || PAINTS[0])[1], party: () => burst(26, [HEART, DOT, DOT2, STICKERS.star, STICKERS.heart]), idle: () => sw.classList.remove('on') });
const sw = $('#paints'); PAINTS.forEach(([n, c, t], k) => { const b = el(`<button aria-label="${n}"><svg viewBox="0 0 30 46"><path d="M7 2H23C27 2 28 5 28 9V41C28 43 27 44 25 44H5C3 44 2 43 2 41V9C2 5 3 2 7 2Z" fill="${c}"/><path d="M2 16H28" stroke="#fff" stroke-width="2"/><path d="M23 7V12M23 21V30" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></svg><span>${n}</span></button>`); b.onclick = () => paint(k); sw.append(b); });
function paint(k) { const [, c, t] = PAINTS[k]; S.paint(c, t); [...sw.children].forEach((b, i) => b.classList.toggle('on', i === k)); prefs.paint = k; savePrefs(); }
$('#b-paint').onclick = () => sw.classList.toggle('on');

/* ---------- 底部贴纸栏 ---------- */
$$('#dock [data-v]').forEach(b => b.onclick = () => { sw.classList.remove('on'); S.go(b.dataset.v); });
$('#shut').onclick = () => S.go('closed');

if (more) { const n = $('#b-bell'); n.innerHTML = `${ICON.gear}<span>设置</span>`; }
const boot = host.boot(); if (boot.remind) remind = boot.remind; if (boot.ai) ai = boot.ai; if (boot.top !== undefined) api.insets(boot.top, boot.bottom, 0);
try { const p = JSON.parse(boot.prefs || '{}'), ob = v => v && typeof v === 'object' && !Array.isArray(v); prefs = { pack: p.pack, paint: PAINTS[p.paint] ? p.paint : opts.paint || 0, spots: ob(p.spots) ? p.spots : {}, keep: ob(p.keep) ? p.keep : {}, game: tidyGame(p.game) }; } catch { }
$('#title h1').textContent = opts.title || 'peckish'; for (const [k, id] of Object.entries({ list: 'list', camera: 'cam', meal: 'meal', paint: 'paint', remind: 'bell' })) $('#b-' + id).hidden = opts.show?.[k] === false;
(async () => {
  await (opts.font ? opts.font() : document.fonts.load('30px Mai', '先吃我')).catch(() => { });
  S = await createScene($('#cv'), opts.model, {
    keep: opts.test, hold: showTag, stage, shot: $('#shot'), spot: $('#spot'), touch: () => { $('#tip').classList.add('off'); sw.classList.remove('on'); }, sticker: s => book.tap(s), stuck: () => book.moved(), over: n => { $('#over').textContent = n ? `放到${n}` : ''; $('#over').classList.toggle('on', !!n); }, moved: (id, n, sw) => { keepSpots(); for (const i of items) { const p = prefs.spots[i.id]; if (p) [i.zone, i.x, i.z] = p; } toast(sw.length ? `和${sw.map(q => items.find(i => i.id === q)?.name).join('、')}换了位置` : `放到${n}啦`); },
    state: s => { if (s.main || s.freezer) book.tap(null); $$('#dock [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === s.view)); $('#shut').classList.toggle('on', s.main || s.freezer); if (s.main || s.freezer) $('#tip').classList.add('off'); },
  });
  const c = document.createElement('canvas'); c.width = c.height = 320; note = S.addSticker({ canvas: c, door: 'main', x: -.28, y: 1.66, w: .56, h: .56, r: .07, r0: .07 });
  await book.start(S);
  if (dead) return S.destroy(); if (opts.thumbs) { opts.thumbs(await S.drawThumbs()); return; }
  paint(PAINTS[prefs.paint] ? prefs.paint : 0); for (const n of [$('#app'), $('#cal'), $('#paints'), ...book.nodes]) seen.observe(n, { attributes: true, attributeFilter: ['class'] });
  ready = true; if (waiting) await receive(waiting); else await sync(); await warm(); if (dead) return; $('#app').classList.add('ready'); send({ type: 'ready' }); grab();
  tick = setInterval(() => { now = Date.now(); drawNote(); }, 6e4); if (opts.test) { window.__s = S; window.__items = () => items; }
})().catch(e => { console.error(e); send({ type: 'fail', why: String(e && e.message || e) }); });
return api;
}

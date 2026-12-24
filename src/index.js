import { start } from './ui.js';
import { Store } from './store.js';
import { FOOD, CATS } from './foods.js';
import { inward, outward, estimate, cardText, askRules, splitAsk, nextReminder, find, when, TOOL } from './data.js';
import { see, keeps, trial, endpoint } from './ai.js';
import { scan, OCR } from './ocr.js';
import { load, font, assetUrls as urls, slash } from './assets.js';
import CSS from './style.css'; import PAGE from './page.html'; import ASK from './ask.css'; import THUMB from './thumbs.json';

const HERE = (typeof document !== 'undefined' && document.currentScript?.src) || import.meta.url || '';
const BASE = HERE ? new URL('assets/', HERE).href : 'assets/';
const HTML = PAGE.slice(PAGE.indexOf('<main'), PAGE.indexOf('</main>') + 7);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAINT = ['yellow', 'pink', 'cream', 'purple', 'mint', 'blue'], px = v => typeof v === 'number' ? v + 'px' : v || '0px';
const abs = b => slash(typeof document === 'undefined' ? b : new URL(b, document.baseURI).href);

export { estimate, cardText, askRules, splitAsk, nextReminder, TOOL };
export const KINDS = Object.keys(FOOD).map(k => ({ kind: k, name: FOOD[k].name, category: CATS[FOOD[k].cat] }));
export const thumb = kind => THUMB[kind] || THUMB.cat_other;
export const assetUrls = (base = BASE, o = {}) => urls(abs(base), o.ocr ? OCR : []);
/** 别的 OCR 认出来的字（整段、一行行、或带位置的）→ 草稿：名字、个数、到期日 */
export const readLabel = (lines, o = {}) => scan(abs(o.assets || BASE), { lines });

/** 把冰箱放进一个有宽高的元素里 */
export function mount(el, config = {}) {
  if (!el) throw new Error('peckish：没有找到要放冰箱的元素');
  const c = config, base = abs(c.assets || BASE), box = document.createElement('div'), root = box.attachShadow({ mode: 'open' }), say = (f, ...a) => { try { return c[f]?.(...a); } catch (e) { console.error(e); } };
  box.style.cssText = 'position:relative;width:100%;height:100%'; el.append(box); root.innerHTML = `<style>${CSS}</style>${HTML}`; if (c.css) { const s = document.createElement('style'); s.textContent = c.css; root.append(s); }
  const fit = () => { const r = box.getBoundingClientRect(); if (r.width && r.height) box.style.setProperty('--u', Math.min(r.width, r.height * .5625) / 39 + 'px'); }; fit(); const ro = new ResizeObserver(fit); ro.observe(box);
  let page = null, gone = false, timer = 0, cardWas, remind = { on: true, days: 2, time: 600, allowed: true, ...c.remind }; const ins = { top: 0, bottom: 0, keyboard: 0, ...c.insets };
  const insets = o => { Object.assign(ins, o); for (const [k, n] of [['top', '--st'], ['bottom', '--sb'], ['keyboard', '--ime']]) box.style.setProperty(n, px(ins[k])); }; insets({});
  const pub = () => store.items.map(outward), card = o => cardText(pub(), { ...c.card, ...o }, store.logs), remindNow = () => { if (c.remind) say('onReminder', nextReminder(pub(), remind)); };
  const tellCard = () => { clearTimeout(timer); timer = setTimeout(() => { if (gone) return; const t = card(); if (t !== cardWas) { cardWas = t; say('onCard', t, pub()); } }, 60); };
  const fail = e => { if (!gone) { console.error(e); say('onError', e); } };
  const store = new Store(c, { error: fail, say: t => page?.tell(t), refresh() { push(); tellCard(); remindNow(); }, change(type, info) { say('onChange', { type, detail: info, items: pub() }); tellCard(); remindNow(); } });
  const push = () => page?.data(store.pageData());
  const draft = d => { if (!d || d.say) return page?.tell(d?.say || '没认出来，手动填一下吧'); const n = String(d.name ?? '').trim(), names = [...new Set([n, ...(d.names || [])].map(x => String(x).trim()).filter(Boolean))].slice(0, 6); page?.draft({ name: names[0] || '', names, count: Math.min(99, Math.max(1, +d.count || 1)), key: d.kind || '', exp: when(d.expires) || null, made: when(d.produced) || null, days: +d.shelfDays || null, hint: d.hint || '认出来啦，确认一下', choices: (d.choices || []).map(x => ({ exp: when(x.expires ?? x), from: when(x.produced) || null })).filter(x => x.exp) }); };
  /* 拍照谁来认：自己写的 recognize → 识图模型 → OCR，前一个没成就换下一个 */
  const aiKey = c.saveAi || c.storage === false ? '' : (typeof c.storage === 'string' ? c.storage : 'peckish') + '.ai', ocrOn = !!(c.ocr ?? !!c.ai); let mine = null;        // mine：用户自己在设置里填的，比 config 里的优先
  if (c.ai?.editable) { mine = c.ai.saved || null; if (aiKey) try { mine = JSON.parse(localStorage.getItem(aiKey)) || mine; } catch { } if (!mine?.url || !mine.model) mine = null; }
  const ai = () => mine ? { ...mine, timeout: c.ai.timeout } : c.ai && (c.ai.ask || c.ai.url) ? c.ai : null, aiState = o => ({ on: !!mine, url: mine?.url || '', model: mine?.model || '', key: !!mine?.key, say: '', ok: false, busy: false, ...o });
  const keepAi = async v => { if (c.saveAi) await c.saveAi(v); else if (aiKey) { if (v) localStorage.setItem(aiKey, JSON.stringify(v)); else localStorage.removeItem(aiKey); } mine = v; };
  const kindOf = d => ({ ...d, kind: d.kind || (d.names || []).map(n => estimate(n).kind).find(k => !k.startsWith('cat_')) });        // 名字只是个牌子时，看看别的字能不能说明它是什么
  async function look(file) {
    let why = ''; if (c.recognize) try { const d = await c.recognize(file); if (d || !ai() && !ocrOn) return d; } catch (e) { if (!ai() && !ocrOn) throw e; fail(e); }
    if (ai()) try { const d = await see(ai(), file); return kindOf({ ...d, hint: d.expires ? 'AI 认出来啦，确认一下' : 'AI 认出来啦，没看到日期，先按常识估' }); } catch (e) { fail(e); why = `AI 没帮上忙（${e.message}）`; if (!ocrOn) return { say: why + '，手动填一下吧' }; }
    if (!ocrOn || gone) return null; let d = typeof c.ocr === 'function' ? await c.ocr(file) : null; if (!d || typeof d === 'string' || Array.isArray(d)) d = await scan(base, d ? { lines: d } : typeof c.ocr === 'function' ? { lines: '' } : { photo: file });
    if (why) { if (d.say) return { say: `${why}，字也没认出来，手动填一下吧` }; d = { ...d, hint: `${why}，这是认字认出来的。${d.hint || ''}` }; } return kindOf(d);
  }
  async function shoot() {
    let file = null; if (!c.recognize && !ai() && !ocrOn) return page?.tell('先在设置里接上 AI，才能拍照认');  if (c.takePhoto) file = await c.takePhoto(); else file = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.onchange = () => ok(i.files[0]); i.oncancel = () => ok(null); i.click(); });
    if (!file || gone) return; page?.reading(true); try { const d = await look(file); if (!gone) draft(d); } catch (e) { fail(e); page?.tell('没认出来，手动填一下吧'); } finally { page?.reading(false); }
  }
  const act = { // 画面那边喊过来的
    ready() { say('onReady', api); tellCard(); remindNow(); }, fail: m => { fail(new Error(m.why)); if (!gone) root.querySelector('#toast').textContent = '冰箱没打开，刷新再试试', root.querySelector('#toast').classList.add('on'); done?.(new Error(m.why)); }, layer: m => say('onLayer', m.on), hold: m => say('onHold', pub().find(i => i.id === m.id) || null),
    haptic: () => c.haptic ? say('haptic') : c.haptic !== false && navigator.vibrate?.(12), prefs: m => store.saveLayout(m.data), game: ({ type, ...m }) => say('onPoints', m), camera: () => { shoot().catch(fail); },
    add: m => { store.add({ id: m.id, name: m.name, count: m.count, exp: m.exp, key: m.key, st: m.st, est: m.est, from: m.from }); }, edit: m => { store.edit(m.id, { name: m.name, count: m.count, exp: m.exp, key: m.key, st: m.st, est: m.est, from: m.from }); },
    eat: m => { store.eat(m.amounts); push(); }, toss: m => { store.toss(m.id); push(); }, undo: () => { store.undo(); push(); },
    remind: m => { remind = { ...remind, on: m.on, days: m.days, time: m.time }; say('onRemindChange', { on: m.on, days: m.days, time: m.time }); remindNow(); }, try: () => say('onRemindTest', nextReminder(pub(), remind)), allow: async () => { const r = await c.allowReminder?.(); if (r !== undefined) { remind.allowed = !!r; page?.remind(remind); } },
    ai: async m => {
      let s; try { const at = endpoint(m.url), o = mine && endpoint(mine.url).origin === at.origin, v = { url: m.url, model: m.model, key: m.key || (o ? mine.key : '') || '' }; await trial({ ...v, timeout: c.ai.timeout }); if (gone) return; await keepAi(v); s = aiState({ ok: true, say: '通了，拍照会先问它' }); } catch (e) { s = aiState({ say: e.message }); } page?.ai(s);
    }, aiOff: async () => { try { await keepAi(null); } catch (e) { fail(e); } page?.ai(aiState()); },        // 密钥空着就沿用旧的，但换了网站不沿用，免得把钥匙送错地方
    guess: async m => { let g = null; try { g = await (c.estimate ? c.estimate(m.name) : keeps(ai(), m.name)); } catch (e) { fail(e); } const n = v => +v >= 1 ? Math.min(3650, Math.round(+v)) : null, d = g?.days ? { c: n(g.days.fridge), f: n(g.days.freezer), r: n(g.days.room) } : {}, st = { fridge: 'c', freezer: 'f', room: 'r' }[g?.storage] || 'c', best = d[st] ? st : ['c', 'f', 'r'].find(k => d[k]); page?.guessed(best ? { name: m.name, ...d, st: best } : { name: m.name, fail: 1 }); },
  };
  const paintAt = v => { const k = typeof v === 'string' ? PAINT.indexOf(v) : +v; return k >= 0 && k < 6 ? k : 0; };
  let done; const ready = new Promise((ok, no) => { done = e => e ? no(e) : ok(api); }); ready.catch(() => { });
  const api = {
    ready, element: box,
    get items() { return pub(); }, get logs() { return store.logs.map(l => ({ ...l })); },
    /** 换成这一份（后端那边变了就喊它），不会再发给后端 */
    set(d) { store.take(d); store.keep(); push(); tellCard(); remindNow(); },
    async refresh() { if (store.back?.load) { const d = await store.back.load(); if (!gone) api.set(d); } },
    async add(x) { const i = inward({ ...x, id: x.id || undefined }); const p = store.add(i); push(); await p; return outward(i); },
    edit(id, d) { const o = store.items.find(i => i.id === id); if (!o) return Promise.resolve(false); const n = inward({ ...outward(o), ...(d.name && !d.kind ? { kind: undefined } : {}), ...(d.expires !== undefined ? { estimated: false } : {}), ...d, id }); page?.forget(id); const p = store.edit(id, n); push(); return p; },
    eat(id, count = 1) { const p = store.eat(typeof id === 'object' ? id : { [id]: count }); push(); return p; }, toss(id) { const p = store.toss(id); push(); return p; }, undo() { const p = store.undo(); push(); return p; },
    hold(id) { page?.hold(id); }, open(where = 'fridge') { page?.go(where); }, close() { page?.go('closed'); }, askMeal() { page?.meal(); }, openForm(d) { d ? draft(d) : page?.form(); }, draft, paint(v) { page?.paint(paintAt(v)); }, tell(t) { page?.tell(String(t)); },
    /** 按时处理食物攒的分；openMagnets 翻开冰箱贴的本子 */
    get points() { return page?.points || 0; }, openMagnets() { page?.book(); },
    back() { return page?.back() === true; }, insets, wake() { page?.wake(); }, card, nextReminder: o => nextReminder(pub(), { ...remind, ...o }), setReminder(o) { remind = { ...remind, ...o }; page?.remind(remind); remindNow(); },
    /** 给模型的工具调用用：{do, name, count, …} → {ok, message} */
    async act(a = {}) {
      const L = pub(), it = a.do === 'add' ? null : find(L, a.id ?? a.name), no = m => ({ ok: false, message: m }), yes = (m, item) => ({ ok: true, message: m, ...(item && { item }) }), saved = async (p, m, item) => await p ? yes(m, item && (pub().find(i => i.id === item.id) || { ...item, count: a.do === 'eat' ? 0 : item.count })) : no('没存上');
      if (a.do === 'open') { api.open(a.where); return yes('打开了'); } if (a.do === 'close') { api.close(); return yes('关上了'); }
      if (a.do === 'add') { if (!String(a.name ?? '').trim()) return no('没说放什么'); const i = inward({ name: a.name, count: a.count, expires: a.expires, storage: a.storage }); const p = store.add(i); push(); return saved(p, `${i.name}×${i.count} 放进去了，${i.est ? '估计' : ''}${cardDate(i.exp)} 到期`, outward(i)); }
      if (!['eat', 'toss', 'edit', 'show'].includes(a.do)) return no('不认识的操作'); if (!it) return no(`冰箱里没有${a.name || '这样东西'}`);
      if (a.do === 'eat') { const n = Math.min(it.count, Math.max(1, Math.round(+a.count) || 1)); return saved(api.eat(it.id, n), `吃掉 ${it.name}×${n}，还剩 ${it.count - n} 个`, it); } if (a.do === 'toss') return saved(api.toss(it.id), `${it.name} 扔掉了`, it);
      if (a.do === 'show') { api.hold(it.id); return yes(`拿起了${it.name}`, it); } const d = {}; if (a.count) d.count = a.count; if (a.expires) d.expires = a.expires; if (a.storage) { d.storage = a.storage; if (!a.expires && it.estimated) d.expires = null; } return saved(api.edit(it.id, d), `${it.name} 改好了`, it);
    },
    destroy() { if (gone) return; gone = store.gone = true; clearTimeout(timer); ro.disconnect(); page?.destroy(); box.remove(); },
  };
  store.load().catch(e => { fail(e); store.take({ items: [] }); return 'bad'; }).then(bad => {
    if (gone) return; const lay = () => { try { return JSON.stringify({ ...JSON.parse(store.layout || '{}'), pack: 3, keep: {}, ...(store.layout ? {} : { paint: paintAt(c.color) }) }); } catch { return '{"pack":3}'; } };
    page = start(root, { boot: () => ({ prefs: lay(), remind, ai: aiState() }), post: m => { if (gone) return; act[m.type]?.(m); if (m.type === 'ready') done(); } }, {
      thumb: THUMB, frame: { style: { setProperty() { } } }, title: c.title, paint: paintAt(c.color), game: c.magnets !== false, show: { camera: !!(c.recognize || c.ai || ocrOn), remind: !!(c.remind || c.ai?.editable), ...c.buttons }, can: { try: !!c.onRemindTest, guess: !!(c.estimate || c.ai), ai: !!c.ai?.editable, remind: !!c.remind, ocr: ocrOn }, guess: !!(c.estimate || c.ai?.ask || c.ai?.url), aiNote: c.saveAi ? '' : '密钥存在这台设备的浏览器里，别人的电脑上不要填。', model: k => load(base, k), font: () => Promise.race([font(base), new Promise(r => setTimeout(r, 6000))]),
    }); push(); page.remind(remind); if (bad) page.tell('没读到冰箱里的东西，稍后再试');
  }).catch(e => { fail(e); done(e); });
  return api;
}
const cardDate = t => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日`; };

/** 聊天里的「吃了啥」卡片：勾一勾，记到冰箱里 */
export function mountAsk(el, o = {}) {
  const box = document.createElement('div'), root = box.attachShadow({ mode: 'open' }), pick = {}, items = (o.fridge ? o.fridge.items : (o.items || []).map(i => outward(inward(i)))).sort((a, b) => a.expires - b.expires); el.append(box); font(abs(o.assets || BASE)).catch(() => { });
  root.innerHTML = `<style>${ASK}${o.css || ''}</style><section><h2>${esc(o.text || '今天吃了冰箱里的啥？')}</h2><p>${items.length ? '点图片加一个，记下来就从冰箱里减掉' : '冰箱是空的，该去买菜啦'}</p><div class="g">${items.map((i, k) => `<button data-k="${k}"><img src="${thumb(i.kind)}" alt=""><span>${esc(i.name)}</span><u></u></button>`).join('')}</div>${items.length ? '<button class="go" disabled>记下来</button>' : ''}</section>`;
  const go = root.querySelector('.go'), sum = () => Object.values(pick).reduce((a, b) => a + b, 0), over = t => { root.querySelector('section').innerHTML = `<h2>${esc(o.text || '今天吃了冰箱里的啥？')}</h2><p></p><div class="done"></div>`; root.querySelector('.done').textContent = t; };
  if (o.done) over(typeof o.done === 'string' ? o.done : '已经记下来啦');
  root.querySelectorAll('.g button').forEach(b => b.onclick = () => { const i = items[b.dataset.k]; pick[i.id] = ((pick[i.id] || 0) + 1) % (i.count + 1); b.classList.toggle('on', !!pick[i.id]); b.querySelector('u').textContent = pick[i.id] || ''; const n = sum(); go.disabled = !n; go.textContent = n ? `记下来（${n} 个）` : '记下来'; });
  if (go) go.onclick = async () => { const eaten = items.filter(i => pick[i.id]).map(i => ({ id: i.id, name: i.name, count: pick[i.id] })), text = '吃了 ' + eaten.map(e => `${e.name}×${e.count}`).join('、'); go.disabled = true; go.textContent = '正在记…'; try { if (o.fridge && !await o.fridge.eat(Object.fromEntries(eaten.map(e => [e.id, e.count])))) throw new Error('没存上'); await o.onDone?.(eaten, text); over(text); } catch (e) { console.error(e); go.disabled = false; go.textContent = '没记上，再点一次'; } };
  return { element: box, destroy() { box.remove(); } };
}

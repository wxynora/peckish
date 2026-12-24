/* 东西存在哪：接了后端就走后端，没接就存在浏览器里。同时扮演画面那边的 host */
import { inward, outward } from './data.js';
const copy = i => ({ ...i });

export class Store {
  constructor(c, on) { this.c = c; this.on = on; this.back = c.backend || null; this.key = this.back || c.storage === false ? '' : c.storage || 'peckish'; this.items = []; this.logs = []; this.layout = ''; this.last = null; this.line = Promise.resolve(); this.waiting = 0; this.gone = false; }
  /* 开门前先把东西拿到手 */
  async load() {
    if (this.back) this.take(this.back.load ? await this.back.load() : { items: this.c.items || [] });
    else { let s = null; if (this.key) try { s = JSON.parse(localStorage.getItem(this.key)); } catch { } this.take(s || { items: this.c.items || [] }); if (!s) this.keep(); }
  }
  take(d) {
    if (Array.isArray(d)) d = { items: d }; if (!d) return; if (d.items) { const seen = new Set(); this.items = d.items.map(i => inward(i)).filter(i => !seen.has(i.id) && seen.add(i.id)); }
    if (d.logs) this.logs = d.logs.map(l => ({ name: String(l.name), count: +l.count || 1, at: +new Date(l.at) || Date.now() })).slice(0, 50); if (typeof d.layout === 'string') this.layout = d.layout;
  }
  state() { return { items: this.items.map(outward), logs: this.logs.map(copy), layout: this.layout }; }
  keep() { if (this.key) try { localStorage.setItem(this.key, JSON.stringify(this.state())); } catch (e) { this.on.error(e); } }
  pageData() { return { items: this.items.map(copy), logs: this.logs.slice(0, 8).map(l => ({ name: l.name, n: l.count, at: l.at })) }; }

  /* 先改手上的，再告诉后端；后端按顺序一件件来，没存上就退回去 */
  commit(type, change, info) {
    const before = { items: this.items.map(copy), logs: this.logs.map(copy) }; change(); if (type !== 'undo') this.last = type === 'eat' || type === 'toss' ? before : null; this.keep(); this.on.change(type, info);
    if (!this.back) return Promise.resolve(true); const { back } = this, call = back[type] ? () => back[type](info) : back.save ? () => back.save(this.state()) : null; if (!call) return Promise.resolve(true); this.waiting++;
    return this.line = this.line.then(call).then(r => { this.waiting--; if (this.gone) return true; if (r && (Array.isArray(r) || r.items) && !this.waiting) { this.take(r); this.on.refresh(); } return true; }, async e => {
      this.waiting--; if (this.gone) return false; this.on.error(e); this.last = null; if (this.waiting) return false;
      this.logs = before.logs; try { if (back.load) this.take(await back.load()); else this.items = before.items; } catch { this.items = before.items; }
      if (this.gone) return false; this.on.refresh(); this.on.say('没存上，已经放回原样'); return false;
    });
  }
  add(i) { return this.commit('add', () => { this.items.push(i); }, outward(i)); }
  edit(id, d) { const i = this.items.find(q => q.id === id); if (!i) return Promise.resolve(false); const n = { ...i, ...d }; return this.commit('edit', () => { Object.assign(i, d); }, outward(n)); }
  eat(amounts) {
    const list = this.items.filter(i => amounts[i.id] > 0).map(i => ({ id: i.id, name: i.name, count: Math.min(i.count, Math.round(amounts[i.id])) })); if (!list.length) return Promise.resolve(false);
    return this.commit('eat', () => { const at = Date.now(); for (const e of list) { this.items.find(i => i.id === e.id).count -= e.count; this.logs.unshift({ name: e.name, count: e.count, at }); } this.items = this.items.filter(i => i.count > 0); this.logs.length = Math.min(50, this.logs.length); }, list);
  }
  toss(id) { const i = this.items.find(q => q.id === id); return i ? this.commit('toss', () => { this.items = this.items.filter(q => q !== i); }, outward(i)) : Promise.resolve(false); }
  undo() { const b = this.last; if (!b) return Promise.resolve(false); this.last = null; return this.commit('undo', () => { this.items = b.items; this.logs = b.logs; }, { items: b.items.map(outward), logs: b.logs.map(copy) }).then(r => r); }
  saveLayout(s) { this.layout = s; this.keep(); if (this.back?.saveLayout) Promise.resolve().then(() => this.back.saveLayout(s)).catch(e => this.on.error(e)); }
}

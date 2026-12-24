/* 后台线程：收一张照片或者一堆字，还一份草稿 */
import { open, decode, read } from './reader.js';
import { parse, rows } from './label.js';
let ready;
/* 几遍认的结果合在一起，同一个地方留最有把握的 */
const merge = L => { const o = []; for (const l of [...L].sort((a, b) => b.score * b.text.length - a.score * a.text.length)) if (!o.some(k => Math.abs(k.y - l.y) < Math.max(l.h, k.h) * .5 && l.x - l.w / 2 < k.x + k.w / 2 && l.x + l.w / 2 > k.x - k.w / 2)) o.push(l); return o.sort((a, b) => a.y - b.y); };
self.onmessage = async ({ data: m }) => {
  try {
    let lines, label; if (m.model) ready = open(m.model); if (m.lines !== undefined) label = parse(lines = rows(m.lines), m.today);
    else { await ready; const photo = await decode(m.photo); label = parse(lines = await read(photo), m.today); if (!label.choices.length) label = parse(lines = merge([...lines, ...await read(photo, 1920), ...await read(photo, 736)]), m.today); }        // 一个日期都没找到：字可能太小，或者点阵喷码没连成字，换大小再各认一遍
    self.postMessage({ id: m.id, label, lines: lines.map(l => l.text) });
  } catch (e) { self.postMessage({ id: m.id, error: String(e?.message || e) }); }
};

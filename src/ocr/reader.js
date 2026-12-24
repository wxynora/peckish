/* 认字：飞桨 PP-OCRv6 small，先找出哪里有字，再一行一行认。在浏览器的后台线程里算，照片不出设备 */
import * as ort from 'onnxruntime-web/wasm';
const HEIGHT = 48, { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
let det, rec, chars;
export async function open(a) {
  Object.assign(ort.env.wasm, { wasmBinary: a.wasm, numThreads: 1, proxy: false }); const o = { executionProviders: ['wasm'], logSeverityLevel: 3 };
  chars = ['', ...new TextDecoder().decode(a.chars).split('\n'), ' '];        // 0 号是「没有字」，最后补一个空格
  det = await ort.InferenceSession.create(new Uint8Array(a.det), o); rec = await ort.InferenceSession.create(new Uint8Array(a.rec), o);
}
const sheet = (w, h) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; };
export async function decode(blob, edge = 2400) {
  const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), s = min(1, edge / max(b.width, b.height)), [c, g] = sheet(max(1, round(b.width * s)), max(1, round(b.height * s))); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
}
/* 图片 → 模型要的 蓝、绿、红 三层数字 */
function tensor(g, w, h, mean, std) {
  const p = g.getImageData(0, 0, w, h).data, n = w * h, d = new Float32Array(3 * n);
  for (let i = 0, k = 0; i < n; i++, k += 4) { d[i] = (p[k + 2] / 255 - mean[0]) / std[0]; d[i + n] = (p[k + 1] / 255 - mean[1]) / std[1]; d[i + 2 * n] = (p[k] / 255 - mean[2]) / std[2]; }
  return new ort.Tensor('float32', d, [1, 3, h, w]);
}
async function run(model, input) { const r = await model.run({ [model.inputNames[0]]: input }), o = r[model.outputNames[0]]; return [o.data, o.dims]; }

export async function read(photo, edge = 1280) {
  const reads = []; for (const b of await detect(photo, edge)) { const r = await recognize(photo, b); if (r) reads.push(r); } if (!reads.length) return [];
  /* 照片可能是斜的、横的、倒的：按大多数字的方向把整张标签摆正 */
  let dx = 0, dy = 0; for (const { box, score } of reads) { dx += cos(box.angle) * box.w * score; dy += sin(box.angle) * box.w * score; } const l = hypot(dx, dy) || 1, c = dx / l, s = dy / l;
  return reads.map(({ text, score, box: b }) => ({ text, score, x: b.x * c + b.y * s, y: -b.x * s + b.y * c, w: b.w, h: b.h })).sort((a, b) => a.y - b.y);
}

/* ---- 找字 ---- */
async function detect(photo, edge) {
  const s = edge / max(photo.width, photo.height), w = max(32, round(photo.width * s / 32) * 32), h = max(32, round(photo.height * s / 32) * 32), [, g] = sheet(w, h); g.drawImage(photo, 0, 0, w, h);
  const [map] = await run(det, tensor(g, w, h, [.406, .456, .485], [.225, .224, .229])), sx = photo.width / w, sy = photo.height / h;
  return regions(map, w, h).map(b => ({ x: b.x * sx, y: b.y * sy, w: b.w * sx, h: b.h * sy, angle: b.angle }));
}
function regions(map, w, h) {
  const n = w * h, seen = new Uint8Array(n), stack = new Int32Array(n), out = [];
  for (let start = 0; start < n; start++) {
    if (seen[start] || map[start] <= .2) continue; let top = 0, sum = 0, count = 0; const edge = []; stack[top++] = start; seen[start] = 1;
    while (top) {
      const p = stack[--top], x = p % w, y = (p / w) | 0; let inside = true; sum += map[p]; count++;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) { inside = false; continue; } const k = ny * w + nx; if (map[k] <= .2) inside = false; else if (!seen[k]) { seen[k] = 1; stack[top++] = k; } }
      if (!inside) edge.push([x, y]);
    }
    if (count < 12 || sum / count < .45) continue; const b = wrap(edge); if (b) out.push(b);
  }
  return out;
}
/* 能包住这一片的最小斜矩形，再按模型的约定往外放一圈 */
function wrap(points) {
  const H = hull(points); if (H.length < 3) return null; let best = Infinity, box = null;
  for (let i = 0; i < H.length; i++) {
    const [ax, ay] = H[i], [bx, by] = H[(i + 1) % H.length]; let angle = atan2(by - ay, bx - ax); const c = cos(angle), s = sin(angle); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of H) { const u = x * c + y * s, v = -x * s + y * c; u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); }
    let w = u1 - u0 + 1, h = v1 - v0 + 1; if (w * h >= best) continue; best = w * h; const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, grow = w * h * 1.4 / (w + h); w += grow; h += grow;
    /* 先当成横着的；明显竖着的再转 90 度 */
    while (angle > PI / 4) { angle -= PI / 2;[w, h] = [h, w]; } while (angle <= -PI / 4) { angle += PI / 2;[w, h] = [h, w]; } if (h > w * 1.5) { angle += PI / 2;[w, h] = [h, w]; }
    box = { x: cu * c - cv * s, y: cu * s + cv * c, w, h, angle };
  }
  return box && box.h >= 5 ? box : null;
}
function hull(points) {
  const P = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const half = L => { const o = []; for (const p of L) { while (o.length >= 2 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(P), ...half([...P].reverse())];
}

/* ---- 认字 ---- */
async function recognize(photo, box) {
  let best = await line(photo, box);
  if (best.score < .85) {        // 没把握时可能是倒着的，转半圈再认一次；竖着排的字一个个切下来横着摆好再认
    const turned = await line(photo, { ...box, angle: box.angle + PI }); if (turned.score > best.score + .05) best = turned;
    if (box.w > box.h * 1.6 && abs(sin(box.angle)) > .8 && best.score < .85) { const s = await stacked(photo, box); if (s && s.score > max(best.score + .05, .8)) best = s; }
  }
  return best.text.trim() && best.score >= .5 ? best : null;
}
const place = (g, photo, cx, cy, turn, scale, tx, ty) => { g.translate(tx, ty); g.scale(scale, scale); g.rotate(turn); g.translate(-cx, -cy); g.drawImage(photo, 0, 0); };
async function stacked(photo, box) {
  const lean = sin(box.angle) > 0 ? box.angle - PI / 2 : box.angle + PI / 2, n = round(box.w / box.h); let best = null;
  for (let count = max(2, n - 1); count <= min(12, n + 1); count++) {
    const step = box.w / count, scale = HEIGHT / max(step, box.h), [, g] = sheet(HEIGHT * count, HEIGHT);
    for (let i = 0; i < count; i++) { const along = (i + .5) * step - box.w / 2; g.save(); g.beginPath(); g.rect(i * HEIGHT, 0, HEIGHT, HEIGHT); g.clip(); place(g, photo, box.x - sin(lean) * along, box.y + cos(lean) * along, -lean, scale, (i + .5) * HEIGHT, HEIGHT / 2); g.restore(); }
    const r = await words(g, HEIGHT * count); if (r.text.length >= 2 && (!best || r.score > best.score)) best = r;
  }
  return best && { ...best, box: { x: box.x, y: box.y, w: box.h * best.text.length, h: box.h, angle: lean } };
}
async function line(photo, box) {
  const width = min(2400, max(16, round(HEIGHT * box.w / box.h))), fine = box.h > HEIGHT * 1.5 ? 2 : 1; let [c, g] = sheet(width * fine, HEIGHT * fine); place(g, photo, box.x, box.y, -box.angle, HEIGHT * fine / box.h, c.width / 2, c.height / 2);
  if (fine > 1) { const [, s] = sheet(width, HEIGHT); s.drawImage(c, 0, 0, width, HEIGHT); g = s; } return { ...await words(g, width), box };
}
async function words(g, width) {
  const [d, [, steps, classes]] = await run(rec, tensor(g, width, HEIGHT, [.5, .5, .5], [.5, .5, .5])); let text = '', sum = 0, count = 0, last = 0;
  for (let t = 0; t < steps; t++) { const o = t * classes; let k = 0; for (let i = 1; i < classes; i++) if (d[o + i] > d[o + k]) k = i; if (k && k !== last) { text += chars[k] ?? ''; sum += d[o + k]; count++; } last = k; }
  return { text: text.trim(), score: count ? sum / count : 0 };
}

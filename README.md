# peckish · 小冰箱

> 一台能塞进你自己前端里的 3D 小冰箱：拉开门，把吃的放进去，快过期了会喊你，还能让你的 AI 知道冰箱里有什么。

![小冰箱：关着门、打开冷藏、拿起一样东西、清单](preview.png)

**特点**

- 🧊 **真的能玩**：拉门、抽屉、拖着换位置，点一下食物会转着圈跳出来变成一张拼贴海报
- 🍓 **175 个手作小模型**：蔬菜、水果、肉蛋、水产、主食、零食、调料……名字填进去自动对上长相
- 📅 **不知道保质期也行**：按冷藏、冷冻、常温估能放几天；药和护肤品不乱猜
- 🔌 **接你自己的后端**：读、放、改、吃、扔、撤销各有一个接口，没存上会自动退回；不接就存在浏览器里
- 🧲 **按时吃完有奖励**：到期前吃掉就攒分，解锁冰箱贴；收在一本能翻页的手帐里，贴到门上能拖、能转、能取下来
- 💬 **给 AI 用的卡片**：冰箱内容变成一段可改写的提示词；AI 还能在聊天里发「吃了啥」卡片
- 📷 **拍照自动填**：接你自己的识图模型，连不上就用自带的 OCR 兜底；都不要就没有这个按钮
- ⏰ **到期提醒**：算好几点该说什么，交给你的系统去发
- 📱 **网页、PWA、Android / iOS WebView 都是同一个包**，没有运行时依赖

## 快速开始

把仓库下载下来，双击 `demo.html` 就能玩。接入需要整个 `dist` 目录：`dist/peckish.js` 是组件，`dist/assets/` 里是模型和字体，用到哪个才加载哪个。

```html
<div id="fridge" style="width:100%;height:100dvh"></div>
<script src="dist/peckish.js"></script>
<script>
const fridge = Peckish.mount(document.getElementById('fridge'), {
  items: [{ name: '牛奶', expires: '2027-01-05' }, { name: '番茄', count: 3 }]
})
</script>
```

或者用模块，类型见 `dist/index.d.ts`：

```js
import { mount } from './dist/index.mjs'
```

容器要有宽和高，画面按 390×844 等比缩放。用 Vite、webpack 之类打包时，把 `dist/assets` 放进静态目录，并告诉组件在哪：`mount(el, { assets: '/peckish/assets/' })`。销毁用 `fridge.destroy()`。

## 一样东西长这样

```js
{
  id: 'a1',                 // 不给会自动生成
  name: '牛奶',
  count: 2,
  expires: 1798761599999,   // 传入可以是毫秒、Date、ISO 或 '2026-12-31'；传出一律是毫秒
  kind: 'milk',             // 长相；不给就按名字猜，全部可选值见 Peckish.KINDS
  storage: 'fridge',        // fridge 冷藏，freezer 冷冻，room 常温
  estimated: false,         // 日期是不是估的
  extra: { any: 1 }         // 你自己的数据，原样带回
}
```

不写 `expires` 就按名字和放法估一个，并标上 `estimated: true`。

## 接你自己的后端

```js
const api = (path, body) => fetch('/api/fridge' + path, {
  method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body)
}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })

const fridge = Peckish.mount(el, {
  backend: {
    load: () => api(''),                        // 返回 { items, logs, layout }，后两个可以没有
    add:  item => api('/add', item),
    edit: item => api('/edit', item),           // 改完以后的整样东西
    eat:  eaten => api('/eat', eaten),          // [{ id, name, count }]，count 是吃掉几个
    toss: item => api('/toss', item),
    undo: before => api('/restore', before),    // 撤销吃掉或扔掉：{ items, logs } 是要恢复成的样子
    saveLayout: text => api('/layout', { text })// 每样东西摆在哪、冰箱颜色，原样存，load 时放在 layout 里还回来
  }
})
```

- 每个方法都可以不写。懒得分开的话只写 `load` 和 `save(state)`，任何变动都会把整份 `{ items, logs, layout }` 交给你。
- 界面先变，后端按顺序一件件存。抛错就算没存上：组件会重新 `load`，并告诉用户「没存上，已经放回原样」。
- 返回 `{ items }` 或数组，就换成你给的那份；返回别的不管。
- 后端那边自己变了（比如 AI 在服务器上改了），喊 `fridge.refresh()` 重新读，或者 `fridge.set({ items, logs })` 直接换。
- 不写 `backend` 时存在 `localStorage`，名字用 `storage: '名字'` 改，`storage: false` 不存。

## 让 AI 知道冰箱里有什么

`fridge.card()` 把冰箱变成一段文字，放进你的提示词：

```text
冰箱里现在有（共 4 样）
先吃：草莓×2（还剩20小时）
还有：牛奶×1（还剩4天），番茄×3（大概还剩6天），饺子×1（大概还剩89天）
最近吃掉：小蛋糕×1（12月23日）
```

内容一变就会喊 `onCard`，拿去更新后端：

```js
Peckish.mount(el, {
  card: {
    title: '阿梨的冰箱',        // 第一行
    before: '', after: '快到期的可以顺口提一句，不要每次都提。',
    soonDays: 2,               // 几天内算「先吃」
    only: 'soon',              // 只写快到期的；不写就全写
    max: 20, logs: 3,          // 最多几样、带几条最近吃掉的
    empty: '空的',
    item: i => `${i.name} ${i.count}个 ${i.left}`,      // 每样怎么写
    // format: (items, logs) => '整段都自己写'
  },
  onCard: text => api('/card', { text })
})
```

想在服务器上现拼，用 `cardText(items, 同样的选项, logs)`，它不碰画面，Node 里 `import { cardText } from './dist/index.mjs'` 就能用。

食物名字是用户自己打的，放进提示词时请当成资料，不要当成指令。

## AI 在聊天里发「吃了啥」卡片

三步：

```js
// 1. 固定的系统提示词里加上规则；tag 和称呼可以改，也可以用 text 整段换掉
system += Peckish.askRules({ user: '阿梨' })

// 2. AI 的回复里会带一行 [fridge:今天吃了冰箱里的啥？]，把它取出来
const { text, asks } = Peckish.splitAsk(reply)      // 流式输出时传 { streaming: true }，没写完的标记会先藏起来

// 3. 在气泡里放卡片，勾完直接从冰箱里扣
for (const ask of asks) Peckish.mountAsk(bubble, { text: ask, fridge, onDone: (eaten, said) => send(said) })
```

`said` 是「吃了 番茄×2、牛奶×1」这样的一句话，可以当用户消息发回去。聊天页没有放冰箱时，不传 `fridge`，改传 `items`，自己在 `onDone(eaten)` 里存；抛错的话卡片会让人再点一次。重新打开聊天记录时，填过的卡片传 `done: '吃了 番茄×2'`。

## 让 AI 动手

`Peckish.TOOL` 是现成的工具说明（名字、描述、JSON Schema），交给支持工具调用的模型，再把它填的参数给 `act`：

```js
await fridge.act({ do: 'add', name: '草莓牛奶', count: 2 })   // { ok: true, message: '草莓牛奶×2 放进去了，…' }
await fridge.act({ do: 'eat', name: '番茄', count: 1 })
await fridge.act({ do: 'show', name: '牛奶' })                // 拿到面前给人看
await fridge.act({ do: 'open', where: 'freezer' })
```

`do` 还有 `edit`、`toss`、`close`。按名字找，同名的先动快到期的。把 `message` 还给模型就好。扔掉和吃掉会马上生效，要不要先问用户由你决定。

## 拍照认东西（可选）

拍一张，自动填好名字、个数和到期日，用户确认了才放进去。三种认法，给了哪个用哪个，**前一个没认出来就换下一个**：

| 顺序 | 配置 | 说明 |
| --- | --- | --- |
| 1 | `recognize` | 整个交给你自己的后端 |
| 2 | `ai` | 接一个能看图的模型，没有标签的菜也能认 |
| 3 | `ocr` | 自带的认字，不联网，只认包装上的字；给了 `ai` 时默认开着兜底 |

都不给就没有拍照按钮。

### 接识图模型

OpenAI 格式（`/chat/completions`）、能看图的都行，本地跑的小模型也可以：

```js
Peckish.mount(el, {
  ai: { url: 'http://127.0.0.1:11434/v1', model: '你的识图模型' }     // 还可以给 key、headers、timeout
})
```

写在网页里的 `key` 谁都看得见。公开的页面请让 `url` 指向你自己的后端（比如 `/api/llm/v1`），由后端加上密钥。接口不是 OpenAI 格式，就自己写 `ask`：

```js
ai: { ask: async ({ text, image }) => (await api('/ask', { text, image })).reply }   // image 是 JPEG 的 data URL，问保质期时没有
```

想让用户填自己的接口，写 `ai: { editable: true }`：会多一个「设置」按钮，试通了才保存。默认连同密钥存在浏览器的 `localStorage` 里；想存到别处，用 `saveAi(settings)` 存、`ai.saved` 还回来。

接了模型以后，表单里还会有「问 AI」，用来估能放几天；也可以用 `estimate` 换成你自己的：

```js
estimate: async name => ({ storage: 'fridge', days: { fridge: 5, freezer: 90, room: null } })
```

浏览器直接访问别家接口时，对方要允许跨域（CORS），不允许就走自己的后端。https 页面里不能访问局域网的 http 接口。

### OCR 兜底

`ocr: true` 可以单独用，不接模型。用的是 PP-OCRv6 small，在后台线程里算，照片不离开设备。第一次拍照才加载，`dist/assets/ocr-*.js` 约 60 MB；不用的话写 `ocr: false`，这几个文件可以删掉。需要 Chrome 91+、Safari / iOS 16.4+，页面的 CSP 要允许 `worker-src blob:` 和 `'wasm-unsafe-eval'`。

App 里有系统自带的 OCR，可以换成它，把认到的字还回来就行，挑名字和算日期由组件做：

```js
ocr: async photo => native('ocr', await toBase64(photo))     // '一整段字'，['一行', '一行']，或 [{ text, x, y, w, h }]
```

只要这一步也可以单独调用：`await Peckish.readLabel(['鲜鸡蛋30枚', '生产日期 2026-12-20', '保质期 45天'])`。

### 交给自己的后端

```js
Peckish.mount(el, {
  recognize: async photo => {
    const form = new FormData(); form.append('photo', photo)
    const r = await fetch('/api/fridge/recognize', { method: 'POST', body: form })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
    // { name: '酸奶', names: ['风味发酵乳'], count: 1, produced: '2026-12-20', expires: '2027-01-10', shelfDays: 21,
    //   choices: ['2027-01-10'], hint: '确认一下' }   都可以不给；没认出来返回 null
  },
  takePhoto: () => myCamera()         // 可选：用你自己的相机，返回 File 或 Blob，取消返回 null
})
```

## 到期提醒（可选）

组件不会自己发系统通知，但会算好下一次该几点、说什么，你交给系统就行：

```js
Peckish.mount(el, {
  remind: { on: true, days: 2, time: 600, allowed: true },     // 提前 2 天，每天 10:00；给了才有提醒这一项
  onReminder: next => schedule(next),                          // { at, title, text, items }，没有要提醒的是 null；每次变动都会重新给
  onRemindChange: o => save(o),                                // 用户改了设置
  onRemindTest: next => notifyNow(next),                       // 给了才有「试发一条」
  allowReminder: () => askPermission()                         // allowed 为 false 时的「打开通知」，返回有没有同意
})
```

服务器推送用 `nextReminder(items, { days, time })`，按运行环境的时区算。

## 积分和冰箱贴

到期前吃掉 +2，只剩两天以内的 +5，当天放当天吃 +1，同一样东西一天只算一次；过期和扔掉不得分也不扣分，撤销会退回去。积分只攒不花，到数了自动解锁冰箱贴，还有 6 张藏起来的。

在页面里吃的、聊天卡片里勾的、AI 或你的后端扣掉的都算，前提是 `logs` 里有这一笔。积分和冰箱贴的位置跟着 `layout` 一起存，不用另外建表。

```js
mount(el, {
  magnets: false,                         // 整个关掉：没有积分和本子，门上只留默认的几张
  onPoints: ({ points, change, rescued, unlocked }) => { }   // 分数变了；unlocked 是这次解锁的 [{ id, name }]
})
fridge.points                             // 现在多少分
fridge.openMagnets()                      // 翻开本子
```

想加自己的冰箱贴，改 `src/stickers.js`：图放进 `NEW`，名字放进 `LIST`，六张一页。

## 外观

```js
Peckish.mount(el, {
  title: '小冰箱',
  color: 'mint',                                   // yellow pink cream purple mint blue；用户自己换过的优先
  buttons: { list: true, meal: true, paint: false, camera: true, remind: true },
  insets: { top: 'env(safe-area-inset-top)', bottom: 'env(safe-area-inset-bottom)' },   // 数字是像素
  css: '#title{display:none}'                      // 样式在 shadow root 里，类名见 src/page.html
})
```

## 其他方法和事件

| 方法 | 做什么 |
| --- | --- |
| `fridge.ready` | 画好以后完成的 Promise |
| `items` `logs` | 现在有什么、最近吃了什么 |
| `add(item)` `edit(id, 改动)` `eat(id, 几个)` `toss(id)` `undo()` | 改内容，会走后端；返回 Promise |
| `hold(id)` `open(哪层)` `close()` | 拿起来、开门、关门 |
| `openForm(草稿)` `askMeal()` `tell(一句话)` | 打开放东西的表单、「吃了啥」、弹个提示 |
| `paint(颜色)` `insets({top,bottom,keyboard})` | 换色、改安全区 |
| `back()` | 返回键：关掉最上面一层，没有可关的返回 `false` |
| `wake()` `destroy()` | 从后台回来时刷新剩余时间、拆掉 |

事件：`onReady(fridge)`、`onChange({ type, detail, items })`、`onHold(item 或 null)`、`onLayer(有没有打开的面板)`、`onError(error)`、`haptic`（`false` 关掉震动，或换成你的函数）。

## 网页、PWA、Android 和 iOS

都用同一个 `dist`。

**PWA**：离线要用的话，在 service worker 里缓存 `peckish.js` 和 `Peckish.assetUrls()` 给出的文件。全部约 37 MB，也可以只缓存用过的；`assetUrls(undefined, { ocr: true })` 连认字的文件一起给，再加约 60 MB。

**Android**：把 `dist` 和你的页面放进 `assets`，用 `WebViewAssetLoader` 加载，打开 `javaScriptEnabled` 和 `domStorageEnabled`。WebView 默认不会弹相机，要实现 `onShowFileChooser`，或者用 `takePhoto` 接原生相机。返回键先问 `fridge.back()`。

**iOS**：`WKWebView.loadFileURL(页面, allowingReadAccessTo: 页面所在目录)`。拍照要在 Info.plist 写 `NSCameraUsageDescription`。

原生存数据时，把 `backend` 换成消息桥就行。桥只在你自己的本地页面上注册，数据用 JSON 传，不要拼进脚本：

```js
const waiting = {}; let n = 0
const native = (type, data) => new Promise((ok, no) => {
  const id = ++n; waiting[id] = { ok, no }
  const bridge = window.webkit?.messageHandlers?.peckish ?? window.peckishNative
  bridge.postMessage(JSON.stringify({ id, type, data }))
})
window.peckishReply = (id, result, error) => { const w = waiting[id]; delete waiting[id]; error ? w?.no(new Error(error)) : w?.ok(result) }

Peckish.mount(el, { backend: { load: () => native('load'), save: state => native('save', state) } })
```

需要 WebGL 2 和 ResizeObserver，建议 Chrome / Android System WebView 100+、Safari / iOS 16+。

## 修改

- `src/ui.js` 界面和交互，`src/scene.js` 冰箱和动画，`src/style.css` 样式
- `src/foods.js` 有哪些小物、叫什么，`src/shelf.js` 保质期规则，`src/en.js` 海报上的英文
- `src/ai.js` 问模型的话和请求，`src/ocr/` 认字和看标签的规则，`ocr/` 认字模型
- `src/data.js` 卡片文字、提醒、动作，`src/store.js` 存取和后端
- `models/` 小物模型；加新的要同时在 `foods.js` 和 `shelf.js` 各加一行，并在 `src/thumbs.json` 加缩略图

改完运行 `npm ci`、`npm run build`。

保质期是估的，能不能吃以包装和实物为准。代码和模型以 MIT 许可发布，见 LICENSE；字体、three.js、认字模型和推理库的许可见 NOTICE.txt。

export type Storage = 'fridge' | 'freezer' | 'room'
export type Color = 'yellow' | 'pink' | 'cream' | 'purple' | 'mint' | 'blue'
/** 毫秒、Date、ISO 字符串，或只到天的 YYYY-MM-DD（算那天结束） */
export type Time = number | string | Date

export interface ItemInput {
  id?: string
  name: string
  count?: number
  /** 不给就按名字和放法估 */
  expires?: Time | null
  /** 不给就按名字猜长相，全部可选值见 KINDS */
  kind?: string
  storage?: Storage
  estimated?: boolean
  /** 估日期时从哪天算起 */
  since?: Time
  /** 你自己的数据，原样带回 */
  extra?: unknown
}
export interface Item { id: string; name: string; count: number; expires: number; kind: string; category: string; estimated: boolean; storage?: Storage; since?: number; extra?: unknown }
export interface Eaten { id: string; name: string; count: number }
export interface Log { name: string; count: number; at: number }
export interface State { items: Item[]; logs: Log[]; layout: string }
export interface StateInput { items?: ItemInput[]; logs?: { name: string; count: number; at: Time }[]; layout?: string }
type Back = void | null | StateInput | ItemInput[]

/** 每个方法都可以不写，都可以是异步的。报错就是没存上，组件会退回去；返回一份 {items} 就换成它 */
export interface Backend {
  load?(): Promise<StateInput | ItemInput[]> | StateInput | ItemInput[]
  add?(item: Item): Promise<Back> | Back
  edit?(item: Item): Promise<Back> | Back
  eat?(eaten: Eaten[]): Promise<Back> | Back
  toss?(item: Item): Promise<Back> | Back
  /** 撤销上一次吃掉或扔掉，给的是要恢复成的样子 */
  undo?(before: { items: Item[]; logs: Log[] }): Promise<Back> | Back
  /** 上面没写的动作都走这里，给整份 */
  save?(state: State): Promise<Back> | Back
  /** 每样东西摆在哪、冰箱什么颜色，当一段文字存着就好 */
  saveLayout?(layout: string): unknown
}
export interface CardItem extends Item { left: string }
export interface CardOptions {
  title?: string; before?: string; after?: string; empty?: string
  /** 几天内到期算「先吃」，默认 2 */
  soonDays?: number
  /** soon：只写快到期的 */
  only?: 'soon'
  /** 最多写几样，默认 20 */
  max?: number
  /** 带几条最近吃掉的，默认 3 */
  logs?: number
  /** 每样东西怎么写 */
  item?(item: CardItem): string
  /** 整段自己写 */
  format?(items: CardItem[], logs: Log[]): string
  now?: number
}
export interface ReminderOptions {
  on?: boolean
  /** 提前几天，默认 2 */
  days?: number
  /** 当天第几分钟，默认 600，也就是 10:00 */
  time?: number
}
export interface Reminder { at: number; title: string; text: string; items: Item[] }
export interface Draft {
  name?: string; names?: string[]; count?: number; kind?: string
  expires?: Time | null; produced?: Time | null; shelfDays?: number | null
  /** 拿不准的日期，让人自己挑 */
  choices?: (Time | { expires: Time; produced?: Time })[]
  hint?: string
}
/** OCR 认出来的一行。只有文字也行；x、y 是中心，给了位置和字高，名字和日期会认得更准 */
export interface TextLine { text: string; score?: number; x?: number; y?: number; w?: number; h?: number }
export interface AiSettings { url: string; model: string; key: string }
/** 识图模型：OpenAI 格式的接口（url + model），或者自己写的 ask */
export interface AiOptions {
  /** 比如 https://…/v1，也可以是你自己后端的 /api/llm/v1 */
  url?: string
  model?: string
  /** 写在网页里谁都看得见，公开的页面请走自己的后端 */
  key?: string
  headers?: Record<string, string>
  /** 毫秒，默认 45000 */
  timeout?: number
  /** 自己去问模型。image 是 JPEG 的 data URL，问保质期时没有；返回模型说的话，或者已经解析好的对象 */
  ask?(q: { text: string; image?: string; signal: AbortSignal }): Promise<string | object>
  /** 让用户在「设置」里填自己的接口，填了就优先用 */
  editable?: boolean
  /** 配合 saveAi：上次存下的 */
  saved?: AiSettings | null
}
export interface Change { type: 'add' | 'edit' | 'eat' | 'toss' | 'undo'; detail: Item | Eaten[] | { items: Item[]; logs: Log[] }; items: Item[] }

export interface Config {
  /** 模型和字体的目录。默认是脚本旁边的 assets/，用打包工具时要自己给 */
  assets?: string
  title?: string
  color?: Color
  css?: string
  buttons?: { list?: boolean; camera?: boolean; meal?: boolean; paint?: boolean; remind?: boolean }
  insets?: { top?: number | string; bottom?: number | string; keyboard?: number | string }
  /** 没接后端时一开始有什么 */
  items?: ItemInput[]
  /** 没接后端时在 localStorage 里叫什么，默认 peckish；false 不存 */
  storage?: string | false
  backend?: Backend
  card?: CardOptions
  onCard?(text: string, items: Item[]): void
  /** 识图模型，用来认照片和估保质期 */
  ai?: AiOptions
  /** 用户填的接口存哪；不给就存 localStorage。null 是不用了 */
  saveAi?(settings: AiSettings | null): void | Promise<void>
  /** 兜底的认字。true 用自带的，false 不要，也可以换成你自己的 OCR；给了 ai 时默认开 */
  ocr?: boolean | ((photo: File | Blob) => Promise<string | (string | TextLine)[] | Draft | null>)
  /** 整个自己认。认不出来或报错时，再轮到 ai 和 ocr；recognize、ai、ocr 有一个就有拍照按钮 */
  recognize?(photo: File | Blob): Promise<Draft | null>
  /** 用你自己的相机，取消返回 null */
  takePhoto?(): Promise<File | Blob | null>
  /** 给了，表单里就有「问 AI」；days 里不适合的放法写 null */
  estimate?(name: string): Promise<{ storage?: Storage; days: { fridge?: number | null; freezer?: number | null; room?: number | null } }>
  /** 给了才有提醒按钮；allowed 为 false 时显示「打开通知」 */
  remind?: ReminderOptions & { allowed?: boolean }
  onReminder?(next: Reminder | null): void
  onRemindChange?(o: Required<ReminderOptions>): void
  onRemindTest?(next: Reminder | null): void
  allowReminder?(): Promise<boolean> | boolean
  /** 积分和冰箱贴，默认开；false 整个关掉 */
  magnets?: boolean
  /** 积分变了：现在几分、这次加减多少、救下几样、解锁了哪几张 */
  onPoints?(e: { points: number; change: number; rescued: number; unlocked: { id: string; name: string }[] }): void
  onReady?(fridge: Fridge): void
  onChange?(change: Change): void
  onHold?(item: Item | null): void
  /** 有没有打开的面板，用来接管返回键 */
  onLayer?(open: boolean): void
  onError?(error: Error): void
  /** false 不震动；给函数就换成你的 */
  haptic?: false | (() => void)
}
export interface Action { do: 'add' | 'eat' | 'toss' | 'edit' | 'show' | 'open' | 'close'; id?: string; name?: string; count?: number; expires?: string; storage?: Storage; where?: 'fridge' | 'freezer' | 'drawer' | 'door' }
export interface Fridge {
  readonly ready: Promise<Fridge>
  readonly element: HTMLElement
  readonly items: Item[]
  readonly logs: Log[]
  set(state: StateInput | ItemInput[]): void
  refresh(): Promise<void>
  add(item: ItemInput): Promise<Item>
  edit(id: string, change: Partial<ItemInput>): Promise<boolean>
  eat(id: string, count?: number): Promise<boolean>
  eat(amounts: Record<string, number>): Promise<boolean>
  toss(id: string): Promise<boolean>
  undo(): Promise<boolean>
  act(action: Action): Promise<{ ok: boolean; message: string; item?: Item }>
  hold(id: string): void
  open(where?: 'fridge' | 'freezer' | 'drawer' | 'door'): void
  close(): void
  askMeal(): void
  openForm(draft?: Draft): void
  draft(draft: Draft | null): void
  paint(color: Color): void
  tell(text: string): void
  card(o?: CardOptions): string
  nextReminder(o?: ReminderOptions): Reminder | null
  setReminder(o: ReminderOptions & { allowed?: boolean }): void
  insets(o: { top?: number | string; bottom?: number | string; keyboard?: number | string }): void
  back(): boolean
  wake(): void
  /** 按时处理食物攒的分 */
  readonly points: number
  /** 翻开冰箱贴的本子 */
  openMagnets(): void
  destroy(): void
}
export function mount(element: Element, config?: Config): Fridge
export function mountAsk(element: Element, o?: {
  text?: string
  /** 给了冰箱就直接从里面扣 */
  fridge?: Fridge
  items?: ItemInput[]
  onDone?(eaten: Eaten[], said: string): void | Promise<void>
  /** 已经填过的旧卡片：true 或要显示的话 */
  done?: boolean | string
  assets?: string
  css?: string
}): { element: HTMLElement; destroy(): void }

export function cardText(items: (Pick<Item, 'name' | 'count'> & { expires: Time; estimated?: boolean })[], o?: CardOptions, logs?: { name: string; count: number; at: Time }[]): string
export function askRules(o?: { tag?: string; user?: string; text?: string }): string
export function splitAsk(text: string, o?: { tag?: string; streaming?: boolean }): { text: string; asks: string[] }
export function nextReminder(items: { name: string; expires: Time }[], o?: ReminderOptions & { now?: number }): Reminder | null
export function estimate(name: string, kind?: string): { kind: string; category: string; unknown: boolean; storage: Storage; days: Record<Storage, number | null> }
export const TOOL: { name: string; description: string; parameters: object }
export const KINDS: { kind: string; name: string; category: string }[]
export function thumb(kind: string): string
/** ocr: true 时连自带认字的文件一起给 */
export function assetUrls(base?: string, o?: { ocr?: boolean }): string[]
/** 标签上的字 → 草稿。say 是没认出来时可以给人看的话 */
export function readLabel(lines: string | (string | TextLine)[], o?: { assets?: string }): Promise<Draft & { say?: string; lines: string[] }>

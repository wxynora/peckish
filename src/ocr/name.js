/* 从包装上的一堆字里挑出「这是什么」。包装上最大的字常常是广告语（好大一桶）或牌子，「膨化食品」是法定类别，都不是名字。
   所以先看这行字是不是以一种吃的结尾，再看字有多大；类别只在什么都没有时垫底。词表和规则与 App 的 FoodName.kt 一致 */
const goods = '锅巴 薯片 洋芋片 马铃薯片 土豆片 薯条 薯愿 虾条 虾片 米饼 雪饼 仙贝 爆米花 玉米片 妙脆角 脆脆条 干脆面 点心面 面包干 脆片 脆脆鲨 饼干 曲奇 苏打饼 威化 夹心饼 蛋卷 手指饼 桃酥 麻花 江米条 沙琪玛 萨其马 沙琪瑪 蛋黄酥 凤梨酥 绿豆糕 桂花糕 山楂片 果丹皮 地瓜干 红薯干 地瓜酥 雪花酥 牛轧糖 铜锣烧 麻薯 月饼 蛋黄派 巧克力派 米花糖 花生酥 糕点 面包 吐司 土司 三明治 汉堡 蛋糕 蛋挞 泡芙 瑞士卷 千层 可颂 贝果 布丁 果冻 龟苓膏 仙草 双皮奶 披萨 瓜子 花生 坚果 核桃 核桃仁 腰果 腰果仁 杏仁 巴旦木 开心果 夏威夷果 碧根果 松子 栗子 板栗 蚕豆 青豆 豌豆 葡萄干 蔓越莓干 芒果干 果干 果脯 蜜饯 话梅 乌梅 红枣 海苔 紫菜 辣条 面筋 魔芋爽 豆干 豆腐干 香干 豆皮 素肉 手撕素肉 牛肉干 猪肉脯 肉脯 肉松 肉干 肉枣 鱿鱼丝 鳕鱼丝 鱼片 鱼豆腐 鸡爪 凤爪 风爪 鸭脖 鸭翅 鸭舌 鸡腿 鸡翅 鸡翅根 卤蛋 鹌鹑蛋 皮蛋 咸鸭蛋 藕片 海带丝 金针菇 火腿肠 火腿 香肠 烤肠 热狗 热狗肠 维也纳肠 腊肠 腊肉 培根 午餐肉 午餐肉罐头 鸡胸肉 肉丸 牛肉丸 鱼丸 虾滑 蟹棒 蟹柳 鸡米花 鸡块 牛排 肥牛卷 羊肉卷 牛肉卷 巧克力 朱古力 糖果 软糖 硬糖 奶糖 润喉糖 口香糖 泡泡糖 薄荷糖 棒棒糖 棉花糖 水果糖 奶片 士力架 牛奶 纯牛奶 鲜牛奶 鲜奶 鲜乳 酸奶 酸牛奶 酸乳 发酵乳 优格 优酪乳 乳酸菌 乳酸菌饮品 乳酸菌饮料 乳饮料 冠益乳 驼乳粉 羊奶 奶粉 炼乳 稀奶油 淡奶油 美食奶油 黄油 奶酪 起司 芝士 奶酪棒 奶油奶酪 豆浆 豆奶 豆漿粉 燕麦奶 椰奶 椰汁 核桃露 杏仁露 花生牛奶 奶皮子 可乐 雪碧 芬达 汽水 苏打水 气泡水 气泡绿茶 矿泉水 纯净水 天然水 饮用水 天然矿泉水 椰子水 电解质水 果汁 橙汁 苹果汁 葡萄汁 西柚汁 柠檬汁 桃汁 番茄汁 酸梅汤 冬瓜汁 冬瓜茶 凉茶 红茶 绿茶 乌龙茶 茉莉花茶 花茶 白茶 青茶 奶茶 柠檬茶 冰红茶 奶绿 咖啡 拿铁 美式 摩卡 啤酒 白酒 红酒 葡萄酒 黄酒 米酒 果酒 运动饮料 能量饮料 维生素饮料 杨枝甘露 银耳露 八宝粥 芝麻糊 藕粉 豆花 方便面 拌面 汤面 牛肉面 鸡面 香菇炖鸡面 海鲜面 拉面 挂面 乌冬面 炸酱面 热干面 刀削面 凉皮 米线 米粉 螺蛳粉 酸辣粉 粉丝 粉条 河粉 意面 通心粉 年糕 自热火锅 自热米饭 麦片 燕麦片 燕麦 藜麦 大米 小米 糯米 面粉 米饭 熟饭 饭团 粽子 馒头 花卷 包子 奶黄包 手抓饼 葱油饼 饺子 水饺 蒸饺 煎饺 馄饨 云吞 抄手 汤圆 元宵 烧卖 春卷 小笼包 冰淇淋 冰激凌 雪糕 冰棍 甜筒 酱油 生抽 老抽 老抽王 头抽 味极鲜 蚝油 香醋 陈醋 米醋 白醋 料酒 香油 芝麻油 花生油 菜籽油 橄榄油 玉米油 大豆油 葵花籽油 调和油 食用油 豆瓣 豆瓣酱 番茄酱 沙拉酱 蛋黄酱 芝麻酱 麻酱 花生酱 甜面酱 黄豆酱 牛肉酱 香菇酱 辣椒酱 蒜蓉酱 果酱 草莓酱 辣酱 油辣椒 辣椒油 红油 火锅底料 底料 蘸料 咖喱 咖喱块 味噌 鸡精 味精 食盐 白糖 白砂糖 红糖 冰糖 黑糖 蜂蜜 蜂王浆 十三香 五香粉 胡椒粉 孜然粉 花椒粉 辣椒粉 辣椒面 抹茶粉 淀粉 酵母 干酵母 豆豉 腐乳 榨菜 泡菜 酸菜 橄榄菜 下饭菜 雪菜 咸菜 剁椒 黄桃罐头 橘子罐头 金枪鱼罐头 鲮鱼罐头 罐头 老干妈 陈皮 果粒橙 营养快线 王老吉 加多宝 红牛 脉动 东方树叶 茶π 奥利奥 好丽友派 旺旺雪饼 大白兔奶糖 安慕希 纯甄 特仑苏 金典 养乐多 优酸乳 早餐奶 钙奶 宝矿力水特 豆腐 嫩豆腐 老豆腐 内酯豆腐 千张 腐竹 油豆腐 冻豆腐 鸡蛋 鲜鸡蛋 土鸡蛋 冷冻食品'.split(' ');        // 加工好的东西：出现在包装上，多半就是商品本身
const fresh = '玉米粒 玉米 木耳 银耳 枸杞 香菇 红薯 紫薯 山药 土豆 番茄 黄瓜 菠菜 生菜 白菜 青菜 西兰花 胡萝卜 白萝卜 洋葱 大蒜 生姜 小葱 辣椒 青椒 茄子 南瓜 冬瓜 莲藕 芹菜 韭菜 香菜 豆芽 毛豆 四季豆 苹果 香蕉 橙子 橘子 柠檬 葡萄 草莓 蓝莓 樱桃 车厘子 桃子 蜜桃 黄桃 梨 西瓜 哈密瓜 芒果 菠萝 凤梨 猕猴桃 奇异果 火龙果 百香果 榴莲 山竹 荔枝 龙眼 桂圆 石榴 柚子 西柚 牛油果 椰子 山楂 无花果 圣女果 枇杷 杨梅 猪肉 牛肉 羊肉 鸡肉 鸭肉 五花肉 里脊 排骨 肉馅 牛腩 牛腱 肥牛 三文鱼 金枪鱼 鳕鱼 带鱼 鲈鱼 虾仁 大虾 小龙虾 螃蟹 扇贝 蛤蜊 生蚝 鱿鱼 海带 裙带菜'.split(' ');        // 生鲜：和加工品一起出现多半是口味
const TAILS = '奶茶水汁酒酱油醋糖饼糕面粉饭粥肠脯酥丸饺包派羹汤露膏卷仁豆蛋肉鱼虾菜果枣米盐';
const category = /^(?:(油炸|非油炸|含油|直接挤压|焙烤|烘焙|烘烤|其他|其它|混合|风味|速溶|即食|熟制?)?型?(膨化|休闲|方便|速冻|冷冻|焙烤|烘焙|烘烤|熟肉|肉|豆|蛋|乳|糖果|水产|薯类|谷物|坚果|米面|面|蔬菜|水果|糕点|即食|运动|营养|特殊膳食|保健|预包装|绿色|有机|健康|风味|固体|植物蛋白|复合蛋白|果味|茶|果蔬汁|碳酸|蛋白|含乳)?(类)?(食品|制品|饮料|饮品|调味品|调味料|零食|小吃|小食|点心|糕点|炒货)(类|型)?)$/;
const typeLine = /(产品|食品)?(类型|类别|种类|分类)|^(油炸|非油炸|含油|直接挤压|冷加工|热加工|烘烤类|调配|发酵|水油|酥性|韧性)型?(糕点|食品|类|型)?$/;
const amount = /((好|超|真|特|巨|这么|满满|整整)+大*[一1两]?大*|大+[一1两]?大*|[一1两]大*)(桶|袋|盒|包(?!子)|罐|瓶|碗|杯|箱)装?|(专享|分享|家庭|家用|量贩|实惠|超值|经济|便携|独立|组合|混合|礼盒|大份|袋|桶|盒|罐|瓶|杯|散)装|加量不加价|买[一二两三]送[一二两三]|第二件半价|新老包装随机发货|图片仅供参考|^[好超特巨真]?大$/;
const puff = /优选|精选|源自|匠心|甄选|美味|正宗|特惠|新品|好味|传统|工艺|配方|升级|上市|推荐|严选|品质|安心|放心|好吃|好喝|一口|停不下来|过瘾|更|越|让|就是|不是|不含|不添加|零添加|0添加|无添加|添加|富含|口感|享受|分享|快乐|好礼|中奖|开盖|扫码|代言|冠军|销量|领先|专利|始于|老字号|中国|中华|认证|来自|每[天日包瓶袋盒]|\d+%|[的吃喝了]|倍|整薯|原切|感$|气$|伙伴|系列$/;
const flavour = /(风味|口味|味|味型|味道|原味|蛋白)$/;
const label = /^(?:[产食商]?品名称?|产品名|名称|品项|食品名)\s*:?\s*/;
const other = /配料|原料|成分|成份|生产|制造|日期|保质|保存|贮存|储存|储藏|冷藏保|常温保|常温存|净含|净重|规格|重量|毛重|数量|单价|总价|金额|价格|地址|电话|热线|网址|公司|有限|工厂|厂家|委托|产地|标准|许可|编号|条码|条形|批号|能量|脂肪|碳水|过敏|致敏|食用方法|食用日期|开封|开启|注意|请|微信|客服|回收|不宜|NRV|[省市][^场]|图片|仅供|冲调|商标|集团|股份|出品|监制|赏味|此处|撕开|易撕|项目|毫克|千焦|指标|特征|内容量|营养素|参考值|正常|微波|加热|沉淀|避免|合格|受加工|合作|咖啡因/;
const tail = /\s*(净含|净重|规格|内容量|NET\b|[0oO〇]\s*(卡|糖|脂|蔗糖)).*$/i;
const OLD = '鮮鹹雞鴨魚蝦麵飯餅醬醋鹽優酪乾凍漿檸檬蘋鳳鳥鹵滷薑蔥蘿蔔圓湯餃餛飩紅綠烏龍東樹葉黃銅鑼燒團個無糖純淨礦氣風義蕃潤頭濃縮蘆筍蓮藍紫蜜蠔舊莊級麥燕輕爾熱萬點檳榔條絲塊緣鴿羅漢葉體雙釀錦記飲養樂靈軟夾捲餡鍋凱薩瑪軋薩開韓蟹貝參臘寶麗蘇實廣國傳滿種雜糧棗蓋豬腸嘗鈣調劑雲間錫蘭膽燉燜滬蔘鮭鰻薈蕎蠶';
const NEW = '鲜咸鸡鸭鱼虾面饭饼酱醋盐优酪干冻浆柠檬苹凤鸟卤卤姜葱萝卜圆汤饺馄饨红绿乌龙东树叶黄铜锣烧团个无糖纯净矿气风义番润头浓缩芦笋莲蓝紫蜜蚝旧庄级麦燕轻尔热万点槟榔条丝块缘鸽罗汉叶体双酿锦记饮养乐灵软夹卷馅锅凯萨玛轧萨开韩蟹贝参腊宝丽苏实广国传满种杂粮枣盖猪肠尝钙调剂云间锡兰胆炖焖沪参鲑鳗荟荞蚕';
const plainOf = {}; [...OLD].forEach((c, i) => { if (NEW[i]) plainOf[c] = NEW[i]; });
const plain = s => [...s].map(c => c === ' ' ? '' : plainOf[c] || c).join('');
const show = s => { const t = s.slice(0, 16).trim(); return /[ぁ-ヿ]/.test(t) ? t : [...t].map(c => plainOf[c] || c).join(''); };        // 日文包装原样留着
const hans = s => (s.match(/[一-鿿]/g) || []).length;

/* 这串字有多像一种吃的：以加工品结尾最像 */
function head(raw) {
  const s = plain(raw).replace(/[A-Za-z0-9]+$/, ''); if (flavour.test(s)) return goods.some(g => s.slice(0, -1).includes(g) && s.indexOf(g) > 0) ? 1 : -.5;
  if (/^(包装)?饮用(纯净|天然|天然矿泉|天然泉|矿物质)?水$/.test(s)) return 1.6;
  const end = Math.max(0, ...goods.filter(g => s.endsWith(g)).map(g => g.length)); if (end) return 4 + Math.min(end, 4) * .1;
  if (fresh.some(g => s.endsWith(g)) || goods.some(g => s.includes(g))) return 2.2; const n = hans(s);
  if (n >= 3 && n <= 9 && TAILS.includes(s.at(-1))) return 1.8; return fresh.some(g => s.includes(g)) ? .8 : 0;
}
const trim = s => s.replace(/^[ ·]+|[ ·]+$/g, '');
function clean(text) {
  const t = trim(text.replace(/\(.*?\)|[(（].*$|\d+(\.\d+)?\s*(g|kg|ml|l|克|千克|公斤|毫升|升|斤|枚|片|支)(?![a-z]).*$/gi, '').replace(/(?<=[A-Za-z])['’](?=[A-Za-z])/g, '\u0001').replace(/[^\p{L}\p{N}·\u0001]+/gu, ' ').replaceAll('\u0001', "'"));
  const u = t.replace(/[A-Za-z][A-Za-z' ]{2,}/g, ' ').trim(); return hans(u) >= 4 ? u : t;
}
const AMOUNT = new RegExp(amount.source, 'g');
function part(line) {
  const text = clean(line.text).replace(AMOUNT, ' ').replace(/可口可$/, '可口可乐').trim().replace(/\s+/g, ' '); if (!text) return null;
  const s = plain(text); return { text, line, cat: typeLine.test(s) || category.test(s), puffy: puff.test(s) };
}

/** 最像名字的排最前，最多四个，给人挑 */
export function pick(lines, reach, limit = 4) {
  const list = new Set([...ingredients(lines)].map(l => l.text)), told = toldName(lines, list, reach);
  const parts = lines.map(l => { const m = tail.exec(l.text); return m && m.index >= 2 ? { ...l, text: l.text.slice(0, m.index) } : l; }).filter(l => !list.has(l.text) && !other.test(plain(l.text))).map(part).filter(Boolean); if (!parts.length) return told ? [told] : [];
  const tallest = Math.max(...parts.map(p => p.line.h)), score = (text, h, sure, puffy) => h / tallest * 3 + sure + head(text) - (puffy ? 1.8 : 0) - (sure < .75 ? 1.5 : 0) - Math.max(0, text.length - 10) * .3, picks = [], spare = [];
  for (const p of parts) {
    if (hans(p.text) < 2) continue; const v = head(p.text); if (!p.cat && (v < 0 || v === 0 && p.line.h < tallest * .35)) { spare.push(p.text); continue; }        // 口味和小字的牌子单独拿出来都不算名字
    picks.push({ text: p.text, score: p.cat ? -9 + p.line.h / tallest : score(p.text, p.line.h, p.line.score, p.puffy) });
  }
  for (const a of parts) for (const b of parts) if (a !== b && !a.cat && !b.cat && !a.puffy && !b.puffy && follows(a.line, b.line)) {
    const text = a.text.charCodeAt(a.text.length - 1) < 128 && b.text.charCodeAt(0) < 128 ? `${a.text} ${b.text}` : a.text + b.text, whole = head(text), n = hans(text);
    if (n < 2 || n > 11 || whole < 1.8 || head(a.text) >= 4 || !hans(a.text) || plain(b.text).includes(plain(a.text))) continue;        // 接起来才成一个词（牛肉 / 面），或者前一行只是修饰（红烧 / 牛肉面）
    const h = Math.min(a.line.h, b.line.h) / Math.max(a.line.h, b.line.h); picks.push({ text, score: score(text, (a.line.h + b.line.h) / 2, Math.min(a.line.score, b.line.score), false) + (h > .7 ? .5 : -.4) - (hans(b.text) >= 4 && head(b.text) >= 2 ? 1.4 : 0) });
  }
  const out = told ? [told] : []; for (const p of picks.sort((a, b) => b.score - a.score)) { if (out.length >= limit) break; const text = show(p.text); if (p.score < 0 && out.length || out.some(o => plain(o) === plain(text))) continue; out.push(text); }
  if (!out.length && spare.length) out.push(show(spare[0]));
  if (!out.length) { const w = parts.filter(p => !hans(p.text) && (p.text.match(/\p{L}/gu) || []).length >= 4 && p.line.score > .85).sort((a, b) => b.line.h - a.line.h)[0]; if (w) out.push(show(w.text)); }
  return out;
}
/* 背面写了「品名」的，照它的 */
function toldName(lines, list, reach) {
  const good = text => { const c = clean(text); return hans(c) >= 2 && !category.test(plain(c)) ? show(c) : null; };
  for (const line of lines) {
    const at = label.exec(plain(line.text)); if (!at) continue; const own = good(line.text.slice(at[0].length)); if (own) return own;
    let best = null; for (const v of lines) { if (v === line || list.has(v.text) || other.test(plain(v.text)) || !good(v.text)) continue; const d = reach(line, v); if (d !== null && (!best || d < best[0])) best = [d, v]; } if (best) return good(best[1].text);
  }
  return null;
}
const left = l => l.x - l.w / 2, right = l => l.x + l.w / 2;
/* b 紧跟在 a 后面：正下方，或者同一行右边 */
function follows(a, b) {
  const big = Math.max(a.h, b.h), small = Math.min(a.h, b.h), dy = b.y - a.y; if (small / big < .5) return false;
  if (dy > small * .6) return dy - (a.h + b.h) / 2 < small * .8 && Math.min(right(a), right(b)) - Math.max(left(a), left(b)) > Math.min(a.w, b.w) * .4;
  const gap = left(b) - right(a); return Math.abs(dy) < small * .4 && gap >= -small * .5 && gap <= small * 1.2;
}
/* 配料表会换行，后面几行也是配料，不能拿「白砂糖」当名字 */
function ingredients(lines) {
  const out = new Set();
  for (const start of lines.filter(l => /配料|原料|成分/.test(l.text))) {
    out.add(start); let last = start;
    for (; ;) {
      const next = lines.filter(l => !out.has(l) && l.y > last.y + last.h * .4 && l.y < last.y + last.h * 2.4 && left(l) < right(last) && right(l) > left(last) && l.h < start.h * 1.5).sort((a, b) => a.y - b.y)[0];
      if (!next || !/[、,]$/.test(last.text) && !next.text.includes('、')) break; out.add(next); last = next;
    }
  }
  for (const l of lines) if (l.text.split('、').length > 2) out.add(l); return out;
}

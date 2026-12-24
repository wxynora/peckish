/* 不知道保质期时按常识估：冷藏 / 冷冻 / 常温 各能放几天（没开封、买来就新鲜的）。
   有出处的取美国农业部 FoodKeeper（公开数据，catalog.data.gov/dataset/fsis-foodkeeper-data）区间里偏短的一头；
   它没有的中式食材按家里常识补，也往短了估。只当提醒用，标签上的日期永远优先。x = 不建议这么放。 */
import { FOOD, rank } from './foods.js';

/* 键|冷藏|冷冻|常温|平时怎么放（c 冷藏 f 冷冻 r 常温） */
const BASE = `
leafy_greens|3|180|1|c
spinach|3|180|1|c
lettuce|5|x|1|c
cabbage|10|180|5|c
round_cabbage|14|240|5|c
broccoli|4|300|1|c
cauliflower|5|300|1|c
celery|7|300|1|c
chives|3|60|1|c
cilantro|5|30|1|c
scallion|7|180|3|c
ginger|21|180|7|c
garlic|30|30|30|r
onion|45|240|30|r
tomato|7|60|4|c
cucumber|5|x|2|c
bitter_melon|5|90|2|c
luffa|4|90|2|c
winter_melon|5|180|14|c
pumpkin|30|240|30|r
eggplant|5|180|2|c
pepper|7|180|2|c
chili|10|180|3|c
carrot|14|300|4|c
radish|12|180|4|c
potato|14|x|21|r
sweet_potato|14|180|14|r
taro|7|180|7|c
yam|14|180|7|c
lotus_root|7|180|2|c
corn|2|240|1|c
green_beans|4|240|1|c
pea|3|240|1|c
okra|3|300|1|c
asparagus|4|150|1|c
bamboo|5|180|1|c
sprouts|2|x|x|c
mushroom|5|300|1|c
shiitake|7|300|2|c
king_oyster|7|180|2|c
enoki|5|60|1|c
wood_ear|3|90|1|c
cat_vegetable|4|180|1|c
apple|28|240|14|c
pear|7|60|3|c
peach|4|60|2|c
orange|14|x|10|c
lemon|21|120|10|c
pomelo|14|x|14|c
banana|3|60|4|r
grape|7|30|1|c
strawberry|2|240|1|c
blueberry|7|240|1|c
cherry|3|240|1|c
watermelon|7|300|5|c
hami|5|300|3|c
mango|6|180|3|c
kiwi|7|120|3|c
pineapple|5|300|2|c
dragonfruit|7|90|3|c
avocado|4|90|3|c
cat_fruit|4|180|2|c
egg|30|x|10|c
chicken|2|270|x|c
pork|3|120|x|c
beef|3|180|x|c
ribs|3|120|x|c
bacon|7|30|x|c
sausage|7|60|x|c
cat_meat|2|60|x|c
fish|1|120|x|c
salmon|1|60|x|c
shrimp|2|180|x|c
crab|1|60|x|c
clam|1|90|x|c
cat_seafood|1|90|x|c
milk|5|60|x|c
yogurt|10|30|x|c
cheese|21|90|x|c
butter|45|180|x|c
tofu|3|90|x|c
cat_dairy|5|30|x|c
ricebag|180|365|180|r
noodlecup|150|x|150|r
pasta|180|x|180|r
ricenoodle|180|x|180|r
rice_cake|5|90|1|c
bun|3|30|1|c
toast|5|60|3|r
bread|4|60|2|r
cat_staple|2|60|x|c
cake|2|60|x|c
egg_tart|2|30|x|c
cookie|90|180|90|r
choco|180|x|180|r
chips|60|x|60|r
cat_snack|60|x|60|r
juice|6|180|x|c
soda|180|x|180|r
sauce|180|x|180|r
can|365|x|365|r
cat_drink|60|x|60|r
cat_sauce|180|x|180|r
dumplings|1|90|x|f
ice_cream|x|90|x|f
frozen|1|90|x|f
cat_frozen|1|90|x|f
durian|3|180|2|c
lychee|4|120|1|c
pomegranate|21|240|7|c
persimmon|7|90|3|c
coconut|14|x|7|c
jujube|7|180|2|c
fried_chicken|3|60|x|c
luncheon|180|x|180|r
fishball|2|120|x|f
squid|2|180|x|c
milkpowder|180|x|180|r
soymilk|2|x|x|c
zongzi|4|90|x|c
sandwich|1|x|x|c
onigiri|1|x|x|c
pizza|3|60|x|c
burger|1|x|x|c
cereal|180|x|180|r
guoba|90|x|90|r
nuts|180|365|90|r
seeds|180|365|90|r
candy|180|x|180|r
pudding|3|x|x|c
seaweed|90|180|90|r
jerky|90|180|90|r
latiao|60|x|60|r
donut|2|30|1|r
mooncake|30|60|30|r
popcorn|14|x|14|r
water|365|x|365|r
coffee|1|x|x|c
milktea|1|x|x|c
tea|180|x|180|r
beer|150|x|150|r
wine|365|x|365|r
soysauce|365|x|365|r
oil|180|x|180|r
honey|365|x|365|r
jam|180|x|180|r
spice|365|x|365|r
hotpot|180|x|180|r
pickles|30|x|x|c
popsicle|x|120|x|f
tangyuan|1|90|x|f
medicine|x|x|x|r
mask|x|x|x|r
petcan|365|x|365|r
baby_cabbage|7|150|2|c
water_spinach|2|120|1|c
zucchini|5|300|2|c
tangerine|10|x|7|c
lamb|3|180|x|c
goose|2|180|x|c
duck|2|180|x|c
shaomai|3|60|1|c
youtiao|1|30|1|c
jianbing|2|60|1|c
cod|1|120|x|c
hairtail|1|120|x|c
eel|2|90|x|f
crayfish|1|90|x|c
crabstick|2|120|x|f
sea_cucumber|2|180|x|f
abalone|1|90|x|c
oyster|1|60|x|c
scallop|1|90|x|c
razor_clam|1|60|x|c
cat_other|3|60|x|c`;

/* 同一个模型里差别很大的，按名字单独算；最后一列写「看包装」的不替人猜 */
const NAMES = `
圣女果 小番茄 樱桃番茄|5|60|3|c
西葫芦 节瓜|5|300|2|c
蒜苔 蒜薹 蒜苗|7|180|2|c
薄荷 罗勒 紫苏|4|30|1|c
樱桃萝卜|7|x|1|c
毛豆 蚕豆|2|240|1|c
莴笋 莴苣|4|90|1|c
豆苗|2|x|x|c
玉米粒 甜玉米粒|3|240|x|f
干香菇 干木耳 干银耳 干蘑菇 干菌菇 干贝 虾米 虾皮 紫菜 干海带|180|365|180|r
泡菜 酸菜 咸菜 榨菜 腌菜 腌黄瓜|30|x|x|c
海带 海带丝 裙带菜|3|90|x|c
沙拉 沙拉碗 凉拌菜|1|x|x|c
树莓 覆盆子 黑莓 桑葚 杨梅|2|240|x|c
李子 杏子 枇杷|5|90|2|c
荔枝 龙眼 桂圆|4|120|1|c
榴莲 榴莲肉|3|180|1|c
山竹|5|90|3|c
石榴|21|240|7|c
柿子|7|90|3|c
枣 冬枣 鲜枣|7|180|2|c
红枣 干枣 葡萄干 枸杞 果干 芒果干 桂圆干 无花果干|180|365|90|r
百香果|14|240|5|c
无花果|3|180|1|c
椰子|14|x|7|c
果切 切块水果 水果捞 水果拼盘|1|x|x|c
阳光玫瑰|7|30|2|c
羊角蜜|5|300|3|c
芭蕉|3|60|4|r
木瓜|5|180|3|c
生鸡蛋 土鸡蛋 无菌蛋|30|x|10|c
鸭蛋 鹌鹑蛋|21|x|7|c
咸鸭蛋 咸蛋 皮蛋 松花蛋|60|x|30|r
煮鸡蛋 水煮蛋 白煮蛋 熟鸡蛋|5|x|x|c
溏心蛋 温泉蛋|2|x|x|c
卤蛋 茶叶蛋|3|x|x|c
蛋液 蛋清 蛋黄|2|240|x|c
肉馅 肉末 肉糜 绞肉 牛肉馅 猪肉馅 肉丸|1|90|x|c
肉片 肉丝|2|90|x|c
鸡爪 猪蹄 毛肚 猪肝 鸡胗 牛肚 内脏 鸭血|1|90|x|c
鸭肉 鸭腿 鸭胸 鸭|2|180|x|c
即食鸡胸 即食鸡胸肉|7|90|x|c
肥牛卷 牛肉卷 羊肉卷 肥牛 肥羊|2|120|x|f
腊肉 腊肠 咸肉|60|180|14|c
火腿肠|60|x|60|r
火腿片 三明治火腿|4|45|x|c
午餐肉|180|x|180|r
热狗肠 热狗 烤肠|7|45|x|f
卤味 熟食 卤牛肉 烤鸭 烤鸡 炸鸡 白切鸡|3|60|x|c
刺身 生鱼片 生鱼|1|x|x|c
三文鱼刺身 金枪鱼刺身|1|x|x|c
鱼干 鱿鱼丝 海苔|90|180|90|r
鳗鱼 蒲烧鳗鱼|2|90|x|f
小龙虾|1|90|x|c
蟹棒 蟹柳 鱼丸 虾滑 鱼豆腐|2|120|x|f
虾仁|2|180|x|f
活鱼 活虾 活蟹|1|x|x|c
海参|2|180|x|f
鲜奶 鲜牛奶 巴氏奶 低温奶|5|60|x|c
纯牛奶 常温奶 常温牛奶 全脂奶 脱脂奶 草莓牛奶 燕麦奶 豆奶 优酸乳|90|x|90|r
豆浆 现磨豆浆|1|x|x|c
盒装豆浆|90|x|90|r
常温酸奶 安慕希 纯甄|90|x|90|r
养乐多 乳酸菌|14|x|x|c
母乳|3|180|x|c
奶粉|180|x|180|r
炼乳|180|x|180|r
淡奶油|14|60|x|c
奶油 鲜奶油 打发奶油|2|30|x|c
奶油奶酪|14|60|x|c
马苏里拉|14|90|x|c
硬奶酪 帕玛森 车达|60|180|x|c
奶酪棒|30|60|x|c
嫩豆腐 内酯豆腐|3|x|x|c
豆干 豆腐干 香干 千张 豆皮 油豆腐|3|90|x|c
真空豆干 即食豆干|60|x|60|r
冻豆腐|2|90|x|f
腐竹 干豆皮|180|x|180|r
面粉|180|365|120|r
米饭 白米饭 糙米饭 饭|2|30|x|c
糙米|180|365|120|r
小米 杂粮 糯米|180|365|120|r
手擀面 鲜面条 鲜面 湿面 拉面 饺子皮 馄饨皮|2|60|x|c
乌冬 乌冬面|7|90|x|c
拌面 凉面|1|x|x|c
河粉 肠粉 鲜米粉 鲜米线 湿米粉|1|30|x|c
螺蛳粉 酸辣粉|90|x|90|r
麻薯 糍粑|2|60|1|c
真空年糕|60|180|60|r
三明治 汉堡 饭团 寿司|1|x|x|c
贝果 法棍 欧包|3|90|2|r
可颂 牛角包|3|60|2|r
剩饭 剩菜 外卖 便当 盒饭|2|60|x|c
粥 汤 鸡汤 排骨汤 骨头汤|2|60|x|c
粽子|4|90|x|c
饼 烙饼 煎饼|2|60|1|c
手抓饼|2|120|x|f
奶油蛋糕 生日蛋糕 慕斯 泡芙 千层 提拉米苏|2|30|x|c
芝士蛋糕|4|60|x|c
月饼|30|60|30|r
布丁|3|x|x|c
果冻 糖果 糖|180|x|180|r
坚果 核桃 腰果 杏仁 开心果 瓜子 花生|180|365|90|r
肉干 牛肉干 猪肉脯|90|180|90|r
薯条|1|90|x|f
鲜榨果汁 鲜榨 现榨|1|x|x|c
椰子水|90|x|90|r
常温果汁 盒装果汁|120|x|120|r
柠檬汁|14|120|x|c
啤酒|150|x|150|r
奶茶 咖啡 拿铁 美式 柠檬茶|1|x|x|c
罐装咖啡 瓶装奶茶|180|x|180|r
咖啡豆 咖啡粉|90|180|60|r
速溶咖啡|365|x|365|r
茶叶 茶包|365|x|365|r
矿泉水 纯净水|365|x|365|r
白酒 红酒 米酒 酒|365|x|365|r
酱油 生抽 老抽 醋 料酒 蚝油|365|x|365|r
食用油 花生油 橄榄油 菜籽油 香油 油|180|x|180|r
沙拉酱 蛋黄酱 千岛酱|90|x|90|r
蜂蜜|365|x|365|r
盐 白糖 红糖 冰糖|730|x|730|r
味噌|180|x|x|c
自制酱 葱油 辣椒油|14|60|x|c
鲜饺子 现包饺子|1|90|x|f
辅食|1|30|x|c
宠物罐头 猫罐头 狗罐头|365|x|365|r
油条 油饼 麻花|1|30|1|c
酒酿 醪糟|14|x|x|c
枣糕 发糕 马拉糕|3|60|2|c
雪糕 冰棍 甜筒 冰棒|x|120|x|f
冰块|x|90|x|f
药 药品 胶囊 药片 眼药水 益生菌 疫苗 胰岛素 面膜 精华 护肤品 电池 蜡烛 抽纸 纸巾 湿巾 卫生纸 厨房纸 保鲜膜 保鲜袋 密封袋 保鲜盒 垃圾袋 锡纸 烘焙纸 吸管 一次性筷子 纸杯 饭盒 便当盒 水杯 暖宝宝 冰贴 鲜花 花束 种子 花种 干燥剂 雪茄 钥匙 餐具 海绵 抹布 手套|看包装`;

const num = v => v === 'x' ? null : +v, row = ([c, f, r, st]) => ({ c: num(c), f: num(f), r: num(r), st });
const DAYS = {}; for (const l of BASE.trim().split('\n')) { const [k, ...v] = l.split('|'); DAYS[k] = row(v); }
const SPEC = []; for (const l of NAMES.trim().split('\n')) { const [w, ...v] = l.split('|'), r = v[0] === '看包装' ? { ask: true, st: 'c', c: null, f: null, r: null } : row(v); for (const n of w.split(' ')) SPEC.push([n, r]); }

/* 开了封就不能按整包算：只剩冷藏这几天；没写到的干货照旧但最多两周 */
const OPEN = { milk: 3, soymilk: 2, milkpowder: 21, luncheon: 3, water: 2, coffee: 1, milktea: 1, tea: 2, beer: 1, wine: 7, soysauce: 180, oil: 90, honey: 180, jam: 30, hotpot: 14, pickles: 14, petcan: 2, yogurt: 3, cheese: 7, butter: 30, tofu: 2, cat_dairy: 5, juice: 5, soda: 2, can: 3, cat_drink: 3, sauce: 45, cat_sauce: 45, bacon: 5, sausage: 4, cat_meat: 3 };
const DRY = new Set(['cookie', 'guoba', 'nuts', 'seeds', 'candy', 'seaweed', 'jerky', 'latiao', 'popcorn', 'cereal', 'chips', 'cat_snack', 'choco', 'toast', 'bread']);
export const opens = k => k in OPEN;
const cut = (v, n) => v === null ? null : Math.min(v, n);
const COOKED = { c: 3, f: 60, r: null, st: 'c' };

/* 名字 + 长相 → { c, f, r, st, ask }；st 是平时的放法 */
export function shelf(name, key) {
  const k = DAYS[key] ? key : 'cat_other', cat = FOOD[k].cat, s = rank(name, SPEC), w = rank(name);
  let r = s && s[1] > 2 && (!w || s[1] >= w[1]) ? s[0] : null; const special = !!r; r = { ...(r || DAYS[k]) }; if (r.ask) return r;
  if (k === 'medicine' || k === 'mask') return { ask: true, st: 'r', c: null, f: null, r: null };             // 药和护肤品不替人猜
  if (/解冻|化冻/.test(name)) return { c: 1, f: null, r: null, st: 'c' };                                   // 化开了就尽快吃，别再冻回去
  if (/开封|开了|打开|开过|喝剩|喝过|没喝完/.test(name)) {
    if (DRY.has(k)) return { c: cut(r.c, 14), f: r.f, r: cut(r.r, 14), st: r.st };
    if (k in OPEN) return { c: cut(r.c, /酱油|生抽|老抽|醋|料酒|蜂蜜|蚝油/.test(name) ? 180 : /奶粉/.test(name) ? 21 : OPEN[k]), f: r.f, r: /奶粉/.test(name) ? 21 : null, st: 'c' };
  }
  if (/剩|隔夜|打包/.test(name) && ![6, 7, 9, 10].includes(cat)) return { ...COOKED, c: 2 };
  if (!special && [0, 2, 3, 5].includes(cat) && /煮|炒|蒸|炖|卤|熟|红烧|煎|炸|烤|焖|凉拌/.test(name)) return { ...COOKED };
  if (cat < 2 && /切|半个|半只|半颗|半根|去皮|剥好|削好/.test(name)) return { c: cut(r.c, cat ? 2 : 3), f: r.f, r: null, st: 'c' };
  if (/冻干|脱水/.test(name)) return { c: 90, f: null, r: 90, st: 'r' };
  if (/^(速冻|冷冻|急冻|冰冻|冻)(?!干)/.test(name) && r.f) r.st = 'f';                                      // 买来就是冻的
  return r;
}

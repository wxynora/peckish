/* 小物目录：键｜名字｜分类｜缩放｜默认放哪｜最多真的摆几个｜也叫什么 */
export const CATS = ['蔬菜', '水果', '肉蛋', '水产', '奶和豆', '主食', '零食', '喝的', '冷冻', '调料罐头', '日用'];
const Z = { V: ['drawer', 's0', 's1'], S: ['s1', 's0', 's2'], T: ['s2', 's1', 's0'], L: ['s0', 'drawer', 's1'], M: ['s0', 's1', 'freezer'], D: ['b1', 'b0', 'b2', 's2'], B: ['b2', 'b1', 'b0', 's2'], F: ['freezer', 's0'] };
const RAW = `leafy_greens|小青菜|0|.8|V|2|绿叶菜 青菜 小白菜 上海青 油麦菜 菜心 芥蓝 娃娃菜苗 苋菜 茼蒿 油菜 时蔬 蔬菜 鸡毛菜 芥兰
spinach|菠菜|0|.98|V|2|
water_spinach|空心菜|0|.85|V|2|通菜 蕹菜
lettuce|生菜|0|.86|V|2|球生菜 罗马生菜 沙拉菜 苦苣
cabbage|大白菜|0|.95|V|2|白菜
baby_cabbage|娃娃菜|0|.95|V|2|
round_cabbage|卷心菜|0|.85|V|2|包菜 圆白菜 紫甘蓝 甘蓝 莲花白 高丽菜
broccoli|西兰花|0|.92|V|2|西蓝花 青花菜
cauliflower|花菜|0|.86|V|2|菜花 花椰菜 松花菜
celery|芹菜|0|1|V|2|西芹 香芹
chives|韭菜|0|1|V|2|韭黄 蒜苔 蒜苗 蒜薹
cilantro|香菜|0|.9|V|2|芫荽 薄荷 罗勒 紫苏
scallion|小葱|0|.9|V|2|葱 大葱 香葱 葱花
ginger|生姜|0|.85|V|2|姜 老姜 仔姜 葱姜蒜
garlic|大蒜|0|.9|V|2|蒜 蒜头 独蒜
onion|洋葱|0|.95|V|2|紫洋葱
tomato|番茄|0|1|S|3|西红柿 圣女果 小番茄
cucumber|黄瓜|0|.95|V|2|青瓜
zucchini|西葫芦|0|.9|V|2|节瓜 角瓜
bitter_melon|苦瓜|0|.95|V|2|凉瓜
luffa|丝瓜|0|.88|V|2|
winter_melon|冬瓜|0|1|L|2|
pumpkin|南瓜|0|1|L|2|贝贝南瓜
eggplant|茄子|0|.95|V|2|长茄 圆茄
pepper|彩椒|0|1|V|2|青椒 甜椒 菜椒 灯笼椒 柿子椒
chili|辣椒|0|.95|V|2|尖椒 小米椒 小米辣 线椒 螺丝椒
carrot|胡萝卜|0|.84|V|3|红萝卜
radish|白萝卜|0|.86|V|2|萝卜 樱桃萝卜
potato|土豆|0|.95|V|2|马铃薯 洋芋
sweet_potato|红薯|0|.92|V|1|地瓜 番薯 紫薯 蜜薯
taro|芋头|0|.92|V|2|香芋 小芋头
yam|山药|0|.9|V|2|铁棍山药 淮山
lotus_root|莲藕|0|.9|V|1|藕
corn|玉米|0|.95|V|2|甜玉米 玉米棒 糯玉米 玉米粒
green_beans|四季豆|0|.95|V|2|豆角 豇豆 刀豆 芸豆 扁豆
pea|豌豆|0|.95|V|2|荷兰豆 毛豆 蚕豆 青豆 甜豆
okra|秋葵|0|.95|V|2|
asparagus|芦笋|0|1|V|3|莴笋 莴苣
bamboo|竹笋|0|.95|V|2|笋 冬笋 春笋 茭白
sprouts|豆芽|0|.95|V|2|黄豆芽 绿豆芽 豆苗
mushroom|蘑菇|0|1|V|2|口蘑 平菇 菌菇 草菇 白玉菇 蟹味菇 海鲜菇 菌
shiitake|香菇|0|.95|V|2|冬菇 花菇
king_oyster|杏鲍菇|0|1|V|2|鸡腿菇
enoki|金针菇|0|1|V|2|
wood_ear|木耳|0|1|V|2|黑木耳 银耳 云耳
cat_vegetable|别的蔬菜|0|1|V|2|海带 菜
apple|苹果|1|.95|S|2|
pear|梨|1|1|S|2|雪梨 香梨 鸭梨
peach|桃子|1|.98|S|2|水蜜桃 桃 油桃 李子 杏子
orange|橙子|1|.95|S|2|脐橙 橙
tangerine|橘子|1|1|S|2|桔子 橘 桔 柑 砂糖橘 砂糖桔 蜜桔 蜜橘 沃柑 丑橘 耙耙柑
lemon|柠檬|1|.95|S|2|青柠
pomelo|柚子|1|1|S|2|西柚 葡萄柚 柚
banana|香蕉|1|1|T|2|芭蕉
grape|葡萄|1|1|S|2|提子 青提 阳光玫瑰
strawberry|草莓|1|.84|S|2|树莓 覆盆子
blueberry|蓝莓|1|.95|S|2|桑葚 黑莓
cherry|樱桃|1|1|S|2|车厘子
watermelon|西瓜|1|1|S|2|切块水果 果切
hami|哈密瓜|1|1|S|2|蜜瓜 甜瓜 香瓜 网纹瓜 羊角蜜
mango|芒果|1|.95|S|2|木瓜
kiwi|猕猴桃|1|.95|S|2|奇异果
pineapple|菠萝|1|.96|S|2|凤梨
dragonfruit|火龙果|1|.9|S|2|
avocado|牛油果|1|1|S|2|鳄梨
durian|榴莲|1|1|L|1|榴莲肉
lychee|荔枝|1|1|S|2|龙眼 桂圆 山竹
pomegranate|石榴|1|1|S|2|
persimmon|柿子|1|.85|S|2|脆柿 软柿
coconut|椰子|1|.95|S|2|椰青
jujube|枣|1|1|S|2|红枣 冬枣 鲜枣 枸杞
cat_fruit|别的水果|1|1|S|2|水果 百香果 杨梅 枇杷 无花果
egg|鸡蛋|2|1|S|1|蛋 土鸡蛋 鸭蛋 鹌鹑蛋 咸鸭蛋 皮蛋 溏心蛋 无菌蛋 卤蛋
chicken|鸡肉|2|.98|M|2|鸡 鸡胸 鸡胸肉 鸡腿 鸡翅 鸡块 整鸡 鸡爪 翅中
duck|鸭肉|2|.95|M|2|鸭 鸭腿 鸭胸 鸭翅 烤鸭
goose|鹅肉|2|.95|M|2|鹅 鹅腿 烧鹅
pork|猪肉|2|.98|M|2|五花肉 里脊 肉末 肉馅 猪蹄 梅花肉 肉片 肉丝 肉
beef|牛肉|2|.98|M|2|牛排 肥牛 牛腩 牛腱 牛肉卷 肥牛卷
lamb|羊肉|2|.95|M|2|肥羊 羊排 羊肉卷 羊腿 羊蝎子
ribs|排骨|2|.98|M|2|肋排 小排 大排 筒骨
bacon|培根|2|.98|M|2|腊肉 咸肉
sausage|香肠|2|.95|S|2|火腿 火腿肠 腊肠 热狗 烤肠
fried_chicken|炸鸡|2|1|S|1|炸鸡腿 炸鸡翅 炸鸡排 全家桶 吮指鸡
luncheon|午餐肉|2|.95|T|2|午餐肉罐头 午餐肉片
cat_meat|别的肉|2|1|M|2|卤味 熟食 毛肚
fish|鱼|3|.92|M|2|鲈鱼 鱼片 鲫鱼 草鱼 黄鱼
hairtail|带鱼|3|.92|M|2|刀鱼 带鱼段
cod|鳕鱼|3|.92|M|2|鳕鱼排 银鳕鱼 鱼排
salmon|三文鱼|3|.95|M|2|金枪鱼 刺身
eel|鳗鱼|3|.95|M|2|蒲烧鳗鱼 鳗鱼饭 鳝鱼 黄鳝
shrimp|虾|3|.95|M|2|虾仁 大虾 基围虾 明虾 皮皮虾
crayfish|小龙虾|3|.72|M|1|麻辣小龙虾 龙虾
crab|螃蟹|3|.92|M|2|蟹 大闸蟹 梭子蟹
crabstick|蟹棒|3|.95|M|2|蟹柳 蟹肉棒 蟹味棒
clam|花甲|3|1|M|2|蛤蜊 贝 青口 海鲜
razor_clam|蛏子|3|.95|M|2|蛏 竹蛏
scallop|扇贝|3|.95|M|2|带子 瑶柱
oyster|生蚝|3|1|M|2|牡蛎 海蛎子 蚝
abalone|鲍鱼|3|.95|M|2|鲍鱼仔
sea_cucumber|海参|3|.95|M|2|
fishball|鱼丸|3|1|M|2|虾滑 虾丸 牛肉丸 肉丸 丸子 鱼豆腐
squid|鱿鱼|3|.98|M|2|章鱼 墨鱼 八爪鱼 鱿鱼须
cat_seafood|别的水产|3|1|M|2|
milk|牛奶|4|.97|D|3|奶 纯牛奶 鲜牛奶 鲜奶 全脂奶 脱脂奶 燕麦奶 草莓牛奶 特仑苏 金典 牛乳 鲜乳 椰奶 早餐奶 钙奶
yogurt|酸奶|4|1|T|3|乳酸菌 酸牛奶 养乐多 优酸乳 安慕希 纯甄 发酵乳 优格 酸乳 冠益乳 莫斯利安
cheese|奶酪|4|1|T|2|芝士 芝士片 马苏里拉 起司 奶酪棒 乳酪
butter|黄油|4|.85|T|2|牛油 奶油 淡奶油 奶油奶酪
tofu|豆腐|4|1|S|2|嫩豆腐 老豆腐 豆干 豆腐干 腐竹 千张 油豆腐 豆皮 豆制品
milkpowder|奶粉|4|1|T|2|驼乳粉 羊奶粉 蛋白粉
soymilk|豆浆|4|1|D|3|豆奶 豆漿 维他奶
cat_dairy|别的奶制品|4|1|T|2|炼乳
ricebag|大米|5|1|L|2|米 米饭 糯米 小米 杂粮 面粉 饭
noodlecup|泡面|5|1|T|2|方便面 杯面 拉面 螺蛳粉 火鸡面 酸辣粉 牛肉面 鸡面 汤面 海鲜面 炸酱面
pasta|面条|5|1|D|3|挂面 面 手擀面 乌冬 乌冬面 意面 荞麦面 拌面 凉面
ricenoodle|米粉|5|1|T|2|粉 米线 河粉 粉丝 粉条 宽粉 肠粉
rice_cake|年糕|5|1|S|2|糍粑 年糕条 麻薯
bun|包子|5|.95|S|1|馒头 花卷 叉烧包 包 奶黄包
jianbing|煎饼|5|.9|S|2|煎饼果子 鸡蛋灌饼 灌饼 卷饼
youtiao|油条|5|.9|S|2|油饼
shaomai|烧卖|5|.95|S|1|烧麦
toast|吐司|5|1|T|2|切片面包 土司
bread|面包|5|.92|T|2|欧包 贝果 牛角包 可颂 法棍 餐包
zongzi|粽子|5|.95|S|2|肉粽 甜粽
sandwich|三明治|5|1|S|2|帕尼尼 吐司三明治
onigiri|饭团|5|1|S|2|寿司 手卷 紫菜包饭
pizza|披萨|5|1|S|1|比萨 匹萨
burger|汉堡|5|1|S|2|汉堡包 肉夹馍
cereal|麦片|5|1|T|2|燕麦片 燕麦 谷物脆
cat_staple|别的主食|5|1|S|2|剩饭 剩菜 粥 饼 便当 外卖 麻花
cake|小蛋糕|6|.95|T|2|蛋糕 慕斯 芝士蛋糕 瑞士卷 纸杯蛋糕 泡芙 甜品 提拉米苏 千层 蛋黄派 巧克力派
egg_tart|蛋挞|6|1|T|2|葡挞 挞
cookie|饼干|6|1|T|2|曲奇 苏打饼 威化 薄脆 奥利奥 夹心饼 蛋卷 麻花 沙琪玛 萨其马
choco|巧克力|6|1|T|2|巧克力棒 朱古力 士力架 费列罗 德芙
chips|薯片|6|1|T|2|乐事 品客 可比克 薯愿 洋芋片 薯条 虾条 虾片 妙脆角 脆脆条 玉米片 马铃薯片 土豆片 干脆面 点心面
guoba|锅巴|6|1|T|2|脆锅巴 小米锅巴 米饼 雪饼 仙贝
nuts|坚果|6|1|T|2|核桃 核桃仁 腰果 杏仁 巴旦木 开心果 夏威夷果 碧根果 松子 栗子 板栗 花生 每日坚果 果干 葡萄干 桂圆干 芒果干
seeds|瓜子|6|1|T|2|葵花籽 南瓜子 西瓜子
candy|糖果|6|.95|T|2|糖 软糖 硬糖 奶糖 棒棒糖 棉花糖 牛轧糖 口香糖
pudding|布丁|6|1|S|2|果冻 双皮奶 龟苓膏 焦糖布丁 奶冻
seaweed|海苔|6|1|T|2|紫菜 海苔脆
jerky|肉干|6|.95|T|2|牛肉干 猪肉脯 肉脯 牛肉粒 肉松 鱿鱼丝
latiao|辣条|6|1|T|2|面筋 魔芋爽 大面筋
donut|甜甜圈|6|1|T|2|多拿滋
mooncake|月饼|6|.95|T|2|凤梨酥 蛋黄酥 绿豆糕 桃酥
popcorn|爆米花|6|1|T|2|
cat_snack|别的零食|6|1|T|2|零食 膨化食品 果脯 蜜饯 话梅 凤爪 鸭脖 雪花酥 山楂片 地瓜干 红薯干
juice|果汁|7|1|D|3|汁 橙汁 苹果汁 椰汁 柠檬汁 果粒橙
soda|汽水|7|1.05|D|3|可乐 雪碧 气泡水 饮料 芬达 气泡绿茶
water|矿泉水|7|1|D|3|水 纯净水 天然水 饮用水 苏打水 农夫山泉 怡宝 百岁山 椰子水
coffee|咖啡|7|1|D|2|拿铁 美式 摩卡 卡布奇诺 冷萃 罐装咖啡 速溶咖啡
milktea|奶茶|7|1|D|2|珍珠奶茶 波霸奶茶 柠檬茶 杨枝甘露 奶绿
tea|茶饮料|7|1|D|3|茶 茶饮 绿茶 红茶 乌龙茶 冰红茶 凉茶 王老吉 加多宝 东方树叶
beer|啤酒|7|1.05|D|3|精酿 鸡尾酒
wine|红酒|7|1|D|2|酒 葡萄酒 白酒 米酒 黄酒 料酒 清酒
cat_drink|别的喝的|7|1|T|2|红牛 脉动 营养快线 饮品
dumplings|饺子|8|.95|F|1|水饺 馄饨 云吞 锅贴 煎饺 抄手
ice_cream|冰淇淋|8|1|F|2|冰激凌 甜筒
frozen|速冻食品|8|1|F|2|速冻 冷冻 冻品 手抓饼 鸡米花 冷冻食品
popsicle|雪糕|8|1|F|2|冰棍 冰棒 棒冰
tangyuan|汤圆|8|1|F|2|元宵 小圆子
cat_frozen|别的冷冻|8|1|F|2|冰块 冰
sauce|酱料|9|1|B|3|酱 番茄酱 沙拉酱 辣酱 豆瓣酱 蛋黄酱 芝麻酱 麻酱 红油
can|罐头|9|1|S|2|黄桃罐头 金枪鱼罐头 罐
soysauce|酱油|9|1|B|3|生抽 老抽 醋 香醋 陈醋 米醋 味极鲜 蚝油
oil|食用油|9|1|B|2|油 花生油 橄榄油 菜籽油 香油 芝麻油 玉米油
honey|蜂蜜|9|1|B|2|槐花蜜
jam|果酱|9|1|B|2|草莓酱 蓝莓酱 花生酱 巧克力酱
spice|调料粉|9|1|B|2|盐 白糖 白砂糖 红糖 冰糖 鸡精 味精 胡椒粉 五香粉 十三香 孜然粉 辣椒粉 辣椒面 花椒粉 咖喱粉
hotpot|火锅底料|9|1|T|2|底料 咖喱 咖喱块 自热火锅
pickles|泡菜|9|1|T|2|酸菜 咸菜 榨菜 腌菜 酱菜 下饭菜 橄榄菜 腐乳 豆豉 老干妈
cat_sauce|别的调料|9|1|T|2|调料 味噌 淀粉 酵母
medicine|药|10|1|T|2|药品 胶囊 药片 眼药水 益生菌 维生素 感冒药
mask|面膜|10|1|T|2|眼膜 精华 护肤品
petcan|猫罐头|10|1|T|3|狗罐头 宠物罐头 猫粮 狗粮 猫条
cat_other|别的东西|10|1|S|2|`.trim().split('\n');
export const FOOD = {}; const WORDS = [];
for (const r of RAW) {
  const [k, name, cat, s, z, max, more] = r.split('|'); FOOD[k] = { name, cat: +cat, s: +s, zone: Z[z], max: +max, words: [name, ...more.split(' ')].filter(Boolean) };
  for (const w of FOOD[k].words) WORDS.push([w, k]);
}
const HINT = [['冻', 'cat_frozen'], ['奶', 'cat_dairy'], ['乳', 'cat_dairy'], ['饮', 'cat_drink'], ['茶', 'cat_drink'], ['汁', 'cat_drink'], ['肉', 'cat_meat'], ['蛋', 'cat_meat'], ['鱼', 'cat_seafood'], ['虾', 'cat_seafood'], ['贝', 'cat_seafood'], ['果', 'cat_fruit'], ['莓', 'cat_fruit'], ['菜', 'cat_vegetable'], ['瓜', 'cat_vegetable'], ['菇', 'cat_vegetable'], ['笋', 'cat_vegetable'], ['豆', 'cat_vegetable'], ['面', 'cat_staple'], ['粉', 'cat_staple'], ['饭', 'cat_staple'], ['饼', 'cat_staple'], ['糕', 'cat_snack'], ['糖', 'cat_snack'], ['酱', 'cat_sauce'], ['料', 'cat_sauce']];
/* 名字 → 长相：越长的词越准；词落在最后更像是主语（草莓牛奶是牛奶，西瓜汁是果汁） */
export function rank(n, words = WORDS) {
  let b = null, bs = 0; for (const [w, k] of words) { const i = n.lastIndexOf(w); if (i < 0) continue; const s = w.length + (i + w.length === n.length ? 1.5 : 0) + i * .01; if (s > bs) { bs = s; b = k; } } return b && [b, bs];
}
export const guess = n => rank(n)?.[0] || HINT.find(([w]) => n.includes(w))?.[1] || null;
/* 摆法：按模型真实大小排，数量多时真的多摆几个 */
export function layout(k, count, b) {
  const F = FOOD[k], n = Math.min(count, F.max), w = (b.max.x - b.min.x) * F.s, d = (b.max.z - b.min.z) * F.s;
  if (k === 'carrot' && n === 3) return [[0, 0, -.075], [.01, 0, .07, .1], [0, .088, 0, .2]];
  if (k === 'carrot' && n === 2) return [[0, 0, -.07], [.01, 0, .07, .12]];
  if (n <= 1) return [[0, 0, 0]]; const long = w > d * 1.45 && d < .27, u = w * .5 + .004;
  if (n === 2) return long && w > .34 ? [[0, 0, -d * .5], [.02, 0, d * .5, .06]] : [[-u, 0, -.02], [u, 0, .02, -.18]];
  return F.zone[0][0] === 'b' ? [[-2 * u, 0, 0], [0, 0, 0, -.3], [2 * u, 0, 0, .15]] : [[-u, 0, -d * .22], [u, 0, -d * .18, 1.2], [.01, 0, d * .62, 2.6]];
}

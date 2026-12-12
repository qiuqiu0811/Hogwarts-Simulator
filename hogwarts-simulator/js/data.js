/* ═══════════════════════════════════════════════════════════════
   data.js — 世界数据：属性 / 地点 / 人物图鉴 / 世界书 / 七部曲史册
   说明：全部为事实性、概括性的世界观参考条目，供 AI 在运行时
   生成【原创】互动故事；不含任何原著文本。
   ═══════════════════════════════════════════════════════════════ */

const GAME_DATA = {

  /* ───────── 属性系统（核心七维，创建时可掷骰） ───────── */
  ATTRS: [
    { key: "look",     name: "容貌",  icon: "🌸", desc: "外貌气质，影响他人第一印象与初始好感" },
    { key: "body",     name: "体质",  icon: "🫀", desc: "身体底子，影响耐力、恢复与抗性" },
    { key: "wit",      name: "智力",  icon: "🧠", desc: "学习与思辨能力，影响课程表现与解谜" },
    { key: "charm",    name: "魅力",  icon: "✨", desc: "社交吸引力与感染力，影响交往意愿" },
    { key: "stamina",  name: "体能",  icon: "🏃", desc: "运动神经与体力储备，影响魁地奇与劳动" },
    { key: "morality", name: "道德",  icon: "🕊️", desc: "善恶倾向。高值光明磊落，低值不择手段" },
    { key: "dark",     name: "罪恶",  icon: "🌑", desc: "内心被黑暗侵蚀的程度。执念、仇恨与黑魔法会推高此值" }
  ],
  /* 附加数值：加隆（0-500）/ 黑魔法（初始固定0）/ 精力（0-5） */
  EXTRA_STATS: [
    { key: "galleons",  name: "加隆",   icon: "🪙", min: 0, max: 500, def: 50, fixed: false },
    { key: "darkMagic", name: "黑魔法", icon: "🕳️", min: 0, max: 100, def: 0, fixed: true },
    { key: "energy",    name: "精力",   icon: "⚡", min: 0, max: 5, def: 5, fixed: true }
  ],
  /* NPC 图鉴显示的四维 + 双关系值 */
  NPC_ATTRS: [
    { key: "charm",    name: "魅力", icon: "✨" },
    { key: "wit",      name: "智力", icon: "🧠" },
    { key: "morality", name: "道德", icon: "🕊️" },
    { key: "dark",     name: "罪恶", icon: "🌑" }
  ],
  /* ───────── 课程（初始 0，随剧情成长；飞行固定） ───────── */
  COURSES: [
    { key: "charms",    name: "魔咒",     icon: "🪄" },
    { key: "transfig",  name: "变形术",   icon: "🐇" },
    { key: "potions",   name: "魔药",     icon: "⚗️" },
    { key: "herbology", name: "草药",     icon: "🌿" },
    { key: "astronomy", name: "天文",     icon: "🔭" },
    { key: "history",   name: "魔法史",   icon: "📜" },
    { key: "dada",      name: "黑魔法防御", icon: "🛡️" },
    { key: "care",      name: "保护神奇生物", icon: "🐲" },
    { key: "flying",    name: "飞行",     icon: "🧹", fixed: true }
  ],
  /* ───────── 手机应用 ───────── */
  PHONE_APPS: [
    { key: "chat",    name: "魔法通讯", icon: "💬", color: "#5B8DEF" },
    { key: "forum",   name: "魔法论坛", icon: "💗", color: "#E07A9A" },
    { key: "diary",   name: "查看日记", icon: "📖", color: "#8B6BB8" },
    { key: "shop",    name: "魔法商店", icon: "🛒", color: "#4E9A6B" },
    { key: "store",   name: "应用商店", icon: "🏪", color: "#C98B3A" },
    { key: "parallel",name: "平行世界小剧场", icon: "🎬", color: "#3AA9A0" },
    { key: "match",   name: "姻缘一线牵", icon: "💘", color: "#D95970" }
  ],
  PHONE_DOCK: [
    { key: "bag",    name: "你的背包", icon: "🎒" },
    { key: "memory", name: "你的回忆", icon: "📷" },
    { key: "jobs",   name: "找点活干", icon: "💼" },
    { key: "settings", name: "设置",   icon: "⚙️" }
  ],
  /* ───────── 魔法商店（淘货） ───────── */
  SHOP_ITEMS: [
    { id: "stamina_potion", name: "体力药水", icon: "🧪", price: 8,  desc: "恢复 1 点精力，学习的救命稻草", effect: "energy" },
    { id: "choc_frog",      name: "巧克力蛙", icon: "🐸", price: 3,  desc: "附赠一张巫师卡片，集齐可换…什么都不会换", effect: "bag" },
    { id: "butterbeer",     name: "黄油啤酒", icon: "🍺", price: 4,  desc: "三把扫帚同款配方，暖到心里", effect: "bag" },
    { id: "quill",          name: "速记羽毛笔", icon: "🪶", price: 6, desc: "自动记录课堂笔记（成绩悄悄变好）", effect: "bag" },
    { id: "sneakoscope",    name: "窥镜",     icon: "🔺", price: 12, desc: "有不怀好意的人靠近时会旋转发亮", effect: "bag" }
  ],
  /* ───────── 应用商店 ───────── */
  STORE_APPS: [
    { key: "owl",     name: "猫头鹰邮差", icon: "🦉", cat: "社交", price: 0,  likes: 2048, desc: "给任何人寄信，附赠一根羽毛" },
    { key: "divine",  name: "每日占卜",   icon: "🔮", cat: "生活", price: 0,  likes: 1873, desc: "茶渣占卜每日运势，仅供参考" },
    { key: "wandcare",name: "魔杖保养指南", icon: "🪄", cat: "工具", price: 2, likes: 966,  desc: "上光蜡使用教程与杖芯健康自测" },
    { key: "hoghist", name: "霍格沃茨校史", icon: "🏰", cat: "阅读", price: 0,  likes: 741,  desc: "宾斯教授审定（他本人并不知道）" },
    { key: "chess",   name: "巫师棋在线", icon: "♟️", cat: "游戏", price: 3,  likes: 1520, desc: "与城堡幽灵对弈，胜率约 3%" },
    { key: "snack",   name: "怪味豆转盘", icon: "🍬", cat: "游戏", price: 0,  likes: 3007, desc: "转到的味道由命运决定，慎点" }
  ],
  /* ───────── 平行世界小剧场 ───────── */
  PARALLEL_WORLDS: [
    { key: "no_hog",    name: "如果当年没去霍格沃茨", icon: "🚪" },
    { key: "gender",    name: "性别转换的世界",       icon: "🔄" },
    { key: "muggle",    name: "大家都是麻瓜",         icon: "🏙️" },
    { key: "medieval",  name: "中世纪魔法学院",       icon: "⚔️" },
    { key: "modern",    name: "现代都市高中",         icon: "🏫" },
    { key: "swap",      name: "全员交换学院",         icon: "🔀" },
    { key: "darkwin",   name: "黑魔王胜利的时间线",   icon: "🌑" },
    { key: "retire",    name: "大家的退休生活",       icon: "🍵" }
  ],
  /* ───────── 姻缘约会地点 ───────── */
  DATE_SPOTS: ["三把扫帚", "蜂蜜公爵", "黑湖畔", "天文塔顶", "图书馆禁书区（刺激）", "霍格莫德猪头酒吧", "有求必应屋"],
  /* ───────── 找点活干·岗位模板（AI 刷新失败时兜底） ───────── */
  JOB_TEMPLATES: [
    { name: "帮平斯夫人整理书架", place: "library", pay: 3, energy: 1 },
    { name: "给温室的曼德拉草换盆", place: "greenhouse", pay: 4, energy: 2 },
    { name: "海格的神奇生物喂食助理", place: "forbidden_forest", pay: 5, energy: 2 },
    { name: "丽痕书店周末店员", place: "diagon", pay: 4, energy: 1 },
    { name: "给画像们读报解闷", place: "corridor", pay: 2, energy: 1 },
    { name: "猫头鹰棚舍清扫", place: "corridor", pay: 3, energy: 2 }
  ],
  /* ───────── 关系基调（关系图连线颜色） ───────── */
  REL_TONES: [
    { key: "kin",    name: "亲属", color: "#E08C3A" },
    { key: "romance",name: "情感", color: "#E07A9A" },
    { key: "close",  name: "亲近", color: "#6FA86B" },
    { key: "know",   name: "相识", color: "#6B8CC9" },
    { key: "tangle", name: "纠葛", color: "#9A6BC9" },
    { key: "rival",  name: "敌对", color: "#C95B4E" }
  ],

  /* ───────── 学院 ───────── */
  HOUSES: [
    { key: "gryffindor",    name: "格兰芬多", emoji: "🦁", trait: "勇气、胆识与骑士精神", colors: "猩红与金色", founder: "戈德里克·格兰芬多" },
    { key: "slytherin",     name: "斯莱特林", emoji: "🐍", trait: "野心、精明与血统传承", colors: "翠绿与银色", founder: "萨拉查·斯莱特林" },
    { key: "ravenclaw",     name: "拉文克劳", emoji: "🦅", trait: "智慧、学识与敏锐心智", colors: "蓝与铜色", founder: "罗伊纳·拉文克劳" },
    { key: "hufflepuff",    name: "赫奇帕奇", emoji: "🦡", trait: "忠诚、勤奋与公正包容", colors: "黄与黑色", founder: "赫尔加·赫奇帕奇" }
  ],

  /* ───────── 地点（底图） ───────── */
  LOCATIONS: [
    { key: "kings_cross",  name: "国王十字车站·9¾站台", emoji: "🚂", desc: "每年9月1日，霍格沃茨特快列车从这里出发驶向学校" },
    { key: "great_hall",   name: "大礼堂", emoji: "🕯️", desc: "四院长桌与漂浮蜡烛，天花板映着真实的天空" },
    { key: "library",      name: "图书馆", emoji: "📚", desc: "数万册藏书，平斯夫人守护着秩序" },
    { key: "restricted",   name: "禁书区", emoji: "🔒", desc: "存放危险魔法书籍的区域，未经许可不得进入" },
    { key: "common_room",  name: "公共休息室", emoji: "🛋️", desc: "各学院学生的起居空间，需要口令进入" },
    { key: "dungeon",      name: "魔药教室", emoji: "⚗️", desc: "地窖中阴冷的教室，飘着原料与坩埚的气味" },
    { key: "greenhouse",   name: "温室", emoji: "🌿", desc: "草药课教室，培育着从无害到危险的各类魔法植物" },
    { key: "quidditch",    name: "魁地奇球场", emoji: "🧹", desc: "环绕着看台的椭圆球场，金色飞贼在此穿梭" },
    { key: "astronomy",    name: "天文塔", emoji: "🔭", desc: "霍格沃茨最高的塔楼，天文课与观星之所" },
    { key: "black_lake",   name: "黑湖", emoji: "🌊", desc: "学校旁的深湖，湖底住着巨乌贼与人鱼部落" },
    { key: "forbidden_forest", name: "禁林", emoji: "🌲", desc: "学校边界外的黑暗森林，充满神奇与危险生物" },
    { key: "room_req",     name: "有求必应屋", emoji: "🚪", desc: "只有在有人真正需要时才会出现的房间" },
    { key: "hogsmeade",    name: "霍格莫德村", emoji: "🏡", desc: "全英唯一纯巫师村落，三把扫帚与蜂蜜公爵所在" },
    { key: "diagon",       name: "对角巷", emoji: "🛍️", desc: "翻倒巷之外的巫师商业街，奥利凡德魔杖店在此" },
    { key: "headmaster",   name: "校长办公室", emoji: "🦅", desc: "石兽守卫的塔楼办公室，历任校长肖像沉睡于此" },
    { key: "hospital",     name: "医院翼", emoji: "🏥", desc: "庞弗雷夫人照看伤病学生的病栋" },
    { key: "corridor",     name: "城堡走廊", emoji: "🖼️", desc: "会动的楼梯与画像，城堡的交通血脉" }
  ],

  /* ───────── 人物图鉴（子世代背景人物） ─────────
     关系初始值: opinion 对主角的初始看法(-100~100)
     属性沿用四维。登场=已在剧情中出现过。
     人物均为背景参考条目（名字/身份/关系等事实），具体言行由 AI 生成。 */
  CHARACTERS: [
    {
      id: "npc_albus", name: "阿不思·西弗勒斯·波特", emoji: "🖤",
      house: "斯莱特林", year: 1, blood: "纯血（混血巫师家庭）",
      attrs: { charm: 55, morality: 60, magic: 52, dark: 20 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["library", "corridor", "quidditch"],
      desc: "哈利·波特的次子，继承了母亲赫敏的聪慧与父亲的敏感，因担心自己被分进斯莱特林而忧心忡忡。瘦小、安静，戴着一副旧眼镜。"
    },
    {
      id: "npc_scorpius", name: "斯科皮·马尔福", emoji: "🌀",
      house: "斯莱特林", year: 1, blood: "纯血",
      attrs: { charm: 60, morality: 58, magic: 58, dark: 15 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["library", "common_room", "greenhouse"],
      desc: "德拉科·马尔福之子，金发、苍白、个子高挑。性格出人意料地温和书卷气，因家族谣言而孤独，渴望真正的朋友。"
    },
    {
      id: "npc_rose", name: "罗丝·韦斯莱", emoji: "🌹",
      house: "格兰芬多", year: 1, blood: "混血",
      attrs: { charm: 62, morality: 65, magic: 68, dark: 8 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["library", "greenhouse", "corridor"],
      desc: "罗恩与赫敏的长女，好胜心强、成绩拔尖，入学前就把课本背了个遍。红发韦斯莱家的招牌发色。"
    },
    {
      id: "npc_james", name: "詹姆·西弗勒斯·波特", emoji: "⚡",
      house: "格兰芬多", year: 3, blood: "纯血（混血巫师家庭）",
      attrs: { charm: 70, morality: 58, magic: 60, dark: 10 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["quidditch", "corridor", "great_hall"],
      desc: "哈利的长子，调皮捣蛋、酷爱恶作剧，格兰芬多魁地奇球队追球手，活脱脱一个年轻时的詹姆·波特爷爷。"
    },
    {
      id: "npc_lily", name: "莉莉·卢娜·波特", emoji: "🌷",
      house: "格兰芬多", year: 0, blood: "纯血（混血巫师家庭）",
      attrs: { charm: 66, morality: 62, magic: 55, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross", "corridor"],
      desc: "波特家的小女儿，两年后才入学，红发亮眼、伶俐可爱。"
    },
    {
      id: "npc_hugo", name: "雨果·韦斯莱", emoji: "🍁",
      house: "拉文克劳", year: 0, blood: "混血",
      attrs: { charm: 55, morality: 60, magic: 54, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross"],
      desc: "罗恩与赫敏的次子，与莉莉同届，年纪尚小。"
    },
    {
      id: "npc_teddy", name: "特迪·卢平", emoji: "🐺",
      house: "赫奇帕奇", year: 7, blood: "混血（狼人血统）",
      attrs: { charm: 72, morality: 75, magic: 70, dark: 8 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["great_hall", "quidditch", "hogsmeade"],
      desc: "莱姆斯·卢平与唐克斯之子，天生的易容马格斯（头发颜色随心境变化），级长，人缘极好。"
    },
    {
      id: "npc_mcgonagall", name: "米勒娃·麦格", emoji: "🦉",
      house: "格兰芬多（院长）", year: 0, blood: "半巫师",
      attrs: { charm: 60, morality: 85, magic: 95, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["headmaster", "great_hall", "corridor"],
      desc: "霍格沃茨现任校长，格兰芬多院长，变形术大师。严厉、公正， stern 外表下藏着深深的关爱。"
    },
    {
      id: "npc_longbottom", name: "纳威·隆巴顿", emoji: "🌱",
      house: "格兰芬多（院长）", year: 0, blood: "纯血",
      attrs: { charm: 58, morality: 82, magic: 72, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["greenhouse", "great_hall"],
      desc: "草药学教授兼格兰芬多院长，战争英雄。温和憨厚，对草药与学生的热爱一样多。"
    },
    {
      id: "npc_hagrid", name: "鲁伯·海格", emoji: "🐲",
      house: "—", year: 0, blood: "半巨人",
      attrs: { charm: 65, morality: 80, magic: 55, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["forbidden_forest", "black_lake", "hogsmeade"],
      desc: "保护神奇生物课教授、钥匙与场地看守。热爱一切危险生物，热心肠，说话嗓门大。"
    },
    {
      id: "npc_filius", name: "菲利乌斯·弗立维", emoji: "🪄",
      house: "拉文克劳（院长）", year: 0, blood: "混血（妖精血统）",
      attrs: { charm: 58, morality: 75, magic: 90, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["corridor", "library"],
      desc: "魔咒课教授、拉文克劳院长，身材矮小的决斗大师，讲课时要站在一摞书上。"
    },
    {
      id: "npc_pomfrey", name: "波比·庞弗雷", emoji: "🩹",
      house: "—", year: 0, blood: "—",
      attrs: { charm: 52, morality: 78, magic: 70, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["hospital"],
      desc: "医院翼的护士长，医术精湛、嘴硬心软，永远嫌学生乱来。"
    },
    {
      id: "npc_pince", name: "伊尔玛·平斯", emoji: "📖",
      house: "—", year: 0, blood: "—",
      attrs: { charm: 30, morality: 60, magic: 60, dark: 10 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["library", "restricted"],
      desc: "图书馆管理员，以鹰隼般的目光搜捕任何胆敢折页、吃糖、弄脏书页的学生。"
    },
    {
      id: "npc_harry", name: "哈利·波特", emoji: "👓",
      house: "格兰芬多", year: 0, blood: "混血",
      attrs: { charm: 75, morality: 80, magic: 88, dark: 15 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross", "headmaster"],
      desc: "魔法部部长（或傲罗办公室主任，视年份），大难不死的男孩。圆框眼镜、额前闪电疤痕，两个儿子一个女儿的父亲。"
    },
    {
      id: "npc_hermione", name: "赫敏·格兰杰", emoji: "📜",
      house: "格兰芬多", year: 0, blood: "麻瓜出身",
      attrs: { charm: 60, morality: 80, magic: 90, dark: 5 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross"],
      desc: "魔法部法律执行司司长，曾经的“万事通”。蓬松棕发，言辞犀利，为家养小精灵权益奔走多年。"
    },
    {
      id: "npc_ron", name: "罗恩·韦斯莱", emoji: "Chess",
      house: "格兰芬多", year: 0, blood: "纯血",
      attrs: { charm: 62, morality: 70, magic: 68, dark: 8 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross"],
      desc: "韦斯莱魔法把戏坊合伙人，忠诚的朋友与父亲。怕蜘蛛，爱魁地奇。"
    },
    {
      id: "npc_draco", name: "德拉科·马尔福", emoji: "🩶",
      house: "斯莱特林", year: 0, blood: "纯血",
      attrs: { charm: 65, morality: 50, magic: 72, dark: 35 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross"],
      desc: "马尔福家主，战后收敛锋芒的白金发贵族，对独子斯科皮寄予厚望。"
    },
    {
      id: "npc_ginny", name: "金妮·波特", emoji: "🧹",
      house: "格兰芬多", year: 0, blood: "纯血",
      attrs: { charm: 72, morality: 72, magic: 75, dark: 8 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["kings_cross"],
      desc: "《预言家日报》魁地奇记者，前霍利黑德哈比队球员，风风火火的母亲。"
    },
    {
      id: "npc_ollivander", name: "奥利凡德先生", emoji: "🪵",
      house: "—", year: 0, blood: "—",
      attrs: { charm: 50, morality: 65, magic: 80, dark: 10 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["diagon"],
      desc: "对角巷魔杖匠人，家族制杖自公元前382年。“是魔杖选择巫师”。"
    },
    {
      id: "npc_ghost_nearly", name: "差点没头的尼克", emoji: "👻",
      house: "格兰芬多（驻院幽灵）", year: 0, blood: "—",
      attrs: { charm: 55, morality: 60, magic: 40, dark: 20 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["corridor", "great_hall", "common_room"],
      desc: "格兰芬多驻院幽灵，被斧头砍了四十四下的贵族幽灵，热衷结识新生。"
    },
    {
      id: "npc_peeves", name: "皮皮鬼", emoji: "🎈",
      house: "—", year: 0, blood: "—",
      attrs: { charm: 40, morality: 30, magic: 50, dark: 40 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["corridor", "great_hall"],
      desc: "城堡里的恶作剧吵闹鬼，唯恐天下不乱，只服血人巴罗与弗雷德&乔治。"
    },
    {
      id: "npc_sorting", name: "分院帽", emoji: "🎩",
      house: "—", year: 0, blood: "—",
      attrs: { charm: 60, morality: 60, magic: 85, dark: 10 },
      opinion: 0, relation: "关系未明", appeared: false,
      frequent: ["great_hall"],
      desc: "戈德里克·格兰芬多的旧帽子，四创始人智慧的结晶。会唱歌、会读心、会和你讨价还价——它考虑你的选择。"
    }
  ],

  /* ───────── 世界书（关键词触发的设定词条，防OOC） ───────── */
  WORLD_BOOK: [
    {
      key: "wb_hogwarts", name: "霍格沃茨", keywords: ["霍格沃茨", "城堡", "学校"],
      content: "霍格沃茨魔法学校：英国巫师寄宿学校，成立于约公元990年。每年9月1日开学，乘霍格沃茨特快从国王十字车站9¾站台出发，再乘小船/马车抵校。一年级新生由麦格教授带领进行分院仪式。城堡内楼梯会移动、画像会走动。禁林与黑湖为边界。麻瓜电子设备在校园内失灵。"
    },
    {
      key: "wb_sorting", name: "分院仪式", keywords: ["分院", "分院帽", "学院"],
      content: "分院仪式在开学宴上举行：戴上分院帽，它读取你的心智并宣布学院（格兰芬多-勇气/斯莱特林-野心/拉文克劳-智慧/赫奇帕奇-忠诚）。分院帽会考虑学生自己的意愿（如哈利主动要求不去斯莱特林）。分院帽每学年开学会唱一首新歌。"
    },
    {
      key: "wb_classes", name: "课程", keywords: ["课程", "上课", "课", "魔药", "变形术", "魔咒", "草药", "黑魔法防御", "天文", "魔法史"],
      content: "核心课程：变形术（麦格）、魔咒（弗立维）、魔药（地窖授课）、草药（隆巴顿，温室）、黑魔法防御术、天文（塔楼夜课）、魔法史（宾斯教授的幽灵授课，极其枯燥）、保护神奇生物（海格）。三年级起可选：古代如尼文、算术占卜、保护神奇生物、麻瓜研究、占卜。一年级课程表由学院统一安排，两学院合上。"
    },
    {
      key: "wb_quidditch", name: "魁地奇", keywords: ["魁地奇", "飞艇", "扫帚", "追球手", "找球手", "击球手", "守门员"],
      content: "巫师界最流行的运动，每队7人：3追球手（攻门得分，鬼飞球过环得10分）、2击球手（游走球）、1守门员、1找球手（抓住金色飞贼得150分并结束比赛）。新生通常不能入队（一年级禁止自带扫帚，但特例存在）。学院杯魁地奇赛季贯穿全年。"
    },
    {
      key: "wb_house_cup", name: "学院杯", keywords: ["学院杯", "积分", "加回", "扣回"],
      content: "学院杯：全年各学院通过积分竞争（课堂表现加分、违纪扣分），学年末院长宣布获胜学院，大礼堂悬挂该院色横幅。 \"十分回格兰芬多\" 是经典桥段。"
    },
    {
      key: "wb_magic_basics", name: "魔法常识", keywords: ["咒语", "魔杖", "施法", "悬浮", "荧光"],
      content: "一年级基础咒语：荧光闪烁（杖尖发光）、羽加迪姆勒维奥萨（悬浮咒，注意挥杖动作“挥和抖”）、阿拉霍洞开（开锁）。幼巫师在获得魔杖前可能有无意识魔法爆发。未成年巫师在住所外施法违法（合理约束令）。魔杖芯常见：独角兽毛、凤凰羽毛、龙心弦。对角巷奥利凡德制杖。"
    },
    {
      key: "wb_hogsmeade", name: "霍格莫德", keywords: ["霍格莫德", "三把扫帚", "蜂蜜公爵", "猪头酒吧", "佐科"],
      content: "全英唯一纯巫师村落，三年级以上有家长签字方可周末造访。地标：三把扫帚（黄油啤酒）、蜂蜜公爵糖果店、佐科笑话店、猪头酒吧、尖叫棚屋（村口的\"闹鬼\"空屋，实为通往霍格沃茨的秘密通道终点）。"
    },
    {
      key: "wb_diagon", name: "对角巷", keywords: ["对角巷", "翻倒巷", "古灵阁", "丽痕书店"],
      content: "伦敦的巫师商业街，入口在破釜酒吧后墙（按特定砖块）。地标：古灵阁巫师银行（妖精经营，地下金库，最深处的龙守卫）、奥利凡德魔杖店、丽痕书店、摩金夫人长袍店、光轮2000等飞天扫帚商店。阴影里的翻倒巷出售黑魔法物品。"
    },
    {
      key: "wb_ministry", name: "魔法部", keywords: ["魔法部", "部长", "傲罗", "禁止滥用麻瓜物品司"],
      content: "英国魔法政府，位于伦敦地下，通过红色电话亭或抽水马桶进入。部门包括魔法法律执行司（傲罗办公室）、神奇动物管理控制司、魔法体育运动司等。子世代时期部长为金斯莱·沙克尔（后为哈利·波特）。傲罗是抓捕黑巫师的精锐执法人员。"
    },
    {
      key: "wb_daily", name: "《预言家日报》", keywords: ["预言家日报", "报纸", "记者"],
      content: "巫师界主流报纸，总部在对角巷。丽塔·斯基特曾是臭名昭著的特约记者（滥用甲虫阿尼马格斯身份窃听）。子世代时期主编换人，内容依然真假参半。"
    },
    {
      key: "wb_creatures", name: "神奇生物", keywords: ["神奇生物", "妖精", "家养小精灵", "马人", "人鱼", "鹰头马身有翼兽", "夜骐", "巨乌贼"],
      content: "黑湖有人鱼部落与巨乌贼；禁林有马人群落、巨型蜘蛛（阿拉戈克后代）与狼群出没传闻；夜骐只有见过死亡的人才能看见；家养小精灵在城堡厨房工作（战后待遇改善，可领工资）；鹰头马身有翼兽对鞠躬礼节敏感。"
    },
    {
      key: "wb_food", name: "巫师饮食", keywords: ["黄油啤酒", "南瓜汁", "比比多味豆", "巧克力蛙", "怪味豆"],
      content: "大礼堂食物由厨房家养小精灵烹制：烤鸡、牛排腰子派、约克郡布丁、糖浆水果馅饼。饮品：南瓜汁、黄油啤酒（微醺感的暖饮）。零食：比比多味豆（有耳屎味风险）、巧克力蛙（附巫师卡片）、伯蒂全口味豆。"
    },
    {
      key: "wb_history", name: "魔法近代史", keywords: ["伏地魔", "神秘人", "黑魔王", "大战", "食死徒", "凤凰社", "第一次巫师战争", "第二次巫师战争"],
      content: "【近代史·事实梗概】1970年代起黑巫师伏地魔（汤姆·里德尔）掀起第一次巫师战争，1981年万圣节他杀害莉莉与詹姆·波特后，杀戮咒被婴儿哈利·波特反弹，肉身湮灭。1991-1992年伏地魔依附奇洛教授试图盗取魔法石，被哈利阻止。1992-1993年密室被重新开启，蛇怪石化多名学生，哈利在密室中摧毁少年伏地魔的日记本魂器并救出金妮·韦斯莱。1993-1994年小天狼星·布莱克越狱，实为蒙冤，摄魂怪守卫学校。1994-1995年三强争霸赛在霍格沃茨举办，小巴蒂·克劳奇操纵奖杯为门钥匙，伏地魔借敌之血复活，塞德里克·迪戈里遇害。1995-1996年魔法部否认伏地魔归来，邓布利多军成立，神秘事务司之战。1996-1997年邓布利多在天文塔之役牺牲。1997-1998年三人组流亡寻找魂器，1998年5月2日霍格沃茨大战，伏地魔的七个魂器被逐一销毁，内维尔斩杀纳吉尼，哈利最终在禁林赴死后反弹杀戮咒，伏地魔彻底败亡。战后金斯莱·沙克尔出任部长，重建魔法界。第二次巫师战争结束于1998年5月2日。"
    },
    {
      key: "wb_horcrux", name: "魂器传说", keywords: ["魂器", "日记本", "冠冕", "挂坠盒", "金杯", "戒指", "纳吉尼"],
      content: "【禁忌知识】魂器：分割灵魂藏于器物的黑魔法，伏地魔曾造七个（日记本、戒指、挂坠盒、金杯、冠冕、纳吉尼、哈利本人——未知魂器）。汤姆·里德尔的日记本是第一个被销毁的魂器（1993年，哈利用蛇牙）。子世代时期魂器已全部销毁，但黑暗巫师的遗物仍可能潜藏隐患。"
    },
    {
      key: "wb_diary", name: "汤姆·里德尔的日记", keywords: ["日记", "汤姆·里德尔", "禁书区"],
      content: "一本黑色封皮的旧日记本，五十年前属于汤姆·里德尔。玩家第一次进入禁书区时会固定捡到它——它会对书写者回应墨字。此事是本模拟器的隐藏剧情触发点。"
    },
    {
      key: "wb_era", name: "子世代纪年", keywords: ["子世代", "年代", "年份", "纪年"],
      content: "故事始于第二次巫师战争结束约19年后：第1年即玩家入学年，对应麻瓜纪年约2017年。阿不思·波特与斯科皮·马尔福同年入学（也是一年级）。哈利在魔法部工作，金妮报道魁地奇，赫敏在魔法部任职，罗恩经营笑话坊。麦格任校长。纳威任草药教授。战争阴霾已散，但旧时代的残余与新的暗流仍在——黑魔法遗物、纯血论余党、以及成长中的少年们各自的烦恼。"
    },
    {
      key: "wb_ghosts", name: "城堡幽灵", keywords: ["幽灵", "血人巴罗", "差点没头的尼克", "胖修士", "灰夫人", "桃金娘"],
      content: "各学院驻院幽灵：格兰芬多-差点没头的尼克（尼古拉斯·德·敏西-波平顿爵士，1492年被斩首未遂）、斯莱特林-血人巴罗（浑身银色血污，幽灵中最可怕）、拉文克劳-灰夫人（海莲娜·拉文克劳）、赫奇帕奇-胖修士。另有哭泣的桃金娘住在二楼女生盥洗室。"
    },
    {
      key: "wb_traditions", name: "校园传统", keywords: ["万圣节", "圣诞节", "复活节", "舞会", "圣诞假期", "期末考试"],
      content: "学年节奏：9月1日开学宴与分院→10月魁地奇赛季开始→万圣节宴会→12月圣诞舞会（逢三强争霸赛等特殊年份）与圣诞假期（可留校）→复活节→6月期末考试→学年宴与学院杯颁发→乘霍格沃茨特快返程。一年级期末考试包括魔咒实操与变形术笔试。"
    }
  ],

  /* ───────── 预设 API 方案（自接） ───────── */
  API_PRESETS: [
    { name: "智谱 AI（GLM）", baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4.5-air", note: "默认方案，与原剧本默认引擎同源；新用户有免费额度" },
    { name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", note: "性价比高，中文叙事优秀" },
    { name: "月之暗面 Kimi", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k", note: "长上下文" },
    { name: "硅基流动", baseUrl: "https://api.siliconflow.cn/v1", model: "Qwen/Qwen2.5-7B-Instruct", note: "有免费开源模型" },
    { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", note: "官方接口" },
    { name: "本地 Ollama", baseUrl: "http://localhost:11434/v1", model: "qwen2.5:7b", note: "完全免费，本机运行" }
  ],

  /* ───────── 阅读速度档位（字/秒） ───────── */
  READ_SPEEDS: { slow: 10, mid: 20, fast: 30 },

  /* ───────── 存档槽 ───────── */
  SAVE_SLOTS: 6
};

/* ═══════════ 初始剧情引导（玩家创建角色 → 开学） ═══════════ */
GAME_DATA.OPENING = {
  intro: "九月一日，国王十字车站。伦敦的晨雾还没散，你推着行李车穿过第9和第10站台之间的砖墙——9¾站台在麻瓜眼中并不存在。猩红色的霍格沃茨特快列车喷着白汽停靠在旁，猫头鹰的啼叫与行李箱的滚轮声混作一团。属于你的巫师生涯，从这一刻正式开始。",
  charCreate: {
    title: "创建你的巫师",
    desc: "在踏入列车之前，先确定你是谁。",
    fields: ["name", "gender", "blood", "look"]
  }
};

/* ═══════════ 帮助文档 ═══════════ */
GAME_DATA.HELP = {
  mainline: "【主线】剧情页是核心。AI 根据你的属性、关系与抉择推进故事；每个时间周期会生成可进入的主线事件，点击选项或自由输入行动来回应。旗帜按钮可手动完结当前事件。",
  sideline: "【支线】部分对话与探索会触发支线事件。默认开启「仅手动完结事件」时，支线不会因选项未覆盖而自动完结，可用底栏旗帜直接完结或选“下一幕收尾”。",
  phone: "【手机】与已登场的 NPC 保持消息往来：闲聊、约见、增进关系。关系值影响剧情走向与结局评价。",
  world: "【世界】查看人物图鉴（登场状态、所在地、关系、属性）。玩家可新建 NPC 注入世界，NPC 会按常去地点权重在时间推进时移动。",
  engine: "【剧情引擎】设置→AI与额度 中配置自接 API（OpenAI 兼容格式）。默认方案为智谱 GLM。温度影响叙事随机性；世界书词条按关键词自动注入以防 OOC。",
  reading: "【阅读速度】慢/中/快对应 10/20/30 字每秒，控制流式文本显示速度与语音朗读语速。"
};

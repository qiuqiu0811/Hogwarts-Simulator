/* ═══════════════════════════════════════════════════
   engine.js — AI 客户端 · 游戏状态 · 剧情引擎 · 存档
   ═══════════════════════════════════════════════════ */

/* ───────── 工具 ───────── */
const Utils = {
  uid() { return "id_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  now() { return Date.now(); },
  esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  monthName(m) { return `${m}月`; }
};

/* ═══════════════════════════════════════════════════
   游戏状态（全部可序列化，存 localStorage）
   ═══════════════════════════════════════════════════ */
const DEFAULT_STATE = {
  version: 2,
  started: false,
  player: {
    name: "伊登·维斯特", gender: "保密", blood: "麻瓜出身",
    look: "（未设定）", personality: "", house: "", wand: "",
    attrs: { look: 50, body: 50, wit: 50, charm: 50, stamina: 50, morality: 50, dark: 50 },
    galleons: 50, darkMagic: 0, energy: 5, maxEnergy: 5,
    courses: {}, bag: [],
    nickname: "", signature: "", avatar: "🧙",
    year: 1
  },
  time: { year: 1, month: 9, tick: 0 },          // 游戏内日历：年 · 月
  location: "kings_cross",                        // 玩家当前地点
  chars: [],                                      // 运行时人物（含 created 标记的自建 NPC）
  feed: [],                                      // 剧情流（叙事/对白/事件卡）
  options: [],                                    // 当前待选行动
  currentEvent: null,                             // 当前进行中的事件 {title, intro, type}
  phone: {},                                      // npcId -> {msgs:[{role,text,time}], unread}
  groups: [],                                     // 群聊 [{id,name,desc,members,msgs}]
  memories: [],                                   // 记忆卡 [{id, npc, text, time}]
  chronicle: [],                                  // 编年史（纯纪事）：[{time, text}]
  worldbookCustom: [],                            // 玩家自定义世界书
  moments: [],                                    // 朋友圈 [{id,text,time,author,likes,comments:[]}]
  forumPosts: [],                                 // 论坛帖 [{id,title,body,author,time,likes,collection}]
  diaries: [],                                    // 日记 [{id,title,body,pov,time}]
  photos: [],                                     // 留影 [{id,caption,time}]
  jobLog: [],                                     // 工作日志 [{text,time}]
  jobs: [],                                       // 当前岗位列表
  relations: [],                                  // 自定义关系 [{a,b,label,tags,tone,note}]
  installedApps: [],                              // 应用商店已安装
  skits: [],                                      // 平行世界小剧场记录
  plotArc: 0,                                     // 主线章节进度
  flagEvents: {},                                 // 已触发的隐藏事件标记
  stats: { turns: 0, eventsDone: 0, phoneMsgs: 0 },
  createdAt: 0
};

const DEFAULT_SETTINGS = {
  // AI 与额度
  aiLine: "self",                     // self = 自接 API（复刻版唯一可用线路）
  apiBaseUrl: "https://open.bigmodel.cn/api/paas/v4",
  apiKey: "",
  apiModel: "glm-4.5-air",
  temperature: 0.8,                   // 0.2 稳定 / 0.8 默认 / 1.2 创意
  // 玩法
  playMode: "game",                   // game 游戏 / novel 小说 / otome 乙游
  otomeRhythm: "cycle",               // free 自由连续 / cycle 周期事件
  timeScale: "month",                 // day / week / tenday / month
  pov: "second",                      // first / second / third
  styleText: "",
  bannedWords: [],
  pace: "mid",                        // fast / mid / slow
  wordMin: 200, wordMax: 600,
  manualFinish: false,
  fixedHud: true,
  eventsPerCycle: 3,
  streaming: true,
  readSpeed: "mid",
  showOptions: true,
  showMap: true,
  touchInteract: true,
  memoryMode: "hybrid",               // chronicle / hybrid / aggressive
  memoryRecallShow: true,
  memoryProgress: true,
  // 画面
  orientation: "portrait",
  theme: "default",
  cardSkin: "otome",
  hideSelfAvatar: false,
  playerNameMode: "name",             // name / me / hidden
  mergeNarration: false,
  narrationBottom: false,
  autoVoice: false,
  bgBlur: 3,
  fontStyle: "kai",
  fontSize: "mid",                    // small / mid / large / xlarge
  wallpaper: "default",               // default / css 渐变 key / dataURL
  cardAlpha: 0.92,
  // 手机
  sendMode: "single",         // single 单条即回 / burst 连发模式
  phoneTimeMode: "story",     // story 剧本时间 / real 现实时间
  autoFriend: true,           // NPC 随剧情主动加好友
  verifyMsg: true,            // 验证消息 AI 判定
  momentsAutoComment: true,   // 朋友圈发布后自动评论
  momentsPriority: false,     // 刷新动态优先特别关心
  pokeOn: true,               // 戳一戳
  pokeText: "朋友戳了戳你的小脑袋",
  customRules: "",            // 自定义互动规则
  blacklist: [],              // 黑名单 npcId
  diaryFont: "personal"       // 个性手写 / 统一手写 / 系统 / 黑体
};

const Game = {
  state: null,
  settings: null,

  init() {
    this.settings = this.loadSettings();
    this.state = this.loadState();
    if (!this.state) { this.state = this.freshState(); }
    this.migrate();
  },

  /* 旧档迁移（v1 → v2 结构） */
  migrate() {
    const s = this.state;
    this.migratePlayer(s.player);
    (s.chars || []).forEach(c => this.normalizeChar(c));
    ["groups", "moments", "forumPosts", "diaries", "photos", "jobLog", "jobs", "relations", "installedApps", "skits"].forEach(k => { if (!s[k]) s[k] = []; });
    if (!s.customLocations) s.customLocations = [];
    if (!s.flagEvents) s.flagEvents = {};
    if (!this.settings.world) this.settings.world = { group: true, transparentPortrait: true, deleteAffectsPlot: true, bg: "follow" };
    if (!Array.isArray(this.settings.blacklist)) this.settings.blacklist = [];
    s.version = 2;
  },

  freshState() {
    const s = JSON.parse(JSON.stringify(DEFAULT_STATE));
    s.chars = GAME_DATA.CHARACTERS.map(c => ({ ...JSON.parse(JSON.stringify(c)) }));
    s.chars.forEach(c => this.normalizeChar(c));
    s.createdAt = Utils.now();
    return s;
  },

  /* 人物卡归一化：旧四维(magic)→新结构；补 love/friend */
  normalizeChar(c) {
    if (!c.attrs) c.attrs = {};
    if (c.attrs.wit === undefined) c.attrs.wit = (c.attrs.magic !== undefined ? c.attrs.magic : 50);
    if (c.attrs.magic !== undefined) delete c.attrs.magic;
    ["look", "body", "stamina"].forEach(k => { if (c.attrs[k] === undefined) c.attrs[k] = 50; });
    if (c.love === undefined) c.love = 0;
    if (c.friend === undefined) c.friend = 0;
    if (c.attack === undefined) c.attack = false;   // 是否可攻略
    if (c.voice === undefined) c.voice = "默认";
    return c;
  },

  /* 玩家属性归一化（旧存档迁移） */
  migratePlayer(p) {
    if (!p.attrs) p.attrs = {};
    if (p.attrs.wit === undefined) p.attrs.wit = (p.attrs.magic !== undefined ? p.attrs.magic : 50);
    if (p.attrs.magic !== undefined) delete p.attrs.magic;
    ["look", "body", "charm", "stamina", "morality", "dark"].forEach(k => { if (p.attrs[k] === undefined) p.attrs[k] = 50; });
    if (p.galleons === undefined) p.galleons = 50;
    if (p.energy === undefined) p.energy = 5;
    if (p.maxEnergy === undefined) p.maxEnergy = 5;
    if (p.darkMagic === undefined) p.darkMagic = 0;
    if (!p.courses) p.courses = {};
    if (!p.bag) p.bag = [];
    if (!p.nickname) p.nickname = "";
    if (!p.signature) p.signature = "";
    if (!p.avatar) p.avatar = "🧙";
    if (!p.personality) p.personality = "";
    return p;
  },

  /* ── 存档 ── */
  saveState() {
    try { localStorage.setItem("hws_state", JSON.stringify(this.state)); } catch (e) { console.warn("save fail", e); }
  },
  loadState() {
    try { const s = localStorage.getItem("hws_state"); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  },
  clearState() { localStorage.removeItem("hws_state"); },

  saveSettings() {
    try { localStorage.setItem("hws_settings", JSON.stringify(this.settings)); } catch (e) {}
  },
  loadSettings() {
    try {
      const s = localStorage.getItem("hws_settings");
      return s ? { ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), ...JSON.parse(s) } : JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)); }
  },

  /* ── 存档槽（多存档） ── */
  slotSave(i, label) {
    const slots = this.loadSlots();
    slots[i] = { label: label || `${this.state.player.name} · 第${this.state.time.year}年${this.state.time.month}月`, time: Utils.now(), data: JSON.parse(JSON.stringify(this.state)) };
    localStorage.setItem("hws_slots", JSON.stringify(slots));
  },
  slotLoad(i) {
    const slots = this.loadSlots();
    if (slots[i]) { this.state = slots[i].data; this.saveState(); return true; }
    return false;
  },
  loadSlots() {
    try { return JSON.parse(localStorage.getItem("hws_slots")) || {}; } catch (e) { return {}; }
  },

  /* ── 时间推进 ── */
  advanceTime() {
    const t = this.state.time;
    const step = { day: 0.33, week: 0.25, tenday: 0.33, month: 1 }[this.settings.timeScale] || 1;
    if (this.settings.timeScale === "month") { t.month += 1; if (t.month > 12) { t.month = 1; t.year += 1; this.state.player.year = t.year; } }
    else if (this.settings.timeScale === "week") { t.tick += 1; if (t.tick >= 4) { t.tick = 0; t.month += 1; if (t.month > 12) { t.month = 1; t.year += 1; this.state.player.year = t.year; } } }
    else { t.tick += 1; if (t.tick >= 3) { t.tick = 0; t.month += 1; if (t.month > 12) { t.month = 1; t.year += 1; this.state.player.year = t.year; } } }
    // 精力随时间恢复
    const p = this.state.player;
    p.energy = Math.min(p.maxEnergy || 5, (p.energy || 0) + 1);
    this.moveNpcs();
    this.saveState();
  },

  /* NPC 按常去地点权重轮换 */
  moveNpcs() {
    this.state.chars.forEach(c => {
      if (!c.frequent || !c.frequent.length) return;
      const r = Math.random();
      c.location = c.frequent[Math.floor(r * c.frequent.length)];
    });
  },

  /* ── 人物 ── */
  getChar(id) { return this.state.chars.find(c => c.id === id); },
  appearedChars() { return this.state.chars.filter(c => c.appeared); },
  unappearedChars() { return this.state.chars.filter(c => !c.appeared); },
  samePlaceChars() { return this.state.chars.filter(c => c.appeared && c.location === this.state.location); },

  makeAppear(ids) {
    (Array.isArray(ids) ? ids : [ids]).forEach(id => {
      const c = this.getChar(id);
      if (c && !c.appeared) { c.appeared = true; if (!c.location && c.frequent && c.frequent.length) c.location = c.frequent[0]; }
    });
  },

  /* ── 世界书触发 ─────────
     扫描最近剧情文本，命中关键词的词条注入提示词 */
  triggerWorldbook(recentText) {
    const all = [...GAME_DATA.WORLD_BOOK, ...(this.state.worldbookCustom || [])];
    const hits = [];
    for (const wb of all) {
      if ((wb.keywords || []).some(k => recentText.includes(k))) hits.push(wb);
      if (hits.length >= 6) break; // 最多注入6条，防爆上下文
    }
    return hits;
  },

  /* ── 记忆 ── */
  addMemory(npc, text) {
    this.state.memories.push({ id: Utils.uid(), npc, text, time: Utils.now() });
    if (this.state.memories.length > 300) this.state.memories = this.state.memories.slice(-300);
  },
  addChronicle(text) {
    this.state.chronicle.push({ time: `第${this.state.time.year}年${this.state.time.month}月`, text });
    if (this.state.chronicle.length > 120) this.state.chronicle = this.state.chronicle.slice(-120);
  },

  /* ── 关系 ── */
  changeOpinion(id, delta) {
    const c = this.getChar(id);
    if (c) { c.opinion = Utils.clamp((c.opinion || 0) + delta, -100, 100); }
  }
};

/* ═══════════════════════════════════════════════════
   AI 客户端（OpenAI 兼容 /chat/completions，支持 SSE 流式）
   ═══════════════════════════════════════════════════ */
const AI = {
  busy: false,

  async chat(messages, { onDelta, signal } = {}) {
    const s = Game.settings;
    if (!s.apiKey && !s.apiBaseUrl.includes("localhost")) {
      throw new Error("尚未配置 API 密钥：请到 设置 → AI与额度 → 自接API配置 填入你的 Key");
    }
    const url = s.apiBaseUrl.replace(/\/+$/, "") + "/chat/completions";
    const body = {
      model: s.apiModel,
      messages,
      temperature: Number(s.temperature),
      stream: !!s.streaming,
      max_tokens: Math.min(8192, Math.max(512, s.wordMax * 2))
    };
    const headers = { "Content-Type": "application/json", "Authorization": "Bearer " + s.apiKey };

    let res;
    try {
      res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
    } catch (e) {
      if (e.name === "AbortError") throw e;
      throw new Error("网络连接失败：无法访问 " + s.apiBaseUrl + "（检查地址拼写/网络；若用单文件版双击打开，个别网关会拦截 file:// 页面，请改用本地服务器版或浏览器直接打开部署网址）");
    }
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      const hint = res.status === 401 ? "（API Key 无效或过期）" : res.status === 404 ? "（接口地址可能不对，检查是否以 /v1 结尾）" : res.status === 429 ? "（请求过于频繁或额度不足）" : "";
      throw new Error(`API ${res.status}: ${t.slice(0, 150)} ${hint}`);
    }
    if (body.stream && onDelta) {
      return await this._streamChat(url, headers, body, onDelta, signal);
    }
    const j = await res.json();
    const text = j.choices?.[0]?.message?.content || "";
    onDelta && onDelta(text, true);
    return text;
  },

  /* 拉取模型列表（GET /models） */
  async listModels() {
    const s = Game.settings;
    const url = s.apiBaseUrl.replace(/\/+$/, "") + "/models";
    let res;
    try {
      res = await fetch(url, { headers: { "Authorization": "Bearer " + s.apiKey } });
    } catch (e) {
      throw new Error("网络连接失败：无法访问 " + url + "（检查地址/网络；单文件版 file:// 打开时部分网关会拦截，请用本地服务器版）");
    }
    if (!res.ok) {
      const hint = res.status === 401 ? "（Key 无效）" : res.status === 404 ? "（该服务商不支持 /models 或地址不对，可手填模型名）" : "";
      throw new Error(`获取模型失败 ${res.status} ${hint}`);
    }
    const j = await res.json();
    const arr = (j.data || j.models || (Array.isArray(j) ? j : [])).map(m => m.id || m.name || m).filter(x => typeof x === "string" && x);
    return arr;
  },

  async _streamChat(url, headers, body, onDelta, signal) {
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
    if (!res.ok) { const t = await res.text(); throw new Error(`API ${res.status}: ${t.slice(0, 200)}`); }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "", full = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const line of lines) {
        const l = line.trim();
        if (!l.startsWith("data:")) continue;
        const payload = l.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const j = JSON.parse(payload);
          const delta = j.choices?.[0]?.delta?.content || "";
          if (delta) { full += delta; onDelta(full, false); }
        } catch (e) { /* 忽略半包 */ }
      }
    }
    onDelta(full, true);
    return full;
  },

  async testConnection() {
    const r = await this.chat([{ role: "user", content: "回复“连接成功”四个字" }], {});
    return r;
  }
};

/* ═══════════════════════════════════════════════════
   剧情引擎：提示词构建 + 事件推进 + 结局生成
   ═══════════════════════════════════════════════════ */
const Story = {

  POV_TEXT() {
    return { first: "以第一人称「我」叙述", second: "以第二人称「你」叙述，像旁白在对你说话", third: "以第三人称上帝视角叙述" }[Game.settings.pov];
  },

  /* 世界观主设定（原创演绎，设定参考事实） */
  worldPrompt() {
    const houses = GAME_DATA.HOUSES.map(h => `${h.name}(${h.trait})`).join("、");
    return `你是一部中文互动小说引擎，主题为「霍格沃茨模拟器（子世代）」——魔法世界题材的文字冒险游戏，背景设定在第二次巫师战争结束约十九年后（子世代纪年第1年≈2017年）。

【世界设定要点】
- 舞台：英国巫师界，主要在霍格沃茨魔法学校（四个学院：${houses}；院长：麦格/隆巴顿/弗立维，校长为米勒娃·麦格）。
- 时代：和平年代，但黑魔法遗物、纯血论余党、家族恩怨与青春期烦恼仍构成暗流。著名的“汤姆·里德尔日记本”等黑魔法遗物仍有零星残存传闻。
- 魔法常识：魔杖、基础咒语（荧光闪烁/羽加迪姆勒维奥萨/阿拉霍洞开）、魁地奇、学院杯积分、禁林、黑湖、有求必应屋、霍格莫德村（三年级以上可去）。
- 巫师界机构：魔法部、圣芒戈医院、《预言家日报》、古灵阁。
- 本作人物既有原著背景人物（波特/韦斯莱/马尔福家族的下一代等，见人物卡），也会随剧情涌现新人物。

【你的任务】
根据玩家行动与当前状态，推进剧情。用富有画面感的中文叙事，节奏${{ fast: "明快", mid: "适中", slow: "舒缓" }[Game.settings.pace]}，每次输出 ${Game.settings.wordMin}-${Game.settings.wordMax} 字左右的剧情正文。

【叙事规则】
1. ${this.POV_TEXT()}。
2. 尊重人物性格设定（见人物卡），不得 OOC。
3. 剧情有连续性：记住并呼应之前发生的事件。
4. 每段叙事后，站在玩家立场给出 3-4 个行动选项（也可以是继续等待/观察类）。
5. 属性与关系会随剧情变化；你的叙事应当体现这些数值的影响（如魅力高时 NPC 更友善，黑化高时剧情更阴郁）。
6. 涉及原著背景人物时，其性格基调参考人物卡，言行由你原创演绎。
7. 输出格式（严格遵守，方便解析）：
   【剧情】正文……
   【属性变化】(可省略) 每行一条，如：容貌+2 / 智力+1 / 加隆-5 / 黑魔法+1 / 精力-1 / 魔咒+3（课程名+分数）
   【登场人物】(可省略) 人物名,人物名
   【选项】
   A. ……
   B. ……
   C. ……
   D. ……`;
  },

  /* 状态摘要 */
  statePrompt() {
    const st = Game.state;
    const p = st.player;
    const attrs = Object.entries(p.attrs).map(([k, v]) => {
      const a = GAME_DATA.ATTRS.find(x => x.key === k);
      return `${a ? a.name : k}${v}`;
    }).join(" / ");
    const courses = GAME_DATA.COURSES.filter(c => (p.courses[c.key] || 0) > 0).map(c => `${c.name}${p.courses[c.key]}`).join("、") || "均未开蒙";
    const appeared = Game.appearedChars().map(c => `${c.name}(${c.relation},看法${c.opinion},位于${this.locName(c.location)})`).join("；");
    const recent = Game.state.chronicle.slice(-15).map(c => c.text).join("；");
    const mems = Game.state.memories.slice(-8).map(m => m.text).join("；");
    return `【玩家状态】
- 姓名：${p.name}（${p.gender}，${p.blood}，${p.year}年级${p.house ? "，" + p.house : "，尚未分院"}）
- 核心属性：${attrs}
- 加隆：${p.galleons ?? 50} · 精力：${p.energy ?? 5}/${p.maxEnergy || 5} · 黑魔法：${p.darkMagic || 0}
- 课程水平：${courses}
- 当前地点：${this.locName(st.location)}
- 游戏时间：第${st.time.year}年 ${st.time.month}月
${p.house ? "- 学院：" + p.house : ""}
${appeared ? "\n【已登场人物】\n" + appeared : ""}
${recent ? "\n【编年史摘要】\n" + recent : ""}
${mems && Game.settings.memoryMode !== "chronicle" ? "\n【近期记忆】\n" + mems : ""}`;
  },

  locName(key) {
    const l = GAME_DATA.LOCATIONS.find(x => x.key === key);
    return l ? l.name : (key || "未知地点");
  },

  /* 构建剧情请求的消息序列 */
  buildMessages(userAction, extraContext) {
    const msgs = [{ role: "system", content: this.worldPrompt() + "\n\n" + this.statePrompt() }];
    // 记忆方式决定回看多少历史
    const keep = { chronicle: 2, hybrid: 6, aggressive: 14 }[Game.settings.memoryMode] || 6;
    const history = Game.state.feed.filter(f => f.type !== "options" && f.text).slice(-keep);
    for (const h of history) {
      const role = h.role === "user" ? "user" : "assistant";
      let t = h.text;
      if (h.name) t = `（${h.name}）${t}`;
      msgs.push({ role, content: t });
    }
    // 世界书触发
    const recentText = history.map(h => h.text).join(" ") + " " + userAction;
    const hits = Game.triggerWorldbook(recentText);
    if (hits.length) {
      msgs.push({ role: "system", content: "【世界书词条（自动触发，设定参考）】\n" + hits.map(h => `· ${h.name}：${h.content}`).join("\n") });
    }
    if (Game.settings.styleText) {
      msgs.push({ role: "system", content: "【文风要求】" + Game.settings.styleText });
    }
    if (Game.settings.bannedWords && Game.settings.bannedWords.length) {
      msgs.push({ role: "system", content: "【禁用词句】绝对不要使用以下词语或句式：" + Game.settings.bannedWords.join("、") });
    }
    if (extraContext) msgs.push({ role: "system", content: extraContext });
    msgs.push({ role: "user", content: userAction });
    return msgs;
  },

  /* 解析 AI 输出 */
  parseReply(text) {
    const out = { story: "", attrs: [], chars: [], options: [] };
    let m;
    // 剧情
    m = text.match(/【剧情】([\s\S]*?)(?=【(?:属性变化|登场人物|选项)】|$)/);
    if (m) out.story = m[1].trim();
    else out.story = text.trim(); // 容错：无标记时整段当剧情
    // 属性变化（核心七维 + 加隆/黑魔法/精力 + 课程）
    const ATTR_MAP = { "容貌": "look", "体质": "body", "智力": "wit", "魅力": "charm", "体能": "stamina", "道德": "morality", "罪恶": "dark", "黑化值": "dark", "黑化": "dark", "黑魔法": "darkMagic", "加隆": "galleons", "精力": "energy", "体力": "energy", "魔法能力值": "wit", "魔法": "wit" };
    const COURSE_MAP = {}; GAME_DATA.COURSES.forEach(c => COURSE_MAP[c.name] = c.key);
    m = text.match(/【属性变化】([\s\S]*?)(?=【登场人物】|【选项】|$)/);
    if (m) {
      const lines = m[1].trim().split(/[\n；;]+/).map(x => x.trim()).filter(Boolean);
      for (const ln of lines) {
        const mm = ln.match(/([^+\-−\d\s]{1,7})\s*([+\-−]?)\s*(\d+)/);
        if (!mm) continue;
        const name = mm[1], delta = parseInt((mm[2] === "-" || mm[2] === "−" ? "-" : "+") + mm[3]);
        if (ATTR_MAP[name]) out.attrs.push({ key: ATTR_MAP[name], delta });
        else if (COURSE_MAP[name]) out.attrs.push({ key: "course:" + COURSE_MAP[name], delta });
      }
    }
    // 登场人物
    m = text.match(/【登场人物】([\s\S]*?)(?=【选项】|$)/);
    if (m) out.chars = m[1].trim().split(/[,，、\s]+/).map(x => x.trim()).filter(x => x.length > 1 && x !== "无");
    // 选项
    const optBlock = text.match(/【选项】([\s\S]*?)$/);
    if (optBlock) {
      const optLines = optBlock[1].split("\n");
      for (const ln of optLines) {
        const mm = ln.match(/^\s*([A-D])\s*[\.、．:：]\s*(.+)/);
        if (mm) out.options.push(mm[2].trim());
      }
    }
    if (!out.options.length) out.options = ["继续前进", "观察四周", "找人聊聊"];
    return out;
  },

  /* 应用属性变化 & 人物登场 */
  applyEffects(parsed) {
    const p = Game.state.player;
    for (const a of parsed.attrs) {
      if (a.key.startsWith("course:")) {
        const ck = a.key.slice(7);
        p.courses[ck] = Utils.clamp((p.courses[ck] || 0) + a.delta, 0, 100);
      } else if (a.key === "galleons") {
        p.galleons = Utils.clamp((p.galleons || 0) + a.delta, 0, 500);
      } else if (a.key === "energy") {
        p.energy = Utils.clamp((p.energy || 0) + a.delta, 0, p.maxEnergy || 5);
      } else if (a.key === "darkMagic") {
        p.darkMagic = Utils.clamp((p.darkMagic || 0) + a.delta, 0, 100);
      } else {
        p.attrs[a.key] = Utils.clamp((p.attrs[a.key] || 0) + a.delta, 0, 100);
      }
    }
    for (const name of parsed.chars) {
      const c = Game.state.chars.find(x => x.name === name || x.name.includes(name) || name.includes(x.name));
      if (c && !c.appeared) { c.appeared = true; if (!c.location && c.frequent && c.frequent.length) c.location = c.frequent[0]; }
    }
    Game.saveState();
  },

  /* 手机聊天（轻量对话） */
  phoneMessages(npcId, userMsg, historyText) {
    const c = Game.getChar(npcId);
    const sys = `你扮演「${c.name}」——霍格沃茨模拟器（子世代）中的角色，通过魔法短讯（类似即时聊天）与玩家「${Game.state.player.name}」对话。
人设：${c.desc || ""}
学院/身份：${c.house || "未知"}；对玩家看法：${c.opinion ?? 0}（-100敌视 ~ 100亲近）；当前关系：${c.relation || "关系未明"}；地点：${this.locName(c.location)}。
要求：像发消息一样口语化、简短（一般1-3句，可用语气词），符合角色性格，可用一点魔法世界的梗（如“梅林的胡子”）。不要长篇大论，不要旁白。`;
    const msgs = [{ role: "system", content: sys }];
    if (historyText) msgs.push({ role: "system", content: "【近期聊天记录】\n" + historyText });
    const ctx = `【玩家状态】${Game.state.player.name}，${Game.state.player.house || "未分院"}，${this.locName(Game.state.location)}，第${Game.state.time.year}年${Game.state.time.month}月。`;
    msgs.push({ role: "system", content: ctx });
    msgs.push({ role: "user", content: userMsg });
    return msgs;
  },

  /* 结局生成 */
  endingMessages() {
    const st = Game.state;
    const p = st.player;
    const attrs = Object.entries(p.attrs).map(([k, v]) => { const a = GAME_DATA.ATTRS.find(x => x.key === k); return `${a ? a.name : k} ${v}`; }).join(" / ");
    const rels = Game.appearedChars().map(c => `${c.name}(${c.relation},${c.opinion})`).join("；") || "无";
    const chron = st.chronicle.slice(-40).map(c => c.text).join("；");
    return [
      { role: "system", content: "你是一部魔法世界互动小说的结局评定引擎。根据玩家一路的属性、关系与抉择，为这段巫师生涯收束结局。" },
      { role: "user", content: `请为以下玩家生涯生成结局。
【玩家】${p.name}（${p.gender}，${p.blood}，${p.house || "未分院"}，${p.year}年级）
【最终属性】${attrs}
【人际】${rels}
【编年史】${chron}
【统计】共 ${st.stats.turns} 次行动，完成 ${st.stats.eventsDone} 个事件

输出格式（严格遵守）：
【评级】S/A/B/C/D 之一（S=传奇，A=卓越，B=平凡，C=遗憾，D=悲惨；综合属性高度、关系质量、抉择善恶评定）
【结局标题】四到八字标题
【结局正文】300-600字的收束叙述，呼应其经历中最重要的抉择与关系，交代人物去向` }
    ];
  },

  parseEnding(text) {
    const rank = (text.match(/【评级】\s*([SABCD])/) || [])[1] || "B";
    const title = (text.match(/【结局标题】\s*(.+)/) || [])[1] || "未知的终章";
    const body = (text.match(/【结局正文】([\s\S]*)/) || [])[1] || text;
    return { rank, title: title.trim(), body: body.trim() };
  }
};

/* ═══════════════════════════════════════════════════
   语音朗读（Web Speech API，免费）
   ═══════════════════════════════════════════════════ */
const Voice = {
  speak(text) {
    if (!Game.settings.autoVoice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const clean = text.replace(/【.*?】/g, "").replace(/\s+/g, " ").slice(0, 200);
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "zh-CN"; u.rate = 1.05;
    speechSynthesis.speak(u);
  },
  stop() { if ("speechSynthesis" in window) speechSynthesis.cancel(); }
};

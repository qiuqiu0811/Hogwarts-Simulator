/* ═══════════════════════════════════════════════════
   app.js — UI 渲染 · 交互 · 启动
   ═══════════════════════════════════════════════════ */
"use strict";

/* ════════ 全局 UI 工具 ════════ */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  $("#toast-root").appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

function loading(show, text) {
  const m = $("#loading-mask") || makeLoading();
  m.classList.toggle("active", !!show);
  if (text) m.querySelector(".loading-text").textContent = text;
}
function makeLoading() {
  const d = document.createElement("div");
  d.id = "loading-mask"; d.className = "loading-mask";
  d.innerHTML = '<div class="魔法圈"></div><div class="loading-text">魔力凝聚中…</div>';
  $("#app").appendChild(d);
  return d;
}

/* 通用弹窗 */
function openModal(html, { onOpen, sheet } = {}) {
  const root = $("#modal-root");
  const mask = document.createElement("div");
  mask.className = "modal-mask" + (sheet ? " sheet" : "");
  mask.innerHTML = `<div class="modal">${sheet ? '<div class="sheet-handle"></div>' : ""}${html}</div>`;
  root.appendChild(mask);
  mask.addEventListener("click", e => { if (e.target === mask) closeModal(mask); });
  mask.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => closeModal(mask)));
  onOpen && onOpen(mask);
  return mask;
}
function closeModal(mask) { (mask || $("#modal-root").lastElementChild)?.remove(); }
function closeAllModals() { $("#modal-root").innerHTML = ""; }

/* 星空点缀 */
function genSparkles(container, n = 26) {
  container.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const s = document.createElement("div");
    s.className = "sparkle";
    const size = 6 + Math.random() * 14;
    s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*100}%;width:${size}px;height:${size}px;animation-delay:${(Math.random()*3).toFixed(2)}s;animation-duration:${(2.4+Math.random()*2.6).toFixed(2)}s;`;
    container.appendChild(s);
  }
}

/* ════════ 流式打字机 ════════ */
class Typer {
  constructor(el) {
    this.el = el; this.shown = 0; this.full = ""; this.done = false;
    this.timer = null;
  }
  update(full, isFinal) {
    this.full = full; this.done = isFinal;
    if (!this.timer) this._loop();
  }
  _loop() {
    const speed = GAME_DATA.READ_SPEEDS[Game.settings.readSpeed] || 20;
    const cps = this.done ? speed * 3 : speed; // 完成后加速追平
    const step = Math.max(1, Math.round(cps / 20));
    this.timer = setInterval(() => {
      if (this.shown < this.full.length) {
        this.shown = Math.min(this.full.length, this.shown + step);
        this.el.textContent = this.full.slice(0, this.shown);
        App.scrollStory();
      } else if (this.done) {
        clearInterval(this.timer); this.timer = null;
      }
    }, 50);
  }
  finish() { // 立即完成
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.shown = this.full.length;
    this.el.textContent = this.full;
  }
  destroy() { if (this.timer) clearInterval(this.timer); }
}

/* ════════ 主应用 ════════ */
const App = {
  typer: null,
  busy: false,

  /* ───── 启动 ───── */
  boot() {
    Game.init();
    genSparkles($("#welcome-sparkles"));
    this.applySettings();
    this.bindNav();
    this.bindStory();
    Phone.bind();
    this.bindWorld();
    this.bindSettings();

    if (Game.state.started) {
      $("#welcome-screen").classList.remove("active");
      $("#main-app").classList.add("active");
      this.renderAll();
    } else {
      $("#welcome-screen").classList.add("active");
    }
  },

  renderAll() {
    this.renderHud();
    this.renderStoryFeed();
    this.renderOptions();
    Phone.render();
    this.renderWorld();
    this.applySettings();
  },

  /* ───── 导航 ───── */
  bindNav() {
    $$("#bottom-nav .nav-btn").forEach(b => b.addEventListener("click", () => this.switchPage(b.dataset.page)));
    $("#btn-enter").addEventListener("click", () => this.enterGame());
  },
  switchPage(page) {
    $$(".page").forEach(p => p.classList.toggle("active", p.id === "page-" + page));
    $$("#bottom-nav .nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === page));
    $$(".chat-wrap,.subapp").forEach(c => c.remove());
    if (page === "story") this.scrollStory(true);
    if (page === "world") this.renderWorld();
    if (page === "phone") Phone.render();
  },

  /* ───── 进入游戏 / 创建角色 ───── */
  enterGame() {
    if (!Game.state.started) { this.charCreateModal(); return; }
    $("#welcome-screen").classList.remove("active");
    $("#main-app").classList.add("active");
    this.renderAll();
  },

  charCreateModal() {
    const AVATARS = ["🧙", "🧙‍♀️", "🧑", "👩", "🧝", "🧚", "🦉", "⚡"];
    const data = { avatar: "🧙", gender: "男", orient: "保密", look: "", personality: "", background: "", name: "", attrs: {}, galleons: 50 };
    GAME_DATA.ATTRS.forEach(a => data.attrs[a.key] = 40 + Math.floor(Math.random() * 21));
    let step = 1;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">创建你的巫师</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="cc-steps"><div class="cc-step-dot on" id="ccd1"></div><div class="cc-step-dot" id="ccd2"></div><div class="cc-step-dot" id="ccd3"></div></div>
        <div id="cc-body"></div>
      </div>
      <div class="modal-foot" id="cc-foot"></div>`);
    const $body = mask.querySelector("#cc-body"), $foot = mask.querySelector("#cc-foot");
    const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? "active" : ""}">${o[1]}</button>`).join("")}</div>`;
    const bindSeg = (id, cb) => mask.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener("click", () => {
      mask.querySelectorAll(`#${id} button`).forEach(x => x.classList.remove("active")); b.classList.add("active"); cb(b.dataset.v);
    }));

    const render = () => {
      mask.querySelector("#ccd1").classList.toggle("on", step >= 1);
      mask.querySelector("#ccd2").classList.toggle("on", step >= 2);
      mask.querySelector("#ccd3").classList.toggle("on", step >= 3);
      if (step === 1) {
        const names = ["莉莉", "伊登·维斯特", "薇拉·阿什福德", "卢卡斯·梅里韦瑟", "诺拉·温特斯"];
        $body.innerHTML = `
          <div class="form-group"><label class="form-label">头像</label><div class="avatar-pick" id="cc-av">${AVATARS.map(a => `<button data-a="${a}" class="${data.avatar === a ? "active" : ""}">${a}</button>`).join("")}</div></div>
          <div class="form-group"><label class="form-label">角色名</label><input class="txt-input" id="cc-name" placeholder="你的巫师姓名" maxlength="12" value="${data.name}">
            <div class="name-chips">${names.map(n => `<button class="name-chip" data-n="${n}">${n}</button>`).join("")}</div></div>
          <div class="form-group"><label class="form-label">性别</label>${seg("cc-gender", [["男", "男孩"], ["女", "女孩"], ["双男", "双性外表男"], ["双女", "双性外表女"]], data.gender === "男" ? "男" : data.gender)}</div>
          <div class="form-group"><label class="form-label">性取向 <small style="color:var(--text-light)">（可选）</small></label>${seg("cc-orient", [["男", "喜欢男性"], ["女", "喜欢女性"], ["both", "皆可"], ["保密", "保密"]], "保密")}</div>
          <div class="form-group"><label class="form-label">容貌 <small style="color:var(--text-light)">（可选）</small></label><textarea class="txt-input" id="cc-look" placeholder="发色、眼睛、个子、气质……" maxlength="120">${data.look}</textarea></div>
          <div class="form-group"><label class="form-label">性格 <small style="color:var(--text-light)">（可选）</small></label><textarea class="txt-input" id="cc-personality" placeholder="内向还是外向？勇敢还是谨慎？" maxlength="120">${data.personality}</textarea></div>
          <div class="form-group"><label class="form-label">家庭背景 <small style="color:var(--text-light)">（可选）</small></label><textarea class="txt-input" id="cc-bg" placeholder="麻瓜家庭？纯血世家？还是……" maxlength="150">${data.background}</textarea></div>`;
        $foot.innerHTML = `<button class="btn-big" id="cc-next">下一步 →</button>`;
        mask.querySelectorAll("#cc-av button").forEach(b => b.addEventListener("click", () => { mask.querySelectorAll("#cc-av button").forEach(x => x.classList.remove("active")); b.classList.add("active"); data.avatar = b.dataset.a; }));
        mask.querySelectorAll(".name-chip").forEach(c => c.addEventListener("click", () => mask.querySelector("#cc-name").value = c.dataset.n));
        bindSeg("cc-gender", v => data.gender = v);
        bindSeg("cc-orient", v => data.orient = v);
        $foot.querySelector("#cc-next").addEventListener("click", () => {
          data.name = mask.querySelector("#cc-name").value.trim();
          data.look = mask.querySelector("#cc-look").value;
          data.personality = mask.querySelector("#cc-personality").value;
          data.background = mask.querySelector("#cc-bg").value;
          if (!data.name) return toast("先给角色起个名字吧");
          step = 2; render();
        });
      } else if (step === 2) {
        const diceRow = (icon, name, key, fixed, val) => `<div class="dice-row"><span class="dr-name">${icon} ${name}</span>
          ${fixed ? '<span class="fixed-tag">固定</span>' : `<span class="dr-val" id="dv-${key}">${val}</span><button class="dice-btn" data-dice="${key}">🎲</button>`}</div>`;
        $body.innerHTML = `
          <div class="form-group"><label class="form-label">自设补充 <small style="color:var(--text-light)">（可选，将写进人物卡）</small></label><textarea class="txt-input" id="cc-extra" placeholder="任何想补充的设定…">${mask.querySelector("#cc-extra")?.value || ""}</textarea></div>
          <div class="set-row-top" style="margin-bottom:8px"><span class="form-label" style="margin:0">初始属性（0-100）</span><button class="set-row-btn" id="cc-reroll">🎲 全部重掷</button></div>
          ${GAME_DATA.ATTRS.map(a => diceRow(a.icon, a.name, a.key, false, data.attrs[a.key])).join("")}
          <div class="set-group-title" style="padding-left:0">课程（初始 0，随学习成长）</div>
          ${GAME_DATA.COURSES.map(c => `<div class="dice-row"><span class="dr-name">${c.icon} ${c.name}</span><span class="dr-val">0</span><span class="fixed-tag">固定</span></div>`).join("")}
          <div class="dice-row"><span class="dr-name">🪙 加隆（0-500）</span><input type="number" class="txt-input" id="cc-gal" min="0" max="500" value="${data.galleons}" style="width:76px;padding:5px"></div>
          <div class="dice-row"><span class="dr-name">🕳️ 黑魔法</span><span class="dr-val">0</span><span class="fixed-tag">固定</span></div>`;
        $foot.innerHTML = `<button class="btn-big ghost" id="cc-prev" style="flex:1">← 上一步</button><button class="btn-big" id="cc-next" style="flex:2">下一步 →</button>`;
        const roll = k => { data.attrs[k] = 40 + Math.floor(Math.random() * 21); mask.querySelector("#dv-" + k).textContent = data.attrs[k]; };
        mask.querySelectorAll("[data-dice]").forEach(b => b.addEventListener("click", () => roll(b.dataset.dice)));
        mask.querySelector("#cc-reroll").addEventListener("click", () => { GAME_DATA.ATTRS.forEach(a => roll(a.key)); toast("已全部重掷 🎲"); });
        mask.querySelector("#cc-prev").addEventListener("click", () => { step = 1; render(); });
        mask.querySelector("#cc-next").addEventListener("click", () => { data.galleons = Utils.clamp(parseInt(mask.querySelector("#cc-gal").value) || 50, 0, 500); step = 3; render(); });
      } else {
        let mode = Game.settings.playMode, rhythm = Game.settings.otomeRhythm, scale = Game.settings.timeScale, pov = Game.settings.pov, orient2 = Game.settings.orientation;
        $body.innerHTML = `
          <div class="form-group"><label class="form-label">选择游玩方式</label>
            <div class="mode-cards">
              <div class="mode-card ${mode === "game" ? "active" : ""}" data-m="game"><div class="mc-name">🎮 游戏模式<span class="rec-badge">荐</span></div><div class="mc-desc">在主界面直观呈现地图、属性与事件，数值成长与剧情并重。</div><span class="mc-check">✓</span></div>
              <div class="mode-card ${mode === "novel" ? "active" : ""}" data-m="novel"><div class="mc-name">📖 小说模式</div><div class="mc-desc">AI 以小说笔触连续叙事，沉浸阅读，选项隐藏。</div><span class="mc-check">✓</span></div>
              <div class="mode-card ${mode === "otome" ? "active" : ""}" data-m="otome"><div class="mc-name">💘 乙游模式</div><div class="mc-desc">事件卡片舞台、立绘演出与心动选项，可从主页随时切换。</div><span class="mc-check">✓</span></div>
            </div></div>
          <div class="form-group"><label class="form-label">剧情节奏</label>${seg("cc-rhythm", [["free", "自由连续"], ["week", "周事件"], ["cycle", "周期事件"]], rhythm)}</div>
          <div class="form-group"><label class="form-label">舞台画幅</label>${seg("cc-orient2", [["portrait", "竖屏"], ["landscape", "横屏"]], orient2)}</div>
          <div class="form-group"><label class="form-label">时间推进刻度</label>${seg("cc-scale", [["day", "按天"], ["week", "按周"], ["tenday", "按旬"], ["month", "按月(荐)"]], scale)}</div>
          <div class="form-group"><label class="form-label">叙事视角</label>${seg("cc-pov", [["first", "第一人称"], ["second", "第二人称"], ["third", "第三人称"]], pov)}
            <p class="form-hint" id="cc-pov-demo" style="margin-top:8px;font-family:var(--font-kai)"></p></div>`;
        $foot.innerHTML = `<button class="btn-big ghost" id="cc-prev" style="flex:1">← 上一步</button><button class="btn-big" id="cc-ok" style="flex:2">▶ 开始冒险</button>`;
        const demo = { first: "「我」推开礼堂大门，心跳如鼓。", second: "「你」推开礼堂大门，心跳如鼓。", third: "「她/他」推开礼堂大门，心跳如鼓。" };
        const updDemo = () => $body.querySelector("#cc-pov-demo").textContent = "示例：" + demo[pov];
        updDemo();
        mask.querySelectorAll(".mode-card").forEach(c => c.addEventListener("click", () => { mask.querySelectorAll(".mode-card").forEach(x => x.classList.remove("active")); c.classList.add("active"); mode = c.dataset.m; }));
        bindSeg("cc-rhythm", v => rhythm = v); bindSeg("cc-orient2", v => orient2 = v);
        bindSeg("cc-scale", v => scale = v); bindSeg("cc-pov", v => { pov = v; updDemo(); });
        mask.querySelector("#cc-prev").addEventListener("click", () => { step = 2; render(); });
        mask.querySelector("#cc-ok").addEventListener("click", () => {
          const name = data.name;
          if (!name) { step = 1; render(); return toast("先回到第一步填写姓名"); }
          // 保存游玩方式偏好
          Game.settings.playMode = mode; Game.settings.otomeRhythm = rhythm; Game.settings.timeScale = scale;
          Game.settings.pov = pov; Game.settings.orientation = orient2; Game.saveSettings();
          const blood = /纯血|世家/.test(data.background) ? "纯血" : /麻瓜/.test(data.background) ? "麻瓜出身" : "混血";
          const genderTxt = { "男": "男", "女": "女", "双男": "双性·男外表", "双女": "双性·女外表" }[data.gender] || "保密";
          const wands = ["冬青木，凤凰羽毛杖芯，十一英寸，柔韧", "葡萄藤木，独角兽毛杖芯，十英寸，弹性十足", "黑刺李木，龙心弦杖芯，九英寸，坚硬", "白蜡木，独角兽毛杖芯，十二又四分之一英寸，笔直", "雪松木，凤凰羽毛杖芯，十又四分之三英寸，温润"];
          Object.assign(Game.state.player, {
            name, gender: genderTxt, blood, look: data.look || "（平凡而不起眼的模样）",
            personality: data.personality, background: data.background, avatar: data.avatar,
            attrs: { ...data.attrs }, galleons: data.galleons, darkMagic: 0, energy: 5, courses: {}, bag: []
          });
          Game.state.player.wand = wands[Math.floor(Math.random() * wands.length)];
          Game.state.started = true;
          Game.saveState();
          closeModal(mask);
          $("#welcome-screen").classList.remove("active");
          $("#main-app").classList.add("active");
          this.renderHud();
          this.welcomeIntro();
          this.sortingModal();
        });
      }
    };
    render();
  },

  /* 开场固定引导 */
  welcomeIntro() {
    const st = Game.state;
    this.addFeed({ type: "sys", text: `— 第1年 · 9月 · 霍格沃茨特快 —` });
    this.addFeed({ type: "narration", text: GAME_DATA.OPENING.intro });
    this.addFeed({ type: "dialogue", name: "奥利凡德先生", avatar: "🪵", text: `「记得吗？是魔杖选择巫师。${st.player.wand}——它认得你。」（临行前，对角巷的制杖老人这样对你说。）` });
    Game.addChronicle(`${st.player.name}（${st.player.blood}）从国王十字车站9¾站台登上霍格沃茨特快。`);
    Game.saveState();
  },

  /* 分院仪式 */
  sortingModal() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🎩 分院仪式</div></div>
      <div class="modal-body">
        <p style="font-family:var(--font-kai);line-height:2;font-size:14px">夜色中的城堡灯火通明。你随新生队伍走进大礼堂，千百只漂浮的蜡烛俯瞰着你。麦格教授将一顶打着补丁的旧帽子放在你头上——</p>
        <p style="font-family:var(--font-kai);color:var(--accent);font-style:italic;line-height:2;margin-top:8px">「唔……有意思。我在你脑子里看到了勇气，也看到了野心……何去何从，你想清楚了吗？孩子，我可是会考虑你的意愿的。」</p>
        <div class="seg" style="flex-direction:column;gap:8px;margin-top:14px" id="sort-sel">
          ${GAME_DATA.HOUSES.map(h => `<button data-v="${h.key}">${h.emoji} ${h.name} · ${h.trait}</button>`).join("")}
          <button data-v="auto" style="border-style:dashed">🎩 让分院帽决定</button>
        </div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="sort-ok">戴上帽子</button></div>
    `, { onOpen: m => { m.querySelector(".modal-close")?.remove(); } });
    let choice = null;
    mask.querySelectorAll("#sort-sel button").forEach(b => b.addEventListener("click", () => {
      mask.querySelectorAll("#sort-sel button").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); choice = b.dataset.v;
    }));
    mask.querySelector("#sort-ok").addEventListener("click", () => {
      if (!choice) return toast("先选择你的去向（或让分院帽决定）");
      let houseKey = choice;
      if (choice === "auto") {
        const a = Game.state.player.attrs;
        const weights = { gryffindor: a.morality, slytherin: a.dark + 15, ravenclaw: a.wit, hufflepuff: (a.charm + a.morality) / 2 };
        houseKey = Object.entries(weights).sort((x, y) => y[1] - x[1])[0][0];
      }
      const h = GAME_DATA.HOUSES.find(x => x.key === houseKey);
      Game.state.player.house = h.name;
      Game.state.location = "great_hall";
      Game.makeAppear(["npc_mcgonagall", "npc_sorting", "npc_albus", "npc_scorpius", "npc_rose", "npc_james", "npc_hagrid"]);
      Game.addChronicle(`${Game.state.player.name}被分入${h.name}。开学宴在大礼堂举行。`);
      Game.saveState();
      closeModal(mask);
      this.addFeed({ type: "sys", text: `— 分院仪式 —` });
      this.addFeed({ type: "narration", text: `「${h.name}！」分院帽的呐喊响彻大礼堂。${h.emoji} ${h.name}的长桌爆发出欢呼，${h.colors}的横幅在你头顶展开。你的巫师生涯，正式开始了。` });
      this.renderHud(); this.renderWorld();
      this.aiTurn(`（我刚刚被分进了${h.name}学院，开学宴正在大礼堂进行。请描写分院后的宴会氛围、同桌的学院伙伴，以及我在霍格沃茨的第一个夜晚的开端。）`);
    });
  },

  /* ════════ 剧情页 ════════ */
  bindStory() {
    $("#btn-doc").addEventListener("click", () => this.docMenu());
    $("#btn-cast").addEventListener("click", () => this.castSheet());
    $("#btn-photo").addEventListener("click", () => this.takePhoto());
    $("#btn-out").addEventListener("click", () => this.mapModal());
    $("#btn-flag").addEventListener("click", () => this.finishEvent());
    $("#btn-prev").addEventListener("click", () => { const s = $("#story-scroll"); s.scrollTop = 0; toast("已回到本页开头，继续上滑查看更早剧情"); });
    $("#btn-skip").addEventListener("click", () => { if (this.typer) { this.typer.finish(); toast("已快进到本段结尾"); } });
    $("#btn-advance").addEventListener("click", () => this.advanceSheet());
    $("#btn-rewind").addEventListener("click", () => this.rewind());
    $("#stage-center-card").addEventListener("click", () => this.playerProfileModal());
  },

  /* 文档菜单（右上角） */
  docMenu() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">📄 剧情工具</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="radio-cards">
          <div class="radio-card" id="dm-profile"><span class="rc-icon">👤</span><div class="rc-name">主控资料</div></div>
          <div class="radio-card" id="dm-map"><span class="rc-icon">🗺️</span><div class="rc-name">世界地图</div></div>
          <div class="radio-card" id="dm-attr"><span class="rc-icon">📊</span><div class="rc-name">属性面板</div></div>
          <div class="radio-card" id="dm-flag"><span class="rc-icon">🚩</span><div class="rc-name">手动完结当前事件</div></div>
          <div class="radio-card" id="dm-rewind"><span class="rc-icon">🔄</span><div class="rc-name">重生成本段</div></div>
        </div>
      </div>`);
    mask.querySelector("#dm-profile").addEventListener("click", () => { closeModal(mask); this.playerProfileModal(); });
    mask.querySelector("#dm-map").addEventListener("click", () => { closeModal(mask); this.mapModal(); });
    mask.querySelector("#dm-attr").addEventListener("click", () => { closeModal(mask); this.attrModal(); });
    mask.querySelector("#dm-flag").addEventListener("click", () => { closeModal(mask); this.finishEvent(); });
    mask.querySelector("#dm-rewind").addEventListener("click", () => { closeModal(mask); this.rewind(); });
  },

  addFeed(item) {
    item.id = Utils.uid(); item.ts = Utils.now();
    Game.state.feed.push(item);
    const el = this.renderFeedItem(item);
    Game.saveState();
    return el;
  },

  renderStoryFeed() {
    $("#story-feed").innerHTML = "";
    Game.state.feed.forEach(f => this.renderFeedItem(f, false));
    this.scrollStory(true);
  },

  renderFeedItem(f, animate = true) {
    const feed = $("#story-feed");
    let el;
    // 合并连续旁白
    if (f.type === "narration" && Game.settings.mergeNarration) {
      const prev = Game.state.feed[Game.state.feed.length - 2];
      if (prev && prev.type === "narration") {
        const lastEl = feed.lastElementChild;
        if (lastEl && lastEl.classList.contains("narration")) {
          lastEl.textContent += "\n" + f.text;
          this.scrollStory();
          return lastEl;
        }
      }
    }
    if (f.type === "sys") {
      el = document.createElement("div"); el.className = "sys-tip"; el.textContent = f.text;
    } else if (f.type === "narration") {
      el = document.createElement("div"); el.className = "narration"; el.textContent = f.text;
    } else if (f.type === "dialogue") {
      el = document.createElement("div"); el.className = "dialogue" + (f.role === "user" ? " user" : "");
      const avatar = f.role === "user" && Game.settings.hideSelfAvatar ? "" : `<div class="dlg-avatar">${f.avatar || "🧑"}</div>`;
      el.innerHTML = `${avatar}<div class="dlg-body">${f.name && f.role !== "user" ? `<div class="dlg-name">${Utils.esc(f.name)}</div>` : (f.role === "user" && Game.settings.playerNameMode !== "hidden" ? `<div class="dlg-name">${Utils.esc(this.playerDisplayName())}</div>` : "")}<div class="dlg-text"></div></div>`;
      el.querySelector(".dlg-text").textContent = f.text;
    } else if (f.type === "event") {
      el = document.createElement("div"); el.className = "event-card";
      el.innerHTML = `<div class="event-card-title">${Utils.esc(f.title || "事件")}</div><div class="event-card-sub">✦ ✦ ✦</div><div class="event-card-body"></div>`;
      el.querySelector(".event-card-body").textContent = f.text;
    } else if (f.type === "ending") {
      el = document.createElement("div"); el.className = "event-card";
      el.innerHTML = `<div class="event-card-title">🏁 ${Utils.esc(f.title)}</div><div class="event-card-body"></div>`;
      el.querySelector(".event-card-body").textContent = f.text;
    }
    if (!animate) el.style.animation = "none";
    feed.appendChild(el);
    if (!animate) requestAnimationFrame(() => this.scrollStory(true));
    else this.scrollStory();
    return el;
  },

  playerDisplayName() {
    const m = Game.settings.playerNameMode;
    if (m === "me") return Game.settings.pov === "first" ? "我" : "你";
    if (m === "hidden") return "";
    return Game.state.player.name;
  },

  scrollStory(force) {
    const sc = $("#story-scroll");
    if (force) sc.scrollTop = sc.scrollHeight;
    else sc.scrollTop = sc.scrollHeight;
  },

  renderOptions() {
    const area = $("#options-area");
    area.innerHTML = "";
    const opts = Game.state.options || [];
    if (!Game.settings.showOptions || Game.settings.playMode === "novel" || !opts.length) return;
    opts.forEach((o, i) => {
      const b = document.createElement("button");
      b.className = "option-btn"; b.style.animationDelay = (i * 0.08) + "s";
      b.textContent = `${String.fromCharCode(65 + i)}. ${o}`;
      b.addEventListener("click", () => this.chooseOption(i, b));
      area.appendChild(b);
    });
  },

  async chooseOption(i, btn) {
    const opt = Game.state.options[i];
    if (!opt || this.busy) return;
    this.addFeed({ type: "dialogue", role: "user", avatar: "🧑", text: opt });
    Game.state.options = [];
    this.renderOptions();
    Game.state.stats.turns++;
    await this.aiTurn(opt);
  },

  async sendFree(text) {
    if (!text || this.busy) return;
    this.addFeed({ type: "dialogue", role: "user", avatar: Game.state.player.avatar || "🧑", text });
    Game.state.options = [];
    this.renderOptions();
    Game.state.stats.turns++;
    await this.aiTurn(text);
  },

  /* 推进剧情面板（底部抽屉） */
  advanceSheet() {
    if (this.busy) return;
    const t = Game.state.time;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">⏩ 推进剧情</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">下阶段时间</label>
          <input class="txt-input" id="adv-time" value="🕐 第${t.year}年·${t.month}月（按${{ day: "天", week: "周", tenday: "旬", month: "月" }[Game.settings.timeScale]}推进）" readonly></div>
        <div class="form-group"><label class="form-label">下阶段行动</label>
          <textarea class="txt-input" id="adv-act" style="min-height:88px" placeholder="接下来你想做什么、见谁、去哪里……&#10;留空则由 AI 自然推进"></textarea></div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="adv-ok">推进剧情 · 第${t.year}年·${t.month}月</button></div>`, { sheet: true });
    mask.querySelector("#adv-ok").addEventListener("click", () => {
      const act = mask.querySelector("#adv-act").value.trim();
      closeModal(mask);
      this.sendFree(act || "（请自然推进下一段剧情，可以引入新的事件、人物或地点）");
    });
  },

  /* 登场人物面板 */
  castSheet() {
    const st = Game.state;
    const known = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    const card = c => `<div class="char-card cast-list" data-npc="${c.id}"><div class="char-card-main">
      <div class="char-avatar">${c.emoji || "🧑"}</div>
      <div class="char-info"><div class="char-name-row"><span class="char-name">${Utils.esc(c.name)}</span>${c.location === st.location ? '<span class="char-tag same-place">📍 同地点</span>' : ""}</div>
      <div class="char-loc">📍 ${Utils.esc(Story.locName(c.location))}</div>
      <div class="char-desc">${Utils.esc(c.desc || "")}</div></div></div></div>`;
    openModal(`
      <div class="modal-head"><div class="modal-title">登场人物 <span class="set-state">${known.length + 1} 位</span></div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="cast-hero"><div class="ch-avatar">${st.player.avatar || "🧙"}</div>
          <div><div style="font-weight:700;font-family:var(--font-kai)">${Utils.esc(st.player.name)} <span class="set-state on">✔ 展示中</span></div>
          <div style="font-size:11px;color:var(--text-light);margin-top:3px">主角视角 · 推进主线剧情</div></div>
          <button class="set-row-btn" id="cast-profile" style="margin-left:auto">资料</button></div>
        <div class="world-group-title">已结识人物 <span class="wgt-count">${known.length}</span></div>
        <div class="cast-list">${known.map(card).join("") || '<div class="empty-tip" style="padding:16px">还没有结识的人</div>'}</div>
      </div>`, { sheet: true, onOpen: m => {
        m.querySelector("#cast-profile").addEventListener("click", () => { closeAllModals(); this.playerProfileModal(); });
        m.querySelectorAll(".char-card").forEach(el => el.addEventListener("click", () => { closeAllModals(); this.charDetailModal(el.dataset.npc); }));
      } });
  },

  /* 主控资料 */
  playerProfileModal() {
    const p = Game.state.player;
    const attrCells = GAME_DATA.ATTRS.map(a => `<div class="attr-cell"><span class="ac-name">${a.icon} ${a.name}</span><span class="ac-val">${p.attrs[a.key]}</span></div>`).join("");
    const courseRow = GAME_DATA.COURSES.map(c => `<span class="hud-attr">${c.icon}${c.name} <b>${p.courses[c.key] || 0}</b></span>`).join("");
    openModal(`
      <div class="modal-head"><div class="modal-title">👤 主控资料</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">立绘 / 头像</label>
          <div class="avatar-pick" id="pp-av">${["🧙", "🧙‍♀️", "🧑", "👩", "🧝", "🧚", "🦉", "⚡"].map(a => `<button data-a="${a}" class="${p.avatar === a ? "active" : ""}">${a}</button>`).join("")}</div>
          <p class="form-hint">✨ 复刻版以头像立绘呈现 · 支持跨档延续（本地保存）</p></div>
        <p style="font-size:12.5px;color:var(--text-light);line-height:1.8">${Utils.esc(p.name)} · ${p.gender} · ${p.blood} · ${p.house || "未分院"} · ${p.year}年级<br>魔杖：${Utils.esc(p.wand || "—")}<br>所在：${Utils.esc(Story.locName(Game.state.location))} · 第${Game.state.time.year}年${Game.state.time.month}月</p>
        <div class="set-group-title" style="padding-left:0">核心属性</div>
        <div class="attr-grid">${attrCells}
          <div class="attr-cell"><span class="ac-name">🪙 加隆</span><span class="ac-val">${p.galleons}</span></div>
          <div class="attr-cell"><span class="ac-name">⚡ 精力</span><span class="ac-val">${p.energy}/${p.maxEnergy || 5}</span></div>
          <div class="attr-cell"><span class="ac-name">🕳️ 黑魔法</span><span class="ac-val">${p.darkMagic || 0}</span></div>
        </div>
        <div class="set-group-title" style="padding-left:0">课程水平</div>
        <div class="hud-attrs" style="flex-wrap:wrap;gap:6px">${courseRow}</div>
        <div class="set-group-title" style="padding-left:0">🎒 背包</div>
        ${p.bag.length ? p.bag.map(it => `<span class="hud-attr" style="margin:2px">${it.icon}${it.name} ×${it.count}</span>`).join("") : '<div class="empty-box" style="padding:18px">背包空空如也</div>'}
      </div>
      <div class="modal-foot"><button class="btn-big" data-close>好的</button></div>`, { onOpen: m => {
        m.querySelectorAll("#pp-av button").forEach(b => b.addEventListener("click", () => {
          m.querySelectorAll("#pp-av button").forEach(x => x.classList.remove("active")); b.classList.add("active");
          p.avatar = b.dataset.a; Game.saveState(); this.renderHud(); Phone.render();
        }));
      } });
  },

  /* 留影 */
  async takePhoto() {
    if (this.busy) return;
    loading(true, "咔嚓——魔法显影中…");
    let caption = `${Story.locName(Game.state.location)} · 第${Game.state.time.year}年${Game.state.time.month}月的留念`;
    try {
      const recent = Game.state.feed.filter(f => f.text).slice(-3).map(f => f.text.slice(0, 50)).join("；");
      const r = await AI.chat([{ role: "system", content: `为当前剧情场景生成一张「拍立得照片」的一行图注（25字内，有画面感）。场景：${Story.locName(Game.state.location)}；近况：${recent || "刚入学"}。只输出图注。` }], {});
      caption = r.trim().slice(0, 40);
    } catch (e) { /* 模板兜底 */ }
    Game.state.photos.push({ id: Utils.uid(), caption, time: Phone.fmtTime(Utils.now()) });
    Game.addChronicle(`留影：${caption}`);
    Game.saveState(); loading(false);
    toast(`📷 已存入回忆 · ${caption}`);
  },

  /* 核心：请求 AI 推进剧情 */
  async aiTurn(userAction, extraContext) {
    if (this.busy) return;
    this.busy = true;
    $("#btn-advance").disabled = true;
    $$(".option-btn").forEach(b => b.disabled = true);
    try {
      // 时间推进
      const before = Game.state.time.month + Game.state.time.year * 12;
      Game.advanceTime();
      const after = Game.state.time.month + Game.state.time.year * 12;
      if (after !== before) {
        this.addFeed({ type: "sys", text: `— 第${Game.state.time.year}年 · ${Game.state.time.month}月 —` });
        Game.addChronicle(`时间来到第${Game.state.time.year}年${Game.state.time.month}月。`);
      }
      this.renderHud();

      // 事件卡模式（乙游）
      const isOtome = Game.settings.playMode === "otome";
      const holder = this.addFeed({ type: isOtome ? "event" : "narration", title: isOtome ? "✦ 当前剧情 ✦" : "", text: "" });
      const target = holder.classList.contains("event-card") ? holder.querySelector(".event-card-body") : holder;
      this.typer = new Typer(target);
      loading(true, "猫头鹰正在送信…");

      const cycleHint = `（本周期主线可进入事件数设定为 ${Game.settings.eventsPerCycle}，当前周期请围绕可进入的剧情节点展开）`;
      const msgs = Story.buildMessages(userAction, (extraContext || "") + cycleHint);

      const full = await AI.chat(msgs, {
        onDelta: (t, done) => {
          loading(false);
          // 流式只显示剧情部分
          const m = t.match(/【剧情】([\s\S]*?)(?=【(?:属性变化|登场人物|选项)】|$)/);
          this.typer.update(m ? m[1].trim() : t, done);
        }
      });
      this.typer.finish(); this.typer = null;

      const parsed = Story.parseReply(full);
      // 若无流式回调渲染过，确保正文已上屏
      target.textContent = parsed.story;
      // 把生成正文写回存档（刷新后不丢失）
      const lastItem = Game.state.feed[Game.state.feed.length - 1];
      if (lastItem && (lastItem.type === "narration" || lastItem.type === "event")) lastItem.text = parsed.story;
      Story.applyEffects(parsed);
      Game.addChronicle(`${userAction.slice(0, 30)}… → ${parsed.story.slice(0, 40)}…`);

      // 隐藏触发：禁书区 → 汤姆的日记
      if (Game.state.location === "restricted" && !Game.state.flagEvents.diary && /禁书区|日记/.test(full)) {
        Game.state.flagEvents.diary = true;
        Game.addChronicle("在禁书区捡到汤姆·里德尔的日记本。");
        this.addFeed({ type: "narration", text: "你在一排积灰的书架深处，踩到了什么。低头一看——一本黑色封皮的旧日记本躺在阴影里，封皮上烫着一行几乎褪色的字：T.M.里德尔。它安静得不像一件死物。" });
        Game.makeAppear(["wb_diary"]);
      }

      Game.state.options = parsed.options.slice(0, 4);
      Game.saveState();
      this.renderOptions();
      this.renderHud(); this.renderWorld();
      Voice.speak(parsed.story);
      Phone.npcProactiveMsg();
    } catch (e) {
      console.error(e);
      // 清理本次失败残留的空气泡
      const feedArr = Game.state.feed;
      const last = feedArr[feedArr.length - 1];
      if (last && (last.type === "narration" || last.type === "event") && !last.text) {
        feedArr.pop();
        const feedEl = $("#story-feed");
        if (feedEl.lastElementChild?.classList.contains("narration") || feedEl.lastElementChild?.classList.contains("event-card")) feedEl.lastElementChild.remove();
      }
      toast("生成失败：" + (e.message || e).toString().slice(0, 80));
      Game.state.options = ["继续前进", "观察四周", "找人聊聊"];
      this.renderOptions();
    } finally {
      loading(false);
      this.busy = false;
      $("#btn-advance").disabled = false;
      $$(".option-btn").forEach(b => b.disabled = false);
    }
  },

  finishEvent() {
    if (this.busy) return;
    Game.state.stats.eventsDone++;
    this.addFeed({ type: "sys", text: "🚩 你收束了这段剧情，故事翻开新的一页。" });
    Game.addChronicle("手动完结了一个事件。");
    const ev = Game.state.currentEvent; Game.state.currentEvent = null;
    this.aiTurn(`（我刚结束了一段剧情${ev ? "「" + ev.title + "」" : ""}，请开启新的剧情段落，可以引入新的地点、人物或事件钩子。）`);
  },

  rewind() {
    if (this.busy) return;
    // 移除最后一段 AI 叙事
    const feed = Game.state.feed;
    for (let i = feed.length - 1; i >= 0; i--) {
      if (["narration", "event"].includes(feed[i].type)) { feed.splice(i, 1); break; }
    }
    // 找回最近的用户输入
    let lastUser = null;
    for (let i = feed.length - 1; i >= 0; i--) { if (feed[i].role === "user") { lastUser = feed[i].text; break; } }
    this.renderStoryFeed();
    if (lastUser) this.aiTurn(lastUser, "（请重新演绎这一段，换一种展开方式。）");
    else toast("没有可重生的段落");
  },

  /* HUD */
  renderHud() {
    const p = Game.state.player;
    $("#hud-name").textContent = p.name;
    $("#hud-avatar").textContent = p.avatar || "🧙";
    $("#sbp-name").textContent = p.name;
    $("#scc-avatar").textContent = p.avatar || "🧙";
    $("#scc-name").textContent = p.name;
    $("#hud-attrs").innerHTML = `<span class="hud-attr">⚡<b>${p.energy}/${p.maxEnergy || 5}</b></span><span class="hud-attr">☺容貌 <b>${p.attrs.look}</b></span><span class="hud-attr">⚡体质 <b>${p.attrs.body}</b></span>`;
    $("#hud-loc").textContent = "📍 " + Story.locName(Game.state.location);
    $("#hud-time").textContent = `🕐 第${Game.state.time.year}年·${Game.state.time.month}月`;
    this.bindHudScroll();
  },

  /* 固定顶部状态栏：关闭后随下滑收走、回顶显示 */
  bindHudScroll() {
    const sc = $("#story-scroll"), hud = $(".story-hud");
    if (!sc || !hud) return;
    if (this._hudBound) { hud.classList.toggle("hud-auto", !Game.settings.fixedHud); return; }
    this._hudBound = true;
    sc.addEventListener("scroll", () => {
      if (Game.settings.fixedHud) { hud.classList.remove("hud-hidden"); return; }
      hud.classList.toggle("hud-auto", true);
      hud.classList.toggle("hud-hidden", sc.scrollTop > 90);
    }, { passive: true });
  },

  attrModal() {
    const p = Game.state.player;
    const rows = GAME_DATA.ATTRS.map(a => `
      <div class="set-row">
        <div class="set-row-top"><span class="set-name">${a.icon} ${a.name} <small>${a.desc}</small></span><b style="color:var(--accent);font-size:18px">${p.attrs[a.key]}</b></div>
        <div class="meter"><div class="meter-fill" style="width:${p.attrs[a.key]}%"></div></div>
      </div>`).join("");
    const courses = GAME_DATA.COURSES.map(c => `<span class="hud-attr">${c.icon}${c.name} <b>${p.courses[c.key] || 0}</b></span>`).join("");
    openModal(`
      <div class="modal-head"><div class="modal-title">📊 ${Utils.esc(p.name)} 的状态</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <p style="font-size:12px;color:var(--text-light);line-height:1.8">${p.gender} · ${p.blood} · ${p.house || "未分院"} · ${p.year}年级<br>魔杖：${Utils.esc(p.wand || "—")}<br>所在：${Utils.esc(Story.locName(Game.state.location))} · 第${Game.state.time.year}年${Game.state.time.month}月<br>🪙 加隆 ${p.galleons} · ⚡ 精力 ${p.energy}/${p.maxEnergy || 5} · 🕳️ 黑魔法 ${p.darkMagic || 0}<br>行动 ${Game.state.stats.turns} 次 · 事件 ${Game.state.stats.eventsDone} 个</p>
        <div style="margin-top:8px">${rows}</div>
        <div class="set-group-title" style="padding-left:0">课程水平</div>
        <div class="hud-attrs" style="flex-wrap:wrap;gap:6px">${courses}</div>
      </div>`);
  },

  /* 地图（搜索 + 分类 + 地标 tag） */
  mapModal() {
    const all = [...GAME_DATA.LOCATIONS, ...Game.state.customLocations];
    const groups = [["全部", () => true], ["霍格沃茨", l => !["kings_cross", "diagon", "hogsmeade"].includes(l.key) && !l.custom], ["霍格莫德村", l => l.key === "hogsmeade"], ["对角巷", l => l.key === "diagon"], ["大世界", l => ["kings_cross", "diagon", "hogsmeade"].includes(l.key) || l.custom]];
    let curGroup = "全部", kw = "";
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🗺️ 修改当前地点</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="sub-search" style="margin:0 0 8px"><span>🔍</span><input id="mp-q" placeholder="搜索地标"><span class="set-state" id="mp-count">0/64</span></div>
        <div class="rg-filter" id="mp-groups">${groups.map(g => `<button data-g="${g[0]}" class="${g[0] === curGroup ? "active" : ""}">${g[0]}</button>`).join("")}</div>
        <div id="mp-list" style="margin-top:8px"></div>
        <button class="btn-big ghost" id="map-add" style="margin-top:12px">＋ 添加私人地点</button>
      </div>`);
    const renderList = () => {
      const gf = groups.find(g => g[0] === curGroup)[1];
      const items = all.filter(l => gf(l) && (!kw || l.name.includes(kw)));
      mask.querySelector("#mp-count").textContent = `${items.length}/${all.length}`;
      mask.querySelector("#mp-list").innerHTML = items.map(l => `
        <button class="set-row-btn" data-loc="${l.key}" style="display:block;width:100%;text-align:left;margin-bottom:7px;padding:10px 14px;border-radius:12px;${Game.state.location === l.key ? "background:var(--accent);color:#FFF8EC;border-color:var(--accent)" : ""}">${l.emoji || "📍"} ${Utils.esc(l.name)}${Game.state.location === l.key ? " ✓" : ""}${l.custom ? " ·（私人）" : ""}</button>`).join("");
      mask.querySelectorAll("[data-loc]").forEach(b => b.addEventListener("click", () => {
        Game.state.location = b.dataset.loc;
        Game.saveState(); closeModal(mask);
        this.addFeed({ type: "sys", text: `→ 你来到了 ${Story.locName(Game.state.location)}` });
        const l = all.find(x => x.key === Game.state.location);
        if (l) this.addFeed({ type: "narration", text: `【场景】${l.desc || ""}` });
        this.renderHud(); this.renderWorld();
      }));
    };
    renderList();
    mask.querySelector("#mp-q").addEventListener("input", e => { kw = e.target.value.trim(); renderList(); });
    mask.querySelectorAll("#mp-groups button").forEach(b => b.addEventListener("click", () => {
      mask.querySelectorAll("#mp-groups button").forEach(x => x.classList.remove("active")); b.classList.add("active");
      curGroup = b.dataset.g; renderList();
    }));
    mask.querySelector("#map-add").addEventListener("click", () => { closeModal(mask); this.addLocationModal(); });
  },

  addLocationModal() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">📍 新地点</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">地点名</label><input class="txt-input" id="loc-name" placeholder="如：八楼的有求必应屋"></div>
        <div class="form-group"><label class="form-label">描述</label><textarea class="txt-input" id="loc-desc" placeholder="这个地点的氛围与用途…"></textarea></div>
        <p class="form-hint">保存后可在地图中前往；地点会加入「我的私人地图」，跨存档可用。</p>
      </div>
      <div class="modal-foot"><button class="btn-big" id="loc-ok">保存地点</button></div>`);
    mask.querySelector("#loc-ok").addEventListener("click", () => {
      const name = mask.querySelector("#loc-name").value.trim();
      if (!name) return toast("请填写地点名");
      const desc = mask.querySelector("#loc-desc").value.trim();
      const key = "custom_" + Utils.uid();
      Game.state.customLocations.push({ key, name, emoji: "📍", desc, custom: true });
      try {
        const lib = JSON.parse(localStorage.getItem("hws_maplib") || "[]");
        lib.push({ key, name, emoji: "📍", desc });
        localStorage.setItem("hws_maplib", JSON.stringify(lib));
      } catch (e) {}
      Game.saveState(); closeModal(mask);
      toast("已加入私人地图");
    });
  },

  /* ════════ 手机页（见 phone.js） ════════ */

  /* ════════ 世界页 ════════ */
  bindWorld() {
    $("#btn-new-npc").addEventListener("click", () => this.npcModal());
    $("#btn-world-more").addEventListener("click", () => this.worldSettingsModal());
    $("#btn-relgraph").addEventListener("click", () => this.relationGraphModal());
    $("#btn-favimport").addEventListener("click", () => this.favImportDrawer());
  },

  unlockHint(c) {
    if (c.year === 1) return "第1年开学季自动登场。";
    if ((c.frequent || []).includes("kings_cross")) return "9月1日站台的送行剧情中有机会结识。";
    if (c.house && /院长|教授|校长|幽灵/.test(c.house)) return "常驻城堡，随剧情推进登场。";
    if (c.year === 0) return "随剧情推进自动登场。";
    return `第${c.year}年前后随剧情登场。`;
  },

  renderWorld(query = "") {
    const st = Game.state;
    $("#world-subtitle").textContent = `第${st.time.year}年·${st.time.month}月 · 已登场 ${this.appearedCount()} 人 · 未登场 ${this.unappearedCount()} 人`;
    const body = $("#world-body");
    this._wCollapsed = this._wCollapsed || {};
    const card = c => {
      const same = c.location === st.location && c.appeared;
      if (!c.appeared) return `<div class="char-card char-card-locked" data-npc="${c.id}">
        <div class="char-card-main">
          <div class="char-avatar lock-veil">${c.emoji || "🧑"}</div>
          <div class="char-info">
            <div class="char-name-row"><span class="char-name">？？？</span><span class="char-tag">🔒 未登场</span></div>
            <div class="char-desc">${Utils.esc(c.unlock || this.unlockHint(c))}</div>
          </div>
        </div></div>`;
      return `<div class="char-card" data-npc="${c.id}">
        <div class="char-card-main">
          <div class="char-avatar">${c.emoji || "🧑"}</div>
          <div class="char-info">
            <div class="char-name-row"><span class="char-name">${Utils.esc(c.name)}</span>${c.created ? '<span class="char-tag">自建</span>' : ""}${same ? '<span class="char-tag same-place" style="margin-left:auto">📍 同地点</span>' : ""}</div>
            <div class="char-rel">${Utils.esc(c.relation || "关系未知")}</div>
            <div class="char-loc">📍 ${Utils.esc(Story.locName(c.location))}</div>
            <div class="char-desc">${Utils.esc(c.desc || "")}</div>
          </div>
        </div></div>`;
    };
    const filt = arr => arr.filter(c => !query || c.name.includes(query) || (c.relation || "").includes(query) || (c.desc || "").includes(query) || Story.locName(c.location).includes(query));
    const grp = (title, arr, key) => {
      const items = filt(arr);
      const collapsed = !!this._wCollapsed[key];
      return `<div class="world-group-title ${collapsed ? "collapsed" : ""}" data-g="${key}">${title} <span class="wgt-count">${items.length}/${arr.length}</span><span class="wgt-chev">▾</span></div>` +
        (collapsed ? "" : items.map(card).join("") || `<div class="empty-tip" style="padding:14px">无匹配</div>`);
    };
    let html = "";
    if (Game.settings.world.group) {
      html += grp("未登场人物", Game.unappearedChars(), "un");
      html += grp("已登场人物", Game.appearedChars(), "ap");
    } else {
      html += filt(st.chars).map(card).join("");
    }
    body.innerHTML = html;
    body.querySelectorAll(".char-card").forEach(el => el.addEventListener("click", () => this.charDetailModal(el.dataset.npc)));
    body.querySelectorAll(".world-group-title").forEach(t => t.addEventListener("click", () => {
      this._wCollapsed[t.dataset.g] = !this._wCollapsed[t.dataset.g];
      this.renderWorld(query);
    }));
  },
  appearedCount() { return Game.state.chars.filter(c => c.appeared).length; },
  unappearedCount() { return Game.state.chars.filter(c => !c.appeared).length; },

  charDetailModal(id) {
    const c = Game.getChar(id);
    if (!c) return;
    if (!c.appeared) return toast("TA 尚未在剧情中登场");
    const attrs = GAME_DATA.NPC_ATTRS.map(a => `<span>${a.icon}${a.name} <b>${(c.attrs || {})[a.key] ?? "—"}</b></span>`).join("");
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">${c.emoji || "🧑"} ${Utils.esc(c.name)}</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="attr-grid" style="margin-top:4px">
          <div class="attr-cell"><span class="ac-name">学院/身份</span><span class="ac-val" style="font-size:13px">${Utils.esc(c.house || "—")}</span></div>
          <div class="attr-cell"><span class="ac-name">血统</span><span class="ac-val" style="font-size:13px">${Utils.esc(c.blood || "—")}</span></div>
        </div>
        <p style="font-size:13px;line-height:1.9;font-family:var(--font-kai)">${Utils.esc(c.desc || "")}</p>
        <div class="char-attrs-mini" style="margin-top:10px">${attrs}</div>
        <div style="margin-top:12px">
          <div style="font-size:12px;color:var(--text-light)">💗 爱慕值</div>
          <div class="meter"><div class="meter-fill" style="width:${Utils.clamp(c.love || 0, 0, 100)}%"></div></div>
          <div style="font-size:12px;color:var(--text-light);margin-top:8px">🤝 友善值</div>
          <div class="meter"><div class="meter-fill" style="width:${Utils.clamp(c.friend || 0, 0, 100)}%"></div></div>
          <div style="font-size:12px;color:var(--text-light);margin-top:10px">TA 对你的看法：${Utils.esc(c.relation || "关系未知")}</div>
          <div style="font-size:12px;color:var(--text-light)">位于：${Utils.esc(Story.locName(c.location))}</div>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn-big ghost" id="cd-msg">✉️ 发短讯</button>
        ${c.created ? '<button class="btn-big danger" id="cd-del">移除</button>' : ""}
      </div>`);
    mask.querySelector("#cd-msg")?.addEventListener("click", () => {
      closeModal(mask); this.switchPage("phone"); Phone.open("chat");
      setTimeout(() => Phone.openChat(id), 60);
    });
    mask.querySelector("#cd-del")?.addEventListener("click", () => {
      if (Game.settings.world.deleteAffectsPlot) {
        Game.addChronicle(`${c.name}离开了你的故事，不再登场。`);
        this.addFeed({ type: "sys", text: `（${c.name} 从你的故事中离场了。剧情会交代 TA 的去向。）` });
      }
      Game.state.chars = Game.state.chars.filter(x => x.id !== id);
      Game.saveState(); closeModal(mask); this.renderWorld();
      toast("已移除");
    });
  },

  /* 关系图 */
  relationGraphModal() {
    const appeared = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    if (!appeared.length) return toast("还没有认识任何人");
    const tones = GAME_DATA.REL_TONES;
    const rels = Game.state.relations || [];
    const toneOf = c => {
      const r = rels.find(x => x.b === c.id || x.a === c.id);
      if (r) return tones.find(t => t.key === r.tone) || tones[3];
      if ((c.love || 0) >= 50) return tones[1];
      if ((c.opinion ?? 0) >= 30 || (c.friend || 0) >= 50) return tones[2];
      if ((c.opinion ?? 0) <= -30) return tones[5];
      return tones[3];
    };
    const n = appeared.length, cx = 160, cy = 190, R = Math.min(140, 46 + n * 7);
    const pos = appeared.map((c, i) => {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { c, x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang) };
    });
    const lines = pos.map(p => {
      const t = toneOf(p.c);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" stroke="${t.color}" stroke-width="1.6" stroke-dasharray="5 4" opacity=".65"/><circle cx="${(cx + p.x) / 2}" cy="${(cy + p.y) / 2}" r="4" fill="${t.color}"/>`;
    }).join("");
    const nodes = pos.map(p => `<g class="rg-node" data-id="${p.c.id}"><circle cx="${p.x}" cy="${p.y}" r="21" fill="#FFFDF7" stroke="${toneOf(p.c).color}" stroke-width="2.2"/><text x="${p.x}" y="${p.y + 6}" text-anchor="middle" font-size="17">${p.c.emoji || "🧑"}</text><text x="${p.x}" y="${p.y + 36}" text-anchor="middle" font-size="9.5" fill="#4A3B2A">${Utils.esc(p.c.name.slice(0, 5))}</text></g>`).join("");
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🕸️ 人物关系图</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="rg-filter" id="rg-legend">${tones.map(t => `<span style="font-size:11px;color:var(--text-light)"><span class="tone-dot" style="background:${t.color}"></span> ${t.name}</span>`).join("")}</div>
        <div class="relgraph-wrap"><svg viewBox="0 0 320 380">
          <circle cx="${cx}" cy="${cy}" r="26" fill="#8B5A2B"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-size="15" fill="#FFF8EC">主角</text>
          ${lines}${nodes}
        </svg></div>
        <p class="form-hint">虚线颜色代表关系基调 · 点击头像查看详情 · ❤ AI 梳理与新建关系见下方</p>
        <div style="display:flex;gap:8px">
          <button class="btn-big ghost" id="rg-add" style="margin-top:0">＋ 新建关系</button>
          <button class="btn-big ghost" id="rg-ai" style="margin-top:0">✨ AI 梳理</button>
        </div>
      </div>`, { onOpen: m => {
        m.querySelectorAll(".rg-node").forEach(nd => nd.addEventListener("click", () => { closeModal(m); this.charDetailModal(nd.dataset.id); }));
        m.querySelector("#rg-add").addEventListener("click", () => { closeModal(m); this.relationAddModal(); });
        m.querySelector("#rg-ai").addEventListener("click", async () => {
          loading(true, "正在梳理关系网…");
          try {
            const brief = Game.appearedChars().map(c => `${c.name}(看法${c.opinion},关系:${c.relation})`).join("；");
            const r = await AI.chat([{ role: "system", content: `根据以下人物关系数据，用一段120字内的话梳理主角的人际网络（谁亲近、谁疏远、潜在纠葛）：${brief}` }], {});
            closeModal(m);
            openModal(`<div class="modal-head"><div class="modal-title">✨ AI 关系梳理</div><button class="modal-close" data-close>✕</button></div><div class="modal-body"><div class="post-body">${Utils.esc(r.trim())}</div></div>`);
          } catch (e) { toast("生成失败：" + (e.message || "").slice(0, 40)); }
          finally { loading(false); }
        });
      } });
  },

  relationAddModal() {
    const opts = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    if (opts.length < 1) return toast("还没有认识任何人");
    let tone = "know";
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">＋ 新建人物关系</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">人物 A</label><select class="txt-input" id="ra-a"><option value="me">主角（${Utils.esc(Game.state.player.name)}）</option>${opts.map(c => `<option value="${c.id}">${Utils.esc(c.name)}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">人物 B</label><select class="txt-input" id="ra-b">${opts.map(c => `<option value="${c.id}">${Utils.esc(c.name)}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">关系称呼</label><input class="txt-input" id="ra-label" placeholder="如：青梅竹马 / 宿敌 / 表兄妹"></div>
        <div class="form-group"><label class="form-label">关系基调</label>
          <div class="rg-filter" id="ra-tone">${GAME_DATA.REL_TONES.map(t => `<button data-t="${t.key}" class="${t.key === tone ? "active" : ""}"><span class="tone-dot" style="background:${t.color}"></span> ${t.name}</button>`).join("")}</div></div>
        <div class="form-group"><label class="form-label">备注（200字内）</label><textarea class="txt-input" id="ra-note" style="min-height:60px" maxlength="200"></textarea></div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="ra-ok">保存关系</button></div>`);
    mask.querySelectorAll("#ra-tone button").forEach(b => b.addEventListener("click", () => {
      mask.querySelectorAll("#ra-tone button").forEach(x => x.classList.remove("active")); b.classList.add("active"); tone = b.dataset.t;
    }));
    mask.querySelector("#ra-ok").addEventListener("click", () => {
      const a = mask.querySelector("#ra-a").value, bId = mask.querySelector("#ra-b").value;
      const label = mask.querySelector("#ra-label").value.trim();
      if (!label) return toast("填写关系称呼");
      (Game.state.relations || (Game.state.relations = [])).push({ a, b: bId, label, tone, note: mask.querySelector("#ra-note").value.trim() });
      if (a === "me") { const c = Game.getChar(bId); if (c) c.relation = label; }
      Game.saveState(); closeModal(mask); this.renderWorld(); toast("关系已保存");
    });
  },

  /* 从收藏引入角色 */
  favImportDrawer() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">⭐ 从收藏引入角色</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="empty-box"><span class="eb-icon">⭐</span>收藏夹还是空的<br>导入角色 JSON 即可批量引入</div>
        <button class="btn-big ghost" id="fi-file-btn">📥 导入角色 JSON</button>
        <button class="btn-big ghost" id="fi-go" style="margin-top:8px">🏪 去社区广场逛逛</button>
        <input type="file" id="fi-file" accept=".json" style="display:none">
        <p class="form-hint">格式：[{ "name":"…", "desc":"…", "house":"…" }]，与原作社区收藏互通（复刻版支持本地 JSON）。</p>
      </div>`, { sheet: true });
    mask.querySelector("#fi-go").addEventListener("click", () => { closeModal(mask); toast("社区广场为原作在线特性，复刻版用 JSON 导入"); });
    mask.querySelector("#fi-file-btn").addEventListener("click", () => mask.querySelector("#fi-file").click());
    mask.querySelector("#fi-file").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const arr = JSON.parse(rd.result);
          const list = Array.isArray(arr) ? arr : [arr];
          let n = 0;
          list.forEach(x => {
            if (!x.name) return;
            Game.state.chars.push(Game.normalizeChar({
              id: "npc_fav_" + Utils.uid(), name: x.name, emoji: x.emoji || "⭐",
              house: x.house || "—", year: x.year || 1, blood: x.blood || "—",
              attrs: x.attrs || { charm: 50, wit: 50, morality: 50, dark: 10 },
              love: x.love || 0, friend: x.friend || 0, opinion: 0, relation: x.relation || "关系未知", appeared: true, created: true,
              frequent: x.frequent || ["corridor"], location: x.location || "corridor", desc: x.desc || "从收藏引入的角色。"
            }));
            n++;
          });
          Game.saveState(); closeModal(mask); this.renderWorld(); toast(`已引入 ${n} 位角色`);
        } catch (err) { toast("JSON 解析失败"); }
      };
      rd.readAsText(f);
    });
  },

  worldSettingsModal() {
    const w = Game.settings.world;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🌍 世界设置</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="set-row">
          <div class="set-row-top"><span class="set-name">按登场分组</span>
            <label class="switch"><input type="checkbox" id="ws-group" ${w.group ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label></div>
          <div class="set-desc">开启后分为「未登场 / 已登场」两组，可折叠查看。</div>
        </div>
        <div class="set-row">
          <div class="set-row-top"><span class="set-name">人物详情优先透明立绘</span>
            <label class="switch"><input type="checkbox" id="ws-portrait" ${w.transparentPortrait ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label></div>
          <div class="set-desc">开启：点开人物详情优先展示透明立绘，透出世界背景。</div>
        </div>
        <div class="set-row">
          <div class="set-row-top"><span class="set-name">删除是否影响剧情</span>
            <label class="switch"><input type="checkbox" id="ws-del" ${w.deleteAffectsPlot ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label></div>
          <div class="set-desc">开启：移除后剧情会交代去向，且不再登场。</div>
        </div>
        <div class="set-row">
          <div class="set-name">世界背景</div>
          <div class="set-desc">默认跟随游玩背景；单独选择后仅影响世界页。</div>
          <div class="set-ctrl"><div class="seg">
            <button data-bg="follow" class="${w.bg === "follow" ? "active" : ""}">跟随游玩</button>
            <button data-bg="plain" class="${w.bg === "plain" ? "active" : ""}">纯色</button>
            <button data-bg="none" class="${w.bg === "none" ? "active" : ""}">无背景</button>
            <button data-bg="upload" class="${w.bg === "upload" ? "active" : ""}">上传</button>
          </div></div>
        </div>
      </div>`);
    mask.querySelectorAll(".switch input").forEach(sw => sw.addEventListener("change", () => {
      w.group = mask.querySelector("#ws-group").checked;
      w.transparentPortrait = mask.querySelector("#ws-portrait").checked;
      w.deleteAffectsPlot = mask.querySelector("#ws-del").checked;
      Game.saveSettings(); this.renderWorld();
    }));
    mask.querySelectorAll("[data-bg]").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.bg === "upload") {
        const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
        inp.onchange = () => {
          const f = inp.files[0]; if (!f) return;
          const rd = new FileReader();
          rd.onload = () => {
            try { localStorage.setItem("hws_worldbg", rd.result); } catch (e) { return toast("图片过大，换一张试试"); }
            w.bg = "upload"; Game.saveSettings(); this.applyWorldBg(); closeModal(mask); toast("世界背景已更新");
          };
          rd.readAsDataURL(f);
        };
        inp.click(); return;
      }
      w.bg = b.dataset.bg; Game.saveSettings(); this.applyWorldBg();
      mask.querySelectorAll("[data-bg]").forEach(x => x.classList.toggle("active", x === b));
    }));
  },

  applyWorldBg() {
    const w = Game.settings.world;
    const page = $("#page-world");
    page.style.background = "";
    if (w.bg === "plain") page.style.background = "#EFE8D8";
    if (w.bg === "none") page.style.background = "#FFFDF7";
    if (w.bg === "upload") {
      const bg = localStorage.getItem("hws_worldbg");
      if (bg) page.style.cssText += `background-image:url(${bg});background-size:cover;background-position:center;`;
    }
  },

  /* 新建 NPC（完整表单） */
  npcModal() {
    const locOptions = [...GAME_DATA.LOCATIONS, ...Game.state.customLocations].map(l => `<option value="${l.key}">${l.name}</option>`).join("");
    const AVS = ["🌟", "🧹", "🔮", "🦉", "🕯️", "🪶", "🐉", "🌙"];
    let avatar = AVS[0], attack = false;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">新建NPC</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">头像</label><div class="avatar-pick" id="np-av">${AVS.map(a => `<button data-a="${a}" class="${a === avatar ? "active" : ""}">${a}</button>`).join("")}</div>
          <p class="form-hint">✨ 复刻版支持 emoji 头像（原作另支持 AI 生图）</p></div>
        <div class="form-group"><label class="form-label">姓名</label><input class="txt-input" id="npc-name" placeholder="TA 的名字"></div>
        <div class="form-group"><label class="form-label">与你的关系</label><input class="txt-input" id="npc-rel" placeholder="如：同院学姐 / 对角巷店主 / 神秘转学生"></div>
        <div class="form-group"><label class="form-label">攻略</label>
          <div class="seg" id="np-atk"><button data-v="0" class="active">不可攻略</button><button data-v="1">可攻略</button></div></div>
        <div class="form-group"><label class="form-label">爱慕值 / 友善值（0-100）</label>
          <div class="num-inputs"><div class="num-field"><label>💗 爱慕值</label><input type="number" id="np-love" min="0" max="100" value="0"></div><div class="num-field"><label>🤝 友善值</label><input type="number" id="np-friend" min="0" max="100" value="0"></div></div></div>
        <div class="form-group"><label class="form-label">外貌</label><textarea class="txt-input" id="npc-look" style="border-style:dashed;min-height:60px" placeholder="（选填）发色、身形、气质…"></textarea></div>
        <div class="form-group"><label class="form-label">背景故事</label><textarea class="txt-input" id="npc-desc" style="border-style:dashed;min-height:60px" placeholder="身世、性格、与你的潜在交集……"></textarea></div>
        <div class="form-group"><label class="form-label">语音音色</label>
          <select class="txt-input" id="np-voice">${["默认", "温柔女声", "清朗少年", "低沉男声", "活泼少女", "慵懒青年"].map(v => `<option>${v}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">TA 对你的看法</label><input class="txt-input" id="npc-view" placeholder="如：素不相识 / 传闻中的怪人…" style="border-style:dashed"></div>
        <div class="form-group"><label class="form-label">当前所在地点</label>
          <select class="txt-input" id="npc-loc"><option value="">自动（随常去地点最高权重分配）</option>${locOptions}</select></div>
        <div class="form-group"><label class="form-label">常去地点 <small style="color:var(--text-light)">（可多选，平时优先落在最高权重地标，转时间周期时按权重比例轮换）</small></label>
          <div id="npc-freq" style="display:flex;flex-wrap:wrap;gap:6px">
            ${[...GAME_DATA.LOCATIONS.slice(0, 12), ...Game.state.customLocations].map((l, i) => `<button type="button" class="set-row-btn npc-freq-btn ${i < 3 ? "active" : ""}" data-k="${l.key}" style="${i < 3 ? "background:var(--accent);color:#FFF8EC" : ""}">${l.name}</button>`).join("")}
          </div></div>
        <div class="form-group"><label class="form-label">属性（四维）</label>
          <div class="attr-grid">
            ${GAME_DATA.NPC_ATTRS.map(a => `<div class="attr-cell"><span class="ac-name">${a.icon} ${a.name}</span><input type="number" class="txt-input npc-attr" data-k="${a.key}" value="50" style="width:64px;padding:6px"></div>`).join("")}
          </div></div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="npc-ok">✓ 新建NPC</button></div>`);
    mask.querySelectorAll("#np-av button").forEach(b => b.addEventListener("click", () => { mask.querySelectorAll("#np-av button").forEach(x => x.classList.remove("active")); b.classList.add("active"); avatar = b.dataset.a; }));
    mask.querySelectorAll("#np-atk button").forEach(b => b.addEventListener("click", () => { mask.querySelectorAll("#np-atk button").forEach(x => x.classList.remove("active")); b.classList.add("active"); attack = b.dataset.v === "1"; }));
    mask.querySelectorAll(".npc-freq-btn").forEach(b => b.addEventListener("click", () => {
      b.classList.toggle("active");
      b.style.background = b.classList.contains("active") ? "var(--accent)" : "";
      b.style.color = b.classList.contains("active") ? "#FFF8EC" : "";
    }));
    mask.querySelector("#npc-ok").addEventListener("click", () => {
      const name = mask.querySelector("#npc-name").value.trim();
      if (!name) return toast("请填写姓名");
      const attrs = {};
      mask.querySelectorAll(".npc-attr").forEach(i => attrs[i.dataset.k] = Utils.clamp(parseInt(i.value) || 50, 0, 100));
      const frequent = [...mask.querySelectorAll(".npc-freq-btn.active")].map(b => b.dataset.k);
      const look = mask.querySelector("#npc-look").value.trim();
      const desc = mask.querySelector("#npc-desc").value.trim();
      const npc = {
        id: "npc_custom_" + Utils.uid(), name, emoji: avatar,
        house: mask.querySelector("#npc-rel").value.trim() || "—", year: 1, blood: "—",
        attrs, love: Utils.clamp(parseInt(mask.querySelector("#np-love").value) || 0, 0, 100),
        friend: Utils.clamp(parseInt(mask.querySelector("#np-friend").value) || 0, 0, 100),
        attack, voice: mask.querySelector("#np-voice").value,
        opinion: 0, relation: mask.querySelector("#npc-view").value.trim() || "关系未知", appeared: true, created: true,
        location: mask.querySelector("#npc-loc").value || (frequent[0] || Game.state.location),
        frequent, desc: (desc || "一位新出现在你生命中的巫师。") + (look ? "（" + look + "）" : "")
      };
      Game.state.chars.push(npc);
      Game.addChronicle(`一位新人物加入了你的世界：${name}。`);
      Game.saveState(); closeModal(mask); this.renderWorld(); Phone.render();
      toast(`${name} 已进入你的世界`);
    });
  },

  /* ════════ 设置页 ════════ */
  bindSettings() {
    $("#settings-tabs").addEventListener("click", e => {
      const b = e.target.closest(".stab"); if (!b) return;
      $$(".stab").forEach(x => x.classList.toggle("active", x === b));
      this.renderSettings(b.dataset.tab);
    });
    $("#settings-search-input").addEventListener("input", e => {
      const q = e.target.value.trim();
      const cur = document.querySelector(".stab.active");
      this.renderSettings(cur ? cur.dataset.tab : "ai", q);
    });
    $("#btn-slots").addEventListener("click", () => this.slotsModal());
    $("#btn-sync").addEventListener("click", () => this.syncModal());
    $("#btn-exit").addEventListener("click", () => {
      openModal(`<div class="modal-head"><div class="modal-title">退出确认</div><button class="modal-close" data-close>✕</button></div>
        <div class="modal-body"><p style="line-height:1.9;font-size:14px">进度已自动保存。要回到欢迎页吗？</p></div>
        <div class="modal-foot"><button class="btn-big ghost" data-close>继续游玩</button><button class="btn-big" id="exit-ok">退出</button></div>`)
        .querySelector("#exit-ok").addEventListener("click", () => { closeAllModals(); $("#main-app").classList.remove("active"); $("#welcome-screen").classList.add("active"); });
    });
  },

  renderSettings(tab = "ai", query = "") {
    const body = $("#settings-body");
    const s = Game.settings;
    const filter = t => !query || t.includes(query);
    /* 行构建器 */
    const row = (name, stateHtml, desc, q) => `
      <div class="set-row" ${filter(q || name) ? "" : 'style="display:none"'}>
        <div class="set-row-top"><span class="set-name">${name}</span>${stateHtml || ""}</div>
        ${desc ? `<div class="set-desc">${desc}</div>` : ""}
      </div>`;

    if (tab === "ai") {
      body.innerHTML = `
      <div class="set-card">
        <div class="set-group-title">🔮 AI 引擎</div>
        ${row("AI 线路", "", `AI 费用走你自己的中转站，不扣平台币；本复刻版完全免费，自带 API 即可无限游玩。`, "AI 线路 api 中转")
          .replace('<div class="set-row-top">', `<div class="set-row-top">`)}
        <div class="set-ctrl">
          <div class="radio-cards">
            <div class="radio-card" id="line-uu"><span class="rc-icon">🪙</span><div><div class="rc-name">UU币（平台计费）</div><div style="font-size:11px;color:var(--text-light)">原作平台线路 · 本复刻版不可用</div></div></div>
            <div class="radio-card active" id="line-self"><span class="rc-icon">🔌</span><div><div class="rc-name">自接 API</div><div style="font-size:11px;color:var(--text-light)">已选中 · 免费游玩</div></div><span class="rc-check">✓</span></div>
          </div>
        </div>
        <div class="set-row" style="margin-top:8px">
          <div class="set-row-top"><span class="set-name">自接 API 配置</span><span class="set-state on">已配置 ${Utils.esc(s.apiModel)}</span></div>
          <div class="set-ctrl">
            <div class="form-group"><label class="form-label">接口地址（OpenAI 兼容）</label><input class="txt-input" id="api-url" value="${Utils.esc(s.apiBaseUrl)}" placeholder="https://…/v1"></div>
            <div class="form-group"><label class="form-label">API 密钥</label><input class="txt-input" id="api-key" type="password" value="${Utils.esc(s.apiKey)}" placeholder="sk-…（仅保存在本机浏览器）"></div>
            <div class="form-group"><label class="form-label">模型名称</label>
              <div style="display:flex;gap:6px">
                <input class="txt-input" id="api-model" value="${Utils.esc(s.apiModel)}" placeholder="glm-4.5-air" style="flex:1">
                <button class="set-row-btn" id="api-fetch-models" style="flex-shrink:0;white-space:nowrap">⟳ 获取模型</button>
              </div>
              <select class="txt-input" id="api-model-select" style="display:none;margin-top:6px"></select>
              <p class="form-hint" id="api-model-note">填好地址与密钥后点「获取模型」，自动拉取可用模型列表。</p>
            </div>
            <div class="form-group"><label class="form-label">快速预设</label>
              <div class="seg" style="flex-wrap:wrap" id="api-presets">
                ${GAME_DATA.API_PRESETS.map(p => `<button data-i="${GAME_DATA.API_PRESETS.indexOf(p)}" title="${Utils.esc(p.note)}">${Utils.esc(p.name)}</button>`).join("")}
              </div>
              <p class="form-hint" id="preset-note"></p>
            </div>
            <button class="btn-big ghost" id="api-test">测试连接</button>
            <button class="btn-big" id="api-save">保存配置</button>
          </div>
        </div>
        <div class="set-row">
          <div class="set-row-top"><span class="set-name">剧本解锁</span><span class="set-state on">✓ 已解锁</span></div>
          <div class="set-desc">复刻版完全免费，无需 UU币 解锁，直接游玩。</div>
        </div>
        <div class="set-row">
          <div class="set-row-top"><span class="set-name">AI 温度</span><span class="set-state">${s.temperature <= 0.4 ? "稳定" : s.temperature >= 1.0 ? "创意" : "默认"}</span></div>
          <div class="set-desc">同时影响主剧情生成的随机性与叙事中 NPC 对话风格；较低更稳定克制，较高更有创意与个性。</div>
          <div class="set-ctrl slider-wrap">
            <span class="sl-label">稳定</span>
            <input type="range" id="temp-slider" min="0" max="14" value="${Math.round((s.temperature - 0.2) / 1.0 * 10)}">
            <span class="sl-label">创意</span>
            <span class="set-state" id="temp-state">${s.temperature <= 0.4 ? "稳定" : s.temperature >= 1.0 ? "创意" : "默认"} · ${s.temperature}</span>
          </div>
        </div>
      </div>`;
      body.querySelectorAll("#api-presets button").forEach(b => b.addEventListener("click", () => {
        const p = GAME_DATA.API_PRESETS[b.dataset.i];
        body.querySelector("#api-url").value = p.baseUrl;
        body.querySelector("#api-model").value = p.model;
        body.querySelector("#preset-note").textContent = `💡 ${p.note}`;
      }));
      body.querySelector("#line-uu").addEventListener("click", () => toast("复刻版不提供平台计费线路，请使用自接 API"));
      body.querySelector("#api-fetch-models").addEventListener("click", async () => {
        this.saveApiConfig(body);
        const btn = body.querySelector("#api-fetch-models");
        const note = body.querySelector("#api-model-note");
        btn.disabled = true; btn.textContent = "获取中…";
        try {
          const models = await AI.listModels();
          if (!models.length) throw new Error("返回的模型列表为空，请手填模型名");
          const sel = body.querySelector("#api-model-select");
          sel.style.display = "block";
          sel.innerHTML = models.map(m => `<option value="${Utils.esc(m)}" ${m === Game.settings.apiModel ? "selected" : ""}>${Utils.esc(m)}</option>`).join("");
          sel.onchange = () => { body.querySelector("#api-model").value = sel.value; Game.settings.apiModel = sel.value; Game.saveSettings(); };
          note.textContent = `✅ 连接成功！获取到 ${models.length} 个模型，请从下拉列表选择（当前：${Utils.esc(Game.settings.apiModel)}）`;
          note.style.color = "#5A7A4E";
        } catch (e) {
          note.textContent = "❌ " + (e.message || e).toString().slice(0, 160);
          note.style.color = "var(--danger)";
        } finally {
          btn.disabled = false; btn.textContent = "⟳ 获取模型";
        }
      });
      body.querySelector("#api-test").addEventListener("click", async () => {
        this.saveApiConfig(body);
        loading(true, "正在尝试连接…");
        try { const r = await AI.testConnection(); toast("连接成功：" + r.slice(0, 20)); }
        catch (e) { toast("连接失败：" + (e.message || "").slice(0, 60)); }
        finally { loading(false); }
      });
      body.querySelector("#api-save").addEventListener("click", () => { this.saveApiConfig(body); toast("已保存 API 配置"); });
      body.querySelector("#temp-slider").addEventListener("input", e => {
        s.temperature = +(0.2 + e.target.value / 10).toFixed(1);
        Game.saveSettings();
        const lb = body.querySelector("#temp-state");
        if (lb) lb.textContent = `${s.temperature <= 0.4 ? "稳定" : s.temperature >= 1.0 ? "创意" : "默认"} · ${s.temperature}`;
      });
    }

    if (tab === "play") {
      const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? "active" : ""}">${o[1]}</button>`).join("")}</div>`;
      const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label>`;
      body.innerHTML = `
      <div class="set-card">
        <div class="set-group-title">🎲 玩法</div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">游玩模式</span></div>
          <div class="set-desc">游戏模式：数值 RPG 体验｜小说模式：纯文本沉浸阅读（隐藏选项）｜乙游模式：事件卡片舞台。</div>
          <div class="set-ctrl">${seg("set-mode", [["game", "游戏模式"], ["novel", "小说模式"], ["otome", "乙游模式"]], s.playMode)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">乙游剧情节奏</span></div>
          <div class="set-ctrl">${seg("set-rhythm", [["free", "自由连续"], ["cycle", "周期事件"]], s.otomeRhythm)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">时间推进刻度</span></div>
          <div class="set-desc">影响固定事件与角色年龄和日历的对齐方式；改完后下次推进生效。</div>
          <div class="set-ctrl">${seg("set-timescale", [["day", "按天"], ["week", "按周"], ["tenday", "按旬"], ["month", "按月"]], s.timeScale)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">叙事视角</span></div>
          <div class="set-desc">${s.pov === "first" ? "用「我」讲故事" : s.pov === "second" ? "用「你」讲故事，像旁白在对你说话" : "以第三人称讲述"}</div>
          <div class="set-ctrl">${seg("set-pov", [["first", "第一人称"], ["second", "第二人称"], ["third", "第三人称"]], s.pov)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">文风设定</span><span class="set-state">${s.styleText ? "全局 · " + s.styleText.length + "字" : "未添加"}</span><button class="set-row-btn" id="edit-style">编辑</button></div>
          <div class="set-desc">自定义叙事文风、行文要求与节奏偏好。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">世界书（防OOC / 关键词设定）</span><span class="set-state">${GAME_DATA.WORLD_BOOK.length + Game.state.worldbookCustom.length} 条</span><button class="set-row-btn" id="manage-wb">管理</button></div>
          <div class="set-desc">按关键词触发角色人设补丁或世界观词条，支持导入 JSON。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">禁用词句</span><span class="set-state">${s.bannedWords.length ? s.bannedWords.length + " 条" : "未设置"}</span><button class="set-row-btn" id="edit-ban">编辑</button></div>
          <div class="set-desc">屏蔽常见 AI 口癖与高频重复套话。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">叙事节奏</span></div>
          <div class="set-desc">快 / 中 / 慢：控制剧情推进松紧，与字数无关。</div>
          <div class="set-ctrl">${seg("set-pace", [["fast", "快"], ["mid", "中"], ["slow", "慢"]], s.pace)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">事件正文叙事字数</span></div>
          <div class="set-desc">汉字区间 50-8000（不计空白）。写入提示词，不同引擎未必落在区间内。</div>
          <div class="set-ctrl num-inputs">
            <div class="num-field"><label>最少</label><input type="number" id="wmin" min="50" max="8000" value="${s.wordMin}"></div>
            <div class="num-field"><label>最多</label><input type="number" id="wmax" min="50" max="8000" value="${s.wordMax}"></div>
          </div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">仅手动完结事件</span>${sw("sw-manual", s.manualFinish)}</div>
          <div class="set-desc">开启后 AI 不会因省略选项自动完结支线；可随时点底栏旗帜直接完结，或选择下一幕收尾。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">固定顶部状态栏</span>${sw("sw-hud", s.fixedHud)}</div>
          <div class="set-desc">开启后角色与属性栏常驻屏幕顶部；关闭后随页面下滑收走，留出更大阅读视野。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">每周期主线事件数</span></div>
          <div class="set-desc">本周期生成的可进入事件（可选 1-10，默认 3）。改完后下次推进生效。</div>
          <div class="set-ctrl"><div class="stepper" id="step-events"><button>−</button><span>${s.eventsPerCycle}</span><button>＋</button></div></div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">流式输出</span>${sw("sw-stream", s.streaming)}</div>
          <div class="set-desc">关闭后走非流式请求：上游整段生成完再一次性返回。自接网关不支持或会截断 SSE 时请关闭。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">阅读速度</span></div>
          <div class="set-desc">对应 ${GAME_DATA.READ_SPEEDS.slow}/${GAME_DATA.READ_SPEEDS.mid}/${GAME_DATA.READ_SPEEDS.fast} 字每秒，控制流式文本显示速度与配音阶段对白语速。</div>
          <div class="set-ctrl">${seg("set-speed", [["slow", "慢"], ["mid", "中"], ["fast", "快"]], s.readSpeed)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">显示行动选项</span>${sw("sw-opts", s.showOptions)}</div>
          <div class="set-desc">关闭后只能通过输入框自定义行动。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">我的私人地图</span><button class="set-row-btn" id="edit-map">编辑我的地图</button></div>
          <div class="set-desc">作者未开启地图也可添加：可保存到个人库并在其他剧本调用。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">显示世界地图</span>${sw("sw-map", s.showMap)}</div>
          <div class="set-desc">关闭后隐藏地图入口与主线缩略图；剧情仍可正常推进地点。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">立绘触摸互动</span>${sw("sw-touch", s.touchInteract)}</div>
          <div class="set-desc">开启后点按剧情中的角色头像会触发 AI 触摸反馈；关闭可防止误触。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">记忆方式</span></div>
          <div class="set-ctrl">${seg("set-mem", [["chronicle", "纯纪事"], ["hybrid", "混合 (推荐)"], ["aggressive", "激进召回"]], s.memoryMode)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">向量额度</span><span class="set-state on">本地无限制</span></div>
          <div class="meter"><div class="meter-fill" style="width:100%"></div></div>
          <div class="set-desc">复刻版记忆全部保存在本地浏览器，无数量限制、完全免费。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">记忆召回显示</span>${sw("sw-memshow", s.memoryRecallShow)}</div>
          <div class="set-desc">关闭后在发送前隐藏关联记忆条目，但自动召回仍会发生。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">显示建立记忆进度</span>${sw("sw-memprog", s.memoryProgress)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">记忆管理</span><button class="set-row-btn" id="manage-mem">› 查看</button></div>
          <div class="set-desc">可按 NPC / 分支查看 AI 记忆卡，支持编辑、删除或手动添加。</div></div>
      </div>`;
      const bindSegSave = (id, key, after) => body.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener("click", () => {
        body.querySelectorAll(`#${id} button`).forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        s[key] = b.dataset.v; Game.saveSettings(); after && after();
      }));
      bindSegSave("set-mode", "playMode", () => { this.renderOptions(); toast("已切换游玩模式"); });
      bindSegSave("set-rhythm", "otomeRhythm");
      bindSegSave("set-timescale", "timeScale");
      bindSegSave("set-pov", "pov");
      bindSegSave("set-pace", "pace");
      bindSegSave("set-speed", "readSpeed");
      bindSegSave("set-mem", "memoryMode");
      body.querySelectorAll(".switch input").forEach(sw2 => sw2.addEventListener("change", () => {
        s.manualFinish = body.querySelector("#sw-manual").checked;
        s.fixedHud = body.querySelector("#sw-hud").checked;
        s.streaming = body.querySelector("#sw-stream").checked;
        s.showOptions = body.querySelector("#sw-opts").checked;
        s.showMap = body.querySelector("#sw-map").checked;
        s.touchInteract = body.querySelector("#sw-touch").checked;
        s.memoryRecallShow = body.querySelector("#sw-memshow").checked;
        s.memoryProgress = body.querySelector("#sw-memprog").checked;
        Game.saveSettings(); this.renderOptions(); $("#btn-map").classList.toggle("hidden", !s.showMap);
      }));
      const wmin = body.querySelector("#wmin"), wmax = body.querySelector("#wmax");
      [wmin, wmax].forEach(i => i.addEventListener("change", () => {
        s.wordMin = Utils.clamp(parseInt(wmin.value) || 200, 50, 8000);
        s.wordMax = Utils.clamp(parseInt(wmax.value) || 600, 50, 8000);
        if (s.wordMin > s.wordMax) s.wordMin = s.wordMax;
        wmin.value = s.wordMin; wmax.value = s.wordMax; Game.saveSettings();
      }));
      const stepper = body.querySelector("#step-events");
      stepper.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        const span = stepper.querySelector("span");
        let v = parseInt(span.textContent) + (b.textContent === "＋" ? 1 : -1);
        v = Utils.clamp(v, 1, 10); span.textContent = v; s.eventsPerCycle = v; Game.saveSettings();
      }));
      body.querySelector("#edit-style").addEventListener("click", () => this.styleModal());
      body.querySelector("#edit-ban").addEventListener("click", () => this.banModal());
      body.querySelector("#manage-wb").addEventListener("click", () => this.wbModal());
      body.querySelector("#manage-mem").addEventListener("click", () => this.memModal());
      body.querySelector("#edit-map").addEventListener("click", () => this.mapModal());
    }

    if (tab === "view") {
      const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? "active" : ""}">${o[1]}</button>`).join("")}</div>`;
      const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label>`;
      body.innerHTML = `
      <div class="set-card">
        <div class="set-group-title">🎨 外观与显示</div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">画面方向</span></div>
          <div class="set-desc">乙游主布局与剧情舞台布局·按本剧本自动记住。</div>
          <div class="set-ctrl">${seg("set-orient", [["portrait", "竖屏"], ["landscape", "横屏"]], s.orientation)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">主题风格</span><span class="set-state">${s.theme === "default" ? "默认" : Utils.esc(s.theme)}</span><button class="set-row-btn" id="chg-theme">更换</button></div>
          <div class="set-desc">主题按剧本独立保存，切换游戏会自动恢复对应剧本上次选择的主题。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">事件卡片美化</span><span class="set-state">乙游默认</span><button class="set-row-btn" id="chg-skin">更换</button></div>
          <div class="set-desc">默认跟随作者。可改官方乙游、自己做的卡片或已购样式，下一幕起生效。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">不显示自己的立绘</span>${sw("vw-self", s.hideSelfAvatar)}</div>
          <div class="set-desc">自己的立绘不在舞台上出现；不影响对白说话人名称。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">主角名对白名称</span></div>
          <div class="set-ctrl">${seg("vw-name", [["name", "主角姓名"], ["me", "我/你"], ["hidden", "不显示"]], s.playerNameMode)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">合并连续旁白</span>${sw("vw-merge", s.mergeNarration)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">旁白底部显示</span>${sw("vw-narb", s.narrationBottom)}</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">自动播放对白语音</span>${sw("vw-voice", s.autoVoice)}</div>
          <div class="set-desc">使用浏览器内置语音朗读正文（本地免费，不消耗任何额度）。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">背景模糊程度</span><span class="set-state">${s.bgBlur}px · 剧本默认</span></div>
          <div class="set-ctrl slider-wrap"><span class="sl-label">清晰</span><input type="range" id="vw-blur" min="0" max="10" value="${s.bgBlur}"><span class="sl-label">柔和</span></div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">字体</span></div>
          <div class="set-desc">影响叙事正文与界面文本；「系统」跟随设备中文字体，未安装时自动回落。</div>
          <div class="set-ctrl">
            <div class="form-group"><label class="form-label">样式</label>
              <select class="txt-input" id="vw-font">${["kai", "sans", "serif"].map(f => `<option value="${f}" ${s.fontStyle === f ? "selected" : ""}>${{ kai: "文楷", sans: "系统黑体", serif: "宋体衬线" }[f]}</option>`).join("")}</select></div>
            <label class="form-label">大小</label>
            <div class="seg" id="vw-fsize">${[["small", "小"], ["mid", "中"], ["large", "大"], ["xlarge", "特大"]].map(o => `<button data-v="${o[0]}" class="${o[0] === s.fontSize ? "active" : ""}">${o[1]}</button>`).join("")}</div>
          </div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">背景壁纸</span><span class="set-state">${s.wallpaper === "default" ? "剧本默认" : "自定义"}</span><button class="set-row-btn" id="chg-wall">更换</button></div>
          <div class="set-desc">选择后替换剧情舞台背景。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">卡片透明度</span><span class="set-state">${Math.round(s.cardAlpha * 100)}%</span></div>
          <div class="set-desc">调低后毛玻璃面板与叙事卡片底更透，更易看到背后壁纸；与是否选择壁纸无关。</div>
          <div class="set-ctrl slider-wrap"><span class="sl-label">更透</span><input type="range" id="vw-alpha" min="30" max="100" value="${Math.round(s.cardAlpha * 100)}"><span class="sl-label">更实</span></div></div>
      </div>`;
      const bindSegSave = (id, key, after) => body.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener("click", () => {
        body.querySelectorAll(`#${id} button`).forEach(x => x.classList.remove("active"));
        b.classList.add("active"); s[key] = b.dataset.v; Game.saveSettings(); after && after();
      }));
      bindSegSave("set-orient", "orientation", () => { document.body.classList.toggle("landscape", s.orientation === "landscape"); this.applySettings(); });
      bindSegSave("vw-name", "playerNameMode");
      bindSegSave("vw-fsize", "fontSize", () => this.applySettings());
      body.querySelectorAll(".switch input").forEach(sw2 => sw2.addEventListener("change", () => {
        s.hideSelfAvatar = body.querySelector("#vw-self").checked;
        s.mergeNarration = body.querySelector("#vw-merge").checked;
        s.narrationBottom = body.querySelector("#vw-narb").checked;
        s.autoVoice = body.querySelector("#vw-voice").checked;
        if (!s.autoVoice) Voice.stop();
        Game.saveSettings();
      }));
      body.querySelector("#vw-blur").addEventListener("input", e => { s.bgBlur = +e.target.value; Game.saveSettings(); this.applySettings(); });
      body.querySelector("#vw-alpha").addEventListener("input", e => { s.cardAlpha = e.target.value / 100; Game.saveSettings(); this.applySettings(); });
      body.querySelector("#vw-font").addEventListener("change", e => { s.fontStyle = e.target.value; Game.saveSettings(); this.applySettings(); });
      body.querySelector("#chg-theme").addEventListener("click", () => this.themeModal());
      body.querySelector("#chg-skin").addEventListener("click", () => toast("卡片美化：当前为官方乙游默认样式（复刻版唯一皮肤）"));
      body.querySelector("#chg-wall").addEventListener("click", () => this.wallpaperModal());
    }

    if (tab === "sys") {
      body.innerHTML = `
      <div class="set-card">
        <div class="set-group-title">💾 系统与数据</div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">存档</span><button class="set-row-btn" id="sys-slots">打开存读档</button></div>
          <div class="set-desc">进度保存在浏览器中，请随时用存读档手动备份，以免进度丢失。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">访问线路</span><span class="set-state on">✓ 本地运行</span></div>
          <div class="set-desc">复刻版直接在你的浏览器本地运行，无需访问线路。</div></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">结束这段故事</span><button class="set-row-btn" id="sys-end">🏁 结束</button></div>
          <div class="set-desc">随时收束当前剧情；AI 将根据你这一路走来的属性、关系与抉择，自动评定 S~D 等级、生成专属结局。</div></div>
        <div class="set-group-title">❓ 帮助与引导</div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">帮助说明</span><button class="set-row-btn" id="sys-help">› 查看</button></div>
          <div class="set-desc">主线 / 支线 / 手机 / 世界，以及剧情引擎与阅读速度说明。</div></div>
      </div>`;
      body.querySelector("#sys-slots").addEventListener("click", () => this.slotsModal());
      body.querySelector("#sys-end").addEventListener("click", () => this.endingFlow());
      body.querySelector("#sys-help").addEventListener("click", () => this.helpModal());
    }
  },

  saveApiConfig(body) {
    const s = Game.settings;
    s.apiBaseUrl = body.querySelector("#api-url").value.trim() || s.apiBaseUrl;
    s.apiKey = body.querySelector("#api-key").value.trim();
    s.apiModel = body.querySelector("#api-model").value.trim() || s.apiModel;
    Game.saveSettings();
  },

  /* 各编辑弹窗 */
  styleModal() {
    const s = Game.settings;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">✒️ 文风设定（全局）</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <textarea class="txt-input" id="style-text" style="min-height:140px" placeholder="例如：行文带一点英式冷幽默，多用环境描写烘托气氛，对白简短有性格…">${Utils.esc(s.styleText || "")}</textarea>
        <p class="form-hint">自定义叙事文风、行文要求与节奏偏好，会注入每段生成的提示词。</p>
      </div>
      <div class="modal-foot"><button class="btn-big" id="style-ok">保存</button></div>`);
    mask.querySelector("#style-ok").addEventListener("click", () => {
      s.styleText = mask.querySelector("#style-text").value.trim(); Game.saveSettings();
      closeModal(mask); this.renderSettings("play"); toast("文风已保存");
    });
  },

  banModal() {
    const s = Game.settings;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🚫 禁用词句</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <textarea class="txt-input" id="ban-text" style="min-height:140px" placeholder="每行一个词或短语，AI 将被禁止使用">${Utils.esc((s.bannedWords || []).join("\n"))}</textarea>
        <p class="form-hint">屏蔽常见 AI 口癖与高频重复套话（如：一丝、不禁、仿佛、嘴角勾起…）。</p>
      </div>
      <div class="modal-foot"><button class="btn-big" id="ban-ok">保存</button></div>`);
    mask.querySelector("#ban-ok").addEventListener("click", () => {
      s.bannedWords = mask.querySelector("#ban-text").value.split("\n").map(x => x.trim()).filter(Boolean);
      Game.saveSettings(); closeModal(mask); this.renderSettings("play"); toast("已保存");
    });
  },

  wbModal() {
    const st = Game.state;
    const rows = [...GAME_DATA.WORLD_BOOK.map(w => ({ ...w, builtin: true })), ...st.worldbookCustom].map(w => `
      <div class="set-row">
        <div class="set-row-top"><span class="set-name">${Utils.esc(w.name)} ${w.builtin ? '<small>官方</small>' : '<small>自定义</small>'}</span>
        ${w.builtin ? "" : `<button class="set-row-btn wb-del" data-k="${Utils.esc(w.key)}">删除</button>`}</div>
        <div class="set-desc" style="margin-top:4px">🔑 ${Utils.esc((w.keywords || []).join("、"))}</div>
      </div>`).join("");
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">📚 世界书</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">${rows}
        <button class="btn-big ghost" id="wb-add" style="margin-top:10px">＋ 添加词条</button>
        <button class="btn-big ghost" id="wb-import" style="margin-top:8px">导入 JSON</button>
        <input type="file" id="wb-file" accept=".json" style="display:none">
      </div>`);
    mask.querySelectorAll(".wb-del").forEach(b => b.addEventListener("click", () => {
      st.worldbookCustom = st.worldbookCustom.filter(w => w.key !== b.dataset.k);
      Game.saveState(); closeModal(mask); this.wbModal();
    }));
    mask.querySelector("#wb-add").addEventListener("click", () => {
      closeModal(mask);
      const m2 = openModal(`
        <div class="modal-head"><div class="modal-title">＋ 世界书词条</div><button class="modal-close" data-close>✕</button></div>
        <div class="modal-body">
          <div class="form-group"><label class="form-label">词条名</label><input class="txt-input" id="wb-name"></div>
          <div class="form-group"><label class="form-label">触发关键词（逗号分隔）</label><input class="txt-input" id="wb-keys" placeholder="如：魁地奇,扫帚"></div>
          <div class="form-group"><label class="form-label">词条内容</label><textarea class="txt-input" id="wb-content" style="min-height:110px" placeholder="命中关键词时注入给 AI 的设定…"></textarea></div>
        </div>
        <div class="modal-foot"><button class="btn-big" id="wb-ok2">保存</button></div>`);
      m2.querySelector("#wb-ok2").addEventListener("click", () => {
        const name = m2.querySelector("#wb-name").value.trim();
        const keys = m2.querySelector("#wb-keys").value.split(/[,，]/).map(x => x.trim()).filter(Boolean);
        const content = m2.querySelector("#wb-content").value.trim();
        if (!name || !keys.length || !content) return toast("请填写完整");
        st.worldbookCustom.push({ key: "wbc_" + Utils.uid(), name, keywords: keys, content });
        Game.saveState(); closeModal(m2); this.wbModal(); toast("词条已添加");
      });
    });
    mask.querySelector("#wb-import").addEventListener("click", () => mask.querySelector("#wb-file").click());
    mask.querySelector("#wb-file").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const arr = JSON.parse(rd.result);
          const list = Array.isArray(arr) ? arr : (arr.entries || []);
          list.forEach(x => { if (x.name && x.content) st.worldbookCustom.push({ key: "wbc_" + Utils.uid(), name: x.name, keywords: x.keywords || [x.name], content: x.content }); });
          Game.saveState(); closeModal(mask); this.wbModal(); toast(`已导入 ${list.length} 条`);
        } catch (err) { toast("JSON 解析失败"); }
      };
      rd.readAsText(f);
    });
  },

  memModal() {
    const st = Game.state;
    const rows = st.memories.length ? st.memories.slice().reverse().map(m => `
      <div class="set-row">
        <div class="set-row-top"><span class="set-name" style="font-size:13px">${Utils.esc(m.text.slice(0, 40))}</span>
          <button class="set-row-btn mem-del" data-id="${m.id}">删除</button></div>
        <div class="set-desc">${Utils.esc(m.npc || "剧情")} · ${new Date(m.time).toLocaleString("zh-CN")}</div>
      </div>`).join("") : `<div class="empty-tip" style="padding:30px">AI 尚未建立记忆。<br>随着剧情推进，重要时刻会自动成为记忆卡。</div>`;
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🧠 记忆管理</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">手动添加记忆</label>
          <div style="display:flex;gap:8px"><input class="txt-input" id="mem-new" placeholder="如：罗丝答应周末教我魁地奇规则"><button class="set-row-btn" id="mem-add" style="flex-shrink:0">添加</button></div></div>
        ${rows}
      </div>`);
    mask.querySelectorAll(".mem-del").forEach(b => b.addEventListener("click", () => {
      st.memories = st.memories.filter(m => m.id !== b.dataset.id);
      Game.saveState(); closeModal(mask); this.memModal();
    }));
    mask.querySelector("#mem-add").addEventListener("click", () => {
      const t = mask.querySelector("#mem-new").value.trim();
      if (!t) return;
      Game.addMemory("手动", t); Game.saveState(); closeModal(mask); this.memModal(); toast("记忆已添加");
    });
  },

  themeModal() {
    const themes = [
      { k: "default", name: "默认（羊皮纸暖米）", css: "" },
      { k: "night", name: "夜幕（深蓝暗色）", css: `--bg:#1E2430;--text:#E8E2D4;--accent:#C9A050;--card:rgba(40,46,60,.92);--card-solid:#2A3140;--text-light:#9AA3B5;--border:rgba(201,160,80,.3);--accent-bg:rgba(201,160,80,.12);--accent-light:#D9B060` },
      { k: "forest", name: "禁林（墨绿暗色）", css: `--bg:#E7EDE4;--text:#2E3B2E;--accent:#4E6B3A;--card:rgba(250,252,246,.93);--card-solid:#F7FAF3;--text-light:#7C8A76;--border:rgba(78,107,58,.3);--accent-bg:rgba(78,107,58,.1);--accent-light:#6E8F55` },
      { k: "rose", name: "玫瑰（乙游粉调）", css: `--bg:#F6ECEC;--text:#5A3A3A;--accent:#A05A6E;--card:rgba(255,250,250,.93);--card-solid:#FFF7F7;--text-light:#B08A8A;--border:rgba(160,90,110,.3);--accent-bg:rgba(160,90,110,.1);--accent-light:#C07A8E` }
    ];
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🎨 主题风格</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body"><div class="radio-cards" id="theme-list">
        ${themes.map(t => `<div class="radio-card ${Game.settings.theme === t.k ? "active" : ""}" data-k="${t.k}"><span class="rc-icon">${t.k === "default" ? "📜" : t.k === "night" ? "🌙" : t.k === "forest" ? "🌲" : "🌹"}</span><div class="rc-name">${t.name}</div><span class="rc-check">✓</span></div>`).join("")}
      </div></div>`);
    mask.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      Game.settings.theme = b.dataset.k; Game.saveSettings();
      this.applySettings(); closeModal(mask); toast("主题已切换");
    }));
  },

  wallpaperModal() {
    const grads = [
      { k: "default", name: "剧本默认（暮色古堡）", val: "linear-gradient(160deg,#2C3A52 0%,#4A3B2A 60%,#6B5233 100%)" },
      { k: "great_hall", name: "大礼堂之夜", val: "linear-gradient(180deg,#1A2340 0%,#3A2E56 55%,#C9A050 130%)" },
      { k: "forest", name: "禁林晨雾", val: "linear-gradient(165deg,#2E4634 0%,#54704A 60%,#C9C08A 120%)" },
      { k: "lake", name: "黑湖暮色", val: "linear-gradient(170deg,#22384E 0%,#3E5E78 55%,#A8C4C0 125%)" }
    ];
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🖼️ 背景壁纸</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body"><div class="radio-cards" id="wall-list">
        ${grads.map(g => `<div class="radio-card ${Game.settings.wallpaper === g.k ? "active" : ""}" data-k="${g.k}"><div class="rc-name" style="background:${g.val};-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:700">${g.name}</div><span class="rc-check">✓</span></div>`).join("")}
      </div>
      <button class="btn-big ghost" id="wall-up" style="margin-top:12px">📤 上传图片</button>
      <input type="file" id="wall-file" accept="image/*" style="display:none">
      </div>`);
    mask.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      Game.settings.wallpaper = b.dataset.k; Game.saveSettings(); this.applySettings(); closeModal(mask);
    }));
    mask.querySelector("#wall-up").addEventListener("click", () => mask.querySelector("#wall-file").click());
    mask.querySelector("#wall-file").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { localStorage.setItem("hws_wallpaper", rd.result); } catch (err) { return toast("图片过大"); }
        Game.settings.wallpaper = "custom"; Game.saveSettings(); this.applySettings(); closeModal(mask); toast("壁纸已更换");
      };
      rd.readAsDataURL(f);
    });
  },

  slotsModal() {
    const slots = Game.loadSlots();
    const rows = Array.from({ length: GAME_DATA.SAVE_SLOTS }, (_, i) => {
      const sl = slots[i];
      return `<div class="set-row">
        <div class="set-row-top">
          <span class="set-name">档位 ${i + 1} ${sl ? `<small>${Utils.esc(sl.label)}</small>` : '<small style="color:var(--text-light)">— 空 —</small>'}</span>
          <div style="display:flex;gap:6px">
            <button class="set-row-btn slot-save" data-i="${i}">保存</button>
            ${sl ? `<button class="set-row-btn slot-load" data-i="${i}">读取</button><button class="set-row-btn slot-del" data-i="${i}">删除</button>` : ""}
          </div>
        </div>
        ${sl ? `<div class="set-desc">${new Date(sl.time).toLocaleString("zh-CN")}</div>` : ""}
      </div>`;
    }).join("");
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">💾 存读档</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <p class="form-hint" style="margin-bottom:10px">当前进度已自动保存。此处可手动建立多个档位备份。</p>
        ${rows}
      </div>`);
    mask.querySelectorAll(".slot-save").forEach(b => b.addEventListener("click", () => {
      Game.slotSave(+b.dataset.i); closeModal(mask); this.slotsModal(); toast("已保存到档位 " + (+b.dataset.i + 1));
    }));
    mask.querySelectorAll(".slot-load").forEach(b => b.addEventListener("click", () => {
      if (Game.slotLoad(+b.dataset.i)) { closeModal(mask); this.renderAll(); toast("读档成功"); }
    }));
    mask.querySelectorAll(".slot-del").forEach(b => b.addEventListener("click", () => {
      const slots2 = Game.loadSlots(); delete slots2[+b.dataset.i];
      localStorage.setItem("hws_slots", JSON.stringify(slots2));
      closeModal(mask); this.slotsModal();
    }));
  },

  syncModal() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">⇅ 同步剧本（导出/导入）</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <p class="form-hint" style="line-height:1.8">把整段游戏进度（剧情、人物、记忆、设置）导出为一个 JSON 文件备份；或在其他设备导入继续游玩。</p>
      </div>
      <div class="modal-foot">
        <button class="btn-big ghost" id="sync-import">导入</button>
        <button class="btn-big" id="sync-export">导出</button>
      </div>
      <input type="file" id="sync-file" accept=".json" style="display:none">`);
    mask.querySelector("#sync-export").addEventListener("click", () => {
      const data = JSON.stringify({ state: Game.state, settings: Game.settings }, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `霍格沃茨模拟器_存档_${Game.state.player.name}_${Date.now()}.json`;
      a.click(); toast("已导出");
    });
    mask.querySelector("#sync-import").addEventListener("click", () => mask.querySelector("#sync-file").click());
    mask.querySelector("#sync-file").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const j = JSON.parse(rd.result);
          if (j.state) Game.state = j.state;
          if (j.settings) Game.settings = j.settings;
          Game.saveState(); Game.saveSettings();
          closeModal(mask); this.renderAll(); toast("导入成功，欢迎回来");
        } catch (err) { toast("文件解析失败"); }
      };
      rd.readAsText(f);
    });
  },

  helpModal() {
    const h = GAME_DATA.HELP;
    openModal(`
      <div class="modal-head"><div class="modal-title">❓ 帮助说明</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body" style="font-family:var(--font-kai);line-height:2;font-size:13.5px">
        ${Object.values(h).map(t => `<p style="margin-bottom:10px">${t}</p>`).join("")}
      </div>`);
  },

  /* 结局 */
  async endingFlow() {
    const mask = openModal(`
      <div class="modal-head"><div class="modal-title">🏁 结束这段故事？</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body"><p style="line-height:1.9;font-size:14px">AI 将根据你这一路走来的属性、关系与抉择，自动评定 S~D 等级、生成专属结局。此操作会为当前故事画上句点（进度仍保留，可读档重来）。</p></div>
      <div class="modal-foot"><button class="btn-big ghost" data-close>再玩玩</button><button class="btn-big" id="end-ok">生成结局</button></div>`);
    mask.querySelector("#end-ok").addEventListener("click", async () => {
      closeModal(mask);
      loading(true, "命运之笔正在书写终章…");
      try {
        const msgs = Story.endingMessages();
        const text = await AI.chat(msgs, {});
        const e = Story.parseEnding(text);
        loading(false);
        this.addFeed({ type: "ending", title: `最终评级 ${e.rank} · ${e.title}`, text: e.body });
        Game.addChronicle(`故事完结：${e.rank} 级结局「${e.title}」。`);
        Game.saveState();
        this.switchPage("story");
        openModal(`
          <div class="modal-head"><div class="modal-title">终章</div></div>
          <div class="modal-body">
            <div class="ending-rank">${e.rank}</div>
            <div class="ending-title">「${Utils.esc(e.title)}」</div>
            <div class="ending-body">${Utils.esc(e.body)}</div>
          </div>
          <div class="modal-foot"><button class="btn-big" data-close>合上书页</button></div>`);
      } catch (err) {
        loading(false); toast("生成失败：" + (err.message || "").slice(0, 60));
      }
    });
  },

  /* 应用设置到界面 */
  applySettings() {
    const s = Game.settings, root = document.documentElement;
    // 主题（卡片底色随主题，透明度独立可调）
    const themes = {
      default: "", night: `--bg:#1E2430;--bg2:#181D28;--text:#E8E2D4;--accent:#C9A050;--card:rgba(40,46,60,.92);--card-solid:#2A3140;--text-light:#9AA3B5;--border:rgba(201,160,80,.3);--accent-bg:rgba(201,160,80,.12);--accent-light:#D9B060`,
      forest: `--bg:#E7EDE4;--text:#2E3B2E;--accent:#4E6B3A;--card:rgba(250,252,246,.93);--card-solid:#F7FAF3;--text-light:#7C8A76;--border:rgba(78,107,58,.3);--accent-bg:rgba(78,107,58,.1);--accent-light:#6E8F55`,
      rose: `--bg:#F6ECEC;--text:#5A3A3A;--accent:#A05A6E;--card:rgba(255,250,250,.93);--card-solid:#FFF7F7;--text-light:#B08A8A;--border:rgba(160,90,110,.3);--accent-bg:rgba(160,90,110,.1);--accent-light:#C07A8E`
    };
    root.style.cssText = (themes[s.theme] || "");
    const cardBase = { default: [255, 253, 247], night: [40, 46, 60], forest: [250, 252, 246], rose: [255, 250, 250] }[s.theme] || [255, 253, 247];
    root.style.setProperty("--card", `rgba(${cardBase.join(",")},${s.cardAlpha})`);
    root.style.setProperty("--blur-bg", s.bgBlur + "px");
    root.style.setProperty("--font-size", { small: "13px", mid: "15px", large: "17px", xlarge: "19px" }[s.fontSize] || "15px");
    root.style.setProperty("--font-kai", { kai: `"LXGW WenKai","Kaiti SC","STKaiti","KaiTi",serif`, sans: `"PingFang SC","Microsoft YaHei",system-ui,sans-serif`, serif: `"Songti SC","SimSun",serif` }[s.fontStyle]);
    document.body.classList.toggle("landscape", s.orientation === "landscape");
    // 卡片透明度
    root.style.setProperty("--card", `rgba(255,253,247,${s.cardAlpha})`);
    // 壁纸
    const stage = $("#stage-bg");
    const grads = {
      default: "linear-gradient(160deg,#2C3A52 0%,#4A3B2A 60%,#6B5233 100%)",
      great_hall: "linear-gradient(180deg,#1A2340 0%,#3A2E56 55%,#C9A050 130%)",
      forest: "linear-gradient(165deg,#2E4634 0%,#54704A 60%,#C9C08A 120%)",
      lake: "linear-gradient(170deg,#22384E 0%,#3E5E78 55%,#A8C4C0 125%)"
    };
    if (s.wallpaper === "custom") {
      const wp = localStorage.getItem("hws_wallpaper");
      stage.style.background = wp ? `url(${wp}) center/cover` : grads.default;
    } else {
      stage.style.background = grads[s.wallpaper] || grads.default;
    }
    $("#btn-map").classList.toggle("hidden", !s.showMap);
    $("#stage-bg").parentElement.classList.toggle("nar-bottom", s.narrationBottom);
    this.applyWorldBg();
  }
};

/* 立绘触摸互动（点头像） */
document.addEventListener("click", async e => {
  const av = e.target.closest(".dlg-avatar");
  if (!av || !Game.settings.touchInteract || App.busy) return;
  const dialogue = av.closest(".dialogue");
  const name = dialogue?.querySelector(".dlg-name")?.textContent || av.closest(".char-card")?.querySelector(".char-name")?.textContent;
  if (!name || name === Game.state.player.name) return;
  toast(`你轻轻碰了碰 ${name}…`);
  try {
    const c = Game.state.chars.find(x => name.includes(x.name) || x.name.includes(name));
    const msgs = [
      { role: "system", content: `你扮演霍格沃茨模拟器中的角色「${name}」。玩家在对话中轻轻触碰了你（摸头/拍肩之类的小动作）。用一两句符合性格的话简短回应（可带动作描写），不要旁白格式。${c ? "人设：" + (c.desc || "") : ""}` },
      { role: "user", content: `（${Game.state.player.name}轻轻碰了碰你）` }
    ];
    const r = await AI.chat(msgs, {});
    App.addFeed({ type: "dialogue", name, avatar: c?.emoji || "🧑", text: r.trim().slice(0, 120) });
  } catch (err) { /* 静默 */ }
});

/* 启动 */
document.addEventListener("DOMContentLoaded", () => App.boot());

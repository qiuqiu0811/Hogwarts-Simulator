/* phone.js — 手机桌面 · 魔法通讯 · 全部手机子应用 */
"use strict";

const Phone = {
  bgmOn: false, chatTab: "chat",

  bind() {
    $("#bgm-toggle").addEventListener("click", () => {
      this.bgmOn = !this.bgmOn;
      $("#bgm-toggle").textContent = this.bgmOn ? "⏸" : "▶";
      $("#bgm-widget").classList.toggle("playing", this.bgmOn);
      toast(this.bgmOn ? "♪ BGM 播放中（静音氛围模式）" : "BGM 已暂停");
    });
    $("#phone-banner").addEventListener("click", () => this.editProfileModal());
    const ws = $("#world-search-input");
    ws && ws.addEventListener("input", () => App.renderWorld(ws.value.trim()));
  },

  /* ── 桌面渲染 ── */
  render() {
    const p = Game.state.player;
    $("#pb-avatar").textContent = p.avatar || "🧙";
    $("#pb-name").textContent = p.nickname || p.name;
    $("#pb-sign").textContent = p.signature || "点击这里编辑你的个性签名";
    $("#pb-bg").textContent = `${Game.state.time.month}月·第${Game.state.time.year}年`;
    $("#app-grid").innerHTML = GAME_DATA.PHONE_APPS.map(a =>
      `<button class="app-item" data-app="${a.key}"><span class="app-icon" style="background:${a.color}">${a.icon}</span><span class="app-name">${a.name}</span></button>`).join("");
    $("#phone-dock").innerHTML = GAME_DATA.PHONE_DOCK.map(a =>
      `<button class="dock-item" data-app="${a.key}"><span class="app-icon" style="background:${a.color || "#8B7355"}">${a.icon}</span><span class="app-name">${a.name}</span></button>`).join("");
    $$("#app-grid .app-item, #phone-dock .dock-item").forEach(b => b.addEventListener("click", () => this.open(b.dataset.app)));
  },

  open(key) {
    if (key === "settings") return App.switchPage("settings");
    const map = { chat: "魔法通讯", forum: "魔法论坛", diary: "查看日记", shop: "魔法商店", store: "应用商店", parallel: "平行世界小剧场", match: "姻缘一线牵", bag: "你的背包", memory: "你的回忆", jobs: "找点活干" };
    if (!map[key]) return;
    $$(".subapp").forEach(s => s.remove());
    const el = document.createElement("div");
    el.className = "subapp active"; el.id = "subapp-" + key;
    el.innerHTML = `<div class="subapp-header"><button class="subapp-back">‹</button><span class="subapp-title">${map[key]}</span><span class="subapp-right"></span></div><div class="subapp-body"></div>`;
    $("#main-app").appendChild(el);
    el.querySelector(".subapp-back").addEventListener("click", () => { el.remove(); this.render(); });
    ({ chat: () => this.chatApp(el), forum: () => this.forumApp(el), diary: () => this.diaryApp(el), shop: () => this.shopApp(el), store: () => this.storeApp(el), parallel: () => this.parallelApp(el), match: () => this.matchApp(el), bag: () => this.bagApp(el), memory: () => this.memoryApp(el), jobs: () => this.jobsApp(el) })[key]();
  },
  body(el) { return el.querySelector(".subapp-body"); },
  right(el, html) { el.querySelector(".subapp-right").innerHTML = html; return el.querySelector(".subapp-right"); },

  /* ══ 魔法通讯（4 tab） ══ */
  chatApp(el) {
    const tabs = `<div class="subapp-tabs" id="chat-tabs">
      <button data-t="chat" class="active">聊天</button><button data-t="friends">好友</button>
      <button data-t="moments">朋友圈</button><button data-t="set">设置</button></div>`;
    el.insertAdjacentHTML("afterbegin", tabs);
    el.querySelector("#chat-tabs").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      el.querySelectorAll("#chat-tabs button").forEach(x => x.classList.toggle("active", x === b));
      this.chatTab = b.dataset.t; this.chatTabRender(el);
    });
    this.chatTabRender(el);
  },
  chatTabRender(el) {
    const body = this.body(el); body.innerHTML = "";
    if (this.chatTab === "chat") {
      body.innerHTML = `<div class="sub-search"><span>🔍</span><input placeholder="搜索联系人或聊天记录"><button class="ss-add" title="创建群聊">＋</button></div><div id="chat-list"></div>`;
      body.querySelector(".ss-add").addEventListener("click", () => this.createGroupModal());
      this.renderChatList(body.querySelector("#chat-list"));
    } else if (this.chatTab === "friends") {
      const frs = Game.appearedChars().filter(c => c.id !== "npc_sorting" && !Game.settings.blacklist.includes(c.id));
      body.innerHTML = frs.length ? frs.map(c => `<div class="contact-item"><div class="contact-avatar">${c.emoji || "🧑"}</div><div class="contact-mid"><div class="contact-name">${Utils.esc(c.name)}</div><div class="contact-rel">${Utils.esc(c.relation || "关系未明")}</div></div><button class="buy-btn" data-id="${c.id}">发消息</button></div>`).join("")
        : `<div class="empty-box"><span class="eb-icon">🫥</span>暂无联系人<br>在剧情或地图里结识角色后即可添加</div>`;
      body.querySelectorAll("[data-id]").forEach(b => b.addEventListener("click", () => this.openChat(b.dataset.id)));
    } else if (this.chatTab === "moments") {
      this.renderMoments(body);
    } else this.renderChatSettings(body);
  },
  renderChatList(list) {
    const st = Game.state;
    const items = [
      ...st.groups.map(g => ({ type: "group", g })),
      ...Game.appearedChars().filter(c => c.id !== "npc_sorting" && !Game.settings.blacklist.includes(c.id)).map(c => ({ type: "npc", c }))
    ];
    if (!items.length) { list.innerHTML = `<div class="empty-box"><span class="eb-icon">💬</span>还没有聊天记录<br>在剧情或地图里点 NPC 即可发起聊天<br>也可点上方＋号创建群聊</div>`; return; }
    list.innerHTML = items.map(it => {
      if (it.type === "group") return `<div class="contact-item" data-g="${it.g.id}"><div class="contact-avatar">👥</div><div class="contact-mid"><div class="contact-name">${Utils.esc(it.g.name)}</div><div class="contact-last">${Utils.esc((it.g.msgs.slice(-1)[0]?.text || "群聊已建立").slice(0, 24))}</div></div></div>`;
      const c = it.c, ph = st.phone[c.id] || { msgs: [], unread: 0 };
      const last = ph.msgs.length ? ph.msgs[ph.msgs.length - 1].text : "打个招呼吧";
      return `<div class="contact-item" data-npc="${c.id}"><div class="contact-avatar ${c.location === st.location ? "online" : ""}">${c.emoji || "🧑"}</div><div class="contact-mid"><div class="contact-name">${Utils.esc(c.name)}</div><div class="contact-rel">${c.location === st.location ? "🧭 与你同在" + Story.locName(c.location) : "📍 " + Story.locName(c.location)}</div><div class="contact-last">${Utils.esc(last.slice(0, 24))}</div></div><div class="contact-right"><div class="contact-time">${ph.msgs.length ? this.fmtTime(ph.msgs[ph.msgs.length - 1].time) : ""}</div>${ph.unread ? `<span class="badge">${ph.unread}</span>` : ""}</div></div>`;
    }).join("");
    list.querySelectorAll("[data-npc]").forEach(e2 => e2.addEventListener("click", () => this.openChat(e2.dataset.npc)));
    list.querySelectorAll("[data-g]").forEach(e2 => e2.addEventListener("click", () => this.openGroupChat(e2.dataset.g)));
  },
  renderMoments(body) {
    const ms = Game.state.moments.slice().reverse();
    body.innerHTML = `<div class="moment-publish"><textarea id="mm-text" placeholder="这一刻的想法…"></textarea>
      <div class="moment-actions"><button class="btn-big ghost" id="mm-refresh">🔄 刷新动态</button><button class="btn-big ghost" id="mm-img">🖼 添加图片</button><button class="btn-big" id="mm-send">发布</button></div></div>
      <div id="mm-list">${ms.length ? ms.map(m => `<div class="post-card"><div class="post-head"><div class="post-avatar">🧙</div><div><div class="post-author">${Utils.esc(m.author)}</div><div class="post-time">${Utils.esc(m.time)}</div></div></div><div class="post-body">${Utils.esc(m.text)}</div>${(m.comments || []).map(c => `<div class="comment-row"><b>${Utils.esc(c.name)}</b>：${Utils.esc(c.text)}</div>`).join("") || ""}</div>`).join("") : `<div class="empty-box"><span class="eb-icon">📭</span>还没有动态<br>发布第一条朋友圈吧</div>`}</div>`;
    body.querySelector("#mm-img").addEventListener("click", () => toast("复刻版暂不支持上传图片"));
    body.querySelector("#mm-refresh").addEventListener("click", () => { this.chatTabRender(body.closest(".subapp")); toast("已刷新"); });
    body.querySelector("#mm-send").addEventListener("click", async () => {
      const t = body.querySelector("#mm-text").value.trim();
      if (!t) return toast("写点什么再发布吧");
      Game.state.moments.push({ id: Utils.uid(), text: t, author: Game.state.player.nickname || Game.state.player.name, time: this.fmtTime(Utils.now()), comments: [] });
      Game.saveState(); this.chatTabRender(body.closest(".subapp")); toast("已发布");
      if (Game.settings.momentsAutoComment) this.autoComment();
    });
  },
  async autoComment() {
    const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    if (!cands.length) return;
    const c = cands[Math.floor(Math.random() * cands.length)];
    let text = ["看起来不错！", "梅林的胡子，真有你的", "下次带上我呗", "👀"].sample ? ["看起来不错！", "梅林的胡子，真有你的", "下次带上我呗", "👀"][Math.floor(Math.random() * 4)] : "👍";
    try {
      const r = await AI.chat([{ role: "system", content: `你扮演${c.name}（《哈利·波特》世界观角色：${c.desc || ""}），在朋友圈看到好友动态，写一句符合性格的简短评论（15字内）。` }, { role: "user", content: Game.state.moments.slice(-1)[0].text }], {});
      text = r.trim().slice(0, 30);
    } catch (e) { /* 模板兜底 */ }
    Game.state.moments[Game.state.moments.length - 1].comments.push({ name: c.name, text });
    Game.saveState(); toast(`${c.name} 评论了你的朋友圈`);
  },
  renderChatSettings(body) {
    const s = Game.settings;
    const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? "active" : ""}">${o[1]}</button>`).join("")}</div>`;
    const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label>`;
    body.innerHTML = `<div class="set-card">
      <div class="set-group-title">💬 聊天偏好</div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">发送方式</span></div><div class="set-ctrl">${seg("ps-send", [["single", "单条即回"], ["burst", "连发模式"]], s.sendMode)}</div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">时间显示</span></div><div class="set-ctrl">${seg("ps-time", [["story", "剧本时间"], ["real", "现实时间"]], s.phoneTimeMode)}</div></div>
      <div class="set-group-title">👥 好友与通讯录</div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">NPC 随剧情主动加好友</span>${sw("ps-af", s.autoFriend)}</div><div class="set-desc">开启后，剧情推进时 NPC 可能主动发来消息。</div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">验证消息 AI 判定</span>${sw("ps-vm", s.verifyMsg)}</div></div>
      <div class="set-group-title">🎆 朋友圈</div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">发布后自动评论</span>${sw("ps-mc", s.momentsAutoComment)}</div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">刷新优先特别关心</span>${sw("ps-mp", s.momentsPriority)}</div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">自定义互动规则</span><span class="set-state">${(s.customRules || "").length}/500</span></div>
        <div class="set-ctrl"><textarea class="txt-input" id="ps-rules" maxlength="500" style="min-height:70px" placeholder="如：罗恩总在深夜发美食图…">${Utils.esc(s.customRules || "")}</textarea></div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">黑名单</span><span class="set-state">${s.blacklist.length} 人</span><button class="set-row-btn" id="ps-bl">管理</button></div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">数据管理</span><button class="set-row-btn" id="ps-clear" style="color:var(--danger)">清空并重新开始</button></div><div class="set-desc">清空所有聊天记录（不影响剧情）。</div></div>
      <div class="set-row"><div class="set-row-top"><span class="set-name">聊天气泡样式</span><span class="set-state">经典（绿/灰）</span></div>
        <div class="set-ctrl"><div class="bubble-preview"><div class="bp-row"><div class="bp-bubble">今天过得怎么样？</div></div><div class="bp-row right"><div class="bp-bubble">刚想找你聊聊</div></div></div></div></div>
    </div>`;
    const bindSeg = (id, key) => body.querySelectorAll(`#${id} button`).forEach(b => b.addEventListener("click", () => {
      body.querySelectorAll(`#${id} button`).forEach(x => x.classList.remove("active")); b.classList.add("active");
      s[key] = b.dataset.v; Game.saveSettings();
    }));
    bindSeg("ps-send", "sendMode"); bindSeg("ps-time", "phoneTimeMode");
    body.querySelectorAll(".switch input").forEach(i => i.addEventListener("change", () => {
      s.autoFriend = body.querySelector("#ps-af").checked; s.verifyMsg = body.querySelector("#ps-vm").checked;
      s.momentsAutoComment = body.querySelector("#ps-mc").checked; s.momentsPriority = body.querySelector("#ps-mp").checked;
      Game.saveSettings();
    }));
    body.querySelector("#ps-rules").addEventListener("change", e => { s.customRules = e.target.value.trim(); Game.saveSettings(); });
    body.querySelector("#ps-clear").addEventListener("click", () => { Game.state.phone = {}; Game.state.groups = []; Game.saveState(); toast("聊天记录已清空"); });
    body.querySelector("#ps-bl").addEventListener("click", () => {
      const bl = Game.settings.blacklist;
      openModal(`<div class="modal-head"><div class="modal-title">🚫 黑名单</div><button class="modal-close" data-close>✕</button></div>
        <div class="modal-body">${Game.appearedChars().map(c => `<div class="set-row"><div class="set-row-top"><span class="set-name">${c.emoji || "🧑"} ${Utils.esc(c.name)}</span><button class="set-row-btn" data-id="${c.id}">${bl.includes(c.id) ? "移出" : "拉黑"}</button></div></div>`).join("") || '<div class="empty-tip">暂无联系人</div>'}</div>`)
        .querySelectorAll("[data-id]").forEach(b => b.addEventListener("click", () => {
          const i = bl.indexOf(b.dataset.id);
          if (i >= 0) bl.splice(i, 1); else bl.push(b.dataset.id);
          Game.saveSettings(); closeAllModals(); toast("已更新黑名单");
        }));
    });
  },

  fmtTime(ts) {
    if (Game.settings.phoneTimeMode === "story") { const t = Game.state.time; return `第${t.year}年·${t.month}月`; }
    const d = new Date(ts); return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  },

  /* ══ 聊天窗口（1对1 & 群聊复用） ══ */
  ensureChatWrap() {
    let wrap = $("#chat-wrap");
    if (wrap) return wrap;
    wrap = document.createElement("div");
    wrap.id = "chat-wrap"; wrap.className = "chat-wrap";
    wrap.innerHTML = `<div class="chat-header"><button class="chat-back">‹</button><div class="chat-title"><div class="ct-name"></div><div class="ct-sub"></div></div><button class="chat-poke" title="戳一戳" style="position:absolute;right:8px;border:none;background:none;font-size:17px;cursor:pointer">👆</button></div>
      <div class="chat-body"></div>
      <div class="chat-quick"><button data-q="在吗？">在吗？</button><button data-q="最近怎么样？">最近怎么样？</button><button data-q="周末一起去霍格莫德？">周末一起去霍格莫德？</button><button data-q="晚安 🌙">晚安 🌙</button><button data-q="（发了一张猫头鹰的自拍）">（发了一张猫头鹰的自拍）</button></div>
      <div class="chat-input-row"><input type="text" placeholder="发送魔法短讯…"><button class="send-btn">发送</button></div>`;
    $("#main-app").appendChild(wrap);
    wrap.querySelector(".chat-back").addEventListener("click", () => { wrap.classList.remove("active"); $$(".subapp").forEach(s => s.remove()); Phone.open("chat"); });
    wrap.querySelector(".send-btn").addEventListener("click", () => this.sendChat());
    wrap.querySelector("input").addEventListener("keydown", e => { if (e.key === "Enter") this.sendChat(); });
    wrap.querySelector(".chat-poke").addEventListener("click", () => {
      if (!Game.settings.pokeOn) return toast("戳一戳已关闭");
      toast(Game.settings.pokeText);
      wrap.querySelector("input").value = "（戳了戳你）"; this.sendChat();
    });
    wrap.querySelectorAll(".chat-quick button").forEach(b => b.addEventListener("click", () => { wrap.querySelector("input").value = b.dataset.q; this.sendChat(); }));
    return wrap;
  },
  openChat(npcId) {
    const c = Game.getChar(npcId); if (!c) return;
    const wrap = this.ensureChatWrap();
    wrap.dataset.npc = npcId; wrap.dataset.group = "";
    wrap.querySelector(".ct-name").textContent = c.name;
    wrap.querySelector(".ct-sub").textContent = `${c.house || ""} · ${Story.locName(c.location)} · ${c.relation || "关系未明"}`;
    this.renderChatBody(npcId);
    wrap.classList.add("active");
    const ph = Game.state.phone[npcId]; if (ph) ph.unread = 0; Game.saveState();
  },
  openGroupChat(gid) {
    const g = Game.state.groups.find(x => x.id === gid); if (!g) return;
    const wrap = this.ensureChatWrap();
    wrap.dataset.group = gid; wrap.dataset.npc = "";
    wrap.querySelector(".ct-name").textContent = "👥 " + g.name;
    wrap.querySelector(".ct-sub").textContent = `${g.members.length} 位成员`;
    this.renderGroupBody(g);
    wrap.classList.add("active");
  },
  renderChatBody(npcId) {
    const c = Game.getChar(npcId);
    const body = $("#chat-wrap .chat-body");
    const ph = Game.state.phone[npcId] || { msgs: [], unread: 0 };
    if (!ph.msgs.length) ph.msgs = [{ role: "sys", text: `你和 ${c.name} 的短讯通道已建立。` }];
    Game.state.phone[npcId] = ph;
    body.innerHTML = ph.msgs.map(m => m.role === "sys"
      ? `<div style="text-align:center;font-size:10px;color:var(--text-light);margin:10px 0">${Utils.esc(m.text)}</div>`
      : `<div class="chat-msg ${m.role === "me" ? "me" : ""}"><div class="c-avatar">${m.role === "me" ? (Game.state.player.avatar || "🧑") : (c.emoji || "🧑")}</div><div class="bubble">${Utils.esc(m.text)}</div></div>`).join("");
    body.scrollTop = body.scrollHeight;
  },
  renderGroupBody(g) {
    const body = $("#chat-wrap .chat-body");
    const nameOf = id => (Game.getChar(id)?.name) || "成员";
    const emojiOf = id => (Game.getChar(id)?.emoji) || "🧑";
    body.innerHTML = (g.msgs.length ? g.msgs : [{ role: "sys", text: `群聊「${g.name}」已建立，开始聊天吧。` }]).map(m => m.role === "sys"
      ? `<div style="text-align:center;font-size:10px;color:var(--text-light);margin:10px 0">${Utils.esc(m.text)}</div>`
      : m.role === "me"
        ? `<div class="chat-msg me"><div class="c-avatar">${Game.state.player.avatar || "🧑"}</div><div class="bubble">${Utils.esc(m.text)}</div></div>`
        : `<div class="chat-msg"><div class="c-avatar">${emojiOf(m.who)}</div><div class="bubble"><div class="dlg-name">${Utils.esc(nameOf(m.who))}</div>${Utils.esc(m.text)}</div></div>`).join("");
    body.scrollTop = body.scrollHeight;
  },
  async sendChat() {
    const wrap = $("#chat-wrap");
    const input = wrap.querySelector("input");
    const text = input.value.trim(); if (!text) return;
    input.value = "";
    const gid = wrap.dataset.group;
    if (gid) return this.sendGroup(gid, text);
    const npcId = wrap.dataset.npc;
    const c = Game.getChar(npcId); if (!c) return;
    const ph = Game.state.phone[npcId] || (Game.state.phone[npcId] = { msgs: [], unread: 0 });
    ph.msgs.push({ role: "me", text, time: Utils.now() });
    Game.state.stats.phoneMsgs++;
    this.renderChatBody(npcId);
    loading(true, "对方正在输入…");
    try {
      const historyText = ph.msgs.slice(-10).map(m => `${m.role === "me" ? Game.state.player.name : c.name}: ${m.text}`).join("\n");
      const extra = Game.settings.customRules ? "\n【互动规则】" + Game.settings.customRules : "";
      const msgs = Story.phoneMessages(npcId, text, historyText);
      if (extra) msgs.splice(1, 0, { role: "system", content: extra });
      const reply = await AI.chat(msgs, {});
      ph.msgs.push({ role: "npc", text: reply.trim().slice(0, 300), time: Utils.now() });
      Game.changeOpinion(npcId, 1); Game.saveState();
      this.renderChatBody(npcId);
    } catch (e) {
      ph.msgs.push({ role: "sys", text: "（猫头鹰迷路了：" + (e.message || "").slice(0, 40) + "）" });
      this.renderChatBody(npcId);
    } finally { loading(false); }
  },
  async sendGroup(gid, text) {
    const g = Game.state.groups.find(x => x.id === gid); if (!g) return;
    g.msgs.push({ role: "me", text });
    this.renderGroupBody(g);
    loading(true, "成员们正在输入…");
    try {
      const personas = g.members.map(id => { const c = Game.getChar(id); return c ? `${c.name}：${(c.desc || "").slice(0, 40)}` : ""; }).filter(Boolean).join("\n");
      const r = await AI.chat([
        { role: "system", content: `你是群聊场景生成器。群里有这些角色：\n${personas}\n玩家刚发了消息：「${text}」\n请写1-2条不同成员的回复，每条格式：角色名：内容（口语化，15-40字，符合性格）。只输出回复本身。` }
      ], {});
      r.trim().split("\n").filter(Boolean).slice(0, 3).forEach(line => {
        const m = line.match(/^(.{1,8})[:：]\s*(.+)$/); if (!m) return;
        const c = Game.state.chars.find(x => m[1].includes(x.name) || x.name.includes(m[1]));
        if (c && g.members.includes(c.id)) g.msgs.push({ who: c.id, text: m[2] });
      });
    } catch (e) { g.msgs.push({ role: "sys", text: "（猫头鹰在群聊里迷路了…）" }); }
    Game.saveState(); loading(false); this.renderGroupBody(g);
  },

  /* ══ 编辑资料 ══ */
  editProfileModal() {
    const p = Game.state.player, s = Game.settings;
    const mask = openModal(`<div class="modal-head"><div class="modal-title">✏️ 编辑个人信息</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">头像</label><div class="avatar-pick">${["🧙", "🧙‍♀️", "🧑", "👩", "🧛", "🧝", "🧚", "🦉", "🐱", "⚡"].map(a => `<button data-a="${a}" class="${p.avatar === a ? "active" : ""}">${a}</button>`).join("")}</div></div>
        <div class="form-group"><label class="form-label">手机昵称</label><input class="txt-input" id="ep-nick" value="${Utils.esc(p.nickname || "")}" placeholder="${Utils.esc(p.name)}"></div>
        <div class="form-group"><label class="form-label">个性签名</label><input class="txt-input" id="ep-sign" value="${Utils.esc(p.signature || "")}" placeholder="写点什么介绍自己…" maxlength="40"></div>
        <div class="set-row"><div class="set-row-top"><span class="set-name">戳一戳</span><label class="switch"><input type="checkbox" id="ep-poke" ${s.pokeOn ? "checked" : ""}><span class="track"></span><span class="thumb"></span></label></div>
          <div class="set-ctrl"><input class="txt-input" id="ep-poketext" value="${Utils.esc(s.pokeText)}" maxlength="20"></div></div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="ep-ok">保存</button></div>`);
    mask.querySelectorAll("[data-a]").forEach(b => b.addEventListener("click", () => {
      mask.querySelectorAll("[data-a]").forEach(x => x.classList.remove("active")); b.classList.add("active");
    }));
    mask.querySelector("#ep-ok").addEventListener("click", () => {
      p.avatar = mask.querySelector("[data-a].active")?.dataset.a || p.avatar;
      p.nickname = mask.querySelector("#ep-nick").value.trim();
      p.signature = mask.querySelector("#ep-sign").value.trim();
      s.pokeOn = mask.querySelector("#ep-poke").checked;
      s.pokeText = mask.querySelector("#ep-poketext").value.trim() || "朋友戳了戳你的小脑袋";
      Game.saveState(); Game.saveSettings(); closeModal(mask); this.render(); toast("已保存");
    });
  },

  /* ══ 创建群聊 ══ */
  createGroupModal() {
    const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    const mask = openModal(`<div class="modal-head"><div class="modal-title">👥 创建群聊</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">群名</label><input class="txt-input" id="cg-name" placeholder="给群聊起个名字"></div>
        <div class="form-group"><label class="form-label">群说明</label><input class="txt-input" id="cg-desc" placeholder="（选填）"></div>
        <div class="form-group"><label class="form-label">选择成员 <span class="set-state" id="cg-count">已选 0/50</span></label>
          <div class="guest-grid">${cands.map(c => `<div class="guest-card" data-id="${c.id}"><div class="gc-avatar">${c.emoji || "🧑"}</div><div class="gc-name">${Utils.esc(c.name)}</div></div>`).join("") || '<span class="form-hint">暂无可选好友</span>'}</div></div>
      </div>
      <div class="modal-foot"><button class="btn-big" id="cg-ok" disabled>创建</button></div>`);
    const sel = new Set();
    mask.querySelectorAll(".guest-card").forEach(g => g.addEventListener("click", () => {
      g.classList.toggle("active");
      g.classList.contains("active") ? sel.add(g.dataset.id) : sel.delete(g.dataset.id);
      mask.querySelector("#cg-count").textContent = `已选 ${sel.size}/50`;
      mask.querySelector("#cg-ok").disabled = !(sel.size && mask.querySelector("#cg-name").value.trim());
    }));
    mask.querySelector("#cg-name").addEventListener("input", e => { mask.querySelector("#cg-ok").disabled = !(sel.size && e.target.value.trim()); });
    mask.querySelector("#cg-ok").addEventListener("click", () => {
      Game.state.groups.push({ id: "grp_" + Utils.uid(), name: mask.querySelector("#cg-name").value.trim(), desc: mask.querySelector("#cg-desc").value.trim(), members: [...sel], msgs: [] });
      Game.saveState(); closeModal(mask); toast("群聊已创建");
      $$(".subapp").forEach(s => s.remove()); this.open("chat");
    });
  },

  /* ══ 魔法论坛 ══ */
  forumApp(el) {
    const body = this.body(el);
    const r = this.right(el, `<button class="icon-btn" id="fm-menu">⋯</button>`);
    r.querySelector("#fm-menu").addEventListener("click", () => this.forumMenu());
    const posts = Game.state.forumPosts.slice().reverse();
    body.innerHTML = posts.length ? posts.map(p => `<div class="post-card"><div class="post-head"><div class="post-avatar">${p.anon ? "🎭" : "🧙"}</div><div><div class="post-author">${Utils.esc(p.author)}</div><div class="post-time">${Utils.esc(p.time)}</div></div></div><div class="post-title">${Utils.esc(p.title)}</div><div class="post-body">${Utils.esc(p.body)}</div>
      <div class="post-foot"><button class="${p.collection ? "on" : ""}" data-c="${p.id}">${p.collection ? "⭐" : "☆"} 收藏</button><button data-l="${p.id}">👍 ${p.likes}</button></div></div>`).join("")
      : `<div class="empty-box"><span class="eb-icon">🖥️</span>还没有帖子<br>点右下角发第一条贴吧</div><button class="btn-big" id="fp-new" style="margin-top:14px">✏️ 发帖</button>`;
    body.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { const p = Game.state.forumPosts.find(x => x.id === b.dataset.c); p.collection = !p.collection; Game.saveState(); this.forumApp(el); }));
    body.querySelectorAll("[data-l]").forEach(b => b.addEventListener("click", () => { const p = Game.state.forumPosts.find(x => x.id === b.dataset.l); p.likes++; Game.saveState(); b.textContent = `👍 ${p.likes}`; }));
    const fab = document.createElement("button");
    fab.className = "btn-new-npc"; fab.style.cssText = "position:fixed;bottom:80px;right:18px"; fab.textContent = "✏️ 发帖";
    fab.addEventListener("click", () => this.forumIdentityModal());
    body.appendChild(fab);
    body.querySelector("#fp-new")?.addEventListener("click", () => this.forumIdentityModal());
  },
  forumIdentityModal() {
    openModal(`<div class="modal-head"><div class="modal-title">🎭 选择发帖身份</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body"><div class="radio-cards">
        <div class="radio-card active" data-v="本命昵称"><span class="rc-icon">🧙</span><div><div class="rc-name">本命昵称</div><div style="font-size:11px;color:var(--text-light)">${Utils.esc(Game.state.player.nickname || Game.state.player.name)}</div></div><span class="rc-check">✓</span></div>
        <div class="radio-card" data-v="匿名网友"><span class="rc-icon">🎭</span><div class="rc-name">匿名网友</div><span class="rc-check">✓</span></div>
        <div class="radio-card" data-v="自定义"><span class="rc-icon">✏️</span><div class="rc-name">自定义马甲</div><span class="rc-check">✓</span></div>
      </div></div>
      <div class="modal-foot"><button class="btn-big" id="fi-ok">下一步</button></div>`)
      .querySelectorAll("[data-v]").forEach(c => c.addEventListener("click", async () => {
        closeAllModals();
        let author = c.dataset.v;
        if (author === "本命昵称") author = Game.state.player.nickname || Game.state.player.name;
        if (author === "自定义") author = prompt("输入你的马甲昵称：") || "神秘巫师";
        this.forumPostModal(author);
      }));
  },
  forumPostModal(author) {
    const mask = openModal(`<div class="modal-head"><div class="modal-title">✏️ 发帖 · ${Utils.esc(author)}</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">标题</label><input class="txt-input" id="fp-title" maxlength="30"></div>
        <div class="form-group"><label class="form-label">正文</label><textarea class="txt-input" id="fp-body" style="min-height:110px"></textarea></div>
        <p class="form-hint">图片：可选（复刻版暂不支持上传）</p>
      </div>
      <div class="modal-foot"><button class="btn-big ghost" data-close>取消</button><button class="btn-big" id="fp-ok">发布</button></div>`);
    mask.querySelector("#fp-ok").addEventListener("click", () => {
      const title = mask.querySelector("#fp-title").value.trim();
      const bd = mask.querySelector("#fp-body").value.trim();
      if (!title || !bd) return toast("标题和正文都要填哦");
      Game.state.forumPosts.push({ id: Utils.uid(), title, body: bd, author, anon: author === "匿名网友", time: this.fmtTime(Utils.now()), likes: Math.floor(Math.random() * 5), collection: false });
      Game.saveState(); closeModal(mask); toast("发布成功");
      $$(".subapp").forEach(s => s.remove()); this.open("forum");
    });
  },
  forumMenu() {
    const mask = openModal(`<div class="modal-head"><div class="modal-title">论坛菜单</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        ${[["🔄", "随剧情自动更新", "开启后剧情推进时论坛可能出现新帖"], ["🔒", "隐私保护", "匿名发帖时不暴露本命信息"], ["📜", "自定义规则", "设定论坛氛围与网友口味"], ["⭐", "只看收藏", ""], ["🗑", "清空论坛", ""]].map((m, i) => `<div class="set-row"><div class="set-row-top"><span class="set-name">${m[0]} ${m[1]}</span><button class="set-row-btn fm-act" data-i="${i}">${i === 4 ? "清空" : i === 3 ? "查看" : "设置"}</button></div>${m[2] ? `<div class="set-desc">${m[2]}</div>` : ""}</div>`).join("")}
      </div>`);
    mask.querySelectorAll(".fm-act").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; closeModal(mask);
      if (i === 4) { Game.state.forumPosts = []; Game.saveState(); toast("已清空"); $$(".subapp").forEach(s => s.remove()); this.open("forum"); }
      else if (i === 3) { Game.state.forumPosts.forEach(p => p.collection || (p.hidden = false)); toast("筛选已按收藏置顶（演示）"); }
      else toast("已记录设置（复刻版演示）");
    }));
  },

  /* ══ 查看日记 ══ */
  diaryApp(el, tab = "all") {
    const body = this.body(el);
    const r = this.right(el, `<button class="icon-btn" id="dy-font">字</button>`);
    r.querySelector("#dy-font").addEventListener("click", () => {
      const mask = openModal(`<div class="modal-head"><div class="modal-title">✒️ 日记字体</div><button class="modal-close" data-close>✕</button></div>
        <div class="modal-body"><div class="seg" id="df-sel">${[["personal", "个性手写"], ["unified", "统一手写"], ["system", "系统字体"], "黑体"].map((o, i) => `<button data-v="${i}" class="${["personal", "unified", "system", "heiti"][i] === Game.settings.diaryFont ? "active" : ""}">${Array.isArray(o) ? o[1] : o}</button>`).join("")}</div></div>`);
      mask.querySelectorAll("#df-sel button").forEach(b => b.addEventListener("click", () => {
        Game.settings.diaryFont = ["personal", "unified", "system", "heiti"][+b.dataset.v]; Game.saveSettings(); closeModal(mask); toast("字体已更换"); this.diaryApp(el, tab);
      }));
    });
    el.insertAdjacentHTML("afterbegin", `<div class="subapp-tabs" id="dy-tabs"><button data-t="all" class="${tab === "all" ? "active" : ""}">全部</button><button data-t="mine" class="${tab === "mine" ? "active" : ""}">我的</button><button data-t="npc" class="${tab === "npc" ? "active" : ""}">联系人</button></div>`);
    el.querySelector("#dy-tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { $$(".subapp").forEach(s => s.remove()); this.open("diary"); this.diaryApp(el, b.dataset.t); } });
    const list = Game.state.diaries.filter(d => tab === "all" || (tab === "mine" ? d.mine : !d.mine));
    const fontCss = { personal: "var(--font-kai);letter-spacing:1px", unified: '"Kaiti SC","STKaiti",serif', system: "var(--font-ui)", heiti: 'var(--font-ui);font-weight:700' }[Game.settings.diaryFont];
    body.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn-big ghost" id="dy-new" style="margin:0">✒️ 新建日记</button><button class="btn-big ghost" id="dy-sync" style="margin:0">🔄 同步好友日记</button></div>
      ${list.length ? list.slice().reverse().map(d => `<div class="post-card"><div class="post-head"><div class="post-avatar">${d.mine ? "📖" : "🪶"}</div><div><div class="post-author">${Utils.esc(d.title)}</div><div class="post-time">${d.pov} · ${Utils.esc(d.time)}</div></div></div><div class="post-body" style="font-family:${fontCss}">${Utils.esc(d.body)}</div></div>`).join("") : `<div class="empty-box"><span class="eb-icon">📖</span>还没有日记<br>写下你在霍格沃茨的第一页吧</div>`}`;
    body.querySelector("#dy-new").addEventListener("click", () => this.diaryNewModal(el, tab));
    body.querySelector("#dy-sync").addEventListener("click", async () => {
      const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting");
      if (!cands.length) return toast("还没有认识的朋友");
      const c = cands[Math.floor(Math.random() * cands.length)];
      loading(true, "正在翻阅 TA 的日记…");
      try {
        const r = await AI.chat([{ role: "system", content: `以${c.name}（${c.desc || ""}）的口吻写一篇与玩家${Game.state.player.name}相处片段的日记，100字内，第一人称。只输出日记正文。` }], {});
        Game.state.diaries.push({ id: Utils.uid(), title: `${c.name}的日记`, body: r.trim().slice(0, 300), pov: c.name + "视角", time: this.fmtTime(Utils.now()), mine: false });
        Game.saveState(); toast(`同步了 ${c.name} 的日记`);
      } catch (e) { toast("同步失败：" + (e.message || "").slice(0, 30)); }
      finally { loading(false); $$(".subapp").forEach(s => s.remove()); this.open("diary"); this.diaryApp(el, tab); }
    });
  },
  diaryNewModal(el, tab) {
    let pov = "我的视角";
    const mask = openModal(`<div class="modal-head"><div class="modal-title">✒️ 新建日记</div><button class="modal-close" data-close>✕</button></div>
      <div class="modal-body">
        <div class="form-group"><label class="form-label">选择视角</label><div class="seg" id="dn-pov"><button data-v="我的视角" class="active">我的视角</button><button data-v="TA的视角">TA的视角</button><button data-v="旁白视角">旁白视角</button></div></div>
        <div class="form-group"><label class="form-label">草稿</label><textarea class="txt-input" id="dn-body" style="min-height:130px" placeholder="✨ 点下方按钮让 AI 生成草稿，或直接书写…"></textarea></div>
        <button class="btn-big ghost" id="dn-gen">✨ AI 生成草稿</button>
      </div>
      <div class="modal-foot"><button class="btn-big" id="dn-ok">保存日记</button></div>`);
    mask.querySelectorAll("#dn-pov button").forEach(b => b.addEventListener("click", () => { mask.querySelectorAll("#dn-pov button").forEach(x => x.classList.remove("active")); b.classList.add("active"); pov = b.dataset.v; }));
    mask.querySelector("#dn-gen").addEventListener("click", async () => {
      loading(true, "羽毛笔沙沙作响…");
      try {
        const chron = Game.state.chronicle.slice(-8).map(c => c.text).join("；");
        const r = await AI.chat([{ role: "system", content: `你是魔法日记生成器。以「${pov}」为${Game.state.player.name}写一篇今日日记（依据编年史：${chron || "开学第一天"}），120字内，${pov === "我的视角" ? "第一人称" : pov === "TA的视角" ? "以好友口吻提及主角" : "旁白口吻"}。只输出正文。` }], {});
        mask.querySelector("#dn-body").value = r.trim().slice(0, 400);
      } catch (e) { toast("生成失败，可以直接手写"); }
      finally { loading(false); }
    });
    mask.querySelector("#dn-ok").addEventListener("click", () => {
      const bd = mask.querySelector("#dn-body").value.trim();
      if (!bd) return toast("日记内容是空的");
      Game.state.diaries.push({ id: Utils.uid(), title: `${Game.state.player.name}的日记`, body: bd, pov, time: this.fmtTime(Utils.now()), mine: true });
      Game.saveState(); closeModal(mask); $$(".subapp").forEach(s => s.remove()); this.open("diary"); this.diaryApp(el, tab);
    });
  },

  /* ══ 魔法商店 ══ */
  shopApp(el, tab = "buy") {
    const body = this.body(el);
    el.insertAdjacentHTML("afterbegin", `<div class="subapp-tabs"><button data-t="buy" class="${tab === "buy" ? "active" : ""}">淘货</button><button data-t="sell" class="${tab === "sell" ? "active" : ""}">卖闲置</button></div>`);
    el.querySelectorAll(".subapp-tabs button").forEach(b => b.addEventListener("click", () => { $$(".subapp").forEach(s => s.remove()); this.open("shop"); this.shopApp(el, b.dataset.t); }));
    const p = Game.state.player;
    let html = `<div class="shop-wallet"><span style="font-size:22px">🪙</span><div><div class="sw-num">${p.galleons}</div><div class="sw-label">加隆余额</div></div></div>`;
    if (tab === "buy") {
      html += GAME_DATA.SHOP_ITEMS.map(it => `<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-mid"><div class="shop-name">${it.name}</div><div class="shop-desc">${it.desc}</div></div><button class="buy-btn" data-buy="${it.id}">🪙 ${it.price} 买入</button></div>`).join("");
    } else {
      html += p.bag.length ? p.bag.map((it, i) => `<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-mid"><div class="shop-name">${it.name} ×${it.count}</div><div class="shop-desc">${it.desc || "闲置物品"}</div></div><button class="buy-btn ghost" data-sell="${i}">🪙 ${Math.max(1, Math.floor((it.price || 3) / 2))} 卖出</button></div>`).join("")
        : `<div class="empty-box"><span class="eb-icon">🎒</span>背包空空如也<br>没有可以卖的东西</div>`;
    }
    body.innerHTML = html;
    body.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => {
      const it = GAME_DATA.SHOP_ITEMS.find(x => x.id === b.dataset.buy);
      if (p.galleons < it.price) return toast("加隆不够，去「找点活干」赚点吧");
      p.galleons -= it.price;
      if (it.effect === "energy") { p.energy = Math.min(p.maxEnergy || 5, p.energy + 1); toast(`喝下${it.name}，精力 +1`); }
      else {
        const ex = p.bag.find(x => x.id === it.id);
        if (ex) ex.count++; else p.bag.push({ ...it, count: 1 });
        toast(`已购入 ${it.name}`);
      }
      Game.saveState(); this.shopApp(el, tab);
    }));
    body.querySelectorAll("[data-sell]").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.sell, it = p.bag[i];
      if (!it) return;
      const price = Math.max(1, Math.floor((it.price || 3) / 2));
      p.galleons = Math.min(500, p.galleons + price);
      it.count > 1 ? it.count-- : p.bag.splice(i, 1);
      Game.saveState(); toast(`卖出 ${it.name}，+${price} 加隆`); this.shopApp(el, tab);
    }));
  },

  /* ══ 应用商店 ══ */
  storeApp(el) {
    const body = this.body(el);
    const st = Game.state;
    body.innerHTML = `<p class="form-hint" style="margin-bottom:10px">已安装 ${st.installedApps.length} 个应用 · 加隆余额 ${Game.state.player.galleons}</p>` +
      GAME_DATA.STORE_APPS.map(a => {
        const inst = st.installedApps.includes(a.key);
        return `<div class="shop-item"><div class="shop-icon" style="background:${["#5B8DEF", "#E07A9A", "#8B6BB8", "#4E9A6B", "#C98B3A", "#3AA9A0"][a.key.length % 6]}22">${a.icon}</div><div class="shop-mid"><div class="shop-name">${a.name} <span class="tag-mainline">${a.cat}</span></div><div class="shop-desc">${a.desc}<br>⬇ ${a.likes} · ${a.price ? "🪙 " + a.price : "免费"}</div></div><button class="buy-btn ${inst ? "ghost" : ""}" data-k="${a.key}" ${inst ? "disabled" : ""}>${inst ? "已安装" : a.price ? "🪙 安装" : "安装"}</button></div>`;
      }).join("");
    body.querySelectorAll("[data-k]").forEach(b => b.addEventListener("click", () => {
      const a = GAME_DATA.STORE_APPS.find(x => x.key === b.dataset.k);
      if (a.price && Game.state.player.galleons < a.price) return toast("加隆不足");
      Game.state.player.galleons -= a.price;
      st.installedApps.push(a.key);
      Game.saveState(); toast(`「${a.name}」安装成功`); this.storeApp(el);
    }));
  },

  /* ══ 平行世界小剧场 ══ */
  parallelApp(el) {
    const body = this.body(el);
    const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    const sel = new Set(), wsel = { v: null };
    body.innerHTML = `
      <div class="form-group"><label class="form-label">① 选择登场角色（可多选）</label>
        <div class="guest-grid">${cands.map(c => `<div class="guest-card" data-id="${c.id}"><div class="gc-avatar">${c.emoji || "🧑"}</div><div class="gc-name">${Utils.esc(c.name)}</div></div>`).join("") || '<span class="form-hint">剧情中还没有认识的角色</span>'}</div></div>
      <div class="form-group"><label class="form-label">② 选择平行世界</label>
        <div class="world-grid">${GAME_DATA.PARALLEL_WORLDS.map(w => `<div class="world-card" data-w="${w.key}"><div class="wc-icon">${w.icon}</div><div class="wc-name">${w.name}</div></div>`).join("")}</div></div>
      ${Game.state.skits.length ? `<div class="post-card"><div class="post-title">🎬 上次小剧场</div><div class="post-body">${Utils.esc(Game.state.skits.slice(-1)[0].slice(0, 150))}…</div></div>` : ""}
      <button class="btn-big" id="pw-go">🎬 开启平行世界之旅</button>`;
    body.querySelectorAll(".guest-card").forEach(g => g.addEventListener("click", () => { g.classList.toggle("active"); g.classList.contains("active") ? sel.add(g.dataset.id) : sel.delete(g.dataset.id); }));
    body.querySelectorAll(".world-card").forEach(w => w.addEventListener("click", () => { body.querySelectorAll(".world-card").forEach(x => x.classList.remove("active")); w.classList.add("active"); wsel.v = w.dataset.w; }));
    body.querySelector("#pw-go").addEventListener("click", async () => {
      if (!sel.size) return toast("先选择至少一位角色");
      if (!wsel.v) return toast("选择一个平行世界");
      const names = [...sel].map(id => Game.getChar(id).name).join("、");
      const w = GAME_DATA.PARALLEL_WORLDS.find(x => x.key === wsel.v);
      loading(true, "平行世界的门扉开启中…");
      try {
        const r = await AI.chat([{ role: "system", content: `写一个「平行世界小剧场」短剧：世界观为「${w.name}」，登场角色：${names}（性格参考《哈利·波特》子世代设定）。250字内的小剧本，有对话有画面感，轻松诙谐。只输出正文。` }], {});
        Game.state.skits.push(r.trim()); Game.saveState();
        openModal(`<div class="modal-head"><div class="modal-title">🎬 ${w.name}</div><button class="modal-close" data-close>✕</button></div><div class="modal-body"><div class="post-body">${Utils.esc(r.trim())}</div></div><div class="modal-foot"><button class="btn-big" data-close>谢幕</button></div>`);
      } catch (e) { toast("生成失败：" + (e.message || "").slice(0, 40)); }
      finally { loading(false); }
    });
  },

  /* ══ 姻缘一线牵 ══ */
  matchApp(el) {
    const body = this.body(el);
    const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting");
    const sel = [];
    let spot = GAME_DATA.DATE_SPOTS[0];
    body.innerHTML = `
      <p class="form-hint" style="margin-bottom:10px">选择两位嘉宾，AI 将为 TA 们安排一场约会——成不成，看缘分。💝</p>
      <div class="guest-grid">${cands.map(c => `<div class="guest-card" data-id="${c.id}"><div class="gc-avatar">${c.emoji || "🧑"}</div><div><div class="gc-name">${Utils.esc(c.name)}</div><div class="shop-desc">${(c.relation || "").slice(0, 8)}</div></div></div>`).join("") || '<span class="form-hint">剧情中还没有认识的角色</span>'}</div>
      <div class="form-group" style="margin-top:12px"><label class="form-label">约会地点</label>
        <div class="rg-filter" id="mt-spots">${GAME_DATA.DATE_SPOTS.map(s => `<button class="${s === spot ? "active" : ""}" data-s="${s}">${s}</button>`).join("")}</div>
        <input class="txt-input" id="mt-custom" placeholder="或自定义地点…"></div>
      <button class="btn-big" id="mt-go">💘 开始安排相亲！</button>`;
    body.querySelectorAll(".guest-card").forEach(g => g.addEventListener("click", () => {
      const id = g.dataset.id;
      const i = sel.indexOf(id);
      if (i >= 0) { sel.splice(i, 1); g.classList.remove("active"); }
      else { if (sel.length >= 2) return toast("最多选两位嘉宾"); sel.push(id); g.classList.add("active"); }
    }));
    body.querySelectorAll("#mt-spots button").forEach(b => b.addEventListener("click", () => { body.querySelectorAll("#mt-spots button").forEach(x => x.classList.remove("active")); b.classList.add("active"); spot = b.dataset.s; }));
    body.querySelector("#mt-go").addEventListener("click", async () => {
      if (sel.length !== 2) return toast("正好选择两位嘉宾");
      const a = Game.getChar(sel[0]), b2 = Game.getChar(sel[1]);
      const place = body.querySelector("#mt-custom").value.trim() || spot;
      loading(true, "红娘猫头鹰正在传信…");
      try {
        const r = await AI.chat([{ role: "system", content: `写一场相亲约会小剧场：${a.name}（${a.desc || ""}）与${b2.name}（${b2.desc || ""}）在${place}相亲，玩家${Game.state.player.name}是媒人旁观。300字内，写出化学反应（或灾难现场），结尾给一个「姻缘指数」百分比。` }], {});
        Game.addChronicle(`为${a.name}和${b2.name}安排了${place}相亲。`);
        openModal(`<div class="modal-head"><div class="modal-title">💘 ${Utils.esc(a.name)} × ${Utils.esc(b2.name)}</div><button class="modal-close" data-close>✕</button></div><div class="modal-body"><div class="post-body">${Utils.esc(r.trim())}</div></div><div class="modal-foot"><button class="btn-big" data-close>沾沾喜气</button></div>`);
      } catch (e) { toast("生成失败：" + (e.message || "").slice(0, 40)); }
      finally { loading(false); }
    });
  },

  /* ══ 你的背包 ══ */
  bagApp(el) {
    const p = Game.state.player;
    this.body(el).innerHTML = `
      <div class="shop-wallet"><span style="font-size:22px">🪙</span><div><div class="sw-num">${p.galleons}</div><div class="sw-label">加隆</div></div></div>
      ${p.bag.length ? p.bag.map((it, i) => `<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-mid"><div class="shop-name">${it.name} ×${it.count}</div><div class="shop-desc">${it.desc || ""}</div></div>${it.effect === "energy" ? `<button class="buy-btn" data-use="${i}">使用</button>` : ""}</div>`).join("")
        : `<div class="empty-box"><span class="eb-icon">🎒</span>背包空空如也<br>去魔法商店淘点好东西吧</div>`}`;
    this.body(el).querySelectorAll("[data-use]").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.use, it = p.bag[i];
      p.energy = Math.min(p.maxEnergy || 5, p.energy + 1);
      it.count > 1 ? it.count-- : p.bag.splice(i, 1);
      Game.saveState(); toast(`使用了 ${it.name}，精力 +1`); this.bagApp(el);
    }));
  },

  /* ══ 你的回忆 ══ */
  memoryApp(el, tab = "chapters") {
    const body = this.body(el);
    el.insertAdjacentHTML("afterbegin", `<div class="subapp-tabs">${[["chapters", "章节目录"], ["fav", "收藏"], ["cg", "CG画廊"], ["pp", "啪啪贴"]].map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? "active" : ""}">${t[1]}</button>`).join("")}</div>`);
    el.querySelectorAll(".subapp-tabs button").forEach(b => b.addEventListener("click", () => { $$(".subapp").forEach(s => s.remove()); this.open("memory"); this.memoryApp(el, b.dataset.t); }));
    if (tab === "chapters") {
      const chron = Game.state.chronicle;
      body.innerHTML = `
        <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center">
          <div class="seg" style="flex:1"><button class="active">按时间</button><button id="mc-newest">最新更新</button></div>
          <button class="set-row-btn" id="mc-export">导出</button>
        </div>
        <div class="sub-search" style="margin:0 0 10px"><span>🔍</span><input id="mc-q" placeholder="检索章节内容"></div>
        <div id="mc-list"></div>`;
      const renderList = (q = "") => {
        const arr = chron.map((c, i) => ({ ...c, i })).filter(c => !q || c.text.includes(q));
        body.querySelector("#mc-list").innerHTML = arr.length ? arr.map(c => `<div class="chapter-item"><div class="chapter-no">${c.i + 1}</div><div class="chapter-mid"><div class="chapter-text">${Utils.esc(c.text)}</div><div class="chapter-time"><span>${Utils.esc(c.time)}</span>${c.i % 3 === 0 ? '<span class="tag-mainline">主线</span>' : ""}</div></div></div>`).join("") + `<div class="sys-tip" style="color:var(--text-light)">— 全文完 —</div>` : `<div class="empty-box">没有匹配的章节</div>`;
      };
      renderList();
      body.querySelector("#mc-q").addEventListener("input", e => renderList(e.target.value.trim()));
      body.querySelector("#mc-newest").addEventListener("click", () => { chron.reverse(); renderList(body.querySelector("#mc-q").value.trim()); });
      body.querySelector("#mc-export").addEventListener("click", () => {
        const txt = Game.state.chronicle.map((c, i) => `第${i + 1}章 · ${c.time}\n${c.text}\n`).join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
        a.download = `霍格沃茨回忆录_${Game.state.player.name}.txt`; a.click();
      });
    } else if (tab === "cg") {
      const ph = Game.state.photos;
      this.body(el).innerHTML = ph.length ? `<div class="guest-grid">${ph.map(p => `<div class="post-card"><div style="font-size:34px;text-align:center">📷</div><div class="post-body" style="text-align:center;font-size:12.5px">${Utils.esc(p.caption)}</div><div class="post-time" style="text-align:center;font-size:10.5px;color:var(--text-light)">${Utils.esc(p.time)}</div></div>`).join("")}</div>` : `<div class="empty-box"><span class="eb-icon">🖼</span>CG 画廊空空如也<br>在剧情页用「留影」记录美好瞬间</div>`;
    } else if (tab === "fav") {
      this.body(el).innerHTML = `<div class="empty-box"><span class="eb-icon">⭐</span>收藏夹空空如也<br>长按剧情段落即可收藏（建设中）</div>`;
    } else {
      this.body(el).innerHTML = `<div class="empty-box"><span class="eb-icon">🧸</span>啪啪贴板空空如也<br>贴纸功能建设中</div>`;
    }
  },

  /* ══ 找点活干 ══ */
  jobsApp(el) {
    const p = Game.state.player;
    const body = this.body(el);
    const render = () => {
      const jobs = Game.state.jobs;
      body.innerHTML = `
        <div class="job-stat">
          <div class="js-card"><div class="js-num">${p.energy}/${p.maxEnergy || 5}</div><div class="js-label">可投入精力</div></div>
          <div class="js-card"><div class="js-num">${p.galleons}</div><div class="js-label">钱包余额</div></div>
        </div>
        <div class="set-row" style="background:var(--card);border-radius:12px;padding:10px 14px;margin-bottom:12px"><span class="set-name" style="font-size:13px">📍 当前场景：${Story.locName(Game.state.location)}</span></div>
        <button class="btn-big ghost" id="jb-refresh" style="margin:0 0 12px">🔄 刷新岗位（AI）</button>
        ${jobs.length ? jobs.map((j, i) => `<div class="shop-item"><div class="shop-icon">💼</div><div class="shop-mid"><div class="shop-name">${Utils.esc(j.name)}</div><div class="shop-desc">📍 ${Story.locName(j.place)} · 精力 -${j.energy} · 报酬 🪙${j.pay}</div></div><button class="buy-btn" data-j="${i}">去干活</button></div>`).join("") : `<div class="empty-box"><span class="eb-icon">💼</span>暂时没有合适的岗位<br>点上方按钮刷新看看</div>`}
        <div class="set-group-title" style="padding-left:4px">📜 工作日志</div>
        ${Game.state.jobLog.length ? Game.state.jobLog.slice(-8).reverse().map(l => `<div class="log-line">${Utils.esc(l.text)} · ${Utils.esc(l.time)}</div>`).join("") : '<p class="form-hint">还没有工作记录</p>'}`;
      body.querySelectorAll("[data-j]").forEach(b => b.addEventListener("click", () => {
        const j = Game.state.jobs[+b.dataset.j];
        if (p.energy < j.energy) return toast("精力不足，先歇歇或买瓶体力药水");
        p.energy -= j.energy; p.galleons = Math.min(500, p.galleons + j.pay);
        Game.state.jobLog.push({ text: `完成了「${j.name}」，获得 ${j.pay} 加隆`, time: this.fmtTime(Utils.now()) });
        Game.state.jobs.splice(+b.dataset.j, 1);
        Game.saveState(); toast(`干完啦！+🪙${j.pay}`); render();
      }));
      body.querySelector("#jb-refresh").addEventListener("click", refreshJobs);
    };
    const refreshJobs = async () => {
      loading(true, "猫头鹰正在打听岗位…");
      let jobs = GAME_DATA.JOB_TEMPLATES.map(t => ({ ...t })).sort(() => Math.random() - .5).slice(0, 3);
      try {
        const r = await AI.chat([{ role: "system", content: `为霍格沃茨学生生成3个兼职岗位，JSON数组格式：[{"name":"岗位名(10字内)","place":"地点key","pay":2到6,"energy":1或2}]。地点key只能选：${GAME_DATA.LOCATIONS.map(l => l.key).join(",")}。当前玩家位置：${Game.state.location}。只输出JSON。` }], {});
        const arr = JSON.parse(r.trim().match(/\[[\s\S]*\]/)?.[0] || "[]");
        if (Array.isArray(arr) && arr.length) jobs = arr.map(j => ({ name: String(j.name).slice(0, 14), place: GAME_DATA.LOCATIONS.some(l => l.key === j.place) ? j.place : "corridor", pay: Utils.clamp(+j.pay || 3, 1, 8), energy: Utils.clamp(+j.energy || 1, 1, 2) }));
      } catch (e) { /* 模板兜底 */ }
      Game.state.jobs = jobs; Game.saveState(); loading(false); render(); toast("岗位已刷新");
    };
    render();
  },

  /* ══ NPC 主动消息（剧情推进后随机触发） ══ */
  async npcProactiveMsg() {
    if (!Game.settings.autoFriend) return;
    const cands = Game.appearedChars().filter(c => c.id !== "npc_sorting" && !Game.settings.blacklist.includes(c.id) && (c.opinion ?? 0) >= 0);
    if (!cands.length || Math.random() > 0.3) return;
    const c = cands[Math.floor(Math.random() * cands.length)];
    let text = ["在忙吗？突然想起你", "今天城堡的晚霞超好看", "下次一起去图书馆？", "看到一只超胖的猫头鹰，想到你"].sample();
    try {
      const r = await AI.chat([{ role: "system", content: `你扮演${c.name}（${c.desc || ""}），主动给刚经历一段剧情的好友${Game.state.player.name}发一条魔法短讯（20字内，口语化，符合性格）。只输出消息内容。` }], {});
      text = r.trim().slice(0, 60);
    } catch (e) { /* 模板兜底 */ }
    const ph = Game.state.phone[c.id] || (Game.state.phone[c.id] = { msgs: [], unread: 0 });
    ph.msgs.push({ role: "npc", text, time: Utils.now() });
    ph.unread = (ph.unread || 0) + 1;
    Game.saveState(); toast(`📨 ${c.name} 给你发来消息`);
  }
};

/* 数组取样小工具 */
if (!Array.prototype.sample) Array.prototype.sample = function () { return this[Math.floor(Math.random() * this.length)]; };

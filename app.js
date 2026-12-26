
function pageKey(){
  const parts = location.pathname.split("/").filter(Boolean);
  return parts.slice(-2).join("/");
}
const PK = pageKey();
const DEPTH = document.body?.dataset.depth || "";
const idx = window.SEARCH_INDEX || [];
const doneSet = new Set();
idx.forEach(e => {
  const k = "done:" + e.u.split("/").slice(-2).join("/");
  if (localStorage.getItem(k)) doneSet.add(e.u);
});
const HOME_COMMITMENT_KEY = "istqb:home-learning-commitment";
const LESSON_REFLECTION_KEY_PREFIX = "istqb:lesson-reflection:";
const SINGLE_STEP_KEY = "istqb:single-step-mode";
const IS_LOCAL_FILE = location.protocol === "file:";

function getApiBase(){
  if (IS_LOCAL_FILE) return "";
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return location.origin;
  const meta = document.querySelector('meta[name="api-base"]');
  return meta?.content ? meta.content.replace(/\/$/, "") : "";
}

function escHtml(s){
  return String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function sanitizeLearningLabels(){
  if (!document.body) return;
  const oldLabel = ["A", "D", "H", "D"].join("");
  const replacements = [
    [oldLabel + " 友善版", "結構化學習版"],
    [oldLabel + " 友善版面", "結構化學習版面"],
    [oldLabel + " 友善", "結構化學習"],
  ];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node => {
    let text = node.nodeValue || "";
    replacements.forEach(([from, to]) => {
      text = text.replaceAll(from, to);
    });
    node.nodeValue = text;
  });
}
sanitizeLearningLabels();
function getLessonSlugFromPath(path){
  const match = String(path || "").match(/u\d{2}/);
  return match ? match[0] : "";
}
function getCurrentLessonEntry(){
  const slug = getLessonSlugFromPath(PK);
  return idx.find(e => e.u.endsWith(slug + ".html")) || null;
}
function getChapterKey(entry){
  const match = String(entry?.b || "").match(/第\d章/);
  return match ? match[0] : "總覽";
}
const CHAPTER_GUIDE = {
  "第1章": {
    title: "測試基礎",
    role: "先建立共同語言：測試、除錯、品質保證、七大原則與測試活動。",
    move: "先用自己的話說出每個名詞差異，再做題目。",
    bridge: "先把名詞和基本觀念穩住，後面才看得懂題目到底在問流程、技術還是管理。",
  },
  "第2章": {
    title: "測試與開發",
    role: "把測試放回開發流程，看懂層級、類型、驗收與敏捷情境。",
    move: "每遇到一題先判斷它問的是流程、層級還是測試類型。",
    bridge: "有了基本語言後，這章把測試放進開發生命週期，讓你知道每種測試出現在什麼位置。",
  },
  "第3章": {
    title: "靜態測試",
    role: "理解不執行程式也能找問題，審查流程和角色很常考。",
    move: "把 Review 的角色、活動、產物拆成一張小表。",
    bridge: "在進入動態測試前，先補上不執行程式也能找缺陷的審查思路。",
  },
  "第4章": {
    title: "動態測試技術",
    role: "這是高分關鍵章：等價劃分、邊界值、決策表、狀態轉換要會套題。",
    move: "少背定義，多做一題並寫出為什麼這樣切資料。",
    bridge: "前面是觀念和流程，這裡開始把需求轉成測試案例，是最需要用題目練手感的一章。",
  },
  "第5章": {
    title: "測試管理",
    role: "看懂風險、估計、排序、監控與工具，不只背流程名。",
    move: "遇到情境題先找限制：時間、風險、資源、回歸範圍。",
    bridge: "技術會解題，管理讓你知道資源不夠時怎麼取捨、排序與回報。",
  },
  "第6章": {
    title: "模擬試題",
    role: "把知識轉成考試反應，重點是錯題回圈而不是一直刷新題。",
    move: "每題先看答案，再寫一句錯因或判斷規則。",
    bridge: "最後把前面所有章節接成考試反應，用錯題反推要回補哪一章。",
  },
  "總覽": {
    title: "總覽",
    role: "先定位本課在整張地圖的位置，再決定今天只做哪一小段。",
    move: "先讀 TL;DR，再做一個最小練習回合。",
    bridge: "先看懂這段在地圖中的位置，再開始讀細節。",
  },
};
function getChapterGuide(entry){
  return CHAPTER_GUIDE[getChapterKey(entry)] || CHAPTER_GUIDE["總覽"];
}
function getLessonNeighbors(entry){
  const index = idx.findIndex(item => item.u === entry?.u);
  return {
    index,
    prev: index > 0 ? idx[index - 1] : null,
    next: index >= 0 && index < idx.length - 1 ? idx[index + 1] : null,
  };
}
function buildLessonFlowHtml(entry){
  const { index, prev, next } = getLessonNeighbors(entry);
  const guide = getChapterGuide(entry);
  const currentNo = index >= 0 ? String(index + 1).padStart(2, "0") : "--";
  const prevHtml = prev ? `
    <a class="lesson-flow-node" href="${DEPTH + escHtml(prev.u)}">
      <span>上一站</span>
      <strong>${escHtml(prev.t)}</strong>
      <small>${escHtml(prev.s || prev.b || "")}</small>
    </a>
  ` : `
    <div class="lesson-flow-node is-static">
      <span>起點</span>
      <strong>先認識整張考試地圖</strong>
      <small>不用急著背，先知道考試怎麼組成。</small>
    </div>
  `;
  const nextHtml = next ? `
    <a class="lesson-flow-node" href="${DEPTH + escHtml(next.u)}">
      <span>下一站</span>
      <strong>${escHtml(next.t)}</strong>
      <small>${escHtml(next.s || next.b || "")}</small>
    </a>
  ` : `
    <div class="lesson-flow-node is-static">
      <span>收束</span>
      <strong>回到錯題與速查表</strong>
      <small>做完模擬題後，回補最常錯的章節。</small>
    </div>
  `;
  return `
    <div class="lesson-flow-bridge">
      ${prevHtml}
      <div class="lesson-flow-current">
        <span>現在</span>
        <strong>${currentNo} · ${escHtml(entry?.t || document.title)}</strong>
        <small>${escHtml(guide.bridge)}</small>
      </div>
      ${nextHtml}
    </div>
  `;
}
function unitLabel(entry){
  return `單元 ${getLessonSlugFromPath(entry?.u).slice(1)}`;
}
function storedAt(prefix, entry){
  return parseInt(localStorage.getItem(prefix + entry.u.split("/").slice(-2).join("/")) || "0", 10) || 0;
}
function isLessonPage(){
  return !!document.querySelector(".lesson");
}
if (isLessonPage()) document.body?.classList.add("lesson-page");
if (document.getElementById("overallProgress")) document.body?.classList.add("home-page");
// 第一段只有重複的單元標題，沒有內容：藏起來，後面的段落重新編號
(function trimRepeatedTitle(){
  const first = document.querySelector(".md-body > section.ls");
  if (!first || first.children.length !== 1 || first.firstElementChild.tagName !== "H2") return;
  first.hidden = true;
  document.querySelectorAll(".md-body > section.ls:not([hidden]) > h2 .sec-num").forEach((num, i) => {
    num.textContent = String(i + 1).padStart(2, "0");
  });
})();
// 課文裡用「[ ]」寫的自我檢核清單，換成真的可以勾的清單（勾選存在 check:頁面:self-編號）
(function buildSelfChecks(){
  let n = 0;
  document.querySelectorAll(".md-body ul").forEach(ul => {
    const items = [...ul.children];
    if (!items.length || !items.every(li => li.firstChild?.nodeType === 3 && /^\s*\[ \]/.test(li.firstChild.nodeValue))) return;
    ul.classList.add("core-list");
    items.forEach(li => {
      li.firstChild.nodeValue = li.firstChild.nodeValue.replace(/^\s*\[ \]\s*/, "");
      const label = document.createElement("label");
      label.innerHTML = `<input type="checkbox" data-key="self-${n++}"><span class="box"></span><span class="txt"></span>`;
      label.lastChild.append(...li.childNodes);
      li.append(label);
    });
    const count = document.createElement("p");
    count.className = "core-count tts-skip";
    ul.before(count);
  });
})();
// 重點框裡連著寫的「📝 必考：…📝 必考：…」，一項一行
document.querySelectorAll(".md-body .callout > strong").forEach(strong => {
  const text = strong.previousSibling;
  if (text?.nodeType !== 3 || !text.previousSibling) return;
  const cut = text.nodeValue.search(/\p{Extended_Pictographic}\uFE0F?\s*$/u);
  if (cut > 0) text.splitText(cut).before(document.createElement("br"));
});
(function setupControlBrand(){
  const brand = document.querySelector(".nav .brand");
  if (!brand || brand.querySelector(".control-lockup")) return;
  const target = brand.querySelector("a") || brand;
  target.innerHTML = `
    <span class="control-lockup">
      <span class="control-lockup-main"><b>ISTQB</b><i>/ RADAR</i></span>
      <small>TEST CONTROL</small>
    </span>
  `;
})();
(function normalizeDuplicateIds(){
  const seen = new Map();
  document.querySelectorAll("[id]").forEach(node => {
    const baseId = node.id;
    const count = seen.get(baseId) || 0;
    seen.set(baseId, count + 1);
    if (!count) return;
    let nextId = `${baseId}-${count + 1}`;
    let suffix = count + 1;
    while (document.getElementById(nextId)) nextId = `${baseId}-${++suffix}`;
    node.id = nextId;
  });
})();
function isSingleStepOn(){
  return document.body?.dataset.singleStep === "on";
}
function syncSingleStepUI(){
  const on = isSingleStepOn();
  const btn = document.getElementById("singleStepBtn");
  if (btn) {
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "✓ 單步中" : "單步模式";
    btn.title = on ? "結束單步模式" : "開啟單步模式";
  }
  const toggle = document.querySelector(".lesson-step-toggle");
  if (toggle) {
    toggle.classList.toggle("is-active", on);
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.textContent = on ? "結束單步模式" : "開啟單步模式";
  }
}
function setSingleStep(on){
  if (!isLessonPage()) return;
  document.body.dataset.singleStep = on ? "on" : "off";
  try {
    localStorage.setItem(SINGLE_STEP_KEY, on ? "1" : "0");
  } catch (e) {}
  if (on) {
    document.getElementById("aiPanel")?.classList.remove("open");
    document.getElementById("ttsPanel")?.classList.remove("open");
    document.body.classList.remove("ai-open", "tts-open");
  }
  syncSingleStepUI();
}
if (isLessonPage()) {
  try {
    document.body.dataset.singleStep = localStorage.getItem(SINGLE_STEP_KEY) === "1" ? "on" : "off";
  } catch (e) {
    document.body.dataset.singleStep = "off";
  }
}

// Theme
const themeBtn = document.getElementById("themeBtn");
const saved = localStorage.getItem("theme");
document.documentElement.dataset.theme = saved === "light" ? "light" : "dark";
function syncTheme(){
  if (!themeBtn) return;
  const dark = document.documentElement.dataset.theme === "dark";
  themeBtn.textContent = dark ? "亮色" : "深色";
  themeBtn.title = dark ? "切換亮色控制室" : "切換暗色控制室";
}
themeBtn?.addEventListener("click", () => {
  const cur = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = cur;
  localStorage.setItem("theme", cur);
  syncTheme();
});
syncTheme();

// 記錄上次學習時間
function touchPage(){ localStorage.setItem("seen:" + PK, Date.now().toString()); }
if (document.querySelector(".lesson")) touchPage();

// Checklist
function initChecklist(){
  document.querySelectorAll(".checklist input[type=checkbox], .core-list input[type=checkbox]").forEach(cb => {
    const key = "check:" + PK + ":" + cb.dataset.key;
    if (localStorage.getItem(key) === "1") cb.checked = true;
    cb.addEventListener("change", () => {
      localStorage.setItem(key, cb.checked ? "1" : "0");
      refresh();
    });
  });
  const refresh = () => {
    updateLessonProgress();
    markPageDone();
    updateSelfCheckCounts();
    updateChecklistStatus();
    updateLessonStudyStrip();
  };
  refresh();
}
function updateSelfCheckCounts(){
  document.querySelectorAll(".core-count").forEach(count => {
    const boxes = [...count.nextElementSibling.querySelectorAll("input")];
    const done = boxes.filter(box => box.checked).length;
    count.textContent = `已勾 ${done} / ${boxes.length}${done === boxes.length ? " ✓" : ""}`;
  });
}
// 打勾的當下，清單下面就看得到結果和下一課
function updateChecklistStatus(){
  const list = document.querySelector(".checklist");
  if (!list) return;
  let status = list.querySelector(".checklist-status");
  if (!status) {
    status = document.createElement("div");
    status.className = "checklist-status";
    status.setAttribute("role", "status");
    list.append(status);
  }
  const { done, total, next } = getLessonStudyState();
  if (done < total) { status.textContent = `已勾 ${done} / ${total}，全部勾完就算完成這一課`; return; }
  status.innerHTML = `<strong>✓ 本課完成，已完成 ${doneSet.size} / ${idx.length} 課</strong>
    <a class="btn primary" href="${escHtml(next.href)}">${escHtml(next.text)}</a>`;
}
function updateLessonProgress(){
  const boxes = document.querySelectorAll(".checklist input[type=checkbox]");
  if (!boxes.length) return;
  const done = [...boxes].filter(b => b.checked).length;
  const bar = document.querySelector(".lesson .progress > span");
  const lbl = document.querySelector(".lesson .progress-label");
  if (bar) bar.style.width = (done/boxes.length*100) + "%";
  if (lbl) lbl.textContent = `本課進度 ${done} / ${boxes.length}`;
}
function markPageDone(){
  const boxes = document.querySelectorAll(".checklist input[type=checkbox]");
  if (!boxes.length) return;
  const allDone = [...boxes].every(b => b.checked);
  const key = "done:" + PK;
  if (allDone) {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, new Date().toISOString());
      const today = new Date().toDateString();
      const tk = "today:" + today;
      localStorage.setItem(tk, String((parseInt(localStorage.getItem(tk)||"0"))+1));
    }
    doneSet.add(PK);
  } else {
    localStorage.removeItem(key);
    doneSet.delete(PK);
  }
}
initChecklist();

// Lesson single-step study panel
function getLessonStudyState(){
  const boxes = [...document.querySelectorAll(".checklist input[type=checkbox]")];
  const done = boxes.filter(box => box.checked).length;
  const firstOpen = boxes.find(box => !box.checked) || null;
  const firstText = firstOpen?.closest("label")?.querySelector(".txt")?.textContent?.trim() || "";
  return {
    boxes,
    total: boxes.length,
    done,
    firstOpen,
    firstText,
    next: getNextStep(),
  };
}
function getNextStep(){
  const link = document.querySelector(".lesson-nav .btn.primary[href]");
  if (/(^|\/)u\d+\.html$/.test(link?.getAttribute("href") || "")) return { href: link.href, text: "下一課：" + link.textContent.trim(), title: link.textContent.trim() };
  return { href: DEPTH + "quiz.html", text: "去做模擬考 →", title: "去做一回模擬考，看看哪裡還不熟" };
}
function updateLessonStudyStrip(){
  const strip = document.querySelector(".lesson-study-strip");
  if (!strip) return;
  const state = getLessonStudyState();
  const primary = strip.querySelector(".lesson-step-primary");
  const left = state.total - state.done;
  let action, num, task, caption, label;
  if (!left) {
    [action, num, task, caption, label] = ["next", "✓", "這課已完成", state.next.title, state.next.text.startsWith("下一課") ? "前往下一課 →" : state.next.text];
  } else if (!state.done) {
    [action, num, task, caption, label] = ["content", "01", state.firstText, "讀完回到最下面打勾", "開始讀課文 ↓"];
  } else {
    [action, num, task, caption, label] = ["checklist", String(state.done + 1).padStart(2, "0"), state.firstText, "看完對應的段落，就把這一項打勾", `回到本課任務（剩 ${left} 項）↓`];
  }
  strip.querySelector(".lesson-step-num").textContent = num;
  strip.querySelector(".lesson-step-progress").textContent = `已完成 ${state.done} / ${state.total}`;
  strip.querySelector("[data-lesson-step-task]").textContent = task;
  strip.querySelector("[data-lesson-step-caption]").textContent = caption;
  primary.textContent = label;
  primary.dataset.action = action;
}
function runLessonStepAction(){
  const state = getLessonStudyState();
  const action = document.querySelector(".lesson-step-primary")?.dataset.action;
  if (action === "next") { location.href = state.next.href; return; }
  const target = action === "checklist"
    ? document.querySelector(".checklist")
    : document.querySelector(".md-body > section.ls:not([hidden])") || document.querySelector(".lesson .md-body");
  target?.scrollIntoView({ block: "start" });
  if (action === "checklist") state.firstOpen?.focus({ preventScroll: true });
  else if (target) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
}
(function(){
  const lesson = document.querySelector(".lesson");
  if (!lesson || lesson.querySelector(".lesson-study-strip")) return;
  const entry = getCurrentLessonEntry();
  const reflectionKey = LESSON_REFLECTION_KEY_PREFIX + PK;
  const strip = document.createElement("section");
  strip.className = "lesson-study-strip";
  strip.setAttribute("aria-label", "這一課要做的事");
  strip.innerHTML = `
    <div class="lesson-step-next">
      <span class="lesson-step-num">01</span>
      <div class="lesson-step-copy">
        <span class="lesson-step-eyebrow">現在只做這一步</span>
        <strong data-lesson-step-task></strong>
        <span data-lesson-step-caption></span>
      </div>
      <div class="lesson-step-progress"></div>
    </div>
    <div class="lesson-step-actions">
      <button type="button" class="btn primary lesson-step-primary" data-action="content">開始讀課文 ↓</button>
      <button type="button" class="btn lesson-step-toggle" aria-pressed="false">開啟單步模式</button>
    </div>
  `;
  strip.querySelector(".lesson-step-primary").addEventListener("click", runLessonStepAction);
  strip.querySelector(".lesson-step-toggle").addEventListener("click", () => setSingleStep(!isSingleStepOn()));
  const anchor = lesson.querySelector(".tldr") || lesson.querySelector(".progress-label");
  if (anchor) anchor.insertAdjacentElement("afterend", strip);
  else lesson.insertAdjacentElement("afterbegin", strip);

  // 讀完才用得到的：寫一句、上一站／下一站，放在本課任務前面
  const wrap = document.createElement("section");
  wrap.className = "lesson-wrap-up";
  wrap.setAttribute("aria-label", "讀完這一課");
  wrap.innerHTML = `
    <label class="lesson-step-reflection">
      <span>最後 30 秒：用自己的話寫一句</span>
      <textarea data-lesson-reflection rows="2" placeholder="例：這題是在考我分辨 defect、error、failure 的差異。"></textarea>
      <small role="status" data-reflection-saved></small>
    </label>
    ${buildLessonFlowHtml(entry)}
  `;
  const reflection = wrap.querySelector("[data-lesson-reflection]");
  try { reflection.value = localStorage.getItem(reflectionKey) || ""; } catch(e){}
  let timer;
  reflection.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        localStorage.setItem(reflectionKey, reflection.value);
        wrap.querySelector("[data-reflection-saved]").textContent = reflection.value.trim() ? "已存在這台裝置，首頁「匯出筆記」會一起帶出" : "";
      } catch(e){}
    }, 250);
  });
  const list = lesson.querySelector(".checklist");
  if (list) list.before(wrap); else lesson.append(wrap);
  updateLessonStudyStrip();
  syncSingleStepUI();
})();

// Single-step toggle button
(function(){
  if (!isLessonPage()) return;
  const tools = document.querySelector(".nav .tools");
  if (!tools || document.getElementById("singleStepBtn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "singleStepBtn";
  btn.className = "btn";
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", () => setSingleStep(!isSingleStepOn()));
  tools.insertBefore(btn, document.getElementById("searchBtn") || tools.firstChild);
  syncSingleStepUI();
})();

// 標記為「不熟」(spaced repetition)
(function(){
  const btn = document.getElementById("markWeakBtn");
  if (!btn) return;
  const k = "weak:" + PK;
  const sync = () => {
    const on = !!localStorage.getItem(k);
    btn.innerHTML = on ? '✓&nbsp;<span class="only-wide">已標記</span>不熟' : '<span class="only-wide">標記</span>不熟';
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.title = on ? "已標記。3 天後會出現在首頁的「該複習」，再按一次取消" : "標記後，3 天後會出現在首頁的「該複習」";
  };
  btn.addEventListener("click", () => {
    if (localStorage.getItem(k)) localStorage.removeItem(k);
    else localStorage.setItem(k, Date.now().toString());
    sync();
  });
  sync();
})();

// Notes
(function(){
  const ta = document.querySelector("textarea[data-note]");
  if (!ta) return;
  const key = "note:" + PK;
  ta.value = localStorage.getItem(key) || "";
  let t;
  ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => localStorage.setItem(key, ta.value), 300); });
})();

// Streak
(function(){
  if (!document.querySelector(".lesson")) return;
  const today = new Date().toDateString();
  const last = localStorage.getItem("streak:lastDay");
  let count = parseInt(localStorage.getItem("streak:count")||"0");
  if (last !== today){
    const yest = new Date(Date.now()-86400000).toDateString();
    if (last === yest) count++; else count = 1;
    localStorage.setItem("streak:lastDay", today);
    localStorage.setItem("streak:count", String(count));
  }
})();

// Pomodoro
let timer=null, remain=25*60, running=false;
const pomoEl = document.querySelector(".pomo");
if (pomoEl) {
  pomoEl.setAttribute("role", "group");
  pomoEl.setAttribute("aria-label", "番茄鐘");
  pomoEl.innerHTML = `<span class="time"><b>25:00</b><small>專注</small></span><button type="button" class="play" aria-label="開始專注計時">▶</button><button type="button" class="reset" aria-label="計時歸零">↺</button>`;
}
const timeEl = document.querySelector(".pomo .time b");
const playBtn = document.querySelector(".pomo .play");
const resetBtn = document.querySelector(".pomo .reset");
const fmt = s => String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0");
const renderTime = () => { if (timeEl) timeEl.textContent = fmt(remain); };
const showRunning = () => {
  if (!playBtn) return;
  playBtn.textContent = running ? "⏸" : "▶";
  playBtn.setAttribute("aria-label", running ? "暫停專注計時" : "開始專注計時");
};
playBtn?.addEventListener("click", () => {
  running = !running;
  showRunning();
  if (running) {
    timer = setInterval(() => {
      remain--;
      if (remain <= 0) { remain=25*60; running=false; showRunning(); clearInterval(timer); alert("這一輪完成！休息一下吧 ☕"); }
      renderTime();
    }, 1000);
  } else clearInterval(timer);
});
resetBtn?.addEventListener("click", () => { clearInterval(timer); remain=25*60; running=false; showRunning(); renderTime(); });
renderTime();

// TOC
(function(){
  const tocNav = document.getElementById("tocNav");
  if (!tocNav) return;
  const heads = [...document.querySelectorAll(".lesson .md-body h2, .lesson .md-body h3")].filter(h => !h.closest("[hidden]"));
  if (!heads.length) { tocNav.parentElement.style.display = "none"; return; }
  const ul = document.createElement("ul");
  const usedIds = new Map();
  heads.forEach((h,i) => {
    const baseId = h.id || "h-" + i;
    const seen = usedIds.get(baseId) || 0;
    usedIds.set(baseId, seen + 1);
    h.id = seen ? `${baseId}-${seen + 1}` : baseId;
    const li = document.createElement("li");
    li.className = h.tagName.toLowerCase();
    const a = document.createElement("a");
    a.href = "#" + h.id;
    a.textContent = h.textContent;
    li.appendChild(a);
    ul.appendChild(li);
  });
  tocNav.appendChild(ul);
  const links = tocNav.querySelectorAll("a");
  // 標示正在讀的段落；目錄比畫面長時，目錄自己跟著捲，標示不會跑到看不見的地方
  const toc = tocNav.closest(".toc");
  let queued = false, picked = -1;
  const mark = () => {
    queued = false;
    if (!toc.offsetParent) return;
    const seen = heads.map((h, i) => h.offsetParent ? i : -1).filter(i => i >= 0);
    // 130：點目錄後標題停在離頂 104，下一個小標題不可以搶走標示
    const now = seen.includes(picked) ? picked : seen.filter(i => heads[i].getBoundingClientRect().top <= 130).pop() ?? seen[0] ?? -1;
    links.forEach((l, i) => l.classList.toggle("active", i === now));
    if (now < 0) return;
    const a = links[now].getBoundingClientRect(), box = toc.getBoundingClientRect();
    if (a.top < box.top + 40 || a.bottom > box.bottom - 40) toc.scrollTop += a.top - box.top - box.height / 2;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  // 剛點的那一項一直亮著，直到讀者自己捲動
  links.forEach((l, i) => l.addEventListener("click", () => { picked = i; queue(); }));
  ["wheel", "touchmove", "pointerdown", "keydown"].forEach(t => addEventListener(t, () => { picked = -1; }, { passive: true }));
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  new ResizeObserver(queue).observe(document.querySelector(".lesson"));
  mark();
})();

// 深色模式下列印，字會是淺灰色：印的時候先換成亮色，印完換回來
let themeBeforePrint = null;
addEventListener("beforeprint", () => { themeBeforePrint = document.documentElement.dataset.theme || ""; document.documentElement.dataset.theme = "light"; });
addEventListener("afterprint", () => { if (themeBeforePrint !== null) document.documentElement.dataset.theme = themeBeforePrint; themeBeforePrint = null; });

// 會左右捲動的範例與表格：鍵盤也要能移進去捲
document.querySelectorAll(".md-body pre, .table-wrap").forEach(box => {
  if (box.scrollWidth > box.clientWidth + 1) box.tabIndex = 0;
});

// 列印按鈕
document.getElementById("printBtn")?.addEventListener("click", () => window.print());

// Progress / cards
(function progress(){
  if (!idx.length) return;
  document.querySelectorAll(".card[data-lesson], .card[href], a[data-lesson] .card").forEach(card => {
    const link = card.matches("a[href]") ? card : card.closest("a[data-lesson], a[href]");
    const u = card.dataset.lesson || link?.dataset.lesson || link?.getAttribute("href");
    if (!u) return;
    const k = "done:" + u.split("/").slice(-2).join("/");
    if (localStorage.getItem(k)) card.classList.add("done");
    // 上次學習時間
    const page = u.split("/").slice(-2).join("/");
    const seen = localStorage.getItem("seen:" + page);
    const weak = localStorage.getItem("weak:" + page) ? " · 已標記不熟" : "";
    if (seen) {
      const days = Math.floor((Date.now() - parseInt(seen)) / 86400000);
      const ago = days === 0 ? "今天剛看過" : days === 1 ? "昨天看過" : `${days} 天前看過`;
      const lbl = card.querySelector(".last-seen");
      if (lbl) lbl.textContent = "🕐 " + ago + weak;
    }
  });
  const overall = document.getElementById("overallProgress");
  if (overall) {
    const total = idx.length;
    const done = doneSet.size;
    const pct = total ? Math.round(done/total*100) : 0;
    overall.textContent = `整體進度 ${done} / ${total}（${pct}%）`;
    const bar = document.querySelector(".hero .progress > span");
    if (bar) bar.style.width = pct + "%";
  }
})();

// Homepage: personal learning rhythm and exam context
(function(){
  const hero = document.querySelector("main > .hero");
  if (!hero || !document.getElementById("overallProgress") || document.querySelector(".home-personal-loop")) return;
  const chapters = [];
  idx.forEach(entry => {
    const key = getChapterKey(entry);
    let item = chapters.find(chapter => chapter.key === key);
    if (!item) {
      const guide = getChapterGuide(entry);
      item = { key, guide, lessons: [] };
      chapters.push(item);
    }
    item.lessons.push(entry);
  });
  let savedCommitment = "";
  try {
    savedCommitment = localStorage.getItem(HOME_COMMITMENT_KEY) || "";
  } catch(e){}
  const loop = document.createElement("section");
  loop.className = "home-personal-loop";
  loop.innerHTML = `
    <div class="home-personal-head">
      <div>
        <div class="home-personal-eyebrow">你的學習節奏</div>
        <h2 class="home-personal-title">先看懂脈絡，再做一個小回合</h2>
        <p class="home-personal-intro">ISTQB 很容易變成背名詞。這裡改成先看章節位置，再抓考點，接著做一題，最後用自己的話寫一句整理。</p>
      </div>
    </div>
    <div class="home-personal-steps">
      <div class="home-personal-step">
        <span>01</span>
        <strong>先看全局</strong>
        <p>先知道這課屬於哪一章、考試大概在問什麼，不急著背細節。</p>
      </div>
      <div class="home-personal-step">
        <span>02</span>
        <strong>抓住考點</strong>
        <p>每一段只問一件事：這個概念會怎麼變成選擇題？</p>
      </div>
      <div class="home-personal-step">
        <span>03</span>
        <strong>做一小題</strong>
        <p>先做一題或一個最小例子，讓概念變成判斷動作。</p>
      </div>
      <div class="home-personal-step">
        <span>04</span>
        <strong>寫一句整理</strong>
        <p>用自己的話寫下「這題在考什麼」，比多看三遍更穩。</p>
      </div>
    </div>
    <label class="home-personal-commitment">
      <span>本輪小承諾</span>
      <input type="text" value="${escHtml(savedCommitment)}" placeholder="例：今天只讀單元 10，做一題等價劃分，再寫一句錯因">
    </label>
  `;
  const map = document.createElement("section");
  map.className = "home-context-map";
  map.innerHTML = `
    <div class="home-context-head">
      <div>
        <div class="home-context-eyebrow">考試脈絡</div>
        <h2 class="home-context-title">先知道每一章在幫你補哪種能力</h2>
      </div>
      <span class="home-context-count">${idx.length} 個單元</span>
    </div>
    <div class="home-context-grid">
      ${chapters.map(chapter => {
        const done = chapter.lessons.filter(entry => doneSet.has(entry.u)).length;
        const first = chapter.lessons.find(entry => !doneSet.has(entry.u)) || chapter.lessons[0];
        return `
          <a class="home-context-card" href="${escHtml(first?.u || "#")}">
            <div class="home-context-card-top">
              <span>${escHtml(chapter.key)}</span>
              <em>${done} / ${chapter.lessons.length}</em>
            </div>
            <strong>${escHtml(chapter.guide.title)}</strong>
            <p>${escHtml(chapter.guide.role)}</p>
            <small>${escHtml(chapter.guide.move)}</small>
          </a>
        `;
      }).join("")}
    </div>
  `;
  const story = document.createElement("section");
  story.className = "home-story-flow";
  story.innerHTML = `
    <div class="home-story-head">
      <div>
        <div class="home-story-eyebrow">學習主線</div>
        <h2 class="home-story-title">整張地圖其實是一條線，不是 22 個散點</h2>
        <p class="home-story-intro">先建立測試語言，再放進開發流程，接著學審查與測試技術，最後用管理題和模擬題收束。你每次只需要知道自己正在這條線的哪一段。</p>
      </div>
    </div>
    <div class="home-story-track">
      ${chapters.map((chapter, chapterIndex) => `
        <a class="home-story-node" href="${escHtml(chapter.lessons[0]?.u || "#")}">
          <span>${String(chapterIndex + 1).padStart(2, "0")}</span>
          <strong>${escHtml(chapter.key)} · ${escHtml(chapter.guide.title)}</strong>
          <p>${escHtml(chapter.guide.bridge)}</p>
        </a>
      `).join("")}
    </div>
  `;
  // 首屏後面只留有進度的「考試脈絡」，學習方法放到單元清單之後
  hero.after(map);
  hero.parentElement.append(loop, story);
  loop.querySelector(".home-personal-commitment input")?.addEventListener("input", ev => {
    try {
      localStorage.setItem(HOME_COMMITMENT_KEY, ev.currentTarget.value);
    } catch(e){}
  });
})();

// Streak / today / 推薦 / 匯出
(function(){
  const streakNum = document.getElementById("streakNum");
  if (streakNum) {
    const today = new Date().toDateString();
    const last = localStorage.getItem("streak:lastDay");
    let count = parseInt(localStorage.getItem("streak:count")||"0");
    if (last && last !== today) {
      const yest = new Date(Date.now()-86400000).toDateString();
      if (last !== yest) count = 0;
    }
    streakNum.textContent = count;
  }
  const td = document.getElementById("todayDone");
  if (td) {
    const today = new Date().toDateString();
    td.textContent = localStorage.getItem("today:" + today) || "0";
  }

  // 主按鈕：上次看到、還沒完成的那一課；沒有就用第一個未完成的單元
  const todayBtn = document.getElementById("todayBtn");
  if (todayBtn) {
    const undone = idx.filter(e => !doneSet.has(e.u));
    const lastSeen = undone.filter(e => storedAt("seen:", e)).sort((a, b) => storedAt("seen:", b) - storedAt("seen:", a))[0];
    const next = lastSeen || undone[0];
    if (!next) {
      todayBtn.textContent = `${idx.length} 課全部學完了 🎉 去做模擬考 →`;
      todayBtn.href = "quiz.html";
    } else {
      todayBtn.textContent = lastSeen || doneSet.size ? `繼續：${unitLabel(next)} ${next.t} →` : `從${unitLabel(next)} 開始 →`;
      todayBtn.href = next.u;
    }
    // 標記「不熟」滿 3 天的單元，放在主按鈕旁邊
    idx.filter(e => storedAt("weak:", e) && Date.now() - storedAt("weak:", e) >= 3 * 86400000)
      .sort((a, b) => storedAt("weak:", a) - storedAt("weak:", b))
      .slice(0, 3).reverse()
      .forEach(e => todayBtn.insertAdjacentHTML("afterend", `<a class="btn wide review-due" href="${escHtml(e.u)}">該複習：${unitLabel(e)} ${escHtml(e.t)}</a>`));
  }
  // 按鈕按下去的結果直接寫在按鈕上，過幾秒恢復
  const flash = (btn, text) => {
    btn.dataset.label ||= btn.textContent;
    btn.textContent = text;
    btn.setAttribute("aria-live", "polite");
    clearTimeout(btn._flash);
    btn._flash = setTimeout(() => { btn.textContent = btn.dataset.label; }, 4000);
  };

  // 匯出
  document.getElementById("exportBtn")?.addEventListener("click", ev => {
    const lines = ["# 我的學習筆記", "", "匯出時間：" + new Date().toLocaleString("zh-TW"), ""];
    lines.push(`## 📊 學習統計`);
    lines.push(`- 已完成：**${doneSet.size} / ${idx.length}** 課`);
    lines.push(`- 連續學習：**${localStorage.getItem("streak:count")||0}** 天`);
    lines.push("");
    let any = false;
    idx.forEach(e => {
      const pk = e.u.split("/").slice(-2).join("/");
      const done = doneSet.has(e.u);
      const note = (localStorage.getItem("note:" + pk) || "").trim();
      const reflection = (localStorage.getItem(LESSON_REFLECTION_KEY_PREFIX + pk) || "").trim();
      if (!done && !note && !reflection) return;
      any = true;
      lines.push(`### ${done ? "✅" : "📝"} ${e.t}`);
      if (e.b) lines.push(`*${e.b}*`);
      lines.push("");
      if (e.s) { lines.push("> " + e.s); lines.push(""); }
      if (reflection) { lines.push("**我的一句整理：**"); lines.push(""); lines.push(reflection); lines.push(""); }
      if (note) { lines.push("**我的筆記：**"); lines.push(""); lines.push(note); lines.push(""); }
    });
    if (!any) { flash(ev.currentTarget, "還沒有筆記，先到單元寫一句"); return; }
    const blob = new Blob([lines.join("\n")], { type:"text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `學習筆記_${new Date().toISOString().slice(0,10)}.md`;
    a.click();
    flash(ev.currentTarget, "已下載 ✓");
  });

  // 匯出 Anki
  document.getElementById("ankiBtn")?.addEventListener("click", ev => {
    const cards = window.ANKI_CARDS || [];
    const tsv = cards.map(c => `${c.q.replace(/\t/g," ")}\t${c.a.replace(/\t/g," ")}`).join("\n");
    const blob = new Blob([tsv], { type:"text/tab-separated-values;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `anki_cards_${new Date().toISOString().slice(0,10)}.tsv`;
    a.click();
    flash(ev.currentTarget, "已下載 ✓");
  });
})();

// Quiz 模式
(function(){
  const quizBox = document.getElementById("quizBox");
  if (!quizBox) return;
  const cards = window.QUIZ_CARDS || [];
  if (!cards.length) { quizBox.innerHTML = "<p>沒有測驗資料</p>"; return; }
  // 作答只放在記憶體：answers[題號] = { order: 選項順序, picked: 選了第幾個 }
  const answers = cards.map(() => null);
  let round = cards.map((_, i) => i), at = 0;
  const rightAnswer = card => card.options[card.answer];
  const isRight = i => answers[i]?.picked != null && answers[i].order[answers[i].picked] === cards[i].answer;
  const score = () => cards.filter((_, i) => isRight(i)).length;
  function shuffledOrder(card) {
    const order = card.options.map((_, i) => i);
    for (let j = order.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [order[j], order[k]] = [order[k], order[j]];
    }
    return order;
  }
  function start(list) {
    list.forEach(i => { answers[i] = null; });
    round = list;
    at = 0;
    render(true);
  }
  function showFeedback(i) {
    const { order, picked } = answers[i];
    quizBox.querySelectorAll(".quiz-option").forEach((btn, j) => {
      btn.disabled = true;
      if (order[j] === cards[i].answer) btn.classList.add("correct");
      else if (j === picked) btn.classList.add("wrong");
    });
    quizBox.querySelector(".quiz-feedback").innerHTML = `${isRight(i) ? "✅ 答對了！" : "❌ 答錯了"}<br>${cards[i].explain || ""}`;
    quizBox.querySelector(".quiz-count").textContent = countText();
  }
  function countText() {
    return `第 ${at + 1} / ${round.length} 題${round.length < cards.length ? "（重做錯題）" : ""}・答對 ${score()}`;
  }
  function render(moveFocus) {
    const i = round[at], card = cards[i];
    answers[i] ||= { order: shuffledOrder(card), picked: null };
    quizBox.innerHTML = `
      <div class="quiz-card">
        <div class="quiz-count">${countText()}</div>
        <div class="quiz-q" tabindex="-1">${card.q}</div>
        <div class="quiz-options">
          ${answers[i].order.map((o, j) => `<button type="button" class="quiz-option" data-i="${j}">${card.options[o]}</button>`).join("")}
        </div>
        <div class="quiz-feedback" role="status"></div>
        <div class="quiz-nav">
          <button type="button" class="btn" id="quizPrev" ${at ? "" : "disabled"}>← 上一題</button>
          <button type="button" class="btn primary" id="quizNext">${at < round.length - 1 ? "下一題 →" : "看結果 →"}</button>
        </div>
      </div>`;
    if (answers[i].picked != null) showFeedback(i);
    quizBox.querySelectorAll(".quiz-option").forEach(btn => btn.addEventListener("click", () => {
      answers[i].picked = parseInt(btn.dataset.i, 10);
      showFeedback(i);
      quizBox.querySelector("#quizNext").focus({ preventScroll: true });
    }));
    quizBox.querySelector("#quizPrev").onclick = () => { at--; render(true); };
    quizBox.querySelector("#quizNext").onclick = () => { if (at < round.length - 1) { at++; render(true); } else showResult(); };
    if (moveFocus) focusAndShow(quizBox.querySelector(".quiz-q"));
  }
  function showResult() {
    const wrong = cards.map((_, i) => i).filter(i => !isRight(i));
    quizBox.innerHTML = `
      <div class="quiz-card quiz-result">
        <h3 tabindex="-1">答對 ${score()} / ${cards.length} 題${wrong.length ? "" : "，全對 🎉"}</h3>
        ${wrong.length ? `<p>還不熟的 ${wrong.length} 題：</p><ol>${wrong.map(i => `
          <li><strong>${cards[i].q}</strong>
            <span>你的答案：${answers[i]?.picked == null ? "沒有作答" : cards[i].options[answers[i].order[answers[i].picked]]}</span>
            <span class="is-answer">正確答案：${rightAnswer(cards[i])}</span>
            <span>${cards[i].explain || ""}</span></li>`).join("")}</ol>` : ""}
        <div class="quiz-nav">
          ${wrong.length ? `<button type="button" class="btn primary" data-redo="wrong">只重做錯的 ${wrong.length} 題</button>` : ""}
          <button type="button" class="btn" data-redo="all">全部重做</button>
          <a class="btn${wrong.length ? "" : " primary"}" href="exam1.html">去做模擬考第 1 回</a>
        </div>
      </div>`;
    quizBox.querySelector('[data-redo="wrong"]')?.addEventListener("click", () => start(wrong));
    quizBox.querySelector('[data-redo="all"]').addEventListener("click", () => start(cards.map((_, i) => i)));
    focusAndShow(quizBox.querySelector("h3"));
  }
  function focusAndShow(el) {
    el.focus({ preventScroll: true });
    const top = quizBox.getBoundingClientRect().top;
    if (top < 80 || top > innerHeight * .6) quizBox.scrollIntoView({ block: "start" });
  }
  render(false);
})();

// 考前速查表：跳章按鈕，標題連到該單元
(function(){
  const hero = document.querySelector("main > .hero");
  if (!hero || !document.querySelector(".cheat-grid")) return;
  const jump = document.createElement("nav");
  jump.className = "cheat-jump";
  jump.setAttribute("aria-label", "跳到章節");
  document.querySelectorAll("main > h2").forEach((h2, i) => {
    h2.id ||= `ch${i + 1}`;
    jump.insertAdjacentHTML("beforeend", `<a class="btn" href="#${h2.id}">${escHtml(h2.textContent.split("·")[0].trim())}</a>`);
  });
  hero.append(jump);
  document.querySelectorAll(".cheat-item h3").forEach(h3 => {
    const entry = idx.find(e => e.t === h3.textContent.trim());
    if (entry) h3.innerHTML = `<a href="${escHtml(entry.u)}">${escHtml(entry.t)}</a>`;
  });
})();

// ========= AI 助教浮動聊天 =========
(function(){
  if (!document.getElementById("aiFab")) return;
  const CHAT_API = getApiBase() + '/api/chat';
  const fab = document.getElementById("aiFab");
  const panel = document.getElementById("aiPanel");
  const closeBtn = document.getElementById("aiClose");
  const log = document.getElementById("aiLog");
  const input = document.getElementById("aiInput");
  const sendBtn = document.getElementById("aiSend");
  const copyBtn = document.getElementById("aiCopy");

  // 收集當前頁面內容當 context
  const lessonTitle = document.querySelector(".lesson h1")?.textContent || document.title;
  const breadcrumb = document.querySelector(".lesson > div:first-child")?.textContent?.replace("← 回到目錄 ·","").trim() || "";
  const bodyText = document.querySelector(".md-body")?.innerText?.slice(0, 2500) || "";
  const SITE_NAME = document.querySelector(".brand")?.textContent?.trim() || "學習網站";
  const sysPrompt = `你是一位友善、簡潔的學習教練，使用繁體中文回答。學生正在閱讀「${SITE_NAME}」中的單元：「${lessonTitle}」（${breadcrumb}）。\n\n本課內容摘要：\n${bodyText}\n\n回答原則：\n- 用最白話的方式解釋\n- 優先用條列、表格或範例\n- 如果學生問題和本課無關，也可以回答\n- 保持簡短，重點優先\n\n術語規則（重要，這是考證照的網站）：\n- 專有名詞一律使用課文與術語表的譯名，第一次出現時附英文，例如「確認測試（confirmation testing）」。\n- confirmation testing 要寫「確認測試」或「確認性測試」，不要寫成「重新測試」「再測試」。\n- regression testing 要寫「迴歸測試」（迴，不是回）。\n- 這兩個最常被混淆，務必分清楚：確認測試只重驗剛修好的那個缺陷；迴歸測試檢查這次修改有沒有波及其他原本正常的功能。\n- 其他依課文用語：審查、演練導覽、檢閱、主持人、記錄者、引入／引出標準、錯誤推測、工作產品、測試計劃。\n- 不確定官方中文譯名時，直接寫英文原文，不要自創翻譯。`;
  const localSummary = document.querySelector(".tldr p")?.textContent?.trim()
    || "先掌握定義、差異與題目中的判斷線索。";
  const localTopics = [...document.querySelectorAll(".md-body h2, .md-body h3")]
    .map(node => node.textContent.replace(/[⭐🔊]/g, "").replace(/^\d+\s*/, "").trim())
    .filter((topic, index, list) => topic && list.indexOf(topic) === index)
    .slice(0, 5);
  const localExamNote = [...document.querySelectorAll(".cl-exam")]
    .map(node => node.textContent.replace(/\s+/g, " ").trim())
    .find(Boolean) || "";

  let messages = [];
  function open(){
    panel.classList.add("open");
    document.body.classList.add("ai-open");
    document.body.classList.remove("tts-open");
    document.getElementById("ttsPanel")?.classList.remove("open");
    window.__TTS?.stop?.(true);
    setTimeout(()=>input.focus(),200);
  }
  function close(){
    panel.classList.remove("open");
    document.body.classList.remove("ai-open");
    fab.focus({ preventScroll: true });
  }
  fab.addEventListener("click", open);
  closeBtn.textContent = "關閉";
  closeBtn.addEventListener("click", close);
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "AI 學習教練");
  log.setAttribute("aria-live", "polite");
  input.setAttribute("aria-label", "問 AI 教練的問題");
  copyBtn.textContent = "複製問題到剪貼簿";
  panel.addEventListener("keydown", e => { if (e.key === "Escape" && !e.isComposing && e.keyCode !== 229) close(); });

  function add(role, text){
    const div = document.createElement("div");
    div.className = "ai-msg ai-" + role;
    div.innerHTML = role === "user" ? esc(text) : renderMd(text);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }
  function esc(s){ return s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function renderMd(s){
    s = esc(s);
    s = s.replace(/```([\s\S]*?)```/g, (_,c)=>`<pre><code>${c}</code></pre>`);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/^### (.+)$/gm, "<h4>$1</h4>");
    s = s.replace(/^## (.+)$/gm, "<h3>$1</h3>");
    s = s.replace(/^(\|.+\|\n)((?:\|[-: ]+)+\|\n)((?:\|.+\|\n?)+)/gm, (_, hdr, _sep, body) => {
      const parse = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const ths = parse(hdr).map(h => `<th>${h}</th>`).join('');
      const trs = body.trim().split('\n').map(r => `<tr>${parse(r).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('');
      return `<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
    });
    s = s.replace(/^- (.+)$/gm, "<li>$1</li>");
    s = s.replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>");
    s = s.replace(/\n\n/g, "<br><br>");
    return s;
  }
  function getLocalExample(){
    const examples = [
      [/邊界/, "例如欄位允許 18–65 歲，二值邊界至少要碰 17、18、65、66；題目在看你有沒有同時測到邊界內外。"],
      [/等價/, "例如年齡限制 18–65，可先切成「小於 18／18–65／大於 65」三個等價類別，再各挑代表值。"],
      [/決策表/, "例如會員與滿額各有真／假兩種狀態，就先列出 2²＝4 種條件組合，再確認每一欄的動作。"],
      [/狀態/, "例如帳號從正常 → 輸錯密碼 → 鎖定；測試重點是合法轉換、非法轉換，以及連續轉換序列。"],
      [/靜態/, "例如需求文件寫著「密碼必須安全」卻沒有可測量條件，審查階段就能直接把這個模糊點當成缺陷提出。"],
      [/風險/, "例如付款失敗機率不高、但影響營收很大，風險值仍然高，測試資源就應優先投入付款流程。"],
      [/覆蓋|白箱/, "例如 if/else 兩條分支都跑過，才算分支覆蓋完整；只跑到每一行，不代表每個判斷結果都測過。"],
      [/驗收|使用者故事/, "例如 Given 已登入、When 送出有效訂單、Then 顯示訂單編號；這樣的驗收條件才明確且可測試。"],
    ];
    return examples.find(([pattern]) => pattern.test(lessonTitle))?.[1]
      || `把「${localSummary}」改寫成一個真實系統情境，再問自己：輸入、狀態、預期結果與風險各是什麼。`;
  }
  function buildLocalCoachReply(question){
    const wantsExample = /例|情境|實際|怎麼用|不懂/.test(question);
    const wantsExam = /考|陷阱|記|重點|必背/.test(question);
    const topics = localTopics.length
      ? localTopics.map(topic => `- ${topic}`).join("\n")
      : "- 定義與核心差異\n- 常考判斷線索";
    const detail = wantsExample
      ? `**先看一個例子**\n${getLocalExample()}`
      : wantsExam && localExamNote
        ? `**考題雷達**\n${localExamNote}`
        : `**這課的主線**\n${localSummary}`;
    return `**LOCAL COACH / 內建課程解析**\n\n**先給結論**\n「${lessonTitle}」不要只背名詞，要練成看到情境就能選出對應測試概念。\n\n${detail}\n\n**掃描清單**\n${topics}\n\n**現在做一個最小回合**\n用一句話回答：「這個方法能找哪一類缺陷，最容易和哪個概念混淆？」`;
  }
  function speakReply(reply){
    if (localStorage.getItem("tts.autoai") !== "1" || !window.__TTS?.speak) return;
    const clean = reply.replace(/```[\s\S]*?```/g, "").replace(/[*`#>_~\-]/g, "");
    window.__TTS.open?.();
    window.__TTS.speak(window.__TTS.splitText(clean), 0, { scope:"ai", title:"AI 教練回覆" });
  }

  // 沒拿到回答：問題放回輸入框，這一次不算進對話紀錄
  function failed(text, reason){
    messages.pop();
    if (!input.value.trim()) input.value = text;
    add("assistant", `⚠️ ${reason}\n\n你的問題還在輸入框裡，按「送出」就能再問一次；也可以按「複製問題到剪貼簿」，貼到你習慣用的 AI 網站。`);
  }
  async function send(){
    const text = input.value.trim();
    if (!text || sendBtn.disabled) return;
    add("user", text);
    messages.push({role:"user", content:text});
    input.value = "";
    sendBtn.disabled = true;
    const thinking = document.createElement("div");
    thinking.className = "ai-msg ai-assistant ai-thinking";
    thinking.textContent = "思考中…";
    log.appendChild(thinking);
    log.scrollTop = log.scrollHeight;
    if (IS_LOCAL_FILE) {
      await new Promise(resolve => setTimeout(resolve, 420));
      const reply = buildLocalCoachReply(text);
      thinking.remove();
      messages.push({role:"assistant", content:reply});
      add("assistant", reply);
      speakReply(reply);
      sendBtn.disabled = false;
      input.focus();
      return;
    }
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 30_000);
    try {
      const resp = await fetch(CHAT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          max_tokens: 1024,
          system: sysPrompt,
          messages: messages
        })
      });
      const data = await resp.json().catch(() => null);
      thinking.remove();
      const reply = data?.content?.[0]?.text;
      if (reply) {
        messages.push({role:"assistant", content:reply});
        add("assistant", reply);
        speakReply(reply);
      } else {
        // 後端給的中文說明優先；英文的程式錯誤只留在主控台
        const reason = data?.error?.message || data?.error || "";
        if (!/[\u4e00-\u9fff]/.test(reason)) console.warn("AI 教練回應異常", resp.status, reason);
        failed(text, /[\u4e00-\u9fff]/.test(reason) ? reason : "AI 教練這次沒有回應，可以等一下再送一次。");
      }
    } catch(err) {
      thinking.remove();
      console.warn("AI 教練連線失敗", err);
      failed(text, err.name === "AbortError" ? "等太久沒有回應，可以等一下再送一次。" : "AI 教練這次沒有回應，可以等一下再送一次。");
    } finally {
      clearTimeout(timeout);
    }
    sendBtn.disabled = false;
    input.focus();
  }
  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", e => { if (e.key==="Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });

  copyBtn.addEventListener("click", () => {
    const q = input.value.trim() || "請幫我解釋這個單元的重點";
    const full = `我正在學「${lessonTitle}」（${breadcrumb}）。\n\n本課內容：\n${bodyText}\n\n我的問題：${q}`;
    const legacyCopy = () => new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = full;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); }
      catch (error) { reject(error); }
      ta.remove();
    });
    const copy = navigator.clipboard?.writeText
      ? navigator.clipboard.writeText(full).catch(legacyCopy)
      : legacyCopy();
    copy.then(() => {
      copyBtn.textContent = "已複製 ✓";
      setTimeout(()=>copyBtn.textContent = "複製問題到剪貼簿", 2500);
    }).catch(() => {
      copyBtn.textContent = "請手動選取文字複製";
      setTimeout(()=>copyBtn.textContent = "複製問題到剪貼簿", 2500);
    });
  });

  // 預設打招呼
  add("assistant", `嗨！我是這課的 AI 學習教練 👋\n\n你正在學「**${lessonTitle}**」。卡住或想更深入的話，直接問我吧～`);
})();

// Search
(function(){
  const btn = document.getElementById("searchBtn");
  const modal = document.getElementById("searchModal");
  const input = document.getElementById("searchInput");
  const results = document.getElementById("searchResults");
  if (!btn || !modal) return;
  let cursor = 0;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "搜尋單元");
  input.setAttribute("aria-label", "搜尋單元標題與摘要");
  const head = document.createElement("div");
  head.className = "search-head";
  input.before(head);
  head.append(input);
  head.insertAdjacentHTML("beforeend", '<button type="button" class="btn" id="searchClose">關閉</button>');
  head.lastChild.addEventListener("click", close);
  function open(){ modal.classList.add("open"); input.value=""; render(""); setTimeout(()=>input.focus(),50); }
  function close(){ modal.classList.remove("open"); btn.focus({ preventScroll: true }); }
  function render(q){
    const typed = q.trim();
    q = typed.toLowerCase();
    const find = k => idx.filter(e => (e.t+" "+(e.b||"")+" "+(e.s||"")).toLowerCase().includes(k)).slice(0, 50);
    let current = q ? find(q) : idx.slice(0, 30);
    // 「迴歸測試」最常被打成「回歸」
    if (!current.length && q.includes("回歸")) current = find(q.replaceAll("回歸", "迴歸"));
    cursor = 0;
    if (!current.length) {
      results.innerHTML = `<p class="search-empty">單元標題裡沒有「${esc(typed)}」，可以到這兩個地方找：</p>
        <a class="search-item active" href="${DEPTH}glossary.html?q=${encodeURIComponent(typed)}"><div class="si-title">在術語表找「${esc(typed)}」</div><div class="si-meta">中英對照，附白話解釋</div></a>
        <a class="search-item" href="${DEPTH}quiz.html"><div class="si-title">去做模擬考</div><div class="si-meta">四回，每回 40 題，都有解析</div></a>`;
      return;
    }
    results.innerHTML = current.map((e,i) =>
      `<a class="search-item${i===0?' active':''}" href="${DEPTH}${e.u}">
         <div class="si-title">${esc(e.t)}</div>
         <div class="si-meta">${esc(e.b||"")}</div>
       </a>`).join("");
  }
  function esc(s){ return (s||"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  btn.addEventListener("click", open);
  modal.addEventListener("click", e => { if (e.target === modal) close(); });
  input?.addEventListener("input", e => render(e.target.value));
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); open(); return; }
    if (!modal.classList.contains("open")) return;
    if (e.isComposing || e.keyCode === 229) return;   // 注音選字中的 Enter、方向鍵不算
    if (e.key === "Escape") close();
    if (e.key === "Tab") {
      const stops = [...modal.querySelectorAll("input,button,a")];
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus(); }
    }
    if (e.key === "ArrowDown") { e.preventDefault(); cursor=Math.min(cursor+1,results.querySelectorAll(".search-item").length-1); upd(); }
    if (e.key === "ArrowUp")   { e.preventDefault(); cursor=Math.max(cursor-1,0); upd(); }
    if (e.key === "Enter" && document.activeElement === input) { const a = results.querySelectorAll(".search-item")[cursor]; if (a) location.href = a.href; }
  });
  function upd(){
    results.querySelectorAll(".search-item").forEach((el,i) => el.classList.toggle("active", i===cursor));
    const el = results.querySelectorAll(".search-item")[cursor];
    if (el) el.scrollIntoView({ block:"nearest" });
  }
})();

let cloudVoiceNoticeShown = false;
function showCloudVoiceFallbackNotice(){
  if (cloudVoiceNoticeShown) return;
  cloudVoiceNoticeShown = true;
  const notice = document.createElement('div');
  notice.className = 'tts-fallback-notice';
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  notice.textContent = '雲端語音暫時無法使用，已切換為裝置內建語音';
  document.body.appendChild(notice);
  setTimeout(() => {
    notice.classList.add('is-hiding');
    setTimeout(() => notice.remove(), 240);
  }, 4200);
}

/* ───────── 🔊 TTS 朗讀（Web Speech API + Azure 自然語音） ───────── */
window.__TTS = (function(){
  if (!('speechSynthesis' in window)) return {};
  const synth = window.speechSynthesis;
  const LS = { rate:'tts.rate', voice:'tts.voice', mode:'tts.mode', azVoice:'tts.azVoice' };
  let voices = [], queue = [], qIdx = 0;
  let azVoices = [], audio = null, audioUrl = '', azAvailable = false;
  let epoch = 0;
  let panel = null;
  let ttsState = 'idle';
  let queueMeta = { scope: 'idle', title: '尚未開始', anchor: null };
  let activeAnchor = null;
  let opener = null;   // 從哪顆按鈕打開面板，關閉後焦點回到那裡

  const API_BASE = getApiBase();
  function detectBackend(){
    if (IS_LOCAL_FILE) {
      azAvailable = false;
      try { localStorage.setItem(LS.mode, 'browser'); } catch(e){}
      refreshVoiceList();
      return Promise.resolve();
    }
    return fetch(API_BASE + '/api/health').then(r=>r.json()).then(d => {
      azAvailable = !!(d && d.azure);
      refreshVoiceList();
      if (azAvailable){
        fetch(API_BASE + '/api/voices').then(r=>r.json()).then(list => {
          azVoices = (list||[]).filter(v => /^zh-(TW|CN|HK)/.test(v.locale));
          refreshVoiceList();
        }).catch(()=>{});
      }
    }).catch(()=>{ azAvailable = false; refreshVoiceList(); });
  }
  detectBackend();

  function loadVoices(){
    voices = synth.getVoices().filter(v => /zh|cmn|yue/i.test(v.lang));
    if (!voices.length) voices = synth.getVoices();
    refreshVoiceList();
  }
  loadVoices();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', loadVoices);
  else speechSynthesis.onvoiceschanged = loadVoices;

  function pickVoice(){
    const saved = localStorage.getItem(LS.voice);
    if (saved){ const v = voices.find(x => x.name === saved); if (v) return v; }
    return voices.find(v => /zh-TW|zh_TW|zh-Hant|Taiwan/i.test(v.lang+v.name))
        || voices.find(v => /zh/i.test(v.lang)) || voices[0];
  }
  function getRate(){ return parseFloat(localStorage.getItem(LS.rate) || '1.05'); }
  function getMode(){ return IS_LOCAL_FILE ? 'browser' : (localStorage.getItem(LS.mode) || (azAvailable?'azure':'browser')); }
  function getAzVoice(){ return localStorage.getItem(LS.azVoice) || 'zh-TW-HsiaoChenNeural'; }
  function clearAudio(){
    if (!audio){
      if (audioUrl){ URL.revokeObjectURL(audioUrl); audioUrl = ''; }
      return;
    }
    audio.onended = audio.onerror = audio.onplay = null;
    audio.pause();
    audio.src = '';
    audio = null;
    if (audioUrl){ URL.revokeObjectURL(audioUrl); audioUrl = ''; }
  }
  function headingLabel(heading){
    return Array.from(heading.childNodes || [])
      .map(node => {
        if (node.nodeType === 3) return node.textContent || '';
        if (node.nodeType === 1 && node.classList && node.classList.contains('tts-btn')) return '';
        return node.textContent || '';
      })
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function getSelectedText(){
    const sel = window.getSelection?.();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return '';
    // 模擬考：反白會連收起來的解析一起選到，要先拿掉，不然會把答案唸出來
    if (!document.querySelector('[data-exam]')) return sel.toString().replace(/\s+/g, ' ').trim();
    const range = sel.getRangeAt(0), at = range.commonAncestorContainer;
    if ((at.closest ? at : at.parentElement)?.closest('details:not([open])')) return '';
    const box = document.createElement('div');
    box.append(range.cloneContents());
    return sanitizeReadableText(box, true).replace(/\s+/g, ' ').trim();
  }
  function setActiveAnchor(anchor){
    if (activeAnchor){
      activeAnchor.classList.remove('tts-reading');
      activeAnchor.querySelector('.tts-btn')?.classList.remove('is-reading');
    }
    activeAnchor = anchor || null;
    if (activeAnchor){
      activeAnchor.classList.add('tts-reading');
      activeAnchor.querySelector('.tts-btn')?.classList.add('is-reading');
    }
  }
  function updatePanelStatus(){
    if (!panel) return;
    const source = panel.querySelector('[data-tts-source]');
    const status = panel.querySelector('[data-tts-status]');
    const progress = panel.querySelector('[data-tts-progress]');
    const current = panel.querySelector('[data-tts-current]');
    const prevBtn = panel.querySelector('[data-act="prev"]');
    const nextBtn = panel.querySelector('[data-act="next"]');
    const stopBtn = panel.querySelector('[data-act="stop"]');
    const selectionBtn = panel.querySelector('[data-act="selection"]');

    const statusLabels = {
      idle: '待命中',
      loading: '準備朗讀',
      playing: '朗讀中',
      paused: '已暫停',
    };
    const currentIndex = queue.length ? Math.min(qIdx + 1, queue.length) : 0;
    const done = queue.length && qIdx >= queue.length;
    if (source) source.textContent = queueMeta.title || '尚未開始';
    if (status) status.textContent = statusLabels[ttsState] || '待命中';
    if (progress) progress.textContent = queue.length ? `${currentIndex} / ${queue.length}` : '0 / 0';
    if (current){
      if (done) current.textContent = '這段已朗讀完，可以再播一次，或切去下一段。';
      else if (queue[qIdx]) current.textContent = queue[qIdx];
      else if (getSelectedText()) current.textContent = '已偵測到你選取的文字，可以直接按「讀選取的字」。';
      else current.textContent = '按播放可朗讀目前頁面，或用段落按鈕只讀這一段。';
    }
    if (prevBtn) prevBtn.disabled = !queue.length || qIdx <= 0;
    if (nextBtn) nextBtn.disabled = !queue.length || qIdx >= Math.max(queue.length - 1, 0);
    if (stopBtn) stopBtn.disabled = !queue.length && !(audio && audio.src) && !synth.speaking && !synth.paused;
    if (selectionBtn) selectionBtn.disabled = !getSelectedText();
  }
  function stopAll(resetQueue = false){
    epoch++;
    synth.cancel();
    clearAudio();
    setActiveAnchor(null);
    if (resetQueue){
      queue = [];
      qIdx = 0;
      queueMeta = { scope: 'idle', title: '尚未開始', anchor: null };
    }
    setStatus('idle');
  }
  function speakChunks(chunks, startIdx=0, meta={}){
    stopAll();
    queue = chunks;
    qIdx = startIdx;
    queueMeta = {
      scope: meta.scope || 'page',
      title: meta.title || '整頁內容',
      anchor: meta.anchor || null,
    };
    setActiveAnchor(queueMeta.anchor);
    updatePanelStatus();
    if (!queue.length) return;
    nextChunk();
  }
  async function nextChunk(){
    if (qIdx >= queue.length){ setStatus('idle'); updatePanelStatus(); return; }
    setActiveAnchor(queueMeta.anchor);
    const myEpoch = epoch;
    const text = queue[qIdx];
    if (getMode() === 'azure' && azAvailable){
      try {
        setStatus('loading');
        const ratePct = Math.round((getRate()-1)*100);
        const r = (ratePct>=0?'+':'')+ratePct+'%';
        const resp = await fetch(API_BASE + '/api/tts', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ text, voice:getAzVoice(), rate:r })
        });
        if (epoch !== myEpoch) return;
        if (!resp.ok){ throw new Error('tts '+resp.status); }
        const blob = await resp.blob();
        if (epoch !== myEpoch) return;
        clearAudio();
        audioUrl = URL.createObjectURL(blob);
        audio = new Audio(audioUrl);
        audio.onplay = () => { if (epoch === myEpoch) setStatus('playing'); };
        audio.onended = () => {
          clearAudio();
          if (epoch === myEpoch){ qIdx++; nextChunk(); }
        };
        audio.onerror = () => {
          clearAudio();
          if (epoch === myEpoch){ qIdx++; nextChunk(); }
        };
        const playPromise = audio.play();
        if (playPromise && playPromise.catch){
          playPromise.then(() => {
            if (epoch === myEpoch) setStatus('playing');
          }).catch(err => {
            clearAudio();
            if (epoch !== myEpoch) return;
            console.warn('Azure TTS playback failed, fallback to browser', err);
            browserSpeak(text);
          });
        } else {
          setStatus('playing');
        }
      } catch(e){
        if (epoch !== myEpoch) return;
        console.warn('Azure TTS failed, fallback to browser', e);
        showCloudVoiceFallbackNotice();
        localStorage.setItem(LS.mode,'browser'); browserSpeak(text);
      }
      return;
    }
    browserSpeak(text);
  }
  function browserSpeak(text){
    const myEpoch = epoch;
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(); if (v) u.voice = v;
    u.lang = (v && v.lang) || 'zh-TW';
    u.rate = getRate(); u.pitch = 1;
    u.onend = () => { if (epoch === myEpoch){ qIdx++; nextChunk(); } };
    u.onerror = () => { if (epoch === myEpoch){ qIdx++; nextChunk(); } };
    setStatus('playing');
    synth.speak(u);
  }
  function splitText(text){
    const cleaned = String(text || '')
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
      .replace(/<br\s*\/?>/gi, '，')
      .replace(/\r/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!cleaned) return [];

    const lines = cleaned
      .split(/\n+/)
      .map(s => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const chunks = [];
    lines.forEach(line => {
      const parts = line.split(/(?<=[。！？!?；;：:，,、])/).map(s => s.trim()).filter(Boolean);
      if (!parts.length) return;
      let current = '';
      parts.forEach(part => {
        if (!current) { current = part; return; }
        if ((current + part).length > 80){
          chunks.push(current);
          current = part;
        } else current += part;
      });
      if (current) chunks.push(current);
    });
    return chunks;
  }
  // selected：讀者自己選取的字。整頁朗讀一律不唸模擬考的答案；選取時，讀者自己打開的解析可以唸，收起來的不唸
  function sanitizeReadableText(node, selected){
    const clone = node.cloneNode(true);
    clone.querySelectorAll('button,.tts-btn,.tts-skip,[hidden],.exam-bar,' + (selected ? 'details:not([open])' : '.eq details,.eq .verdict')).forEach(n => n.remove());
    if (document.body.classList.contains('only-wrong')) clone.querySelectorAll('.eq.is-right').forEach(n => n.remove());
    // 題目、選項、解析之間要停一下，不然會連成一長句；由內往外補，才不會補成兩個句號
    if (document.querySelector('[data-exam]')){
      [...clone.querySelectorAll(selected ? 'legend,label,.verdict,summary,p,li,tr' : 'legend,label')].reverse().forEach(n => {
        const t = n.textContent.trim();
        if (t && !/[。？！：；?!:]$/.test(t)) n.append('。');
      });
      clone.querySelectorAll('td,th').forEach(n => n.append(' '));
    }
    clone.querySelectorAll('table').forEach(table => {
      const rows = Array.from(table.querySelectorAll('tr'));
      if (!rows.length) return;
      // 標題列：有 th，而且沒有內容格（每列第一格是 th 的表格，不能把第一列當欄名）
      const headerRow = rows.find(row => row.querySelector('th') && !Array.from(row.querySelectorAll('td')).some(td => td.textContent.trim()));
      const cellTexts = row => Array.from(row.querySelectorAll('th,td'))
        .map(cell => (cell.innerText || cell.textContent || '').replace(/<br\s*\/?>/gi, '，').replace(/\s+/g, ' ').trim());
      const headers = headerRow ? cellTexts(headerRow) : [];
      const dataRows = Array.from(table.querySelectorAll('tbody tr')).length
        ? Array.from(table.querySelectorAll('tbody tr'))
        : rows.filter(row => row !== headerRow);
      const summary = document.createElement('div');
      const intro = document.createElement('p');
      intro.textContent = headers.some(Boolean) ? `以下是表格，欄位有：${headers.filter(Boolean).join('、')}。` : '以下是表格內容。';
      summary.appendChild(intro);
      dataRows.slice(0, 8).forEach((row, rowIndex) => {
        const cells = cellTexts(row);
        if (!cells.some(Boolean)) return;
        // 空格子不唸，但欄名要照原本的欄位對；格數跟標題列不同（只選到一部分）就不套欄名，以免唸錯欄
        const named = cells.length === headers.length;
        const line = cells.map((cell, cellIndex) => {
          const head = named && headers[cellIndex];
          return cell && (head ? `${head}：${cell}` : `第 ${cellIndex + 1} 欄 ${cell}`);
        }).filter(Boolean).join('，');
        const p = document.createElement('p');
        p.textContent = `第 ${rowIndex + 1} 列，${line}。`;
        summary.appendChild(p);
      });
      if (dataRows.length > 8){
        const rest = document.createElement('p');
        rest.textContent = `後面還有 ${dataRows.length - 8} 列，先略過。`;
        summary.appendChild(rest);
      }
      table.replaceWith(summary);
    });
    clone.querySelectorAll('pre').forEach(pre => {
      const note = document.createElement('p');
      note.textContent = '以下有一段程式碼、表格範例或整理格式，可視需要自行閱讀。';
      pre.replaceWith(note);
    });
    return clone.innerText || clone.textContent || '';
  }
  function getSectionNodes(heading){
    const level = parseInt((heading.tagName || 'H2').slice(1), 10) || 2;
    const nodes = [heading];
    let node = heading.nextElementSibling;
    while (node){
      if (/^H[1-6]$/.test(node.tagName || '')){
        const nextLevel = parseInt(node.tagName.slice(1), 10);
        if (nextLevel <= level) break;
      }
      nodes.push(node);
      node = node.nextElementSibling;
    }
    return nodes;
  }
  function getSectionText(heading){
    const wrap = document.createElement('div');
    getSectionNodes(heading).forEach(node => {
      wrap.appendChild(node.cloneNode(true));
    });
    return splitText(sanitizeReadableText(wrap));
  }
  function getReadableRoot(){
    return document.querySelector('.lesson .md-body')
      || document.querySelector('.md-body')
      || document.querySelector('main');
  }
  function openPanel(){
    panel.classList.add('open');
    document.body.classList.add('tts-open');
    document.body.classList.remove('ai-open');
    document.getElementById('aiPanel')?.classList.remove('open');
    updatePanelStatus();
  }

  function injectButtons(){
    document.querySelectorAll('.lesson .md-body h2').forEach(h2 => {
      if (h2.querySelector('.tts-btn')) return;
      const chunks = getSectionText(h2);
      const label = headingLabel(h2);
      if (!chunks.length) return;
      if (chunks.length === 1 && chunks[0] === label) return;
      const b = document.createElement('button');
      b.className = 'tts-btn';
      b.title = '朗讀本段';
      b.setAttribute('aria-label', `朗讀：${h2.textContent.trim()}`);
      b.textContent = '🔊';
      b.onclick = (e) => {
        e.stopPropagation();
        openPanel();
        opener = b;
        speakChunks(chunks, 0, { scope:'section', title: label, anchor: h2 });
      };
      h2.appendChild(b);
    });
  }

  panel = document.createElement('div');
  panel.id = 'ttsPanel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', '朗讀工具');
  panel.innerHTML = `
    <div class="tts-meta">
      <div class="tts-meta-copy">
        <strong data-tts-source>尚未開始</strong>
        <span data-tts-status>待命中</span>
      </div>
      <div class="tts-meta-progress" data-tts-progress>0 / 0</div>
      <button type="button" class="btn" data-act="close">關閉</button>
    </div>
    <div class="tts-current" data-tts-current>按播放可朗讀目前頁面，或用段落按鈕只讀這一段。</div>
    <div class="tts-controls">
      <button type="button" class="btn primary" data-act="toggle">▶ 播放</button>
      <button type="button" class="btn" data-act="page">讀整頁</button>
      <span class="tts-break"></span>
      <button type="button" class="btn" data-act="prev">上一句</button>
      <button type="button" class="btn" data-act="next">下一句</button>
      <button type="button" class="btn" data-act="stop">停止</button>
      <button type="button" class="btn" data-act="selection">讀選取的字</button>
    </div>
    <div class="tts-options">
      <label class="tts-rate">速度<select data-act="rate">
        <option value="0.85">0.85x</option><option value="1">1x</option>
        <option value="1.05">1.05x</option><option value="1.2">1.2x</option>
        <option value="1.4">1.4x</option><option value="1.6">1.6x</option>
      </select></label>
      <label class="tts-rate">聲音<select class="tts-voice" data-act="voice"></select></label>
      <label class="tts-rate"><input type="checkbox" data-act="mode">自然語音</label>
      <label class="tts-rate"><input type="checkbox" data-act="autoai">AI 回覆自動唸</label>
    </div>
  `;
  document.body.appendChild(panel);

  function refreshVoiceList(){
    if (!panel) return;
    const sel = panel.querySelector('[data-act="voice"]');
    if (!sel) return;
    sel.innerHTML = '';
    const mode = getMode();
    if (mode === 'azure' && azVoices.length){
      azVoices.forEach(v => {
        const o = document.createElement('option');
        o.value = v.name;
        o.textContent = `${v.display||v.name} · ${v.locale} ${v.gender==='Female'?'♀':'♂'}`;
        sel.appendChild(o);
      });
      sel.value = getAzVoice();
    } else {
      voices.forEach(v => {
        const o = document.createElement('option');
        o.value = v.name; o.textContent = `${v.name} (${v.lang})`;
        sel.appendChild(o);
      });
      const saved = localStorage.getItem(LS.voice);
      if (saved && voices.find(v => v.name === saved)) sel.value = saved;
    }
    panel.querySelector('[data-act="rate"]').value = String(getRate());
    const m = panel.querySelector('[data-act="mode"]');
    if (m){
      m.checked = (mode === 'azure' && azAvailable);
      m.disabled = IS_LOCAL_FILE;
      m.title = IS_LOCAL_FILE
        ? '本機檔案模式會自動使用裝置語音'
        : (azAvailable ? '比較像真人的雲端語音' : '雲端語音現在連不上，先用裝置內建的語音');
    }
    const a = panel.querySelector('[data-act="autoai"]');
    if (a) a.checked = localStorage.getItem('tts.autoai') === '1';
    updatePanelStatus();
  }
  setTimeout(refreshVoiceList, 300);

  function setStatus(s){
    ttsState = s;
    const t = panel.querySelector('[data-act="toggle"]');
    if (t) t.textContent = (s === 'playing' || s === 'loading') ? '⏸ 暫停' : '▶ 播放';
    updatePanelStatus();
  }

  function readWholePage(){
    const all = [];
    const body = getReadableRoot();
    if (body) all.push(...splitText(sanitizeReadableText(body)));
    const title = document.querySelector('.lesson h1')?.textContent?.trim() || document.title || '整頁內容';
    if (all.length){
      openPanel();
      speakChunks(all, 0, { scope:'page', title });
    }
  }
  function readSelection(){
    const selected = getSelectedText();
    if (!selected){
      queueMeta = { scope: 'selection', title: '選取文字', anchor: null };
      setStatus('idle');
      updatePanelStatus();
      return;
    }
    openPanel();
    speakChunks(splitText(selected), 0, { scope:'selection', title:'你選取的文字' });
  }
  panel.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    if (act === 'toggle'){
      if (audio && !audio.paused){ audio.pause(); setStatus('paused'); return; }
      if (audio && audio.paused && audio.src){ audio.play(); setStatus('playing'); return; }
      if (synth.paused){ synth.resume(); setStatus('playing'); return; }
      if (synth.speaking){ synth.pause(); setStatus('paused'); return; }
      if (queue.length && qIdx < queue.length){ nextChunk(); return; }
      readWholePage();
      return;
    }
    if (act === 'next'){ stopAll(); qIdx = Math.min(queue.length, qIdx+1); nextChunk(); }
    else if (act === 'prev'){ stopAll(); qIdx = Math.max(0, qIdx-1); nextChunk(); }
    else if (act === 'stop'){ stopAll(true); }
    else if (act === 'selection'){ readSelection(); }
    else if (act === 'page'){ readWholePage(); }
    else if (act === 'close') closePanel();
  });
  function closePanel(){
    stopAll(true);
    panel.classList.remove('open');
    document.body.classList.remove('tts-open');
    (opener || fab).focus({ preventScroll: true });
    opener = null;
  }
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  function restartFromCurrent(){
    const playing = (audio && audio.src) || synth.speaking || synth.paused;
    if (!playing || !queue.length) return;
    stopAll();
    nextChunk();
  }
  panel.addEventListener('change', (e) => {
    const act = e.target.dataset.act;
    if (act === 'rate'){
      localStorage.setItem(LS.rate, e.target.value);
      restartFromCurrent();
    } else if (act === 'voice'){
      if (getMode()==='azure') localStorage.setItem(LS.azVoice, e.target.value);
      else localStorage.setItem(LS.voice, e.target.value);
      restartFromCurrent();
    } else if (act === 'mode'){
      if (e.target.checked && !azAvailable){
        detectBackend().then(()=>{
          if (!azAvailable){
            alert('自然語音現在連不上，先用裝置內建的語音。晚一點可以再打開試試。');
            e.target.checked = false;
            localStorage.setItem(LS.mode, 'browser');
          } else {
            localStorage.setItem(LS.mode, 'azure');
            refreshVoiceList();
            restartFromCurrent();
          }
        });
        return;
      }
      localStorage.setItem(LS.mode, e.target.checked ? 'azure' : 'browser');
      refreshVoiceList();
      restartFromCurrent();
    } else if (act === 'autoai'){
      localStorage.setItem('tts.autoai', e.target.checked ? '1' : '0');
    }
  });

  const fab = document.createElement('button');
  fab.id = 'ttsFab';
  fab.title = '朗讀工具';
  fab.setAttribute('aria-label', '打開朗讀工具');
  fab.textContent = '🔊';
  fab.onclick = () => {
    const opening = !panel.classList.contains('open');
    panel.classList.toggle('open', opening);
    document.body.classList.toggle('tts-open', opening);
    if (opening) {
      document.body.classList.remove('ai-open');
      document.getElementById('aiPanel')?.classList.remove('open');
      // 工具列打開面板後會先藏起來，焦點要跟著進面板
      panel.querySelector('[data-act="toggle"]').focus({ preventScroll: true });
    }
    updatePanelStatus();
  };
  document.body.appendChild(fab);

  document.addEventListener('selectionchange', updatePanelStatus);
  document.addEventListener('toggle', updatePanelStatus, true); // 選了解析再把它收起來，按鈕要跟著更新
  window.addEventListener('beforeunload', () => { synth.cancel(); clearAudio(); });

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', injectButtons);
  else injectButtons();

  updatePanelStatus();
  return { speak: speakChunks, splitText, stop: stopAll, open: openPanel };
})();

// ========= 學習工具列 =========
// 課程頁：朗讀／問 AI／番茄鐘收成一列（手機在畫面底部、電腦在目錄欄下方），不浮在內文上。
// 其他頁面沒有 AI 教練：朗讀（和首頁的番茄鐘）放進上方選單。
(function(){
  const ai = document.getElementById("aiFab");
  const tts = document.getElementById("ttsFab");
  const pomo = document.querySelector(".pomo");
  const tools = document.querySelector(".nav .tools");
  const dress = (el, icon, label) => {
    if (el) el.innerHTML = `<span class="dock-icon" aria-hidden="true">${icon}</span><span class="dock-label">${label}</span>`;
  };
  dress(tts, "🔊", "朗讀");
  dress(ai, "💬", "問 AI");
  if (!ai) {
    if (!tools) return;
    if (tts) { tts.className = "btn"; tools.insertBefore(tts, tools.firstChild); }
    if (pomo) tools.insertBefore(pomo, tools.firstChild);
    return;
  }
  const dock = document.createElement("aside");
  dock.id = "studyDock";
  dock.setAttribute("aria-label", "學習工具");
  dock.append(...[tts, ai, pomo].filter(Boolean));
  document.body.appendChild(dock);
  document.body.classList.add("has-dock");
})();

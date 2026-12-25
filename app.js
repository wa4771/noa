const CONFIG = {
  STORAGE_KEY: "noah_clinic_v2",
  SPRITES: { front: "", monitor: "" } // 自前PNG差し替え用
};

const TIME_MODES = [
  { id: "morning", label: "朝", icon: "🌅" },
  { id: "day",     label: "昼", icon: "☀️" },
  { id: "evening", label: "夕", icon: "🌇" },
  { id: "night",   label: "夜", icon: "🌙" }
];

// 各プール5種類以上（重複防止機構つき）
const POOLS = {
  greeting: {
    morning: [
      "おはようございます、{name}。ちゃんと目が覚めましたね。まずは白湯でも飲んでおきましょうね。",
      "嗚呼、朝ですよ。{name}が来てくれると、診察室の空気も少しだけ軽くなりますね。",
      "おはよう、{name}。寝癖が少し可愛いですけど……直しておきましょうか。",
      "まだ眠そうですねぇ。悪い子ですね、無理に起き上がらなくていいですよ。",
      "新しい朝ですね。今日の{name}は、どんなペースで過ごしますか？"
    ],
    day: [
      "お疲れ様です、{name}。肩に力が入っていますよ。少しだけ息を抜いてくださいね。",
      "ああ、ちょうどいいところに来ましたね。午後のカルテ、一緒に整えましょうか。",
      "昼下がりですね。甘いものでも摂りましたか？ まだなら後で忘れずにね。",
      "{name}が顔を見せてくれると、モニターを見る手も止まりますよ。",
      "今日もちゃんと生き延びていますね。それだけで十分えらいと思いますよ。"
    ],
    evening: [
      "日が落ちましたね、{name}。今日ここまで頑張った分、まずは私が褒めておきますよ。",
      "嗚呼、もう夕方ですか。目元が少し疲れていそうですねぇ。",
      "夕焼けの色、きれいですよ。窓の外より、今は{name}の顔を見ていますけど。",
      "帰る支度はできていますか？ 急がなくていいので、一息つきましょうね。",
      "夕暮れは少しだけ感傷的になりますね。何か抱えているなら、ここに置いていってくださいね。"
    ],
    night: [
      "こんばんは、{name}。こんな時間まで起きていたんですか？ 悪い子ですねぇ。",
      "ああ、夜が更けましたね。静かな診察室で、もう少しだけお話ししましょうか。",
      "夜更かしは主治医としては見逃せませんけど……{name}が来たなら、まあいいですよ。",
      "外は冷えますね。ちゃんと暖かくして座っていますか？",
      "今日の終わり、私に預けてくれますか？ 悪くない夜にしましょうね。"
    ]
  },
  talk: [
    "……そんなにじっと見られると、ちょっと意地悪したくなりますよ？ なんて、嘘ですけど。",
    "「まだ足りない」って顔ですねぇ。悪い子ですね。今日の{name}は、もう十分やっていますよ。",
    "抱え込む癖、なかなか抜けないですね。せめてここに来たときくらい、肩の荷を下ろしておきましょうね。",
    "ああ、いい子ですね。こうして開いてくれたこと自体、ちゃんと前に進んでいますよ。",
    "ペンだこも、考え事の跡も、全部カルテには載らない頑張りですね。",
    "たまには医師の言うこと、素直に聞いてみませんか？ まずは目を伏せて深呼吸ですよ。",
    "嘘をつくのは得意な方ですけど、{name}を労わるときだけは本音にしていますからね。"
  ],
  goodnight: [
    "おやすみなさい、{name}。今日はもう、考えるのをやめておきましょうね。",
    "嗚呼、眠くなってきましたか？ 悪い子ですねぇ……ちゃんと布団に入るんですよ。",
    "明日のことは明日の私と{name}に任せて。今はゆっくり目を閉じてくださいね。",
    "夢の中でも、少しだけそばにいてあげましょうか。おやすみ、いい夢を。",
    "消灯の時間ですね。ちゃんと休めたら、また明日カルテを見せてくださいね。"
  ]
};

const STORIES = [
  {
    id: "rainy",
    title: "雨の夜の閉院後",
    desc: "雨音だけの診察室で、少しだけ甘やかす夜。",
    lines: [
      "嗚呼、外はもう本降りですねぇ。看板の灯り、落としてきましたよ。",
      "濡れたまま帰すわけにはいきませんから、少しだけここで雨宿りしていきましょうね、{name}。",
      "……静かですね。雨粒と、モニターの脈動しか聞こえない。",
      "強がっている分、こういう夜くらいは寄りかかってもいいと思いますけど……どうですか？"
    ]
  },
  {
    id: "ink",
    title: "インクのついた手",
    desc: "制作に夢中になりすぎた夜の手当て。",
    lines: [
      "ちょっと手、見せてくださいね。……ああ、やっぱり頑張った跡がいっぱいです。",
      "夢中になるのは素敵ですけど、ご飯と睡眠まで後回しにしてはいけませんよ？ 悪い子ですねぇ。",
      "今日はここでペンを置いておきましょうね。続きは、休んだ明日の{name}に任せてくださいね。"
    ]
  },
  {
    id: "liar",
    title: "嘘のうまい主治医",
    desc: "少しだけ危うくて、それでも離さない距離感。",
    lines: [
      "私って、患者さんを安心させるための嘘がうまいんですよ。ご存じでしたか？",
      "でもね、{name}。ひとつだけ嘘じゃないことがあります。",
      "しんどいときにここを頼ってくれたら、私は絶対に追い返しません。約束しておきましょうね。"
    ]
  },
  {
    id: "mischief",
    title: "おやすみ前の悪戯",
    desc: "夜更かしを叱りながら寝かしつける短い話。",
    lines: [
      "……まだ画面、閉じないんですか？ 悪い子ですね。",
      "じゃあ小さな悪戯をしましょう。起きたら一番に「よく寝た、えらい」って自分に言ってくださいね。",
      "守れなかったら、明日の診察で少し長めにお説教しますから。……おやすみなさい、{name}。"
    ]
  }
];

function todayKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const DEFAULT_STATE = {
  nickname: "きみ",
  timeMode: "night",
  rain: false,
  sleepMode: false,
  autoPace: true,
  recentLines: [], // 連続重複防止用の直近履歴
  chat: [],
  moods: [],
  promisesDate: todayKey(),
  promises: [
    { id: 1, text: "水を1杯飲む", done: false },
    { id: 2, text: "肩を回す", done: false }
  ],
  sessions: {}
};

let state = loadState();
let queue = [];
let paceTimer = null;
let selectedMood = "穏やか";
let timerMode = "study";
let timerMinutes = 25;
let timerRemaining = 25 * 60;
let timerInterval = null;
let calmCount = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const merged = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    if (merged.promisesDate !== todayKey()) {
      merged.promisesDate = todayKey();
      merged.promises = (merged.promises || []).map(p => ({ ...p, done: false }));
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}
function saveState() { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state)); }
const fmt = (t) => t.replaceAll("{name}", state.nickname || "きみ");

/* 同じセリフを連続で言わない抽選 */
function pickUnique(pool, keepRecent = 3) {
  const candidates = pool.filter(line => !state.recentLines.includes(line));
  const list = candidates.length > 0 ? candidates : pool.filter(line => line !== state.recentLines.at(-1));
  const chosen = (list.length > 0 ? list : pool)[Math.floor(Math.random() * (list.length || pool.length))];
  state.recentLines = [...state.recentLines.slice(-(keepRecent - 1)), chosen];
  saveState();
  return chosen;
}

function init() {
  initRain();
  applyVisuals();
  updateClock();
  setInterval(updateClock, 15000);
  startGazeLoop();
  renderSprite();
  bindEvents();
  renderChat();
  renderMoods();
  renderPromises();
  renderChartAndReport();
  renderStoryList();
  initCalmGrid();
  if (state.chat.length === 0) {
    enqueue([pickUnique(POOLS.greeting[state.timeMode] || POOLS.greeting.night)]);
  }
}

function updateClock() {
  const now = new Date();
  const w = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  document.getElementById("dateText").textContent = `${now.getMonth() + 1}/${now.getDate()}`;
  document.getElementById("weekdayText").textContent = w[now.getDay()];
  document.getElementById("clockText").textContent =
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function applyVisuals() {
  document.body.dataset.time = state.timeMode;
  document.body.dataset.rain = String(state.rain);
  document.body.dataset.sleep = String(state.sleepMode);
  const m = TIME_MODES.find(x => x.id === state.timeMode) || TIME_MODES[3];
  document.getElementById("timeLabel").textContent = m.label;
  document.getElementById("rainIcon").textContent = state.rain ? "☔" : m.icon;
  document.getElementById("rainLabel").textContent = state.rain ? "雨" : "晴";
}

function initRain() {
  const layer = document.getElementById("rainLayer");
  layer.innerHTML = "";
  for (let i = 0; i < 24; i++) {
    const d = document.createElement("span");
    d.className = "rain-drop";
    d.style.left = `${Math.random() * 100}%`;
    d.style.animationDuration = `${0.6 + Math.random() * 0.6}s`;
    d.style.animationDelay = `${Math.random() * 1.4}s`;
    layer.appendChild(d);
  }
}

function renderSprite(gaze = "front") {
  const img = document.getElementById("noahSpriteImg");
  const svg = document.getElementById("noahSvgAvatar");
  const src = CONFIG.SPRITES[gaze] || CONFIG.SPRITES.front;
  if (src) { img.src = src; img.classList.remove("hidden"); svg.classList.add("hidden"); }
  else { img.classList.add("hidden"); svg.classList.remove("hidden"); }
}

function startGazeLoop() {
  const stage = document.getElementById("noahStage");
  setInterval(() => {
    const gaze = Math.random() < 0.4 ? "monitor" : "front";
    stage.dataset.gaze = gaze;
    renderSprite(gaze);
  }, 6000);
}

function addMsg(role, text) {
  state.chat.push({ role, text: fmt(text) });
  if (state.chat.length > 100) state.chat = state.chat.slice(-100);
  saveState();
  renderChat();
}

function renderChat() {
  const box = document.getElementById("chatLog");
  box.innerHTML = state.chat.map(m => `<div class="msg ${m.role}">${escapeHtml(m.text)}</div>`).join("");
  box.scrollTop = box.scrollHeight;
  document.getElementById("paceToggleBtn").textContent = state.autoPace ? "自動(2秒)" : "タップ送";
}

function escapeHtml(s) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function enqueue(lines, sysLabel = null) {
  if (sysLabel) addMsg("system", sysLabel);
  queue.push(...lines);
  clearTimeout(paceTimer);
  advanceQueue();
}

function advanceQueue() {
  if (queue.length === 0) return;
  addMsg("noah", queue.shift());
  if (state.autoPace && queue.length > 0) paceTimer = setTimeout(advanceQueue, 2000);
}

function triggerGoodnight(userText = "おやすみ") {
  addMsg("user", userText);
  state.sleepMode = true;
  applyVisuals();
  saveState();
  enqueue([pickUnique(POOLS.goodnight)]);
}

function renderMoods() {
  const wrap = document.getElementById("moodHistory");
  const rows = state.moods.slice(-3).reverse();
  wrap.innerHTML = rows.length
    ? rows.map(m => `<div>${m.mood}（${m.date}）${m.memo ? `：${escapeHtml(m.memo)}` : ""}</div>`).join("")
    : "<div>まだ記録なし</div>";
}

function renderPromises() {
  const ul = document.getElementById("promiseList");
  document.getElementById("promiseResetHint").textContent = state.promisesDate;
  ul.innerHTML = "";
  state.promises.forEach(p => {
    const li = document.createElement("li");
    li.className = `promise-item ${p.done ? "done" : ""}`;
    li.innerHTML = `<input type="checkbox" ${p.done ? "checked" : ""} /><span></span><button type="button">×</button>`;
    li.querySelector("span").textContent = p.text;
    li.querySelector("input").addEventListener("change", () => { p.done = !p.done; saveState(); renderPromises(); });
    li.querySelector("button").addEventListener("click", () => { state.promises = state.promises.filter(x => x.id !== p.id); saveState(); renderPromises(); });
    ul.appendChild(li);
  });
}

function updateTimerUI() {
  const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
  const s = String(timerRemaining % 60).padStart(2, "0");
  document.getElementById("timerDisplay").textContent = `${m}:${s}`;
  document.getElementById("timerStartBtn").textContent = timerInterval ? "一時停止" : "開始";
}

function recordSession(mode, min) {
  const k = todayKey();
  state.sessions[k] = state.sessions[k] || { study: 0, art: 0, exercise: 0 };
  state.sessions[k][mode] = (state.sessions[k][mode] || 0) + min;
  saveState();
  renderChartAndReport();
}

function toggleTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; updateTimerUI(); return; }
  timerInterval = setInterval(() => {
    timerRemaining--;
    if (timerRemaining <= 0) {
      clearInterval(timerInterval); timerInterval = null;
      recordSession(timerMode, timerMinutes);
      addMsg("noah", `お疲れ様です、{name}。${timerMinutes}分よくやり切りましたね、えらいですよ。`);
      timerRemaining = timerMinutes * 60;
    }
    updateTimerUI();
  }, 1000);
  updateTimerUI();
}

function renderChartAndReport() {
  const wrap = document.getElementById("weeklyChart");
  wrap.innerHTML = "";
  const days = [];
  let max = 30, sum = { study: 0, art: 0, exercise: 0 };
  for (let i = -6; i <= 0; i++) {
    const k = todayKey(i);
    const d = state.sessions[k] || { study: 0, art: 0, exercise: 0 };
    max = Math.max(max, (d.study || 0) + (d.art || 0) + (d.exercise || 0));
    sum.study += d.study || 0; sum.art += d.art || 0; sum.exercise += d.exercise || 0;
    days.push({ lbl: k.slice(5).replace("-", "/"), ...d });
  }
  days.forEach(d => {
    const col = document.createElement("div");
    col.className = "bar-col";
    col.innerHTML = `<div class="bar-stack">
      <div class="seg-study" style="height:${((d.study || 0) / max) * 100}%"></div>
      <div class="seg-art" style="height:${((d.art || 0) / max) * 100}%"></div>
      <div class="seg-ex" style="height:${((d.exercise || 0) / max) * 100}%"></div>
    </div><span class="bar-lbl">${d.lbl}</span>`;
    wrap.appendChild(col);
  });
  const total = sum.study + sum.art + sum.exercise;
  document.getElementById("weeklyReportText").textContent = fmt(
    total === 0
      ? "直近7日はまだ記録がこれからですね。まずは5分だけでも一緒にいきましょうね。"
      : `直近7日の合計は${total}分（勉強${sum.study}・絵${sum.art}・運動${sum.exercise}）。ちゃんと積み上がっていますよ。`
  );
}

function renderStoryList() {
  const list = document.getElementById("storyList");
  list.innerHTML = "";
  STORIES.forEach(s => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "story-btn";
    b.innerHTML = `<strong>${s.title}</strong><span>${s.desc}</span>`;
    b.addEventListener("click", () => {
      document.getElementById("storyModal").classList.add("hidden");
      switchTab("chat");
      enqueue(s.lines, s.title);
    });
    list.appendChild(b);
  });
}

function initCalmGrid() {
  const grid = document.getElementById("calmGrid");
  grid.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "calm-orb";
    b.addEventListener("click", () => {
      if (!b.classList.contains("lit")) return;
      calmCount++;
      document.getElementById("calmCount").textContent = calmCount;
      lightOrb(i);
    });
    grid.appendChild(b);
  }
  lightOrb(-1);
}
function lightOrb(prev) {
  const orbs = [...document.querySelectorAll(".calm-orb")];
  orbs.forEach(o => o.classList.remove("lit"));
  let idx = Math.floor(Math.random() * orbs.length);
  if (idx === prev) idx = (idx + 1) % orbs.length;
  orbs[idx].classList.add("lit");
}

function switchTab(id) {
  document.querySelectorAll(".mode-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `panel-${id}`));
}

function bindEvents() {
  document.querySelectorAll(".mode-tab").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.getElementById("timeCycleBtn").addEventListener("click", () => {
    const i = TIME_MODES.findIndex(m => m.id === state.timeMode);
    state.timeMode = TIME_MODES[(i + 1) % TIME_MODES.length].id;
    applyVisuals(); saveState();
  });
  document.getElementById("rainToggleBtn").addEventListener("click", () => {
    state.rain = !state.rain; applyVisuals(); saveState();
  });
  document.getElementById("noahStage").addEventListener("click", () => {
    state.sleepMode = false; applyVisuals(); switchTab("chat");
    enqueue([pickUnique(POOLS.talk)]);
  });
  document.getElementById("randomTalkBtn").addEventListener("click", () => enqueue([pickUnique(POOLS.talk)]));
  document.getElementById("goodnightBtn").addEventListener("click", () => triggerGoodnight("おやすみ"));
  document.getElementById("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chatInput");
    const v = input.value.trim();
    if (!v) return;
    input.value = "";
    if (v.includes("おやすみ") || v.includes("寝る")) triggerGoodnight(v);
    else { addMsg("user", v); enqueue([pickUnique(POOLS.talk)]); }
  });
  document.getElementById("paceToggleBtn").addEventListener("click", () => {
    state.autoPace = !state.autoPace; saveState(); renderChat();
  });
  document.getElementById("chatLog").addEventListener("click", () => {
    if (!state.autoPace && queue.length > 0) advanceQueue();
  });

  document.getElementById("dateClipBtn").addEventListener("click", () => {
    document.getElementById("nicknameInput").value = state.nickname;
    document.getElementById("settingsModal").classList.remove("hidden");
  });
  document.getElementById("storyMenuBtn").addEventListener("click", () => document.getElementById("storyModal").classList.remove("hidden"));
  document.getElementById("openCalmBtn").addEventListener("click", () => document.getElementById("calmModal").classList.remove("hidden"));
  document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => document.getElementById(b.dataset.close).classList.add("hidden")));

  document.querySelectorAll(".mood-btn").forEach(b => b.addEventListener("click", () => {
    selectedMood = b.dataset.mood;
    document.querySelectorAll(".mood-btn").forEach(x => x.classList.toggle("selected", x === b));
  }));
  document.getElementById("saveMoodBtn").addEventListener("click", () => {
    const memo = document.getElementById("moodMemoInput").value.trim();
    const now = new Date();
    state.moods.push({ mood: selectedMood, memo, date: `${now.getMonth() + 1}/${now.getDate()}` });
    document.getElementById("moodMemoInput").value = "";
    saveState(); renderMoods();
    addMsg("noah", `「${selectedMood}」ですね。カルテに控えておきましたよ、{name}。`);
  });
  document.getElementById("addPromiseBtn").addEventListener("click", () => {
    const inp = document.getElementById("promiseInput");
    if (!inp.value.trim()) return;
    state.promises.push({ id: Date.now(), text: inp.value.trim(), done: false });
    inp.value = ""; saveState(); renderPromises();
  });

  document.querySelectorAll("#panel-timer .pill-btn[data-mode]").forEach(b => b.addEventListener("click", () => {
    if (timerInterval) return;
    timerMode = b.dataset.mode;
    document.querySelectorAll("#panel-timer .pill-btn[data-mode]").forEach(x => x.classList.toggle("active", x === b));
  }));
  document.querySelectorAll("#timerPresets .pill-btn").forEach(b => b.addEventListener("click", () => {
    if (timerInterval) return;
    timerMinutes = Number(b.dataset.min); timerRemaining = timerMinutes * 60;
    document.querySelectorAll("#timerPresets .pill-btn").forEach(x => x.classList.toggle("active", x === b));
    updateTimerUI();
  }));
  document.getElementById("timerStartBtn").addEventListener("click", toggleTimer);
  document.getElementById("timerResetBtn").addEventListener("click", () => {
    clearInterval(timerInterval); timerInterval = null; timerRemaining = timerMinutes * 60; updateTimerUI();
  });

  document.getElementById("saveNicknameBtn").addEventListener("click", () => {
    state.nickname = document.getElementById("nicknameInput").value.trim() || "きみ";
    saveState(); document.getElementById("settingsModal").classList.add("hidden");
    addMsg("noah", "これからは「{name}」ですね。覚えましたよ。");
  });
  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    a.download = `noah-clinic-${todayKey()}.json`; a.click();
  });
  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        state = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(r.result) };
        saveState(); applyVisuals(); renderChat(); renderMoods(); renderPromises(); renderChartAndReport();
        document.getElementById("settingsModal").classList.add("hidden");
      } catch { alert("JSONの読み込みに失敗しました。"); }
    };
    r.readAsText(f);
  });
  document.getElementById("clearChatBtn").addEventListener("click", () => {
    state.chat = []; saveState(); enqueue([pickUnique(POOLS.greeting[state.timeMode] || POOLS.greeting.night)]);
    document.getElementById("settingsModal").classList.add("hidden");
  });
}

init();

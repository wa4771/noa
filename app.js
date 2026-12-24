/* =========================================================
   ノアの診察室 / app.js
   AI・外部通信なし。localStorage完結。
   自前PNGイラストを使う場合は下の SPRITES にパスを入れるだけで切替。
   ========================================================= */
const CONFIG = {
  STORAGE_KEY: "noah_clinic_state_v1",
  SPRITES: {
    front: "",   // 例: "./assets/noah_front.png"
    monitor: ""  // 例: "./assets/noah_monitor.png"
  }
};

const TIME_MODES = [
  { id: "morning", label: "朝", icon: "🌅" },
  { id: "day",     label: "昼", icon: "☀️" },
  { id: "evening", label: "夕", icon: "🌇" },
  { id: "night",   label: "夜", icon: "🌙" }
];

const GREETINGS = {
  morning: [
    "おはようございます、{name}。ちゃんと起きられましたね。まずは温かいものでも飲んで、体を目覚めさせましょうね。",
    "嗚呼、もう朝ですねぇ。{name}が来てくれて嬉しいです。今日も無理しすぎないペースでやっていきましょうね。"
  ],
  day: [
    "お疲れ様です、{name}。少し肩が上がっている気がしますけど……深呼吸しておきましょうね。",
    "ああ、ちょうどいいところに来ましたね。午後の予定、一緒に整理しましょうか。"
  ],
  evening: [
    "日が暮れてきましたね、{name}。今日ここまで頑張った分、まずは私が褒めてあげますよ。",
    "嗚呼、もう夕方ですか。目が疲れていそうですねぇ。少し画面から離れて、こっちを向いてくださいね。"
  ],
  night: [
    "こんばんは、{name}。まだ起きていたんですか？ 悪い子ですねぇ……まあ、私も起きていたのでお揃いですけど。",
    "ああ、夜が更けてきましたね。今日はもう十分頑張ったと思いますけど、もう少しだけお話ししていきましょうね。"
  ]
};

const RANDOM_LINES = [
  "……そんなにじっと見られると、ちょっと照れますよ？ なんて、嘘ですけど。",
  "何かを抱え込む癖、まだ抜けていないですね。せめてここに来たときくらい、荷物を下ろしておきましょうね。",
  "「まだ足りない」って思っている顔ですねぇ。悪い子ですね。今日の{name}は、もうちゃんとやっていますよ。",
  "少しだけ休憩、入れませんか？ 医師の言うこと、たまには素直に聞いてくださいね。",
  "ああ、いい子ですね。こうして記録を開いたこと自体、立派な前進だと思いますよ。"
];

const STORIES = [
  {
    id: "rainy_after",
    title: "雨の夜の閉院後",
    desc: "雨音だけの診察室で、少しだけ甘やかす夜。",
    lines: [
      "嗚呼、外はもうすっかり本降りですねぇ。看板の灯り、落としてきましたよ。",
      "帰る道も濡れているでしょうし、少しだけここで雨宿りしていきましょうね、{name}。",
      "……静かですね。雨の音と、時計の音しか聞こえない。",
      "普段は強がっている分、こういう夜くらいは誰かに寄りかかってもいいと思いますけど……どうですか？",
      "気が済むまで、そばにいますからね。落ち着いたらまた、ゆっくり歩き出しましょうね。"
    ]
  },
  {
    id: "ink_hands",
    title: "インクのついた手",
    desc: "制作に夢中になりすぎた夜の手当て。",
    lines: [
      "ちょっと手、見せてくださいね。……ああ、やっぱりインクやらペンだこやら、頑張った跡がいっぱいです。",
      "夢中になるのは素敵なことですけど、ご飯と睡眠まで後回しにしてはいけませんよ？ 悪い子ですねぇ。",
      "完璧なものを作ろうとして、自分のことを削ってしまうんですよね、{name}は。",
      "今日はここでペンを置いておきましょうね。続きは、ちゃんと休んだ明日の{name}に任せてあげてくださいね。"
    ]
  },
  {
    id: "liar_doctor",
    title: "嘘のうまい主治医",
    desc: "少しだけ危うくて、それでも離さない距離感。",
    lines: [
      "私って、患者さんを安心させるための嘘がうまいんですよ。ご存じでしたか？",
      "「すぐ良くなりますよ」とか、「心配いりませんよ」とか……本当は先のことは誰にもわからないのに。",
      "でもね、{name}。ひとつだけ嘘じゃないことがあります。",
      "あなたがしんどいときに、ここを頼ってくれたら、私は絶対に追い返したりしません。それだけは約束しておきましょうね。"
    ]
  },
  {
    id: "goodnight_mischief",
    title: "おやすみ前の悪戯",
    desc: "夜更かしを叱りながら寝かしつける短い話。",
    lines: [
      "……まだスマホ、閉じないんですか？ 悪い子ですね。",
      "いいですよ、じゃあおやすみの代わりに、ひとつだけ小さな悪戯をしましょう。",
      "明日の朝起きたら、一番最初に「よく寝た、えらい」って自分に言ってあげてくださいね。",
      "守れなかったら、明日の診察で少し長めにお説教しますから。……それでは、おやすみなさい、{name}。"
    ]
  }
];

const TIMER_COMMENTS = {
  study: {
    start: "お勉強の時間ですね。完璧に覚えようとせず、まずは机に向かうところから始めましょうね。",
    done: "お疲れ様です、{name}。集中できていましたよ、えらいですね。少し目を休めておきましょうね。"
  },
  art: {
    start: "制作タイムですね。線がうまく引けなくても大丈夫。まずは楽しく手を動かしましょうね。",
    done: "わあ、よく描き進めましたね！ こだわり抜く{name}の手、とても好きですよ。水分補給も忘れずにね。"
  },
  exercise: {
    start: "体を動かす時間ですね。無理のない範囲で、気持ちいいと感じるところまでにしておきましょうね。",
    done: "よく動けましたねぇ、えらいです。血の巡りが良くなって、きっと気持ちも少し軽くなりますよ。"
  }
};

function todayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const DEFAULT_STATE = {
  nickname: "きみ",
  timeMode: "night",
  rain: false,
  autoPace: true,
  chat: [],
  moods: [],
  promisesDate: todayKey(),
  promises: [
    { id: 1, text: "コップ1杯の水を飲む", done: false },
    { id: 2, text: "肩をぐるっと回す", done: false }
  ],
  sessions: {} // { "2026-12-25": { study: 25, art: 15, exercise: 5 } }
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
    const parsed = JSON.parse(raw);
    const merged = { ...structuredClone(DEFAULT_STATE), ...parsed };
    // 日付が変わっていたら約束の完了状態をリセット
    if (merged.promisesDate !== todayKey()) {
      merged.promisesDate = todayKey();
      merged.promises = (merged.promises || []).map(p => ({ ...p, done: false }));
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
}

function formatLine(text) {
  return text.replaceAll("{name}", state.nickname || "きみ");
}

/* ===== 初期化 ===== */
function init() {
  initRain();
  applyTimeAndRain();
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
    enqueueLines(pickGreeting());
  }
}

/* ===== 時計・時間帯・雨・視線 ===== */
function updateClock() {
  const now = new Date();
  const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  document.getElementById("dateText").textContent = `${now.getMonth() + 1}/${now.getDate()}`;
  document.getElementById("weekdayText").textContent = weekdays[now.getDay()];
  document.getElementById("clockText").textContent =
    `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function applyTimeAndRain() {
  document.body.dataset.time = state.timeMode;
  document.body.dataset.rain = String(state.rain);
  const mode = TIME_MODES.find(m => m.id === state.timeMode) || TIME_MODES[3];
  document.getElementById("timeIcon").textContent = mode.icon;
  document.getElementById("timeLabel").textContent = mode.label;
  document.getElementById("rainLabel").textContent = state.rain ? "雨" : "晴";
}

function initRain() {
  const layer = document.getElementById("rainLayer");
  layer.innerHTML = "";
  for (let i = 0; i < 28; i++) {
    const drop = document.createElement("span");
    drop.className = "rain-drop";
    drop.style.left = `${Math.random() * 100}%`;
    drop.style.animationDuration = `${0.65 + Math.random() * 0.65}s`;
    drop.style.animationDelay = `${Math.random() * 1.4}s`;
    layer.appendChild(drop);
  }
}

function renderSprite(gaze = "front") {
  const img = document.getElementById("noahSpriteImg");
  const avatar = document.getElementById("noahCssAvatar");
  const src = CONFIG.SPRITES[gaze] || CONFIG.SPRITES.front;
  if (src) {
    img.src = src;
    img.classList.remove("hidden");
    avatar.classList.add("hidden");
  } else {
    img.classList.add("hidden");
    avatar.classList.remove("hidden");
  }
}

function startGazeLoop() {
  const stage = document.getElementById("noahStage");
  const badge = document.getElementById("sceneBadge");
  setInterval(() => {
    const toMonitor = Math.random() < 0.42;
    const gaze = toMonitor ? "monitor" : "front";
    stage.dataset.gaze = gaze;
    badge.textContent = toMonitor ? "カルテ確認中" : "こちらを見ています";
    renderSprite(gaze);
  }, 6000);
}

/* ===== チャット & 自動/タップ送り ===== */
function pickGreeting() {
  const pool = GREETINGS[state.timeMode] || GREETINGS.night;
  return [pool[Math.floor(Math.random() * pool.length)]];
}

function addMessage(role, text) {
  state.chat.push({ role, text: formatLine(text), at: new Date().toISOString() });
  if (state.chat.length > 100) state.chat = state.chat.slice(-100);
  saveState();
  renderChat();
}

function renderChat() {
  const box = document.getElementById("chatLog");
  box.innerHTML = "";
  state.chat.forEach(m => {
    const div = document.createElement("div");
    div.className = `msg ${m.role}`;
    div.textContent = m.text;
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
  document.getElementById("paceToggleBtn").textContent =
    state.autoPace ? "送り：自動(2秒)" : "送り：タップ";
  document.getElementById("tapHintText").textContent =
    queue.length > 0
      ? (state.autoPace ? "まもなく次のセリフが届きます…" : "タップして次のセリフへ ▸")
      : "ノアをタップしても話しかけられます";
}

function enqueueLines(lines, label = null) {
  if (label) addMessage("system", label);
  queue.push(...lines);
  clearTimeout(paceTimer);
  advanceQueue();
}

function advanceQueue() {
  if (queue.length === 0) {
    renderChat();
    return;
  }
  const next = queue.shift();
  addMessage("noah", next);
  if (state.autoPace && queue.length > 0) {
    paceTimer = setTimeout(advanceQueue, 2000);
  }
}

/* ===== 記録（気分・小さな約束） ===== */
function renderMoods() {
  const wrap = document.getElementById("moodHistory");
  const recent = state.moods.slice(-4).reverse();
  wrap.innerHTML = recent.length
    ? recent.map(m => `<div class="mini-list-item"><strong>${m.mood}</strong> ・ ${m.date} ${m.memo ? `／ ${m.memo}` : ""}</div>`).join("")
    : `<div class="mini-list-item">まだ記録がありません。</div>`;
}

function renderPromises() {
  const list = document.getElementById("promiseList");
  document.getElementById("promiseResetHint").textContent = `${state.promisesDate} 分`;
  list.innerHTML = "";
  state.promises.forEach(p => {
    const li = document.createElement("li");
    li.className = `promise-item ${p.done ? "done" : ""}`;
    li.innerHTML = `
      <input type="checkbox" ${p.done ? "checked" : ""} />
      <span></span>
      <button type="button" aria-label="削除">×</button>
    `;
    li.querySelector("span").textContent = p.text;
    li.querySelector("input").addEventListener("change", () => {
      p.done = !p.done;
      saveState();
      renderPromises();
    });
    li.querySelector("button").addEventListener("click", () => {
      state.promises = state.promises.filter(item => item.id !== p.id);
      saveState();
      renderPromises();
    });
    list.appendChild(li);
  });
}

/* ===== タイマー ===== */
function updateTimerUI() {
  const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
  const s = String(timerRemaining % 60).padStart(2, "0");
  document.getElementById("timerDisplay").textContent = `${m}:${s}`;
  document.getElementById("timerStartBtn").textContent = timerInterval ? "一時停止" : "開始する";
}

function recordSession(mode, minutes) {
  const key = todayKey();
  if (!state.sessions[key]) state.sessions[key] = { study: 0, art: 0, exercise: 0 };
  state.sessions[key][mode] = (state.sessions[key][mode] || 0) + minutes;
  saveState();
  renderChartAndReport();
}

function toggleTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    updateTimerUI();
    return;
  }
  document.getElementById("timerComment").textContent = formatLine(TIMER_COMMENTS[timerMode].start);
  timerInterval = setInterval(() => {
    timerRemaining--;
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      recordSession(timerMode, timerMinutes);
      const doneMsg = formatLine(TIMER_COMMENTS[timerMode].done);
      document.getElementById("timerComment").textContent = doneMsg;
      addMessage("noah", doneMsg);
      timerRemaining = timerMinutes * 60;
    }
    updateTimerUI();
  }, 1000);
  updateTimerUI();
}

/* ===== 直近7日グラフ & 週次レポート ===== */
function renderChartAndReport() {
  const wrap = document.getElementById("weeklyChart");
  wrap.innerHTML = "";
  const days = [];
  let maxTotal = 30;
  let totals = { study: 0, art: 0, exercise: 0 };

  for (let i = -6; i <= 0; i++) {
    const key = todayKey(i);
    const d = state.sessions[key] || { study: 0, art: 0, exercise: 0 };
    const sum = (d.study || 0) + (d.art || 0) + (d.exercise || 0);
    maxTotal = Math.max(maxTotal, sum);
    totals.study += d.study || 0;
    totals.art += d.art || 0;
    totals.exercise += d.exercise || 0;
    days.push({ label: key.slice(5).replace("-", "/"), ...d });
  }

  days.forEach(d => {
    const col = document.createElement("div");
    col.className = "bar-col";
    col.innerHTML = `
      <div class="bar-stack">
        <div class="bar-seg seg-study" style="height:${((d.study || 0) / maxTotal) * 100}%"></div>
        <div class="bar-seg seg-art" style="height:${((d.art || 0) / maxTotal) * 100}%"></div>
        <div class="bar-seg seg-exercise" style="height:${((d.exercise || 0) / maxTotal) * 100}%"></div>
      </div>
      <span class="bar-label">${d.label}</span>
    `;
    wrap.appendChild(col);
  });

  const all = totals.study + totals.art + totals.exercise;
  const report = all === 0
    ? `直近7日はまだ記録がこれからですね。{name}のペースで、まずは5分だけでも一緒に始めてみましょうね。`
    : `直近7日の合計は ${all}分（勉強 ${totals.study}分・イラスト ${totals.art}分・運動 ${totals.exercise}分）です。ちゃんと積み上げられていますよ。無理をしすぎた日は、早めに休んでおきましょうね。`;
  document.getElementById("weeklyReportText").textContent = formatLine(report);
}

/* ===== サイドストーリー ===== */
function renderStoryList() {
  const list = document.getElementById("storyList");
  list.innerHTML = "";
  STORIES.forEach(s => {
    const btn = document.createElement("button");
    btn.className = "story-item";
    btn.type = "button";
    btn.innerHTML = `<strong>${s.title}</strong><span>${s.desc}</span>`;
    btn.addEventListener("click", () => {
      document.getElementById("storyModal").classList.add("hidden");
      switchTab("chat");
      enqueueLines(s.lines, `サイドストーリー：${s.title}`);
    });
    list.appendChild(btn);
  });
}

/* ===== タッチリセット ===== */
function initCalmGrid() {
  const grid = document.getElementById("calmGrid");
  grid.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "calm-orb";
    btn.addEventListener("click", () => {
      if (!btn.classList.contains("lit")) return;
      calmCount++;
      document.getElementById("calmCount").textContent = calmCount;
      lightRandomOrb(i);
    });
    grid.appendChild(btn);
  }
  lightRandomOrb(-1);
}

function lightRandomOrb(prev) {
  const orbs = Array.from(document.querySelectorAll(".calm-orb"));
  orbs.forEach(o => o.classList.remove("lit"));
  let idx = Math.floor(Math.random() * orbs.length);
  if (idx === prev) idx = (idx + 1) % orbs.length;
  orbs[idx].classList.add("lit");
}

/* ===== タブ切替 & イベント ===== */
function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.toggle("active", p.id === `panel-${tabId}`);
  });
}

function bindEvents() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("timeCycleBtn").addEventListener("click", () => {
    const idx = TIME_MODES.findIndex(m => m.id === state.timeMode);
    state.timeMode = TIME_MODES[(idx + 1) % TIME_MODES.length].id;
    applyTimeAndRain();
    saveState();
  });

  document.getElementById("rainToggleBtn").addEventListener("click", () => {
    state.rain = !state.rain;
    applyTimeAndRain();
    saveState();
  });

  document.getElementById("noahStage").addEventListener("click", () => {
    document.getElementById("noahStage").dataset.gaze = "front";
    switchTab("chat");
    enqueueLines([RANDOM_LINES[Math.floor(Math.random() * RANDOM_LINES.length)]]);
  });

  document.getElementById("randomTalkBtn").addEventListener("click", () => {
    enqueueLines([RANDOM_LINES[Math.floor(Math.random() * RANDOM_LINES.length)]]);
  });

  document.getElementById("paceToggleBtn").addEventListener("click", () => {
    state.autoPace = !state.autoPace;
    saveState();
    renderChat();
    if (state.autoPace && queue.length > 0) {
      clearTimeout(paceTimer);
      paceTimer = setTimeout(advanceQueue, 2000);
    }
  });

  document.getElementById("chatLog").addEventListener("click", () => {
    if (!state.autoPace && queue.length > 0) advanceQueue();
  });

  // モーダル開閉
  document.getElementById("dateClipBtn").addEventListener("click", () => {
    document.getElementById("nicknameInput").value = state.nickname;
    document.getElementById("settingsModal").classList.remove("hidden");
  });
  document.getElementById("storyMenuBtn").addEventListener("click", () => {
    document.getElementById("storyModal").classList.remove("hidden");
  });
  document.getElementById("openCalmBtn").addEventListener("click", () => {
    document.getElementById("calmModal").classList.remove("hidden");
  });
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    });
  });

  // 気分記録
  document.querySelectorAll(".mood-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedMood = btn.dataset.mood;
      document.querySelectorAll(".mood-btn").forEach(b => b.classList.toggle("selected", b === btn));
    });
  });
  document.getElementById("saveMoodBtn").addEventListener("click", () => {
    const memo = document.getElementById("moodMemoInput").value.trim();
    const now = new Date();
    const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    state.moods.push({ mood: selectedMood, memo, date: stamp });
    document.getElementById("moodMemoInput").value = "";
    saveState();
    renderMoods();
    addMessage("noah", `今の気分は「${selectedMood}」ですね。ちゃんとカルテに書いておきましたよ、{name}。`);
  });

  // 約束追加
  document.getElementById("addPromiseBtn").addEventListener("click", () => {
    const input = document.getElementById("promiseInput");
    const text = input.value.trim();
    if (!text) return;
    state.promises.push({ id: Date.now(), text, done: false });
    input.value = "";
    saveState();
    renderPromises();
  });

  // タイマー操作
  document.querySelectorAll(".mode-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      if (timerInterval) return;
      timerMode = btn.dataset.mode;
      document.querySelectorAll(".mode-pill").forEach(b => b.classList.toggle("active", b === btn));
      document.getElementById("timerComment").textContent = formatLine(TIMER_COMMENTS[timerMode].start);
    });
  });
  document.querySelectorAll("#timerPresets .mini-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      if (timerInterval) return;
      timerMinutes = Number(btn.dataset.min);
      timerRemaining = timerMinutes * 60;
      document.querySelectorAll("#timerPresets .mini-pill").forEach(b => b.classList.toggle("active", b === btn));
      updateTimerUI();
    });
  });
  document.getElementById("timerStartBtn").addEventListener("click", toggleTimer);
  document.getElementById("timerResetBtn").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRemaining = timerMinutes * 60;
    updateTimerUI();
  });

  // 名前保存・バックアップ
  document.getElementById("saveNicknameBtn").addEventListener("click", () => {
    const val = document.getElementById("nicknameInput").value.trim();
    state.nickname = val || "きみ";
    saveState();
    document.getElementById("settingsModal").classList.add("hidden");
    addMessage("noah", `これからは「{name}」って呼べばいいですか？ 覚えましたよ。`);
  });

  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `noah-clinic-backup-${todayKey()}.json`;
    a.click();
  });

  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(reader.result) };
        saveState();
        applyTimeAndRain();
        renderChat();
        renderMoods();
        renderPromises();
        renderChartAndReport();
        document.getElementById("settingsModal").classList.add("hidden");
      } catch {
        alert("JSONの読み込みに失敗しました。");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("clearChatBtn").addEventListener("click", () => {
    state.chat = [];
    saveState();
    enqueueLines(pickGreeting());
    document.getElementById("settingsModal").classList.add("hidden");
  });
}

init();
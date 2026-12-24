const KEY = "noa_clinic_v2";
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

const STORIES = [
  {
    title: "雨の夜の閉院後",
    lines: [
      "嗚呼、もう閉院の時間は過ぎていますけど……。",
      "{name}さんの顔を見たら、もう少しだけ灯りをつけておきたくなりましたね。",
      "お薬は出しません。温かいお茶でも飲みながら、今日のことを教えてくださいね。"
    ]
  },
  {
    title: "インクのついた手",
    lines: [
      "ああ、また指先にインクがついていますね。",
      "悪い子ですねぇ、私より作品の方が大事みたいだ。",
      "今夜くらいは私の言うこと聞いて、筆を置いておきましょうね。"
    ]
  },
  {
    title: "嘘のうまい主治医",
    lines: [
      "私、都合のいい嘘をつくのは得意なんですよ。",
      "でも、{name}さんにだけは無理してる時に『無理ですね』って言うって決めてるんです。",
      "甘え下手なんですから、私くらいは正直でいましょうね。"
    ]
  },
  {
    title: "おやすみ前の悪戯",
    lines: [
      "こんな時間に起きてるのは、悪い子ですねぇ。",
      "診察代、高くつきますよ？ ……なんて、冗談です。",
      "今日はもう目を閉じて、私が寝かしつけてあげましょうね。"
    ]
  }
];

const defaultState = () => ({
  name: "",
  rain: false,
  pace: "auto",
  mood: "穏やか",
  habits: [
    { id: 1, text: "お水をひと口飲む", done: false },
    { id: 2, text: "5分だけ机や画面から離れる", done: false }
  ],
  logs: [],
  chat: [],
  workLog: {},
  resetDate: dayKey()
});

let state = loadState();
let pendingLines = [];
let paceTimer = null;
let turnTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const s = { ...defaultState(), ...parsed };
    if (s.resetDate !== dayKey()) {
      s.habits = s.habits.map(h => ({ ...h, done: false }));
      s.resetDate = dayKey();
    }
    return s;
  } catch {
    return defaultState();
  }
}
function saveState() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
const whoName = () => state.name || "きみ";

/* Environment & Noa gaze */
function getPeriod() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "day";
  if (h >= 17 && h < 19) return "evening";
  return "night";
}

function updateClockAndSky() {
  const now = new Date();
  document.getElementById("dateText").textContent =
    `${now.getMonth() + 1}/${now.getDate()} (${["日","月","火","水","木","金","土"][now.getDay()]})`;
  document.getElementById("clockText").textContent = now.toTimeString().slice(0, 5);
  document.getElementById("patientSub").textContent =
    state.name ? `${state.name}のカルテ・設定` : "診察室・設定";

  const period = getPeriod();
  const sky = document.getElementById("skyBackdrop");
  sky.className = `sky-backdrop ${period}`;
  document.getElementById("rainOverlay").classList.toggle("on", state.rain);
  document.getElementById("rainBtn").classList.toggle("rain-on", state.rain);
  const icons = { morning: "🌤", day: "☀", evening: "🌇", night: "🌙" };
  document.getElementById("weatherIcon").textContent = state.rain ? "☔" : icons[period];
  document.getElementById("weatherLabel").textContent = state.rain ? "雨" : period;
}

function setNoaGaze(mode) {
  const rig = document.getElementById("noaRig");
  const mon = document.getElementById("monitorText");
  rig.classList.remove("looking-monitor", "facing-user");
  if (mode === "monitor") {
    rig.classList.add("looking-monitor");
    mon.textContent = "LOG // CHECK";
  } else {
    rig.classList.add("facing-user");
    mon.textContent = "LISTENING";
  }
}

/* Chat with 2s auto or tap advance */
function renderChat() {
  const box = document.getElementById("chatStream");
  box.innerHTML = "";
  state.chat.slice(-40).forEach(m => {
    const d = document.createElement("div");
    d.className = `bubble ${m.role}`;
    d.textContent = m.text;
    box.appendChild(d);
  });
  box.scrollTop = box.scrollHeight;
}

function pushMessage(role, text) {
  state.chat.push({ role, text, at: Date.now() });
  saveState();
  renderChat();
}

function clearQueueTimers() {
  clearTimeout(paceTimer);
  clearTimeout(turnTimer);
  paceTimer = null;
}

function enqueueNoaLines(lines) {
  clearQueueTimers();
  pendingLines = lines.map(t => t.replaceAll("{name}", whoName()));
  setNoaGaze("user");
  stepNextLine();
}

function stepNextLine() {
  const tapEl = document.getElementById("tapAdvance");
  if (!pendingLines.length) {
    tapEl.hidden = true;
    turnTimer = setTimeout(() => setNoaGaze("monitor"), 2600);
    return;
  }
  const line = pendingLines.shift();
  pushMessage("noa", line);

  if (state.pace === "tap" && pendingLines.length > 0) {
    tapEl.hidden = false;
  } else {
    tapEl.hidden = true;
    if (pendingLines.length > 0) {
      paceTimer = setTimeout(stepNextLine, 2000);
    } else {
      turnTimer = setTimeout(() => setNoaGaze("monitor"), 2600);
    }
  }
}

function buildReply(input) {
  if (/疲|しんど|眠|つら/.test(input)) {
    return [
      "嗚呼、無理をしていましたね。",
      state.rain ? "雨の日は特に疲れが出ますから、今日は休んでおきましょうね。" : "肩の力を抜いて、お水をひと口飲んでくださいね。"
    ];
  }
  if (/褒め|えらい|頑張|終わ/.test(input)) {
    return [
      "よくやりましたね、{name}さん。",
      "ちゃんとここまで辿り着いたんですから、えらいですよ。"
    ];
  }
  if (/やる気|動け|描け|勉強/.test(input)) {
    return [
      "最初から完璧を目指さなくていいんですよ。",
      "『作業』タブで5分だけ触ってみましょうね。やめたくなったら休んでOKです。"
    ];
  }
  if (/夜更かし|眠れない/.test(input)) {
    return [
      "こんな時間まで起きているなんて、悪い子ですねぇ。",
      "続きは明日の診察に回しておきましょうね。"
    ];
  }
  if (/混乱|怖|不安|リセット/.test(input)) {
    return [
      "頭の中が騒がしい時は、考えなくて大丈夫ですよ。",
      "『鎮静』タブの光る丸を、ゆっくり押してみてくださいね。"
    ];
  }
  return [
    "ええ、聞いていますよ。",
    "その気持ちを言葉にしてくれただけでも、十分ですからね。"
  ];
}

/* Modes */
document.querySelectorAll(".mode-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".mode-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`panel-${btn.dataset.mode}`).classList.add("active");
    if (btn.dataset.mode === "report") renderReport();
  });
});

/* Pace & Story */
function syncPaceUI() {
  document.getElementById("paceAutoBtn").classList.toggle("active", state.pace === "auto");
  document.getElementById("paceTapBtn").classList.toggle("active", state.pace === "tap");
}
document.getElementById("paceAutoBtn").addEventListener("click", () => {
  state.pace = "auto";
  saveState();
  syncPaceUI();
  if (pendingLines.length) stepNextLine();
});
document.getElementById("paceTapBtn").addEventListener("click", () => {
  clearTimeout(paceTimer);
  state.pace = "tap";
  saveState();
  syncPaceUI();
  if (pendingLines.length) document.getElementById("tapAdvance").hidden = false;
});
document.getElementById("tapAdvance").addEventListener("click", stepNextLine);

let storyIdx = 0;
document.getElementById("storyBtn").addEventListener("click", () => {
  const st = STORIES[storyIdx % STORIES.length];
  storyIdx++;
  const pill = document.getElementById("storyPill");
  pill.textContent = `物語：${st.title}`;
  pill.hidden = false;
  enqueueNoaLines(st.lines);
});

/* Chat Input */
document.getElementById("chatForm").addEventListener("submit", e => {
  e.preventDefault();
  const inp = document.getElementById("chatInput");
  const val = inp.value.trim();
  if (!val) return;
  inp.value = "";
  pushMessage("user", val);
  enqueueNoaLines(buildReply(val));
});
document.querySelectorAll(".chip").forEach(c => {
  c.addEventListener("click", () => {
    const val = c.dataset.say;
    pushMessage("user", val);
    enqueueNoaLines(buildReply(val));
  });
});
document.getElementById("noaRig").addEventListener("click", () => {
  enqueueNoaLines([
    "嗚呼、呼ばれましたか。",
    "{name}さんの様子、ちゃんと見ていますからね。"
  ]);
});
document.getElementById("rainBtn").addEventListener("click", () => {
  state.rain = !state.rain;
  saveState();
  updateClockAndSky();
});

/* Habits & Mood */
document.querySelectorAll(".mood-btn").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".mood-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    state.mood = b.dataset.mood;
  });
});
document.getElementById("saveMoodBtn").addEventListener("click", () => {
  const memo = document.getElementById("moodMemo").value.trim();
  state.logs.unshift({
    date: dayKey(),
    time: new Date().toTimeString().slice(0, 5),
    mood: state.mood,
    memo
  });
  document.getElementById("moodMemo").value = "";
  saveState();
  renderLogs();
  enqueueNoaLines([
    "カルテに追記しておきましたよ。",
    state.mood === "しんどい"
      ? "今日は無理をしない処方にしておきましょうね。"
      : "良い記録ですね。このままいきましょう。"
  ]);
});

function renderHabits() {
  const box = document.getElementById("habitList");
  box.innerHTML = "";
  state.habits.forEach(h => {
    const row = document.createElement("div");
    row.className = `habit-row ${h.done ? "done" : ""}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = h.done;
    cb.addEventListener("change", () => {
      h.done = cb.checked;
      saveState();
      renderHabits();
      if (h.done) enqueueNoaLines([`『${h.text}』、できましたね。えらいですよ。`]);
    });
    const sp = document.createElement("span");
    sp.textContent = h.text;
    const del = document.createElement("button");
    del.className = "del-x";
    del.textContent = "×";
    del.addEventListener("click", () => {
      state.habits = state.habits.filter(x => x.id !== h.id);
      saveState();
      renderHabits();
    });
    row.append(cb, sp, del);
    box.appendChild(row);
  });
}
document.getElementById("habitForm").addEventListener("submit", e => {
  e.preventDefault();
  const inp = document.getElementById("habitInput");
  const val = inp.value.trim();
  if (!val) return;
  state.habits.push({ id: Date.now(), text: val, done: false });
  inp.value = "";
  saveState();
  renderHabits();
});
function renderLogs() {
  const box = document.getElementById("moodLogList");
  box.innerHTML = state.logs.slice(0, 5).map(l =>
    `<div class="log-row">${l.date} ${l.time} [${l.mood}] ${l.memo || ""}</div>`
  ).join("") || `<div class="muted-sm">まだ記録はありません。</div>`;
}

/* Timer (Study / Illust) */
let workType = "study";
let workMin = 25;
let remainSec = 25 * 60;
let timerId = null;

function syncTimerUI() {
  const m = String(Math.floor(remainSec / 60)).padStart(2, "0");
  const s = String(remainSec % 60).padStart(2, "0");
  document.getElementById("timerClock").textContent = `${m}:${s}`;
  const today = state.workLog[dayKey()] || { study: 0, illust: 0 };
  document.getElementById("timerSummary").textContent =
    `今日：勉強 ${today.study}分 / イラスト ${today.illust}分`;
}
document.querySelectorAll(".work-btn").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".work-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    workType = b.dataset.work;
  });
});
document.querySelectorAll(".preset-btn").forEach(b => {
  b.addEventListener("click", () => {
    clearInterval(timerId); timerId = null;
    document.getElementById("timerToggleBtn").textContent = "開始";
    document.querySelectorAll(".preset-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    workMin = Number(b.dataset.min);
    remainSec = workMin * 60;
    syncTimerUI();
  });
});
document.getElementById("timerToggleBtn").addEventListener("click", () => {
  const btn = document.getElementById("timerToggleBtn");
  if (timerId) {
    clearInterval(timerId); timerId = null;
    btn.textContent = "再開";
    return;
  }
  btn.textContent = "停止";
  timerId = setInterval(() => {
    remainSec--;
    if (remainSec <= 0) {
      clearInterval(timerId); timerId = null;
      remainSec = workMin * 60;
      btn.textContent = "開始";
      const d = dayKey();
      state.workLog[d] = state.workLog[d] || { study: 0, illust: 0 };
      state.workLog[d][workType] += workMin;
      saveState();
      syncTimerUI();
      enqueueNoaLines([
        workType === "illust" ? "イラスト制作、お疲れさまでした。" : "お勉強、お疲れさまでした。",
        `${workMin}分やり切りましたね。少し目を休めておきましょうね。`
      ]);
    }
    syncTimerUI();
  }, 1000);
});
document.getElementById("timerResetBtn").addEventListener("click", () => {
  clearInterval(timerId); timerId = null;
  remainSec = workMin * 60;
  document.getElementById("timerToggleBtn").textContent = "開始";
  syncTimerUI();
});

/* Graph & Weekly Report */
function renderReport() {
  const chart = document.getElementById("barChart");
  chart.innerHTML = "";
  let sumStudy = 0, sumIllust = 0;
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const k = dayKey(dt);
    const rec = state.workLog[k] || { study: 0, illust: 0 };
    sumStudy += rec.study;
    sumIllust += rec.illust;
    days.push({ label: `${dt.getMonth() + 1}/${dt.getDate()}`, ...rec });
  }
  const maxVal = Math.max(60, ...days.map(d => d.study + d.illust));
  days.forEach(d => {
    const col = document.createElement("div");
    col.className = "bar-col";
    const stack = document.createElement("div");
    stack.className = "bar-stack";
    const b1 = document.createElement("div");
    b1.className = "bar-study";
    b1.style.height = `${Math.round((d.study / maxVal) * 84)}px`;
    const b2 = document.createElement("div");
    b2.className = "bar-illust";
    b2.style.height = `${Math.round((d.illust / maxVal) * 84)}px`;
    stack.append(b1, b2);
    const lbl = document.createElement("div");
    lbl.className = "bar-lbl";
    lbl.textContent = d.label;
    col.append(stack, lbl);
    chart.appendChild(col);
  });

  document.getElementById("weeklyReport").innerHTML =
    `直近7日：<strong>勉強 ${sumStudy}分</strong> / <strong>イラスト ${sumIllust}分</strong><br>` +
    `ノアの所見：『${whoName()}さん、記録が残っていること自体が立派な前進ですよ。休んだ日も含めて、週報は合格です。』`;
}

/* Reset Mini-Game */
let lit = 0, resetCount = 0;
function initResetGrid() {
  const grid = document.getElementById("resetGrid");
  grid.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "reset-dot";
    b.addEventListener("click", () => {
      if (i !== lit) return;
      resetCount++;
      document.getElementById("resetCount").textContent = resetCount;
      if (resetCount % 10 === 0) enqueueNoaLines(["ゆっくり押せていますね。少し息を整えましょう。"]);
      moveLit();
    });
    grid.appendChild(b);
  }
  moveLit();
}
function moveLit() {
  const dots = document.querySelectorAll(".reset-dot");
  dots.forEach(d => d.classList.remove("lit"));
  lit = (lit + 1 + Math.floor(Math.random() * 8)) % 9;
  dots[lit].classList.add("lit");
}

/* Settings & JSON Backup */
const modal = document.getElementById("settingsModal");
document.getElementById("dateCard").addEventListener("click", () => {
  document.getElementById("nameInput").value = state.name;
  modal.hidden = false;
});
document.getElementById("closeModalBtn").addEventListener("click", () => { modal.hidden = true; });
document.getElementById("saveNameBtn").addEventListener("click", () => {
  state.name = document.getElementById("nameInput").value.trim();
  saveState();
  updateClockAndSky();
  modal.hidden = true;
  enqueueNoaLines([`承知しました。これからは${whoName()}さんとお呼びしますね。`]);
});
document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `noa-karte-${dayKey()}.json`;
  a.click();
});
document.getElementById("importFile").addEventListener("change", async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state = { ...defaultState(), ...parsed };
    saveState();
    renderChat(); renderHabits(); renderLogs(); syncTimerUI(); updateClockAndSky();
    modal.hidden = true;
  } catch { /* ignore invalid file */ }
});

/* Boot */
updateClockAndSky();
setInterval(updateClockAndSky, 30000);
syncPaceUI();
renderChat();
renderHabits();
renderLogs();
syncTimerUI();
initResetGrid();
setNoaGaze("monitor");
if (!state.chat.length) {
  enqueueNoaLines([
    "おかえりなさい、{name}さん。",
    "診察室はいつでも開けておきますからね。"
  ]);
}
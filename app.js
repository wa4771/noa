(() => {
  const STORAGE_KEY = "noah_clinic_v1";

  const DEFAULT_STATE = {
    nickname: "あかり",
    customImg: "",
    rainMode: false,
    condition: "normal", // normal | good | period | sick | low
    lastOpenedDate: "",
    lastGreetedPeriod: "",
    chatLog: [],
    moods: [], // { id, date, time, score, memo }
    todayPromises: [], // { id, text, done }
    tomorrowPromises: [], // { id, text, done }
    workLogs: {}, // "YYYY-MM-DD": { study: min, art: min, exercise: min }
    resetCount: 0,
    storyIndex: 0
  };

  let state = loadState();
  let selectedMoodScore = 3;

  // タイマー状態
  let timerMode = "study";
  let timerPresetMin = 15;
  let timerRemainingSec = 15 * 60;
  let timerElapsedSec = 0;
  let timerRunning = false;
  let timerOvertime = false;
  let timerInterval = null;

  // 視線・ミニゲーム
  let gazeInterval = null;
  let litOrbIndex = 4;

  // ---------------- ユーティリティ ----------------
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getDateKey(d = new Date()) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function getTimePeriod(hour = new Date().getHours()) {
    if (hour >= 5 && hour <= 11) return "morning";
    if (hour >= 12 && hour <= 16) return "day";
    if (hour >= 17 && hour <= 17) return "evening";
    return "night";
  }

  function getPeriodLabel(period) {
    return { morning: "朝", day: "昼", evening: "夕", night: "夜" }[period] || "夜";
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("保存に失敗しました", e);
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function formatName(text) {
    const name = (state.nickname || "あなた").trim();
    return text.replaceAll("{name}", name);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // 短い終了音（Web Audio API）
  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.46);
    } catch {}
  }

  // ---------------- シナリオプール ----------------
  const DIALOGUES = {
    morning: {
      greetings: [
        ["おはようございます。よく眠れましたか？", "良かった、きちんと起きられましたね。偉いですよ。"],
        ["おはようございます。今日の予定はいかがですか？", "無理のないペースでいきましょうね。"]
      ],
      pool: [
        ["朝の光が入ってきましたね。", "まずはお水を一口飲んでから始めましょう。"],
        ["寝癖、少しついてますよ。", "……ほら、直してあげますから動かないで。"],
        ["{name}さんが起きるのを待っていましたよ。", "朝ごはん、ちゃんと食べられそうですか？"],
        ["眠気が残っているみたいですね。", "深呼吸をひとつしたら、今日の約束を確認しましょう。"],
        ["冷えますから、羽織るものを忘れないでくださいね。", "体調管理も主治医の管轄ですから。"],
        ["今日の診察室は少し静かですね。", "あなたの声が聞こえると、ほっとします。"],
        ["焦らなくて大丈夫ですよ。", "午前中は小さなことから片付けていきましょう。"],
        ["目元、少し疲れてますね。", "無理そうなら、今日は短めのタイマーにしましょう。"],
        ["{name}さんのペース、ちゃんと記録しておきます。", "起きてくれただけで、もう十分偉いですよ。"],
        ["さあ、今日のカルテを開きましょうか。", "まずは一言だけでも教えてくださいね。"]
      ]
    },
    day: {
      greetings: [
        ["お昼休憩の時間ですね。", "午後に向けて体力を温存しましょうね。"],
        ["ちょうどいい時間に来ましたね。", "画面から目を離して、少し肩を回しましょう。"]
      ],
      pool: [
        ["午前中、よく頑張りましたね。", "午後は糖分か温かい飲み物を摂っておきましょう。"],
        ["集中しすぎると呼吸が浅くなりますよ。", "今ここで、ゆっくり息を吐いてくださいね。"],
        ["{name}さんの集中力、頼もしいです。", "でも、壊れてしまうまで走るのは禁止ですよ。"],
        ["午後の診察室は少し眠くなりますね。", "もし眠くなったら、無理せず目を閉じてください。"],
        ["作業の区切りはつきましたか？", "少しだけ雑談してから戻りましょうか。"],
        ["外の空気、どんな感じでしょうね。", "窓際で一息つくのも悪くないと思いますよ。"],
        ["偉いですよ、ちゃんとここまで来ましたね。", "残りは私と一緒に少しずつ進めましょう。"],
        ["肩に力が入ってますよ。", "……ほら、私がほぐしてあげたいくらいです。"],
        ["お昼のカルテは順調ですね。", "小さな約束、ひとつでも終わったら褒めますよ。"],
        ["{name}さんが笑ってくれると、午後の空気が軽くなります。", "さあ、もうひと踏ん張りしましょうね。"]
      ]
    },
    evening: {
      greetings: [
        ["夕暮れですね、そろそろ一息つきましょう。", "今日の疲れが溜まりきらないうちに診察しますね。"],
        ["外が染まってきましたよ。", "{name}さん、帰る支度はできていますか？"]
      ],
      pool: [
        ["夕方って、少しだけ心細くなりますよね。", "大丈夫、私がここにいますから。"],
        ["照明を落としたくなりますけど、手元は明るくしましょうね。", "目薬も忘れないでくださいね。"]
      ]
    },
    night: {
      greetings: [
        ["おかえりなさい、ひと段落着いたようですね。", "さあ診察をはじめましょう。今日は1日過ごしてみてどうでしたか？"],
        ["こんばんは、{name}さん。今日はいつもより遅かったですね。", "1日過ごしてみて、体調の変化などありましたか？"]
      ],
      pool: [
        ["{name}さんが頑張っているのは、私が記録に残していますから。", "心配しないで、結果はおまけみたいなものですよ。"],
        ["いい傾向ですね。", "ご褒美をあげましょうか。"],
        ["君は少し乱暴な人ですね。", "少しぐらい自分に優しくなさい？"],
        ["大丈夫、私がいますからね。", "さあ息をすって、吐いて。深呼吸は心を落ち着けますよ。"],
        ["君にはそんな悲しそうな顔をして欲しくはないのだけど、、、。", "さあおいで、診察から始めましょうね。"],
        ["夜の診察室は、少しだけ秘密めいていますね。", "今日あったこと、全部聞かせてくれますか？"],
        ["時計の針が進むのが早いですね。", "夜更かししすぎないように、私が止めておきます。"],
        ["冷えた指先、温めてあげましょうか。", "無理に強がらなくていいんですよ。"],
        ["積み上げた時間、ちゃんと残っています。", "今夜は自分を責めるのはお休みしましょうね。"],
        ["おつかれさま、{name}さん。", "ここまで辿り着いただけで、十分すぎるくらいです。"]
      ]
    }
  };

  const CONDITION_DIALOGUES = {
    good: [
      ["いい調子みたいですね。", "その勢いを活かして、好きなことを少しだけ進めましょう。"],
      ["{name}さんの表情、明るいですよ。", "調子がいい日こそ、記録に残しておきましょうね。"]
    ],
    period: [
      ["おなかのあたり、重たくないですか？", "今日は無理をしないで、温かい飲み物を用意しましょうね。"],
      ["そういう日は、予定を半分にしてもいいんですよ。", "私がカルテに『安静推奨』って書いておきますから。"]
    ],
    sick: [
      ["少し熱っぽかったり、だるかったりしますか？", "画面を閉じて横になるのも、立派な治療ですよ。"],
      ["無理して笑わなくていいんです。", "水分をとって、今日は早めに休みましょうね。"]
    ],
    low: [
      ["心が沈んでいるときは、言葉も重くなりますよね。", "黙ったままでも構いません。そばにいますから。"],
      ["大丈夫、私がいますからね。", "今は考え込まず、タッチリセットで指先だけ動かしましょう。"]
    ]
  };

  const SIDE_STORIES = [
    // 3. 嘘のうまい主治医
    [
      "……本当に、大丈夫なんですか？",
      "{name}さんって、嘘をつくときに少しだけ目が泳ぎますよね。可愛いですけど、主治医にはお見通しですよ。",
      "……まあ、私も人のことは言えませんけどね。",
      "大丈夫、私がそばにいますから。今はもう、全部私に預けてしまいましょうね。"
    ],
    // 4. おやすみ前の悪戯
    [
      "まだ起きているんですか？……悪い子ですね。",
      "画面を閉じないといけない時間だと思いますけど、どうしてもと言うなら、あと5分だけお話ししましょうか。",
      "……その代わり、5分経ったら素直に目を閉じるって約束してください。",
      "いい子ですね。さあ、息を吸って、吐いて……。今夜くらいは、いい夢が見られますように。"
    ],
    // 1. 雨の夜の閉院後
    [
      "雨、強くなってきましたね。……受付の鍵は、もう閉めてきました。",
      "{name}さん、今日は帰りたくないって顔をしてますよ。無理に笑わなくていいんです。",
      "……仕方ないですね。少しだけ、ここで雨宿りしていきましょうか。診察時間外ですけど、私の特権ということで。",
      "ほら、もう少しこっちに来てください。肩、少し冷えてますよ。温まるまで、帰してあげませんから。"
    ],
    // 2. インクのついた手
    [
      "……手、見せてください。",
      "ああ、やっぱり。袖口にも、指先にも、たくさんインクがついてますね。",
      "頑張った証拠なのはわかってますけど、君は少し乱暴な人ですね。少しぐらい自分に優しくなさい？",
      "……ほら、動かないで。濡れタオルで拭いてあげますから。ついでに、その疲れ切った頭も撫でておきますね。"
    ]
  ];

  // ---------------- 日付・時間帯・約束引継 ----------------
  function checkDateRolloverAndGreet() {
    const now = new Date();
    const todayKey = getDateKey(now);
    const period = getTimePeriod(now.getHours());

    if (state.lastOpenedDate && state.lastOpenedDate !== todayKey) {
      // 明日の小さな約束 → 今日の小さな約束へ自動引継
      const carried = state.tomorrowPromises.map(p => ({ ...p, done: false }));
      state.todayPromises = [...carried, ...state.todayPromises];
      state.tomorrowPromises = [];
      pushSystemMessage("日付が変わりました。「明日の小さな約束」を今日へ引き継ぎました。");
    }

    state.lastOpenedDate = todayKey;

    if (state.lastGreetedPeriod !== period) {
      state.lastGreetedPeriod = period;
      const pack = DIALOGUES[period] || DIALOGUES.night;
      const greetingLines = pickRandom(pack.greetings);
      playLinesSequentially(greetingLines);
    }

    saveState();
  }

  function updateClockAndEnvironment() {
    const now = new Date();
    const period = getTimePeriod(now.getHours());
    const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

    document.getElementById("date-weekday").textContent = weekdays[now.getDay()];
    document.getElementById("date-main").textContent = `${now.getMonth() + 1}/${now.getDate()}`;
    document.getElementById("clock-display").textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    document.getElementById("time-period-badge").textContent = getPeriodLabel(period);

    document.body.classList.remove("time-morning", "time-day", "time-evening", "time-night");
    document.body.classList.add(`time-${period}`);

    document.body.classList.toggle("rain-mode", Boolean(state.rainMode));
    document.getElementById("weather-icon").textContent = state.rainMode ? "🌧" : "☀";
    document.getElementById("weather-label").textContent = state.rainMode ? "雨" : "晴れ";
  }

  // ---------------- チャット表示（LINE風2分割テンポ） ----------------
  function pushSystemMessage(text) {
    state.chatLog.push({ sender: "system", text, time: formatNowHM() });
    saveState();
    renderChat();
  }

  function formatNowHM() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function playLinesSequentially(lines, delayMs = 1100) {
    lines.forEach((raw, idx) => {
      setTimeout(() => {
        state.chatLog.push({
          sender: "noah",
          text: formatName(raw),
          time: formatNowHM()
        });
        if (state.chatLog.length > 120) state.chatLog.shift();
        saveState();
        renderChat();
      }, idx * delayMs);
    });
  }

  function renderChat() {
    const logEl = document.getElementById("chat-log");
    logEl.innerHTML = state.chatLog.map(m => {
      if (m.sender === "system") {
        return `<div class="msg-row system"><div class="msg-bubble">${escapeHtml(m.text)}</div></div>`;
      }
      return `
        <div class="msg-row noah">
          <div class="msg-bubble">${escapeHtml(m.text)}</div>
          <div class="msg-meta">ノア · ${m.time}</div>
        </div>
      `;
    }).join("");
    logEl.scrollTop = logEl.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function triggerConversation() {
    const period = getTimePeriod();
    if (state.condition !== "normal" && CONDITION_DIALOGUES[state.condition]) {
      playLinesSequentially(pickRandom(CONDITION_DIALOGUES[state.condition]));
      return;
    }
    const pool = (DIALOGUES[period] || DIALOGUES.night).pool;
    playLinesSequentially(pickRandom(pool));
  }

  function triggerSideStory() {
    const story = SIDE_STORIES[state.storyIndex % SIDE_STORIES.length];
    state.storyIndex += 1;
    saveState();
    playLinesSequentially(story, 1450);
  }

  // ---------------- ノアの視線切替 ----------------
  function startGazeLoop() {
    const sprite = document.getElementById("noah-sprite");
    gazeInterval = setInterval(() => {
      const toMonitor = Math.random() < 0.28;
      sprite.classList.toggle("is-looking-monitor", toMonitor);
      sprite.classList.toggle("is-looking-user", !toMonitor);
    }, 5500);
  }

  // ---------------- カルテ（気分・約束） ----------------
  function renderMoods() {
    const ul = document.getElementById("mood-history-list");
    const labels = { 5: "☀ 穏やか", 4: "🙂 良い", 3: "☁ 普通", 2: "🌧 疲れ", 1: "🌙 しんどい" };
    ul.innerHTML = state.moods.slice(0, 8).map(m => `
      <li class="record-item">
        <span><strong>${labels[m.score] || "普通"}</strong> ${m.memo ? `— ${escapeHtml(m.memo)}` : ""}</span>
        <span class="date-sub">${m.date} ${m.time}</span>
      </li>
    `).join("");
  }

  function renderPromises() {
    const renderList = (elId, list, key) => {
      const ul = document.getElementById(elId);
      ul.innerHTML = list.map(item => `
        <li class="check-item ${item.done ? "done" : ""}">
          <span onclick="window.__togglePromise('${key}','${item.id}')" style="cursor:pointer;flex:1;">
            ${item.done ? "☑" : "☐"} ${escapeHtml(item.text)}
          </span>
          <button class="icon-btn" onclick="window.__deletePromise('${key}','${item.id}')" aria-label="削除">×</button>
        </li>
      `).join("");
    };
    renderList("today-promise-list", state.todayPromises, "todayPromises");
    renderList("tomorrow-promise-list", state.tomorrowPromises, "tomorrowPromises");
  }

  window.__togglePromise = (key, id) => {
    state[key] = state[key].map(p => p.id === id ? { ...p, done: !p.done } : p);
    saveState();
    renderPromises();
  };

  window.__deletePromise = (key, id) => {
    state[key] = state[key].filter(p => p.id !== id);
    saveState();
    renderPromises();
  };

  // ---------------- タイマー（超過継続も記録） ----------------
  function updateTimerDisplay() {
    const el = document.getElementById("timer-display");
    if (!timerOvertime) {
      const m = Math.floor(timerRemainingSec / 60);
      const s = timerRemainingSec % 60;
      el.textContent = `${pad2(m)}:${pad2(s)}`;
    } else {
      const overSec = timerElapsedSec - timerPresetMin * 60;
      const m = Math.floor(overSec / 60);
      const s = overSec % 60;
      el.textContent = `+${pad2(m)}:${pad2(s)}`;
    }
  }

  function recordWorkMinutes(minutes) {
    if (minutes <= 0) return;
    const key = getDateKey();
    if (!state.workLogs[key]) {
      state.workLogs[key] = { study: 0, art: 0, exercise: 0 };
    }
    state.workLogs[key][timerMode] = (state.workLogs[key][timerMode] || 0) + minutes;
    saveState();
  }

  function finishAndRecordTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;

    const mins = Math.max(1, Math.round(timerElapsedSec / 60));
    recordWorkMinutes(mins);

    const modeLabel = { study: "お勉強", art: "イラスト制作", exercise: "運動" }[timerMode];
    pushSystemMessage(`${modeLabel}を${mins}分記録しました。`);
    playLinesSequentially([
      `偉いですよ、${modeLabel}を${mins}分続けられましたね。`,
      "お疲れ様でした。少しだけ目を休めてくださいね。"
    ]);

    timerOvertime = false;
    timerElapsedSec = 0;
    timerRemainingSec = timerPresetMin * 60;
    document.getElementById("timer-status").textContent = "記録しました。次も一緒にいきましょう。";
    updateTimerDisplay();
    renderReports();
  }

  // ---------------- タッチリセット ----------------
  function initResetBoard() {
    const board = document.getElementById("reset-board");
    board.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "reset-orb" + (i === litOrbIndex ? " lit" : "");
      btn.addEventListener("click", () => {
        if (i !== litOrbIndex) return;
        state.resetCount += 1;
        document.getElementById("reset-count").textContent = state.resetCount;
        let next = Math.floor(Math.random() * 9);
        if (next === litOrbIndex) next = (next + 1) % 9;
        litOrbIndex = next;
        saveState();
        initResetBoard();
      });
      board.appendChild(btn);
    }
    document.getElementById("reset-count").textContent = state.resetCount;
  }

  // ---------------- レポート（7日グラフ・週次・1ヶ月メンタルの波） ----------------
  function renderReports() {
    const chart = document.getElementById("weekly-chart");
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getDateKey(d);
      const log = state.workLogs[key] || { study: 0, art: 0, exercise: 0 };
      days.push({ key, label: `${d.getMonth() + 1}/${d.getDate()}`, ...log });
    }

    const maxTotal = Math.max(60, ...days.map(d => d.study + d.art + d.exercise));
    chart.innerHTML = days.map(d => {
      const total = d.study + d.art + d.exercise;
      const hPct = Math.round((total / maxTotal) * 100);
      const sPct = total ? (d.study / total) * 100 : 0;
      const aPct = total ? (d.art / total) * 100 : 0;
      const ePct = total ? (d.exercise / total) * 100 : 0;
      return `
        <div class="bar-col" title="${d.label}: 勉強${d.study}m / イラスト${d.art}m / 運動${d.exercise}m">
          <div class="bar-stack" style="height:${Math.max(6, hPct)}%;">
            <div class="bar-seg study" style="height:${sPct}%;"></div>
            <div class="bar-seg art" style="height:${aPct}%;"></div>
            <div class="bar-seg exercise" style="height:${ePct}%;"></div>
          </div>
          <span class="bar-label">${d.label.slice(2)}</span>
        </div>
      `;
    }).join("");

    const sumStudy = days.reduce((a, b) => a + b.study, 0);
    const sumArt = days.reduce((a, b) => a + b.art, 0);
    const sumEx = days.reduce((a, b) => a + b.exercise, 0);
    document.getElementById("weekly-report-text").textContent =
      `直近7日の合計：お勉強 ${sumStudy}分／イラスト ${sumArt}分／運動 ${sumEx}分。\n` +
      `主治医コメント：${formatName("{name}")}さん、積み上げは裏切りません。少しでも動けた日があれば満点ですよ。`;

    // 1ヶ月メンタルの波
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentMoods = state.moods
      .filter(m => new Date(`${m.date.replaceAll("/", "-")}T${m.time}`).getTime() >= cutoff)
      .slice()
      .reverse();

    const moodChart = document.getElementById("monthly-mood-chart");
    if (recentMoods.length === 0) {
      moodChart.innerHTML = `<span class="date-sub">まだ1ヶ月分の気分記録がありません。</span>`;
      document.getElementById("monthly-mood-summary").textContent = "カルテタブから気分をワンタップで残してみてくださいね。";
    } else {
      moodChart.innerHTML = recentMoods.map(m =>
        `<div class="mood-bar" style="height:${(m.score / 5) * 100}%;" title="${m.date} ${m.time}: ${m.score}/5"></div>`
      ).join("");
      const avg = (recentMoods.reduce((a, b) => a + b.score, 0) / recentMoods.length).toFixed(1);
      document.getElementById("monthly-mood-summary").textContent =
        `過去30日の記録数：${recentMoods.length}件 ／ 平均スコア：${avg} / 5.0\n` +
        `波があって当然です。低い日があっても、ちゃんと戻ってきていますよ。`;
    }
  }

  // ---------------- イベント登録 ----------------
  function bindEvents() {
    // タブ切替
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
        if (btn.dataset.tab === "report") renderReports();
      });
    });

    // 会話・サイドストーリー・おやすみ
    document.getElementById("talk-next-btn").addEventListener("click", triggerConversation);
    document.getElementById("noah-tap-area").addEventListener("click", triggerConversation);
    document.getElementById("side-story-btn").addEventListener("click", triggerSideStory);
    document.getElementById("goodnight-btn").addEventListener("click", () => {
      playLinesSequentially([
        `おやすみなさい、${formatName("{name}")}。`,
        "今夜くらいは、余計なこと考えずに目を閉じてくださいね。"
      ]);
    });

    // 状態ピル
    document.querySelectorAll(".cond-pill").forEach(pill => {
      pill.addEventListener("click", () => {
        const c = pill.dataset.condition;
        state.condition = state.condition === c ? "normal" : c;
        document.querySelectorAll(".cond-pill").forEach(p =>
          p.classList.toggle("active", p.dataset.condition === state.condition)
        );
        saveState();
        triggerConversation();
      });
    });

    // 雨モード切替
    document.getElementById("toggle-rain-btn").addEventListener("click", () => {
      state.rainMode = !state.rainMode;
      saveState();
      updateClockAndEnvironment();
    });

    // 気分記録
    document.querySelectorAll(".mood-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedMoodScore = Number(btn.dataset.mood);
        document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });

    document.getElementById("save-mood-btn").addEventListener("click", () => {
      const memo = document.getElementById("mood-memo-input").value.trim();
      const now = new Date();
      state.moods.unshift({
        id: String(Date.now()),
        date: `${now.getFullYear()}/${pad2(now.getMonth() + 1)}/${pad2(now.getDate())}`,
        time: formatNowHM(),
        score: selectedMoodScore,
        memo
      });
      document.getElementById("mood-memo-input").value = "";
      saveState();
      renderMoods();
      renderReports();
      pushSystemMessage("気分をカルテに記録しました。");
    });

    // 約束追加
    const addPromise = (inputId, key) => {
      const input = document.getElementById(inputId);
      const text = input.value.trim();
      if (!text) return;
      state[key].push({ id: String(Date.now()), text, done: false });
      input.value = "";
      saveState();
      renderPromises();
    };
    document.getElementById("add-today-promise-btn").addEventListener("click", () => addPromise("today-promise-input", "todayPromises"));
    document.getElementById("add-tomorrow-promise-btn").addEventListener("click", () => addPromise("tomorrow-promise-input", "tomorrowPromises"));

    // タイマー
    document.querySelectorAll(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        timerMode = btn.dataset.mode;
        document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    document.querySelectorAll(".preset-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        timerPresetMin = Number(btn.dataset.min);
        document.querySelectorAll(".preset-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        clearInterval(timerInterval);
        timerRunning = false;
        timerOvertime = false;
        timerElapsedSec = 0;
        timerRemainingSec = timerPresetMin * 60;
        document.getElementById("timer-status").textContent = "準備できていますよ。";
        updateTimerDisplay();
      });
    });

    document.getElementById("timer-start-btn").addEventListener("click", () => {
      if (timerRunning) return;
      timerRunning = true;
      document.getElementById("timer-status").textContent = "集中中…そのまま続けても記録されます。";
      timerInterval = setInterval(() => {
        timerElapsedSec += 1;
        if (timerRemainingSec > 0) {
          timerRemainingSec -= 1;
          if (timerRemainingSec === 0) {
            playChime();
            timerOvertime = true;
            document.getElementById("timer-status").textContent = "終了時間です！継続中もカウントしています。";
          }
        }
        updateTimerDisplay();
      }, 1000);
    });

    document.getElementById("timer-pause-btn").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerRunning = false;
      document.getElementById("timer-status").textContent = "一時停止中。";
    });

    document.getElementById("timer-finish-btn").addEventListener("click", finishAndRecordTimer);

    // 設定・バックアップモーダル
    const modal = document.getElementById("settings-modal");
    document.getElementById("open-settings-btn").addEventListener("click", () => {
      document.getElementById("nickname-input").value = state.nickname;
      document.getElementById("custom-img-input").value = state.customImg;
      modal.classList.remove("hidden");
    });
    const closeModal = () => modal.classList.add("hidden");
    document.getElementById("close-settings-btn").addEventListener("click", closeModal);
    document.getElementById("close-settings-backdrop").addEventListener("click", closeModal);

    document.getElementById("save-nickname-btn").addEventListener("click", () => {
      const v = document.getElementById("nickname-input").value.trim();
      if (v) state.nickname = v;
      saveState();
      pushSystemMessage(`呼び方を「${state.nickname}さん」に設定しました。`);
    });

    document.getElementById("save-img-btn").addEventListener("click", () => {
      const path = document.getElementById("custom-img-input").value.trim();
      state.customImg = path;
      saveState();
      applyCustomImg();
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noah-clinic-backup-${getDateKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("import-json-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          state = { ...structuredClone(DEFAULT_STATE), ...parsed };
          saveState();
          applyCustomImg();
          renderChat();
          renderMoods();
          renderPromises();
          renderReports();
          initResetBoard();
          updateClockAndEnvironment();
          pushSystemMessage("バックアップを復元しました。");
          closeModal();
        } catch {
          alert("JSONの読み込みに失敗しました。");
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("clear-data-btn").addEventListener("click", () => {
      if (!confirm("カルテと記録をすべて初期化しますか？")) return;
      localStorage.removeItem(STORAGE_KEY);
      state = structuredClone(DEFAULT_STATE);
      location.reload();
    });
  }

  function applyCustomImg() {
    const img = document.getElementById("noah-custom-img");
    const avatar = document.querySelector(".noah-css-avatar");
    if (state.customImg) {
      img.src = state.customImg;
      img.classList.remove("hidden");
      avatar.classList.add("hidden");
    } else {
      img.classList.add("hidden");
      avatar.classList.remove("hidden");
    }
  }

  // ---------------- 初期化 ----------------
  bindEvents();
  applyCustomImg();
  updateClockAndEnvironment();
  setInterval(updateClockAndEnvironment, 15000);
  checkDateRolloverAndGreet();
  renderChat();
  renderMoods();
  renderPromises();
  updateTimerDisplay();
  initResetBoard();
  renderReports();
  startGazeLoop();
})();
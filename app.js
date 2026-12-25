(() => {
  const STORAGE_KEY = "noah_clinic_state_v1";

  const defaultState = () => ({
    nickname: "あなた",
    lastDateKey: todayKey(),
    rainMode: false,
    timeOverride: "auto", // auto | morning | day | evening | night
    autoAdvance: true,
    moodLogs: [], // { date, time, mood, memo }
    todayPromises: [], // { id, text, done }
    tomorrowPromises: [], // { id, text, done }
    workLogs: {}, // { "YYYY-MM-DD": { study: 0, art: 0, exercise: 0 } }
    calmCount: 0,
    chatHistory: []
  });

  function todayKey(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  let state = loadState();
  let queue = [];
  let autoTimer = null;
  let timerMode = "study";
  let timerSeconds = 25 * 60;
  let timerRunning = false;
  let timerInterval = null;
  let selectedMood = 4;
  let activeOrbIndex = 4;

  const $ = (id) => document.getElementById(id);
  const nameOf = () => `${state.nickname || "あなた"}さん`;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // 日替わりで「明日の小さな約束」を「今日の小さな約束」へ引き継ぐ
  function rolloverDailyPromises() {
    const current = todayKey();
    if (state.lastDateKey !== current) {
      const carried = (state.tomorrowPromises || []).map((p) => ({
        id: Date.now() + Math.random(),
        text: p.text,
        done: false
      }));
      state.todayPromises = carried;
      state.tomorrowPromises = [];
      state.lastDateKey = current;
      saveState();
    }
  }

  function getPeriod() {
    if (state.timeOverride !== "auto") return state.timeOverride;
    const h = new Date().getHours();
    if (h >= 5 && h <= 11) return "morning";
    if (h >= 12 && h <= 16) return "day";
    if (h === 17) return "evening";
    return "night";
  }

  const PERIOD_LABEL = { morning: "朝", day: "昼", evening: "夕", night: "夜" };

  const GREETINGS = {
    morning: (n) => `おはようございます。良かった、きちんと起きられましたね。偉いですよ、${n}。`,
    day: (n) => `お昼休憩の時間ですね。午後に向けて体力を温存しましょうね、${n}。`,
    evening: (n) => `夕方ですね。少し肩の力を抜いて、私の顔を見てくださいね、${n}。`,
    night: (n) => `おかえりなさい、ひと段落着いたようですね。さあ診察をはじめましょう。今日は1日過ごしてみてどうでしたか？`
  };

  const PERIOD_LINES = {
    morning: [
      "寝癖が少しついていますよ。……嗚呼、そういうところも嫌いじゃないですけどね。",
      "白湯を一口飲んでから、今日の予定を聞かせてくださいね。",
      "眠気が残っているなら、あと三分だけ私の声を聞いていていいですよ。",
      "朝の光は少し眩しいでしょう。カーテンを少し絞っておきましょうね。",
      "無理に完璧を目指さなくて大丈夫です。起きられただけで十分ですよ。",
      "朝食を抜くのは悪い子ですね。何か少しでもお腹に入れてくださいね。",
      "今日の血圧も悪くなさそうです。さあ、いってらっしゃいの準備をしましょう。",
      "少し冷えますから、羽織るものを忘れないでくださいね。",
      "頑張っているのは私が記録に残していますから。心配しないでくださいね。",
      "おはようのキス……の代わりに、おでこに指先だけ触れておきますね。"
    ],
    day: [
      "午後の集中力は、休憩の質で決まりますからね。今は休んでおきましょうね。",
      "画面から目を離して、遠くを眺めてくださいね。目が疲れていますよ。",
      "甘いものを少し摂るのも処方のうちです。罪悪感は置いていきましょうね。",
      "昼下がりは少し眠くなりますよね。椅子に深くもたれていいですよ。",
      "午後の予定が重くても、私がここで待っていますから大丈夫です。",
      "水分補給を忘れずに。喉が渇く前に一口どうぞ。",
      "肩が上がっていますよ。すっと下ろして、息を吐きましょうね。",
      "少しだけ雑談しませんか？診察の合間くらい、甘えてもいいんですよ。",
      "やり残したことがあっても、今この時間は休む時間です。",
      "いい調子を維持できていますね。このまま無理のないペースでいきましょう。"
    ],
    evening: [
      "日が落ちると、診察室の輪郭が少しだけ柔らかくなりますね。",
      "今日の疲れを明日に持ち越さないよう、今のうちにほぐしておきましょうね。",
      "帰り道、冷たい風に当たっていませんか？",
      "夕焼けを見る余裕はありましたか。少しでも息抜きができていたら嬉しいです。",
      "そろそろ照明を落とす準備をしましょうか。",
      "君は少し乱暴な人ですね。少しぐらい自分に優しくなさい？",
      "お疲れさまです。カルテの余白に、今日の頑張りを書き足しておきましたよ。",
      "お腹が空いているなら、温かいスープでも飲みましょうね。",
      "誰かの期待に応え続ける必要はありませんよ。ここでは私だけを見ていて。",
      "夜の診察の前に、少しだけ甘やかしてあげましょうか。"
    ],
    night: [
      "こんばんは、${n}。今日はいつもより遅かったですね。1日過ごしてみて、体調の変化などありましたか？",
      "頑張っているのは私が記録に残していますから。心配しないで、結果はおまけみたいなものですよ。",
      "いい傾向ですね。ご褒美をあげましょうか。",
      "偉いですよ。ちゃんとここまで辿り着きましたね。",
      "君は少し乱暴な人ですね。少しぐらい自分に優しくなさい？",
      "大丈夫、私がいますからね。さあ息をすって、吐いて。深呼吸は心を落ち着けますよ。",
      "君にはそんな悲しそうな顔をして欲しくはないのだけど……。",
      "さあおいで、診察から始めましょうね。",
      "悪い子ですね、まだ起きているんですか？そろそろ休んでおきましょうね。",
      "外は静かになりましたね。今夜だけは、私に預けてしまいましょう。"
    ]
  };

  const CONDITION_LINES = {
    good: [
      "いい傾向ですね。ご褒美をあげましょうか。",
      "表情が明るいですよ。この調子を無理のない範囲で保っていきましょうね。"
    ],
    period: [
      "お腹や腰が重たいのでしょう。無理に動かず、温かくしておきましょうね。",
      "そういう日は甘えていいんですよ。鎮痛剤や白湯も用意してありますからね。"
    ],
    sick: [
      "顔色が少し冴えませんね。今日は予定を削って、横になることを優先しましょうね。",
      "熱を測りましょうか。そばにいますから、安心して目を閉じてくださいね。"
    ],
    low: [
      "君にはそんな悲しそうな顔をして欲しくはないのだけど……。",
      "大丈夫、私がいますからね。さあ息をすって、吐いて。深呼吸は心を落ち着けますよ。"
    ]
  };

  const STORIES = {
    rain: [
      { type: "narration", text: "― 閉院のベルが鳴ったあと、窓を打つ雨音だけが強くなる。" },
      { text: "傘を貸すと言いましたけれど……この雨では、帰さない理由ができてしまいましたね。" },
      { text: "濡れた髪、タオルで拭いておきましょうね。風邪をひかせたら私の責任になりますから。" },
      { text: "もう少しだけ、私の傍にいてくださいね。悪い子ですね、もう逃げられませんよ。" }
    ],
    ink: [
      { type: "narration", text: "― 指先にインクやペンの跡を残したまま、診察室の扉が開く。" },
      { text: "君は少し乱暴な人ですね。自分の手くらい、もう少し労わってあげてください。" },
      { text: "ほら、消毒とクリームで綺麗にしておきましょうね。……頑張っているのは、私が記録に残していますから。" }
    ],
    lie: [
      { type: "narration", text: "― 「大丈夫です」と笑う手首に、ノアが静かに指先を添える。" },
      { text: "私に嘘をついても無駄ですよ。脈も、目の泳ぎ方も、全部わかってしまいますから。" },
      { text: "……本当は、私も君を帰したくなくて嘘をついているんですけどね。内緒ですよ。" }
    ],
    night: [
      { type: "narration", text: "― 照明を落とした診察室で、聴診器がひんやりと胸元に触れる。" },
      { text: "悪い子ですね、まだ起きているんですか？おやすみ前の悪戯、付き合ってくれますか。" },
      { text: "さあ、息を吸って、吐いて。いい子にできたら、ご褒美をあげましょうか。" }
    ]
  };

  function updateClockAndScene() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const weeks = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    $("dateYearMonth").textContent = `${y}.${m}`;
    $("dateDayWeek").textContent = `${d} ${weeks[now.getDay()]}`;
    $("liveClock").textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const period = getPeriod();
    document.body.classList.remove("time-morning", "time-day", "time-evening", "time-night");
    document.body.classList.add(`time-${period}`);
    $("timePeriodBadge").textContent = PERIOD_LABEL[period];

    document.body.classList.toggle("rain-on", !!state.rainMode);
    $("rainToggleBtn").textContent = `雨: ${state.rainMode ? "ON" : "OFF"}`;
    $("timeOverrideBtn").textContent = `時間: ${state.timeOverride === "auto" ? "自動" : PERIOD_LABEL[state.timeOverride]}`;
  }

  function pushMessage(text, type = "noah") {
    state.chatHistory.push({ text, type, at: Date.now() });
    if (state.chatHistory.length > 80) state.chatHistory.shift();
    saveState();
    renderChat();
    lookAtUser();
  }

  function renderChat() {
    const log = $("chatLog");
    log.innerHTML = "";
    state.chatHistory.forEach((msg) => {
      const div = document.createElement("div");
      div.className = `bubble ${msg.type === "narration" ? "narration" : ""}`;
      div.textContent = msg.text;
      log.appendChild(div);
    });
    log.scrollTop = log.scrollHeight;
  }

  function lookAtUser() {
    const head = $("noahHead");
    head.classList.remove("looking-monitor");
    clearTimeout(lookAtUser._t);
    lookAtUser._t = setTimeout(() => head.classList.add("looking-monitor"), 6500);
  }

  function startBlinkLoop() {
    setInterval(() => {
      const eyes = $("noahEyes");
      eyes.classList.add("blink");
      setTimeout(() => eyes.classList.remove("blink"), 150);
    }, 4200);
  }

  function enqueuePeriodConversation() {
    const period = getPeriod();
    const n = nameOf();
    const greeting = GREETINGS[period](n);
    const pool = PERIOD_LINES[period].map((line) => line.replaceAll("${n}", n));
    const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    queue = [{ text: greeting, type: "noah" }, ...picked.map((t) => ({ text: t, type: "noah" }))];
    advanceQueue(true);
  }

  function advanceQueue(forceFirst = false) {
    clearTimeout(autoTimer);
    if (queue.length > 0) {
      const item = queue.shift();
      pushMessage(item.text, item.type);
      if (state.autoAdvance && queue.length > 0) {
        autoTimer = setTimeout(() => advanceQueue(false), 2000);
      }
      return;
    }
    if (!forceFirst) {
      const period = getPeriod();
      const pool = PERIOD_LINES[period];
      const line = pool[Math.floor(Math.random() * pool.length)].replaceAll("${n}", nameOf());
      pushMessage(line, "noah");
    }
  }

  function renderRecordTab() {
    const list = $("moodHistoryList");
    list.innerHTML = "";
    const labels = { 5: "晴れ", 4: "良", 3: "普通", 2: "曇り", 1: "雨" };
    state.moodLogs.slice(-6).reverse().forEach((m) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>[${m.date} ${m.time}] <strong>${labels[m.mood] || m.mood}</strong> ${escapeHtml(m.memo || "")}</span>`;
      list.appendChild(li);
    });
    renderPromiseList("todayPromiseList", state.todayPromises, "todayPromises");
    renderPromiseList("tomorrowPromiseList", state.tomorrowPromises, "tomorrowPromises");
  }

  function renderPromiseList(elId, arr, key) {
    const ul = $(elId);
    ul.innerHTML = "";
    arr.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = `promise-item ${item.done ? "done" : ""}`;
      const span = document.createElement("span");
      span.textContent = item.text;
      span.style.cursor = "pointer";
      span.addEventListener("click", () => {
        item.done = !item.done;
        saveState();
        renderPromiseList(elId, arr, key);
      });
      const del = document.createElement("button");
      del.className = "del-btn";
      del.textContent = "×";
      del.addEventListener("click", () => {
        state[key].splice(idx, 1);
        saveState();
        renderPromiseList(elId, state[key], key);
      });
      li.append(span, del);
      ul.appendChild(li);
    });
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function updateTimerDisplay() {
    const m = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const s = String(timerSeconds % 60).padStart(2, "0");
    $("timerDisplay").textContent = `${m}:${s}`;
  }

  function renderReports() {
    const chart = $("weeklyChart");
    chart.innerHTML = "";
    let totalStudy = 0, totalArt = 0, totalEx = 0;

    for (let i = 6; i >= 0; i--) {
      const k = todayKey(-i);
      const log = state.workLogs[k] || { study: 0, art: 0, exercise: 0 };
      totalStudy += log.study;
      totalArt += log.art;
      totalEx += log.exercise;
      const sum = log.study + log.art + log.exercise;
      const scale = Math.min(100, Math.round((sum / 90) * 100));

      const col = document.createElement("div");
      col.className = "bar-col";
      const stack = document.createElement("div");
      stack.className = "bar-stack";
      stack.style.height = `${Math.max(6, scale)}%`;
      if (log.study) { const seg = document.createElement("div"); seg.className = "seg-study"; seg.style.flex = log.study; stack.appendChild(seg); }
      if (log.art) { const seg = document.createElement("div"); seg.className = "seg-art"; seg.style.flex = log.art; stack.appendChild(seg); }
      if (log.exercise) { const seg = document.createElement("div"); seg.className = "seg-exercise"; seg.style.flex = log.exercise; stack.appendChild(seg); }

      const lbl = document.createElement("span");
      lbl.className = "bar-label";
      lbl.textContent = k.slice(5);
      col.append(stack, lbl);
      chart.appendChild(col);
    }

    $("weeklyReportText").textContent =
      `直近7日の記録：お勉強 ${totalStudy}分 / イラスト ${totalArt}分 / 運動 ${totalEx}分。${nameOf()}が積み上げた時間は、ちゃんとカルテに残っていますよ。`;

    const wave = $("monthlyMoodChart");
    wave.innerHTML = "";
    const recent30 = state.moodLogs.slice(-30);
    if (recent30.length === 0) {
      $("monthlyReportText").textContent = "まだ1ヶ月分の気分記録がありません。記録・約束タブから残してみてくださいね。";
      return;
    }
    let avg = 0;
    recent30.forEach((m) => {
      avg += m.mood;
      const bar = document.createElement("div");
      bar.className = "wave-bar";
      bar.style.height = `${(m.mood / 5) * 100}%`;
      wave.appendChild(bar);
    });
    avg = (avg / recent30.length).toFixed(1);
    $("monthlyReportText").textContent =
      `直近${recent30.length}件の気分平均は ${avg} / 5.0。波があっても構いません、揺れた日も私に診せてくださいね。`;
  }

  function initCalmBoard() {
    const board = $("calmBoard");
    board.innerHTML = "";
    $("calmCount").textContent = state.calmCount;
    for (let i = 0; i < 9; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `calm-orb ${i === activeOrbIndex ? "lit" : ""}`;
      btn.addEventListener("click", () => {
        if (i === activeOrbIndex) {
          state.calmCount += 1;
          $("calmCount").textContent = state.calmCount;
          saveState();
          let next = Math.floor(Math.random() * 9);
          if (next === activeOrbIndex) next = (next + 1) % 9;
          activeOrbIndex = next;
          initCalmBoard();
        }
      });
      board.appendChild(btn);
    }
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        $(`tab-${btn.dataset.tab}`).classList.add("active");
        if (btn.dataset.tab === "report") renderReports();
      });
    });

    $("rainToggleBtn").addEventListener("click", () => {
      state.rainMode = !state.rainMode;
      saveState();
      updateClockAndScene();
    });

    const cycle = ["auto", "morning", "day", "evening", "night"];
    $("timeOverrideBtn").addEventListener("click", () => {
      state.timeOverride = cycle[(cycle.indexOf(state.timeOverride) + 1) % cycle.length];
      saveState();
      updateClockAndScene();
    });

    $("paceToggleBtn").addEventListener("click", () => {
      state.autoAdvance = !state.autoAdvance;
      $("paceToggleBtn").textContent = `送り: ${state.autoAdvance ? "自動2秒" : "タップ"}`;
      saveState();
      if (!state.autoAdvance) clearTimeout(autoTimer);
    });

    $("nextLineBtn").addEventListener("click", () => advanceQueue(false));
    $("noahSeat").addEventListener("click", () => advanceQueue(false));

    $("goodnightBtn").addEventListener("click", () => {
      queue = [
        { text: `悪い子ですね、まだ起きているんですか？そろそろ照明を落としましょうね、${nameOf()}。`, type: "noah" },
        { text: "さあ、息を吸って、吐いて。おやすみなさい、いい夢を。", type: "noah" }
      ];
      advanceQueue(true);
    });

    document.querySelectorAll(".cond-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lines = CONDITION_LINES[btn.dataset.condition] || [];
        queue = lines.map((t) => ({ text: t, type: "noah" }));
        document.querySelector('.tab-btn[data-tab="chat"]').click();
        advanceQueue(true);
      });
    });

    $("storyMenuBtn").addEventListener("click", () => $("storyModal").classList.remove("hidden"));
    $("closeStoryBtn").addEventListener("click", () => $("storyModal").classList.add("hidden"));
    document.querySelectorAll(".story-card-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const story = STORIES[btn.dataset.story] || [];
        queue = story.map((s) => ({ text: s.text, type: s.type || "noah" }));
        $("storyModal").classList.add("hidden");
        document.querySelector('.tab-btn[data-tab="chat"]').click();
        advanceQueue(true);
      });
    });

    $("dateCardBtn").addEventListener("click", () => {
      $("nicknameInput").value = state.nickname || "";
      $("backupStatus").textContent = "";
      $("settingsModal").classList.remove("hidden");
    });
    $("closeSettingsBtn").addEventListener("click", () => $("settingsModal").classList.add("hidden"));
    $("saveNicknameBtn").addEventListener("click", () => {
      state.nickname = $("nicknameInput").value.trim() || "あなた";
      saveState();
      $("backupStatus").textContent = `${nameOf()}と呼ぶように設定しました。`;
    });

    $("exportJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noah-clinic-backup-${todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      $("backupStatus").textContent = "カルテ控えを書き出しました。";
    });

    $("importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = { ...defaultState(), ...JSON.parse(reader.result) };
          saveState();
          renderChat();
          renderRecordTab();
          updateClockAndScene();
          $("backupStatus").textContent = "バックアップを読み込みました。";
        } catch {
          $("backupStatus").textContent = "JSONの読み込みに失敗しました。";
        }
      };
      reader.readAsText(file);
    });

    document.querySelectorAll(".mood-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".mood-btn").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
        selectedMood = Number(b.dataset.mood);
      });
    });

    $("saveMoodBtn").addEventListener("click", () => {
      const now = new Date();
      state.moodLogs.push({
        date: todayKey(),
        time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        mood: selectedMood,
        memo: $("moodMemoInput").value.trim()
      });
      $("moodMemoInput").value = "";
      saveState();
      renderRecordTab();
    });

    $("addTodayPromiseBtn").addEventListener("click", () => {
      const v = $("todayPromiseInput").value.trim();
      if (!v) return;
      state.todayPromises.push({ id: Date.now(), text: v, done: false });
      $("todayPromiseInput").value = "";
      saveState();
      renderRecordTab();
    });

    $("addTomorrowPromiseBtn").addEventListener("click", () => {
      const v = $("tomorrowPromiseInput").value.trim();
      if (!v) return;
      state.tomorrowPromises.push({ id: Date.now(), text: v, done: false });
      $("tomorrowPromiseInput").value = "";
      saveState();
      renderRecordTab();
    });

    document.querySelectorAll(".mode-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".mode-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        timerMode = b.dataset.mode;
      });
    });

    document.querySelectorAll(".preset-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".preset-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        timerSeconds = Number(b.dataset.min) * 60;
        updateTimerDisplay();
      });
    });

    $("timerStartBtn").addEventListener("click", () => {
      if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
        $("timerStartBtn").textContent = "再開";
        return;
      }
      timerRunning = true;
      $("timerStartBtn").textContent = "一時停止";
      $("timerComment").textContent = `${nameOf()}、集中しているところを診ていますよ。`;
      const initialMin = Math.max(1, Math.round(timerSeconds / 60));
      timerInterval = setInterval(() => {
        timerSeconds -= 1;
        updateTimerDisplay();
        if (timerSeconds <= 0) {
          clearInterval(timerInterval);
          timerRunning = false;
          $("timerStartBtn").textContent = "スタート";
          const k = todayKey();
          state.workLogs[k] = state.workLogs[k] || { study: 0, art: 0, exercise: 0 };
          state.workLogs[k][timerMode] += initialMin;
          saveState();
          $("timerComment").textContent = `偉いですよ、${nameOf()}。ちゃんと記録に残しておきましたからね。`;
          pushMessage(`タイマーお疲れさまでした、${nameOf()}。偉いですよ、ご褒美をあげましょうか。`, "noah");
        }
      }, 1000);
    });

    $("timerResetBtn").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerRunning = false;
      $("timerStartBtn").textContent = "スタート";
      const activePreset = document.querySelector(".preset-btn.active");
      timerSeconds = (activePreset ? Number(activePreset.dataset.min) : 25) * 60;
      updateTimerDisplay();
    });
  }

  rolloverDailyPromises();
  bindEvents();
  updateClockAndScene();
  renderChat();
  renderRecordTab();
  updateTimerDisplay();
  initCalmBoard();
  startBlinkLoop();
  enqueuePeriodConversation();
})();

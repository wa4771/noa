/* ノアの診察室 — app.js */
(() => {
  const STORAGE_KEY = "noah_clinic_state_v1";

  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const defaultState = {
    nickname: "君",
    rainMode: false,
    autoPlay: true,
    lastOpenDate: todayStr(),
    selectedMood: 4,
    todayPromises: [
      { id: 1, text: "お水をコップ1杯飲む", done: false },
      { id: 2, text: "深呼吸を3回する", done: false }
    ],
    tomorrowPromises: [],
    moodLogs: [],
    workLogs: [], // { date: 'YYYY-MM-DD', mode: 'study'|'art'|'exercise', minutes: number }
    chatHistory: [],
    resetCount: 0
  };

  let state = loadState();
  let autoTimer = null;
  let talkQueue = [];
  let activeStory = null;
  let storyIndex = 0;

  // タイマー状態
  let timerMode = "study";
  let timerMinutes = 25;
  let timerRemaining = 25 * 60;
  let timerInterval = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return { ...structuredClone(defaultState), ...parsed };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // 日付変更時の「明日の小さな約束 → 今日の小さな約束」引き継ぎ
  function checkDayRollover() {
    const now = todayStr();
    if (state.lastOpenDate !== now) {
      if (Array.isArray(state.tomorrowPromises) && state.tomorrowPromises.length > 0) {
        state.todayPromises = state.tomorrowPromises.map((p, i) => ({
          id: Date.now() + i,
          text: p.text,
          done: false
        }));
        state.tomorrowPromises = [];
      } else {
        state.todayPromises = state.todayPromises.map(p => ({ ...p, done: false }));
      }
      state.lastOpenDate = now;
      saveState();
    }
  }

  const nameSan = () => (state.nickname && state.nickname.trim() ? `${state.nickname.trim()}さん` : "君");

  // セリフデータ（口調ルール厳守：「嗚呼」「ああ」「くださいね」「〜しておきましょうね」「悪い子ですね」）
  const DIALOGUES = {
    morning: {
      greeting: () => `おはようございます、${nameSan()}。良かった、きちんと起きられましたね。偉いですよ。`,
      lines: [
        () => "まだ少し眠そうですね。無理にしゃきっとしなくても、白湯でも飲んでゆっくり目を開けてくださいね。",
        () => "嗚呼、髪が跳ねていますよ。……ふふ、そのままでもいいですけど、鏡を見てから出かけましょうね。",
        () => "朝ごはんは食べられそうですか？　重たいものはいいですから、口に入るものだけ少し入れておきましょうね。",
        () => "昨日の疲れ、まだ残っていませんか？　気になることがあれば、カルテに書いておいてくださいね。",
        () => "今日の予定は詰め込みすぎないでくださいね。君は少し乱暴な人ですから、私がブレーキをかけておきますよ。",
        () => "外の空気、今日は少し冷たそうですね。羽織るものを一枚余分に持っておきましょうね。",
        () => "ああ、ちゃんとこっちを向きましたね。朝一番の顔が見られて、少し安心しましたよ。",
        () => "起きてすぐスマホを見すぎてはいませんか？　悪い子ですね。まずは肩の力を抜いてくださいね。",
        () => "大丈夫、今日も私がここで記録をつけていますから。自分のペースでいきましょうね。",
        () => "深呼吸を一つしておきましょうね。吸って、ゆっくり吐いて……はい、よくできました。"
      ]
    },
    day: {
      greeting: () => `お昼休憩の時間ですね、${nameSan()}。午後に向けて体力を温存しましょうね。`,
      lines: [
        () => "午前中、よく頑張りましたね。結果はおまけみたいなものですから、まずは肩を回しておきましょうね。",
        () => "嗚呼、少し顔色が疲れていますよ。目元を休ませる時間、ちゃんと取れていますか？",
        () => "お昼ごはんは抜いていませんよね？　もし忘れているなら、悪い子ですね。何か少しでも食べてくださいね。",
        () => "水分、最後に摂ったのはいつですか？　今すぐ一口だけ飲んでおきましょうね。",
        () => "午後の作業が気になるのは分かりますけど、今は脳を休ませる時間ですよ。甘やかさせてくださいね。",
        () => "ちょっとだけ椅子に深く座り直して、背中を預けてみてくださいね。ほら、楽でしょう。",
        () => "いい傾向ですね。こうして休憩を思い出しただけでも、十分偉いですよ。",
        () => "窓の外でも眺めて、遠くを見ておきましょうね。近い画面ばかり見ていると、目が泣いてしまいますよ。",
        () => "午後に全部終わらせなくて大丈夫ですよ。残った分は、また私と一緒に片付けましょうね。",
        () => "少しだけ甘えたい気分なら、遠慮なくここにいてくださいね。診察室は君の避難所ですから。"
      ]
    },
    evening: {
      greeting: () => `夕暮れ時ですね、${nameSan()}。今日の残り時間は、少しゆるめて過ごしましょうね。`,
      lines: [
        () => "空の色が変わってきましたね。ここまでよく耐えましたよ、本当に偉いです。",
        () => "嗚呼、もうひと頑張りしようとしていませんか？　そろそろギアを落としておきましょうね。",
        () => "帰り道は気をつけてくださいね。疲れている時ほど、足元と周りを見て歩いてくださいね。",
        () => "今日あった嫌なこと、もし抱えているならここに置いていってくださいね。私が預かっておきますから。",
        () => "あったかい飲み物でも用意して、一息つきましょうね。"
      ]
    },
    night: {
      greeting: () => `おかえりなさい、${nameSan()}。ひと段落着いたようですね。さあ診察をはじめましょう。今日は1日過ごしてみてどうでしたか？`,
      lines: [
        () => "今日はいつもより遅かったですね。無理を重ねていませんか？　ちゃんと話してくださいね。",
        () => "君が頑張っているのは、私が記録に残していますから。心配しないで、ゆっくり休みましょうね。",
        () => "いい傾向ですね。ご褒美をあげましょうか。……まずは温かい飲み物と、静かな時間からね。",
        () => "嗚呼、また夜更かしする気ですね？　悪い子ですね。せめて明かりは落としておきましょうね。",
        () => "君にはそんな悲しそうな顔をして欲しくはないのだけど……今日はよく頑張りましたよ、よしよし。",
        () => "大丈夫、私がいますからね。さあ息を吸って、吐いて。深呼吸は心を落ち着けますよ。",
        () => "頭の中で反省会を始めていませんか？　診察室では禁止ですよ。今夜はもう閉じましょうね。",
        () => "お風呂や歯磨き、面倒ですよね。全部完璧じゃなくていいですから、できるところだけ済ませておきましょうね。",
        () => "明日の小さな約束、一つだけ書いておきませんか？　そうすれば、今夜は安心して眠れますよ。",
        () => "おやすみの前にもう一度だけ、肩の力を抜いてくださいね。……おやすみなさい、いい夢を。"
      ]
    },
    conditions: {
      good: [
        () => `いい顔をしていますね、${nameSan()}。こういう穏やかな日も、ちゃんとカルテに書き残しておきましょうね。`,
        () => "調子がいい時ほど、つい飛ばしすぎてしまうものですよ。少しだけ余力を残しておくのが大人ですね。",
        () => "ふふ、今日はご機嫌ですね。その元気、私にも少し分けてくださいね。"
      ],
      period: [
        () => `嗚呼、しんどい時期ですね、${nameSan()}。今日はお腹も腰も冷やさないように、暖かくしておきましょうね。`,
        () => "我慢して普段通り動こうとしていませんか？　悪い子ですね。今日は省エネモードでいいんですよ。",
        () => "甘いものや温かい飲み物、遠慮なく摂ってくださいね。私が許可を出しておきますから。"
      ],
      sick: [
        () => `無理は禁物ですよ、${nameSan()}。熱っぽかったりだるかったりする時は、横になるのが一番の薬ですからね。`,
        () => "やらなきゃいけないこと？　今日は全部お預けです。私が許しませんから、安静にしてくださいね。",
        () => "お水だけ枕元に置いておきましょうね。何かあったら、またいつでもここに来てくださいね。"
      ],
      mental: [
        () => `さあおいで、${nameSan()}。言葉にならなくても大丈夫ですから、そのままここにいてくださいね。`,
        () => "君は少し乱暴な人ですね。少しぐらい自分に優しくなさい？　今は私が代わりに甘やかしますから。",
        () => "大丈夫、私がいますからね。さあ息を吸って、吐いて。……今日はもう、生きているだけで満点ですよ。"
      ]
    }
  };

  // サイドストーリー4本（甘め・主治医トーン）
  const STORIES = [
    {
      id: "rain_after_hours",
      title: "雨の夜の閉院後",
      desc: "外は土砂降り。看板の灯りを落とした後の、二人だけの診察室。",
      lines: [
        () => "看板の灯り、もう落としておきましたよ。今夜の患者さんは、もう君だけです。",
        () => "嗚呼、こんなに雨に濡れて……少し待っていてくださいね。タオルを持ってきますから。",
        () => "ほら、もっとこっちへおいで。冷えた手を放っておくなんて、悪い子ですね。",
        () => "外の音が大きいですね。君の心がざわつくのも、無理はないと思いますよ。",
        () => "でも、この扉の向こうには誰も入ってきませんから。今夜だけは、私のそばで温まっていきましょうね。"
      ]
    },
    {
      id: "ink_stained_hand",
      title: "インクのついた手",
      desc: "制作に夢中で汚れた指先を、ノアが優しく拭ってくれる夜。",
      lines: [
        () => "おや、指先にインクがついていますね。今日もずっと描いていたんですか？",
        () => "頑張るのは偉いですけど、食事も休憩も後回しにして……本当に君は少し乱暴な人ですね。",
        () => "じっとしていてくださいね。濡れたガーゼで、綺麗に拭いてあげますから。",
        () => "君が創るもの、私は好きですよ。でも、それを創る君の手が疲れてしまうのは困ります。",
        () => "さあ、今夜はここまでにしておきましょうね。続きは、ちゃんと眠ったあとの君に任せますから。"
      ]
    },
    {
      id: "lying_doctor",
      title: "嘘のうまい主治医",
      desc: "「大丈夫」と笑う君を見透かす、少し危うくて甘い主治医の言葉。",
      lines: [
        () => "「大丈夫です」って、またそんな顔で言うんですね。君は本当に嘘が下手です。",
        () => "ああ、いいんですよ。私まで君に「大丈夫」なんて薄い嘘はつきませんから。",
        () => "しんどい時はしんどいって、ここでだけ漏らしてしまえばいいんです。誰にも言いませんよ。",
        () => "……少しだけ、私に依存してくれたって構わないんですけどね。ふふ、冗談だと思いますか？",
        () => "まあ、答えは急ぎませんよ。今夜は私に預けて、ゆっくり目を閉じてくださいね。"
      ]
    },
    {
      id: "goodnight_mischief",
      title: "おやすみ前の悪戯",
      desc: "寝落ちしそうな君に囁く、少しだけ距離の近いおやすみの診察。",
      lines: [
        () => "まだ起きていますか？　瞼がずいぶん重そうですね、可愛いですよ。",
        () => "「あと少しだけ」なんて言い訳は聞きません。悪い子ですね、今すぐ横になりなさい。",
        () => "ほら、目を閉じて。私が十数えるあいだ、何も考えないで呼吸だけしてくださいね。",
        () => "いち、に、さん……ちゃんと聞こえていますか？　耳元で囁いたら、もっと眠くなりますか？",
        () => "……よく頑張りましたね、おやすみなさい。明日また、ここで君の顔を見られるのを楽しみにしていますよ。"
      ]
    }
  ];

  // 時間帯判定（5〜11朝 / 12〜16昼 / 17夕 / 18〜4夜）
  function getTimePeriod() {
    const h = new Date().getHours();
    if (h >= 5 && h <= 11) return { key: "morning", label: "朝" };
    if (h >= 12 && h <= 16) return { key: "day", label: "昼" };
    if (h === 17) return { key: "evening", label: "夕" };
    return { key: "night", label: "夜" };
  }

  function updateClockAndTheme() {
    const now = new Date();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    document.getElementById("header-date").textContent = `${now.getMonth() + 1}/${now.getDate()}`;
    document.getElementById("header-weekday").textContent = `${days[now.getDay()]} · 設定`;
    document.getElementById("header-time").textContent =
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const tp = getTimePeriod();
    document.body.dataset.time = tp.key;
    document.getElementById("time-badge").textContent = tp.label;
    document.body.dataset.rain = String(state.rainMode);
    document.getElementById("weather-icon").textContent = state.rainMode ? "🌧️" : (tp.key === "night" ? "🌙" : "☀️");
    document.getElementById("weather-text").textContent = state.rainMode ? "雨音モード" : (tp.key === "night" ? "静かな夜" : "穏やか");
  }

  function initRainDrops() {
    const layer = document.getElementById("rain-layer");
    layer.innerHTML = "";
    for (let i = 0; i < 18; i++) {
      const drop = document.createElement("span");
      drop.className = "rain-drop";
      drop.style.left = `${(i * 6 + Math.random() * 5) % 100}%`;
      drop.style.animationDelay = `${Math.random() * 0.9}s`;
      drop.style.animationDuration = `${0.65 + Math.random() * 0.45}s`;
      layer.appendChild(drop);
    }
  }

  // ノアの視線（モニター ⇔ あなた）
  function startGazeLoop() {
    const stage = document.getElementById("noah-stage");
    const chip = document.getElementById("scene-chip");
    const togglePose = (pose) => {
      stage.dataset.pose = pose;
      chip.textContent = pose === "monitor" ? "視線：モニター" : "視線：あなたの方";
    };
    stage.addEventListener("click", () => {
      togglePose(stage.dataset.pose === "monitor" ? "user" : "monitor");
    });
    setInterval(() => {
      if (document.hidden) return;
      togglePose(Math.random() < 0.35 ? "monitor" : "user");
    }, 6500);
  }

  // 自前イラスト差し替え確認（assets/noah.png があれば優先表示）
  function tryCustomNoahImage() {
    const img = document.getElementById("noah-custom-img");
    const svg = document.getElementById("noah-svg");
    const tester = new Image();
    tester.onload = () => {
      img.src = "assets/noah.png";
      img.classList.remove("hidden");
      svg.classList.add("hidden");
    };
    tester.src = "assets/noah.png";
  }

  // チャット機能（1つの会話を句点ごとに区切ってLINE風に送り、送り終えたら必ず停止する）
  let pendingChunks = [];

  function appendBubble(text, containerId = "chat-log", kind = "noah") {
    const log = document.getElementById(containerId);
    const el = document.createElement("div");
    el.className = kind === "system" ? "bubble system" : "bubble";
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }

  function clearAutoTimer() {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function splitIntoLineChunks(text) {
    // 「。」「？」「！」のあとで区切り、1つの会話を2〜3吹き出し程度のLINE風テンポに分ける
    const parts = text.match(/[^。？！]+[。？！]*/g) || [text];
    return parts.map(p => p.trim()).filter(Boolean);
  }

  function sendChunksLineStyle(text, containerId = "chat-log") {
    clearAutoTimer();
    pendingChunks = splitIntoLineChunks(text);
    const step = () => {
      if (pendingChunks.length === 0) return; // 1つの会話を出し切ったら必ず停止
      appendBubble(pendingChunks.shift(), containerId);
      if (pendingChunks.length > 0 && state.autoPlay) {
        autoTimer = setTimeout(step, 1400);
      }
    };
    step();
  }

  function flushOrPlayNext(playFn) {
    if (pendingChunks.length > 0) {
      clearAutoTimer();
      appendBubble(pendingChunks.shift());
      if (pendingChunks.length > 0 && state.autoPlay) {
        autoTimer = setTimeout(() => flushOrPlayNext(playFn), 1400);
      }
      return;
    }
    playFn();
  }

  function playGreeting(periodKey = getTimePeriod().key) {
    clearAutoTimer();
    const pack = DIALOGUES[periodKey] || DIALOGUES.night;
    const log = document.getElementById("chat-log");
    log.innerHTML = "";
    talkQueue = [...pack.lines].sort(() => Math.random() - 0.5);
    // 始まりの会話（1セット）だけLINE風に出して一旦止まる
    sendChunksLineStyle(pack.greeting());
  }

  function nextTalk() {
    flushOrPlayNext(() => {
      if (talkQueue.length === 0) {
        const tp = getTimePeriod().key;
        talkQueue = [...(DIALOGUES[tp] || DIALOGUES.night).lines].sort(() => Math.random() - 0.5);
      }
      const lineFn = talkQueue.shift();
      // 時刻ごとのランダムな会話を1個だけ出して停止
      sendChunksLineStyle(lineFn());
    });
  }

  function playConditionTalk(cond) {
    clearAutoTimer();
    const list = DIALOGUES.conditions[cond] || [];
    if (list.length === 0) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    sendChunksLineStyle(pick());
  }

  // サイドストーリー
  function renderStoryList() {
    const list = document.getElementById("story-list");
    list.innerHTML = "";
    STORIES.forEach(st => {
      const btn = document.createElement("button");
      btn.className = "story-item";
      btn.innerHTML = `<strong>${st.title}</strong><span>${st.desc}</span>`;
      btn.addEventListener("click", () => openStory(st));
      list.appendChild(btn);
    });
  }

  function openStory(st) {
    activeStory = st;
    storyIndex = 0;
    document.getElementById("story-list").classList.add("hidden");
    document.getElementById("story-reader").classList.remove("hidden");
    document.getElementById("story-title").textContent = st.title;
    document.getElementById("story-lines").innerHTML = "";
    advanceStory();
  }

  function advanceStory() {
    if (!activeStory) return;
    if (storyIndex < activeStory.lines.length) {
      appendBubble(activeStory.lines[storyIndex](), "story-lines");
      storyIndex++;
      document.getElementById("btn-story-next").textContent =
        storyIndex >= activeStory.lines.length ? "おわり（一覧へ）" : "次へ進む";
    } else {
      document.getElementById("story-reader").classList.add("hidden");
      document.getElementById("story-list").classList.remove("hidden");
      activeStory = null;
    }
  }

  // カルテ・約束
  function renderPromises() {
    const renderList = (elId, arr, key) => {
      const ul = document.getElementById(elId);
      ul.innerHTML = "";
      arr.forEach(item => {
        const li = document.createElement("li");
        li.className = `promise-item ${item.done ? "done" : ""}`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = !!item.done;
        cb.addEventListener("change", () => {
          item.done = cb.checked;
          saveState();
          renderPromises();
        });
        const span = document.createElement("span");
        span.textContent = item.text;
        const del = document.createElement("button");
        del.className = "promise-del";
        del.textContent = "×";
        del.addEventListener("click", () => {
          state[key] = state[key].filter(p => p.id !== item.id);
          saveState();
          renderPromises();
        });
        if (key === "todayPromises") li.appendChild(cb);
        li.appendChild(span);
        li.appendChild(del);
        ul.appendChild(li);
      });
    };
    renderList("today-promises", state.todayPromises, "todayPromises");
    renderList("tomorrow-promises", state.tomorrowPromises, "tomorrowPromises");
  }

  function renderMoodHistoryAndMonthly() {
    const ul = document.getElementById("mood-history");
    ul.innerHTML = "";
    const labels = { 5: "穏やか", 4: "ふつう", 3: "疲れ気味", 2: "しんどい", 1: "限界かも" };
    state.moodLogs.slice(0, 8).forEach(log => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.innerHTML = `<strong>${labels[log.mood] || "記録"}</strong>（${log.date} ${log.time}） ${log.memo ? "— " + log.memo : ""}`;
      ul.appendChild(li);
    });

    // 1ヶ月メンタルレポート
    const chart = document.getElementById("monthly-mood-chart");
    chart.innerHTML = "";
    const now = new Date();
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const matched = state.moodLogs.filter(m => m.date === key);
      const avg = matched.length ? matched.reduce((a, b) => a + b.mood, 0) / matched.length : 0;
      days.push(avg);
    }
    days.forEach(val => {
      const col = document.createElement("div");
      col.className = "mood-dot-col";
      if (val > 0) {
        const bar = document.createElement("div");
        bar.className = "mood-bar";
        bar.style.height = `${(val / 5) * 100}%`;
        col.appendChild(bar);
      }
      chart.appendChild(col);
    });

    const recorded = days.filter(v => v > 0);
    const note = document.getElementById("monthly-summary");
    if (recorded.length === 0) {
      note.textContent = "まだ記録がありません。気が向いた時にワンタップで残してみてくださいね。";
    } else {
      const mean = (recorded.reduce((a, b) => a + b, 0) / recorded.length).toFixed(1);
      note.textContent = `直近30日の記録日数：${recorded.length}日 ／ 平均気分：${mean}（5段階）。波があっても大丈夫ですよ。`;
    }
  }

  // タイマー＆週次グラフ
  function updateTimerDisplay() {
    const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
    const s = String(timerRemaining % 60).padStart(2, "0");
    document.getElementById("timer-display").textContent = `${m}:${s}`;
  }

  function renderWeeklyChart() {
    const chart = document.getElementById("weekly-chart");
    chart.innerHTML = "";
    const now = new Date();
    const weekNames = ["日", "月", "火", "水", "木", "金", "土"];
    let totalStudy = 0, totalArt = 0, totalEx = 0;

    const buckets = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const logs = state.workLogs.filter(w => w.date === key);
      const study = logs.filter(l => l.mode === "study").reduce((a, b) => a + b.minutes, 0);
      const art = logs.filter(l => l.mode === "art").reduce((a, b) => a + b.minutes, 0);
      const exercise = logs.filter(l => l.mode === "exercise").reduce((a, b) => a + b.minutes, 0);
      totalStudy += study; totalArt += art; totalEx += exercise;
      buckets.push({ label: weekNames[d.getDay()], study, art, exercise, sum: study + art + exercise });
    }
    const maxSum = Math.max(60, ...buckets.map(b => b.sum));
    buckets.forEach(b => {
      const col = document.createElement("div");
      col.className = "bar-col";
      const stack = document.createElement("div");
      stack.className = "bar-stack";
      stack.style.height = `${Math.max(4, (b.sum / maxSum) * 70)}px`;
      ["study", "art", "exercise"].forEach(k => {
        if (b[k] > 0) {
          const seg = document.createElement("div");
          seg.className = `bar-seg ${k}`;
          seg.style.height = `${(b[k] / b.sum) * 100}%`;
          stack.appendChild(seg);
        }
      });
      const day = document.createElement("span");
      day.className = "bar-day";
      day.textContent = b.label;
      col.appendChild(stack);
      col.appendChild(day);
      chart.appendChild(col);
    });

    document.getElementById("weekly-report").textContent =
      `直近7日：お勉強 ${totalStudy}分 ／ イラスト ${totalArt}分 ／ 運動 ${totalEx}分。ちゃんと積み上がっていますよ。`;
  }

  // 鎮静ミニゲーム
  function initResetGame() {
    const grid = document.getElementById("reset-grid");
    const countEl = document.getElementById("reset-count");
    const whisper = document.getElementById("reset-whisper");
    const whispers = [
      "はい、いい子ですね。",
      "そのままゆっくり呼吸しましょうね。",
      "急がなくていいですよ。",
      "よく整えてきましたね。"
    ];
    countEl.textContent = state.resetCount;
    grid.innerHTML = "";
    const orbs = [];
    for (let i = 0; i < 6; i++) {
      const btn = document.createElement("button");
      btn.className = "orb";
      btn.setAttribute("aria-label", "光った丸を押す");
      btn.addEventListener("click", () => {
        if (!btn.classList.contains("lit")) return;
        btn.classList.remove("lit");
        state.resetCount++;
        countEl.textContent = state.resetCount;
        whisper.textContent = whispers[state.resetCount % whispers.length];
        saveState();
        lightRandom();
      });
      grid.appendChild(btn);
      orbs.push(btn);
    }
    const lightRandom = () => {
      orbs.forEach(o => o.classList.remove("lit"));
      orbs[Math.floor(Math.random() * orbs.length)].classList.add("lit");
    };
    lightRandom();
  }

  // イベントバインド
  function bindEvents() {
    // タブ切替
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`panel-${btn.dataset.tab}`).classList.add("active");
      });
    });

    // 天気トグル
    document.getElementById("btn-weather-toggle").addEventListener("click", () => {
      state.rainMode = !state.rainMode;
      saveState();
      updateClockAndTheme();
    });

    // 送り方トグル
    const pacingBtn = document.getElementById("btn-pacing-toggle");
    pacingBtn.textContent = state.autoPlay ? "自動送り" : "タップ送り";
    pacingBtn.addEventListener("click", () => {
      state.autoPlay = !state.autoPlay;
      pacingBtn.textContent = state.autoPlay ? "自動送り" : "タップ送り";
      saveState();
      /* 次の会話はボタン操作時のみ */
      else clearAutoTimer();
    });

    document.getElementById("btn-next-talk").addEventListener("click", nextTalk);
    document.getElementById("btn-greet-now").addEventListener("click", () => playGreeting());

    document.querySelectorAll("[data-condition]").forEach(btn => {
      btn.addEventListener("click", () => playConditionTalk(btn.dataset.condition));
    });

    // ストーリー
    document.getElementById("btn-story-next").addEventListener("click", advanceStory);
    document.getElementById("btn-story-back").addEventListener("click", () => {
      document.getElementById("story-reader").classList.add("hidden");
      document.getElementById("story-list").classList.remove("hidden");
      activeStory = null;
    });

    // 気分記録
    document.querySelectorAll(".mood-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        state.selectedMood = Number(btn.dataset.mood);
      });
    });
    document.getElementById("btn-save-mood").addEventListener("click", () => {
      const now = new Date();
      const memo = document.getElementById("mood-memo").value.trim();
      state.moodLogs.unshift({
        date: todayStr(),
        time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        mood: state.selectedMood || 4,
        memo
      });
      document.getElementById("mood-memo").value = "";
      saveState();
      renderMoodHistoryAndMonthly();
    });

    // 約束追加
    document.getElementById("btn-add-today").addEventListener("click", () => {
      const inp = document.getElementById("input-today-promise");
      if (!inp.value.trim()) return;
      state.todayPromises.push({ id: Date.now(), text: inp.value.trim(), done: false });
      inp.value = "";
      saveState();
      renderPromises();
    });
    document.getElementById("btn-add-tomorrow").addEventListener("click", () => {
      const inp = document.getElementById("input-tomorrow-promise");
      if (!inp.value.trim()) return;
      state.tomorrowPromises.push({ id: Date.now(), text: inp.value.trim(), done: false });
      inp.value = "";
      saveState();
      renderPromises();
    });

    // タイマー
    document.querySelectorAll("[data-timer-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-timer-mode]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        timerMode = btn.dataset.timerMode;
      });
    });
    document.querySelectorAll("[data-minutes]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-minutes]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        timerMinutes = Number(btn.dataset.minutes);
        timerRemaining = timerMinutes * 60;
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById("btn-timer-start").textContent = "はじめる";
        updateTimerDisplay();
      });
    });
    document.getElementById("btn-timer-start").addEventListener("click", () => {
      const btn = document.getElementById("btn-timer-start");
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        btn.textContent = "つづける";
        return;
      }
      btn.textContent = "一時停止";
      timerInterval = setInterval(() => {
        timerRemaining--;
        if (timerRemaining <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          timerRemaining = timerMinutes * 60;
          btn.textContent = "はじめる";
          state.workLogs.push({ date: todayStr(), mode: timerMode, minutes: timerMinutes });
          saveState();
          renderWeeklyChart();
          document.getElementById("timer-comment").textContent =
            `${timerMinutes}分、よく頑張りましたね、${nameSan()}。少し目を休めておきましょうね。`;
        }
        updateTimerDisplay();
      }, 1000);
    });
    document.getElementById("btn-timer-reset").addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timerRemaining = timerMinutes * 60;
      document.getElementById("btn-timer-start").textContent = "はじめる";
      updateTimerDisplay();
    });

    // 設定・バックアップモーダル
    const modal = document.getElementById("settings-modal");
    document.getElementById("btn-date-settings").addEventListener("click", () => {
      document.getElementById("input-nickname").value = state.nickname || "";
      modal.classList.remove("hidden");
    });
    document.getElementById("btn-close-modal").addEventListener("click", () => modal.classList.add("hidden"));
    document.getElementById("btn-save-settings").addEventListener("click", () => {
      state.nickname = document.getElementById("input-nickname").value.trim() || "君";
      saveState();
      modal.classList.add("hidden");
      playGreeting();
    });

    document.getElementById("btn-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `noah_clinic_backup_${todayStr()}.json`;
      a.click();
    });

    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = { ...structuredClone(defaultState), ...JSON.parse(reader.result) };
          saveState();
          renderPromises();
          renderMoodHistoryAndMonthly();
          renderWeeklyChart();
          updateClockAndTheme();
          alert("バックアップを読み込みました。");
        } catch {
          alert("JSONの形式が正しくありません。");
        }
      };
      reader.readAsText(file);
    });
  }

  // 初期化
  checkDayRollover();
  initRainDrops();
  tryCustomNoahImage();
  updateClockAndTheme();
  setInterval(updateClockAndTheme, 30000);
  startGazeLoop();
  renderStoryList();
  renderPromises();
  renderMoodHistoryAndMonthly();
  renderWeeklyChart();
  initResetGame();
  bindEvents();
  playGreeting();
})();

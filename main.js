const $ = (id) => document.getElementById(id);

const els = {
  timeLimit: $("timeLimit"),
  difficulty: $("difficulty"),
  startBtn: $("startBtn"),
  resetBtn: $("resetBtn"),
  againBtn: $("againBtn"),
  closeBtn: $("closeBtn"),
  typingInput: $("typingInput"),
  prompt: $("prompt"),
  target: $("target"),
  timeLeft: $("timeLeft"),
  wpm: $("wpm"),
  accuracy: $("accuracy"),
  mistakes: $("mistakes"),
  progress: $("progress"),
  total: $("total"),
  result: $("result"),
  rWpm: $("rWpm"),
  rAcc: $("rAcc"),
  rMiss: $("rMiss"),
  rTyped: $("rTyped"),
};

const WORD_SETS = {
  easy: [
    { ja: "りんご", en: "apple" },
    { ja: "みかん", en: "orange" },
    { ja: "ばなな", en: "banana" },
    { ja: "ぶどう", en: "grape" },
    { ja: "れもん", en: "lemon" },
    { ja: "こーひー", en: "coffee" },
    { ja: "みず", en: "water" },
    { ja: "おんがく", en: "music" },
    { ja: "ねずみ", en: "mouse" },
    { ja: "きーぼーど", en: "keyboard" },
    { ja: "まど", en: "window" },
    { ja: "かーそる", en: "cursor" },
    { ja: "なつ", en: "summer" },
    { ja: "ふゆ", en: "winter" },
    { ja: "みらい", en: "future" },
    { ja: "うれしい", en: "happy" },
    { ja: "えがお", en: "smile" },
    { ja: "すぴーど", en: "speed" },
    { ja: "ひかり", en: "light" },
    { ja: "くも", en: "cloud" },
  ],
  normal: [
    { ja: "せっけい（アーキテクチャ）", en: "architecture" },
    { ja: "せいのう（パフォーマンス）", en: "performance" },
    { ja: "じゃばすくりぷと", en: "javascript" },
    { ja: "たいぷすくりぷと", en: "typescript" },
    { ja: "りふぁくたりんぐ", en: "refactoring" },
    { ja: "ひどうき", en: "asynchronous" },
    { ja: "じぞくせい", en: "persistence" },
    { ja: "たいしょうせい（レジリエンス）", en: "resilience" },
    { ja: "ばりでーしょん", en: "validation" },
    { ja: "いぞん（でぃぺんでんしー）", en: "dependency" },
    { ja: "こんとろーらー", en: "controller" },
    { ja: "みどるうぇあ", en: "middleware" },
    { ja: "れいがい", en: "exception" },
    { ja: "とうごう", en: "integration" },
    { ja: "せってい", en: "configuration" },
    { ja: "へいれつ（コンカレンシー）", en: "concurrency" },
    { ja: "こうぞうか", en: "structured" },
    { ja: "りぽじとり", en: "repository" },
    { ja: "こんぽーねんと", en: "component" },
    { ja: "あくせしびりてぃ", en: "accessibility" },
  ],
  hard: [
    { ja: "そうごうんようせい", en: "interoperability" },
    { ja: "とくちょうてきに", en: "characteristically" },
    { ja: "こくさいか", en: "internationalization" },
    { ja: "ごにん・みすひょうか", en: "mischaracterization" },
    { ja: "のうは（けいそく）", en: "electroencephalogram" },
    { ja: "はんかくめい", en: "counterrevolutionary" },
    { ja: "ふだんはそうでないのに", en: "uncharacteristically" },
    { ja: "せいどか・きかんか", en: "institutionalization" },
    { ja: "まいくろあーきてくちゃ", en: "microarchitectures" },
    { ja: "あんごうがくてきに", en: "cryptographically" },
    { ja: "たじげんせい", en: "multidimensionality" },
    { ja: "ぶんだん・くぶんか", en: "compartmentalization" },
    { ja: "ふきんこうに", en: "disproportionately" },
    { ja: "くべつふのうせい", en: "indistinguishability" },
    { ja: "りかいふのうなこと", en: "incomprehensibilities" },
    { ja: "たいりくかんの", en: "intercontinentalism" },
    { ja: "ひょうしょうしゅぎ", en: "representationalism" },
    { ja: "くべつできないように", en: "indistinguishably" },
    { ja: "ひひょうしょうの", en: "nonrepresentational" },
    { ja: "とくちょうづけ（ふくすう）", en: "characterizations" },
  ],
};

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function formatPct(x) {
  return `${Math.round(x)}%`;
}

function nowMs() {
  return performance.now();
}

function normalizeEn(s) {
  return String(s ?? "").trim().toLowerCase();
}

/** Game state */
let state = null;

function makeNewState() {
  const timeLimitSec = Number(els.timeLimit.value);
  const difficulty = els.difficulty.value;
  const base = WORD_SETS[difficulty] ?? WORD_SETS.easy;
  const pool = shuffle([...base, ...base, ...base]);
  const first = pool[0] ?? { ja: "", en: "" };

  return {
    running: false,
    ended: false,
    timeLimitSec,
    difficulty,
    words: pool,
    wordIndex: 0,
    pair: first,
    target: first.en ?? "",
    meaningJa: first.ja ?? "",
    input: "",
    startedAtMs: 0,
    endsAtMs: 0,
    timerId: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    mistakes: 0,
    lastRenderAt: 0,
  };
}

function openResult() {
  els.result.classList.remove("hidden");
}

function closeResult() {
  els.result.classList.add("hidden");
}

function setUiEnabled(enabled) {
  els.timeLimit.disabled = enabled;
  els.difficulty.disabled = enabled;
  els.typingInput.disabled = !enabled;
  if (enabled) {
    els.typingInput.focus();
  }
}

function calcAccuracy(s) {
  if (!s || s.totalKeystrokes === 0) return 100;
  return clamp((s.correctKeystrokes / s.totalKeystrokes) * 100, 0, 100);
}

function calcWpm(s, tNowMs) {
  if (!s || !s.startedAtMs) return 0;
  const elapsedMin = Math.max(0.001, (tNowMs - s.startedAtMs) / 60000);
  // Standard-ish: WPM = (correct chars / 5) / minutes
  return Math.max(0, Math.round(s.correctKeystrokes / 5 / elapsedMin));
}

function remainingSec(s, tNowMs) {
  if (!s.running) return s.timeLimitSec;
  const left = Math.ceil((s.endsAtMs - tNowMs) / 1000);
  return Math.max(0, left);
}

function nextTarget() {
  state.wordIndex += 1;
  if (state.wordIndex >= state.words.length) {
    // extend pool if someone is fast
    const base = WORD_SETS[state.difficulty] ?? WORD_SETS.easy;
    state.words.push(...shuffle([...base, ...base]));
  }
  state.pair = state.words[state.wordIndex] ?? { ja: "", en: "" };
  state.target = state.pair.en ?? "";
  state.meaningJa = state.pair.ja ?? "";
  state.input = "";
  els.typingInput.value = "";
}

function renderTarget() {
  const t = state.target ?? "";
  const v = state.input ?? "";
  const tN = normalizeEn(t);
  const vN = normalizeEn(v);

  let okLen = 0;
  while (okLen < tN.length && okLen < vN.length && tN[okLen] === vN[okLen]) okLen += 1;

  const prefix = t.slice(0, okLen);
  const rest = t.slice(okLen);
  const typedExtra = vN.length > tN.length ? vN.slice(tN.length) : "";
  const mismatch = vN.length > okLen ? vN.slice(okLen, Math.min(vN.length, tN.length)) : "";

  const cursor = `<span class="cursor" aria-hidden="true"></span>`;
  let html = "";
  if (prefix) html += `<span class="ok">${escapeHtml(prefix)}</span>`;

  if (mismatch) {
    html += `<span class="bad">${escapeHtml(mismatch)}</span>`;
    const afterBad = t.slice(okLen + mismatch.length);
    html += cursor + escapeHtml(afterBad);
  } else {
    html += cursor + escapeHtml(rest);
  }

  if (typedExtra) {
    html += `<span class="bad">${escapeHtml(typedExtra)}</span>`;
  }

  els.target.innerHTML = html;
}

function render() {
  if (!state) return;
  const tNowMs = nowMs();

  els.timeLeft.textContent = String(remainingSec(state, tNowMs));
  els.wpm.textContent = String(calcWpm(state, tNowMs));
  els.accuracy.textContent = String(Math.round(calcAccuracy(state)));
  els.mistakes.textContent = String(state.mistakes);
  els.progress.textContent = String(state.wordIndex + 1);
  els.total.textContent = String(state.words.length);
  setPrompt(`日本語: ${state.meaningJa || "—"}`);
  renderTarget();

  state.lastRenderAt = tNowMs;
}

function setPrompt(text) {
  els.prompt.textContent = text;
}

function startGame() {
  closeResult();
  if (!state) state = makeNewState();
  if (state.running) return;

  state.running = true;
  state.ended = false;
  state.startedAtMs = nowMs();
  state.endsAtMs = state.startedAtMs + state.timeLimitSec * 1000;

  setUiEnabled(true);
  setPrompt(`日本語: ${state.meaningJa || "—"}`);
  els.startBtn.textContent = "プレイ中";
  els.startBtn.disabled = true;

  state.timerId = window.setInterval(() => {
    const tNowMs = nowMs();
    if (!state || !state.running) return;
    if (remainingSec(state, tNowMs) <= 0) endGame();
    render();
  }, 100);

  render();
}

function endGame() {
  if (!state || state.ended) return;
  state.ended = true;
  state.running = false;
  window.clearInterval(state.timerId);
  state.timerId = 0;

  setUiEnabled(false);
  els.startBtn.textContent = "開始";
  els.startBtn.disabled = false;
  setPrompt("時間切れ。Enter で再開できます。");

  const tNowMs = nowMs();
  const wpm = calcWpm(state, tNowMs);
  const acc = calcAccuracy(state);

  els.rWpm.textContent = String(wpm);
  els.rAcc.textContent = formatPct(acc);
  els.rMiss.textContent = String(state.mistakes);
  els.rTyped.textContent = String(state.totalKeystrokes);
  openResult();
  render();
}

function resetGame() {
  closeResult();
  if (state?.timerId) window.clearInterval(state.timerId);
  state = makeNewState();
  setUiEnabled(false);
  els.startBtn.textContent = "開始";
  els.startBtn.disabled = false;
  els.typingInput.value = "";
  setPrompt("開始を押すか Enter を押してスタート。（日本語を見て英語を入力）");
  render();
}

function handleTypingInput(value) {
  if (!state || !state.running) return;
  const t = state.target ?? "";
  const tN = normalizeEn(t);
  const prev = state.input;
  state.input = value;
  const prevN = normalizeEn(prev);
  const valueN = normalizeEn(value);

  // Count keystrokes as delta in input length (ignore deletes)
  const delta = Math.max(0, valueN.length - prevN.length);
  if (delta > 0) {
    for (let i = prevN.length; i < valueN.length; i += 1) {
      state.totalKeystrokes += 1;
      if (tN[i] === valueN[i]) state.correctKeystrokes += 1;
      else state.mistakes += 1;
    }
  }

  if (valueN === tN) nextTarget();
  render();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function wireEvents() {
  els.startBtn.addEventListener("click", () => startGame());
  els.resetBtn.addEventListener("click", () => resetGame());
  els.againBtn.addEventListener("click", () => {
    resetGame();
    startGame();
  });
  els.closeBtn.addEventListener("click", () => closeResult());
  els.result.addEventListener("click", (e) => {
    if (e.target === els.result) closeResult();
  });

  els.typingInput.addEventListener("input", (e) => {
    handleTypingInput(e.target.value);
  });

  // Global shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (!state?.running) startGame();
    }
    if (e.key === "Escape") {
      resetGame();
    }
  });

  // If user changes settings while idle, update defaults
  els.timeLimit.addEventListener("change", () => {
    if (!state?.running) resetGame();
  });
  els.difficulty.addEventListener("change", () => {
    if (!state?.running) resetGame();
  });
}

wireEvents();
resetGame();


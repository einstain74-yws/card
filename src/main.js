/** @typedef {{ id: number; symbol: string; matched: boolean }} CardData */

import { isSupabaseConfigured } from "./supabaseClient.js";
import { submitGameScore, fetchTopScores } from "./scoreRecord.js";

const PAIR_COUNT = 8;
const CARD_VALUES = Array.from({ length: PAIR_COUNT }, (_, i) => String(i + 1));
const MISMATCH_MS = 750;

const boardEl = /** @type {HTMLDivElement} */ (document.getElementById("board"));
const flipsEl = /** @type {HTMLSpanElement} */ (document.getElementById("flips"));
const movesEl = /** @type {HTMLSpanElement} */ (document.getElementById("moves"));
const pairsEl = /** @type {HTMLSpanElement} */ (document.getElementById("pairs"));
const newGameBtn = /** @type {HTMLButtonElement} */ (document.getElementById("new-game"));
const winEl = /** @type {HTMLDivElement} */ (document.getElementById("win"));
const winTextEl = /** @type {HTMLParagraphElement} */ (document.getElementById("win-text"));
const winCloseBtn = /** @type {HTMLButtonElement} */ (document.getElementById("win-close"));
const winSaveEl = /** @type {HTMLParagraphElement} */ (document.getElementById("win-save"));
const leaderboardBody = /** @type {HTMLOListElement} */ (document.getElementById("leaderboard-body"));
const leaderboardEmpty = /** @type {HTMLParagraphElement} */ (document.getElementById("leaderboard-empty"));
const leaderboardErr = /** @type {HTMLParagraphElement} */ (document.getElementById("leaderboard-err"));
const leaderboardLoading = /** @type {HTMLParagraphElement} */ (document.getElementById("leaderboard-loading"));
const leaderboardRefreshBtn = /** @type {HTMLButtonElement} */ (document.getElementById("leaderboard-refresh"));

/** @type {CardData[]} */
let deck = [];
let gameStartedAt = 0;
let flips = 0;
let moves = 0;
let matchedCount = 0;
/** @type {number | null} */
let firstIndex = null;
let lock = false;

function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck() {
  const sym = CARD_VALUES;
  return shuffle(
    sym.flatMap((symbol, i) => [
      { id: i * 2, symbol, matched: false },
      { id: i * 2 + 1, symbol, matched: false },
    ])
  );
}

function updateHeader() {
  flipsEl.textContent = String(flips);
  movesEl.textContent = String(moves);
  pairsEl.textContent = `${matchedCount} / ${PAIR_COUNT}`;
}

function cardByIndex(i) {
  return /** @type {HTMLElement | null} */ (boardEl.querySelector(`[data-index="${i}"]`));
}

/**
 * @param {HTMLElement} card
 * @param {number} index
 */
function bindCardInput(card, index) {
  const open = (e) => {
    e.preventDefault();
    onCardClick(index);
  };
  card.addEventListener("click", open);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onCardClick(index);
    }
  });
}

/**
 * 3D 뒤집기: 뷰/WebView 3D 호환을 위해 <button> 대신 div ( 그리드 셀 + 키보드)
 * @param {CardData} c
 * @param {number} i
 */
function buildCardElement(c, i) {
  const card = document.createElement("div");
  card.className = "card";
  card.setAttribute("role", "gridcell");
  card.setAttribute("tabindex", c.matched ? "-1" : "0");
  card.dataset.index = String(i);
  card.setAttribute("aria-label", c.matched ? `맞춘 카드, ${c.symbol}` : "앞면이 가려짐, 클릭하여 뒤집기");
  card.setAttribute("aria-pressed", "false");
  if (c.matched) {
    card.setAttribute("aria-disabled", "true");
    card.classList.add("is-matched");
  }

  const persp = document.createElement("div");
  persp.className = "card__persp";
  persp.setAttribute("aria-hidden", "true");

  const inner = document.createElement("div");
  inner.className = "card__inner";

  const back = document.createElement("span");
  back.className = "card__face card__face--back";
  back.textContent = "?";

  const front = document.createElement("span");
  front.className = "card__face card__face--front";
  front.textContent = c.symbol;
  front.setAttribute("aria-hidden", "true");

  inner.append(back, front);
  persp.append(inner);
  card.append(persp);
  return card;
}

function renderBoard() {
  boardEl.replaceChildren();
  deck.forEach((c, i) => {
    const el = buildCardElement(c, i);
    if (!c.matched) {
      bindCardInput(el, i);
    }
    boardEl.appendChild(el);
  });
}

/**
 * @param {number} i
 */
function getOrCreateClientSession() {
  try {
    const k = "mcard_sb_sess";
    let s = sessionStorage.getItem(k);
    if (!s) {
      s = globalThis.crypto?.randomUUID?.() ?? `sess_${Date.now()}_${Math.random()}`;
      sessionStorage.setItem(k, s);
    }
    return s;
  } catch {
    return null;
  }
}

/**
 * @returns {Promise<void>}
 */
async function recordMemoryCardScore() {
  if (!winSaveEl) return;
  winSaveEl.hidden = true;
  winSaveEl.textContent = "";
  if (!isSupabaseConfigured()) {
    winSaveEl.hidden = false;
    winSaveEl.textContent = "Supabase 키가 없어 기록을 건너뜁니다. (프로젝트 루트 .env 를 확인하세요)";
    return;
  }
  const nameEl = /** @type {HTMLInputElement | null} */ (
    document.getElementById("player-name")
  );
  const playerName = nameEl && nameEl.value ? nameEl.value.trim() : "";
  const durationMs = Math.max(0, Date.now() - gameStartedAt);
  const { error } = await submitGameScore({
    playerName: playerName || null,
    flips,
    pairAttempts: moves,
    pairsTotal: PAIR_COUNT,
    durationMs,
    clientSession: getOrCreateClientSession(),
  });
  winSaveEl.hidden = false;
  if (error) {
    winSaveEl.style.color = "#f28b82";
    winSaveEl.textContent = `기록 저장에 실패했어요. (${error.message})`;
    return;
  }
  winSaveEl.style.color = "#81c995";
  winSaveEl.textContent = "기록이 Supabase( memory_card_scores )에 저장됐어요.";
  void refreshLeaderboard();
}

/**
 * @param {number | null} ms
 */
function formatDurationMs(ms) {
  if (ms == null || !Number.isFinite(ms)) {
    return "—";
  }
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m <= 0) {
    return `${r}초`;
  }
  return `${m}분 ${r}초`;
}

async function refreshLeaderboard() {
  if (!leaderboardBody) return;
  leaderboardEmpty.hidden = true;
  leaderboardErr.hidden = true;
  leaderboardErr.textContent = "";
  leaderboardLoading.hidden = false;
  leaderboardBody.replaceChildren();
  if (!isSupabaseConfigured()) {
    leaderboardLoading.hidden = true;
    leaderboardErr.hidden = false;
    leaderboardErr.textContent = "Supabase 연결이 없어 리더보드를 불러올 수 없어요.";
    return;
  }
  const { data, error } = await fetchTopScores(12);
  leaderboardLoading.hidden = true;
  if (error) {
    leaderboardErr.hidden = false;
    leaderboardErr.textContent = error.message;
    return;
  }
  if (!data || data.length === 0) {
    leaderboardEmpty.hidden = false;
    return;
  }
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const li = document.createElement("li");
    li.className = "lb-row";
    if (i === 0) {
      li.classList.add("lb-row--gold");
    } else if (i === 1) {
      li.classList.add("lb-row--silver");
    } else if (i === 2) {
      li.classList.add("lb-row--bronze");
    }
    const name = (row.player_name && row.player_name.trim()) || "익명";
    li.innerHTML = `
      <span class="lb-rank" aria-label="순위 ${i + 1}"><span class="lb-rank__n">${i + 1}</span></span>
      <span class="lb-name">${escapeHtml(name)}</span>
      <span class="lb-stat" title="쌍 시도"><span class="lb-stat__k">쌍</span> ${row.pair_attempts}</span>
      <span class="lb-stat" title="뒤집기"><span class="lb-stat__k">뒤</span> ${row.flips}</span>
      <span class="lb-stat" title="클리어까지">${escapeHtml(formatDurationMs(row.duration_ms))}</span>
    `;
    leaderboardBody.appendChild(li);
  }
}

/**
 * @param {string} s
 */
function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function onCardClick(i) {
  if (lock) return;
  const c = deck[i];
  if (c.matched) return;
  const el = cardByIndex(i);
  if (!el) return;
  if (el.classList.contains("is-flipped")) return;

  el.classList.add("is-flipped");
  el.setAttribute("aria-pressed", "true");
  el.setAttribute("aria-label", `숫자 ${c.symbol} 보임`);
  flips += 1;
  updateHeader();

  if (firstIndex === null) {
    firstIndex = i;
    return;
  }
  if (firstIndex === i) return;

  const j = i;
  const a = deck[firstIndex];
  const b = deck[j];
  moves += 1;
  updateHeader();

  if (a.symbol === b.symbol) {
    a.matched = true;
    b.matched = true;
    matchedCount += 1;
    updateHeader();
    const el1 = cardByIndex(firstIndex);
    const el2 = cardByIndex(j);
    if (el1) {
      el1.classList.add("is-matched", "is-pair-burst");
      el1.setAttribute("aria-label", `맞춘 카드, ${a.symbol}`);
      el1.setAttribute("tabindex", "-1");
      const stripBurst1 = () => el1.classList.remove("is-pair-burst");
      el1.addEventListener("animationend", stripBurst1, { once: true });
      window.setTimeout(stripBurst1, 800);
    }
    if (el2) {
      el2.classList.add("is-matched", "is-pair-burst");
      el2.setAttribute("aria-label", `맞춘 카드, ${b.symbol}`);
      el2.setAttribute("tabindex", "-1");
      const stripBurst2 = () => el2.classList.remove("is-pair-burst");
      el2.addEventListener("animationend", stripBurst2, { once: true });
      window.setTimeout(stripBurst2, 800);
    }
    firstIndex = null;
    if (matchedCount === PAIR_COUNT) {
      showWin();
    }
    return;
  }

  lock = true;
  const f = firstIndex;
  firstIndex = null;
  window.setTimeout(() => {
    const e1 = cardByIndex(f);
    const e2 = cardByIndex(j);
    if (e1) {
      e1.classList.remove("is-flipped");
      e1.setAttribute("aria-pressed", "false");
      e1.setAttribute("aria-label", "앞면이 가려짐, 클릭하여 뒤집기");
    }
    if (e2) {
      e2.classList.remove("is-flipped");
      e2.setAttribute("aria-pressed", "false");
      e2.setAttribute("aria-label", "앞면이 가려짐, 클릭하여 뒤집기");
    }
    lock = false;
  }, MISMATCH_MS);
}

function showWin() {
  winTextEl.textContent = `총 뒤집기 ${flips}번, 쌍 시도 ${moves}번으로 완성했어요.`;
  winEl.classList.add("is-visible");
  winEl.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => {
    winCloseBtn.focus({ preventScroll: true });
  });
  void recordMemoryCardScore();
}

function hideWin() {
  if (winEl.contains(document.activeElement)) {
    newGameBtn?.focus({ preventScroll: true });
  }
  winEl.classList.remove("is-visible");
  winEl.setAttribute("aria-hidden", "true");
}

function startNewGame() {
  hideWin();
  gameStartedAt = Date.now();
  deck = buildDeck();
  flips = 0;
  moves = 0;
  matchedCount = 0;
  firstIndex = null;
  lock = false;
  updateHeader();
  renderBoard();
}

newGameBtn.addEventListener("click", () => {
  startNewGame();
});

if (leaderboardRefreshBtn) {
  leaderboardRefreshBtn.addEventListener("click", () => {
    void refreshLeaderboard();
  });
}

function onWinAction(e) {
  if (!winEl.classList.contains("is-visible")) return;
  const t = e.target;
  if (t === winEl) {
    e.preventDefault();
    startNewGame();
    return;
  }
  if (t instanceof Element && t.closest("#win-close")) {
    e.preventDefault();
    e.stopPropagation();
    startNewGame();
  }
}

winEl.addEventListener("click", onWinAction);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && winEl.classList.contains("is-visible")) {
    e.preventDefault();
    startNewGame();
  }
});

window.addEventListener("DOMContentLoaded", () => {
  startNewGame();
  void refreshLeaderboard();
});

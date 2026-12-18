import { createRunnerEngine } from "./voxel/runner_engine.js";
import { soundFX } from "./voxel/sound_fx.js";
import { createCharacterBuilderController } from "./character_builder.js";
import { createClassroomController } from "./classroom_ui.js";
import { createMultiplayerClient } from "./multiplayer_client.js";
import { generateMathQuizQuestion, checkMathQuizAnswer } from "../src/math_quiz.ts";
import {
  getLang,
  onLangChange,
  pickLang,
  renderLangSwitchHtml,
  setLang,
  t,
} from "./i18n.js";

const urlParams = new URLSearchParams(location.search);
const initialJoinCode = urlParams.get("join") || urlParams.get("room") || "";
const autoStartParam = urlParams.get("autostart") === "1";

const worldCanvas = document.getElementById("world-canvas");
const weaveToast = document.getElementById("weave-toast");
const vocabBanner = document.getElementById("vocab-banner");
const worldPromptBanner = document.getElementById("world-prompt-banner");

// Overlays
const titleOverlay = document.getElementById("title-overlay");
const titlePremise = document.getElementById("title-premise");
const titleLevelGrid = document.getElementById("title-level-grid");
const startRunBtn = document.getElementById("start-run-btn");
const startRunLabel = document.getElementById("start-run-label");
const titleClassBtn = document.getElementById("title-class-btn");
const titleClassLabel = document.getElementById("title-class-label");
const titleAvatarBtn = document.getElementById("title-avatar-btn");
const titleAvatarDot = document.getElementById("title-avatar-dot");
const titleAvatarLabel = document.getElementById("title-avatar-label");
const titleLangSwitch = document.getElementById("title-lang-switch");
const titleControlsHint = document.getElementById("title-controls-hint");

// Playing HUD
const gameHud = document.getElementById("game-hud");
const hudLevelLabel = document.getElementById("hud-level-label");
const hudGatesTitle = document.getElementById("hud-gates-title");
const hudGatePips = document.getElementById("hud-gate-pips");
const hudComboPill = document.getElementById("hud-combo-pill");
const hudClassBadge = document.getElementById("hud-class-badge");
const hudCenter = document.getElementById("hud-center");
const trackBar = document.querySelector(".track-bar");
const trackFill = document.getElementById("track-fill");
const trackCrownMark = document.getElementById("track-crown-mark");
let trackMarkers = document.querySelectorAll(".track-marker");
const staminaPill = document.getElementById("stamina-pill");
const staminaFill = document.getElementById("stamina-fill");
const hudStaminaPct = document.getElementById("hud-stamina-pct");
const hudMathBtn = document.getElementById("hud-math-btn");
const hudTimer = document.getElementById("hud-timer");
const hudStars = document.getElementById("hud-stars");
const onlinePill = document.getElementById("online-pill");
const onlineCountEl = document.getElementById("online-count");
const hudSlapBtn = document.getElementById("hud-slap-btn");
const autoRunBtn = document.getElementById("autorun-btn");
const autorunText = document.getElementById("autorun-text");
const muteBtn = document.getElementById("mute-btn");
const muteIconOn = document.getElementById("mute-icon-on");
const muteIconOff = document.getElementById("mute-icon-off");
const hudPauseBtn = document.getElementById("hud-pause-btn");

// Mobile Touch Controls
const mobileControls = document.getElementById("mobile-controls");
const walkJoystick = document.getElementById("walk-joystick");
const walkJoystickKnob = document.getElementById("walk-joystick-knob");
const walkJoyUp = document.getElementById("walk-joy-up");
const walkJoyDown = document.getElementById("walk-joy-down");
const walkJoyLeft = document.getElementById("walk-joy-left");
const walkJoyRight = document.getElementById("walk-joy-right");
const mobileMathBtn = document.getElementById("mobile-math-btn");
const mobileSprintBtn = document.getElementById("mobile-sprint-btn");
const mobileSlapBtn = document.getElementById("mobile-slap-btn");
const mobileJumpBtn = document.getElementById("mobile-jump-btn");

// Question Gate & Math Refill Modals
const questionOverlay = document.getElementById("question-overlay");
const questionCard = document.getElementById("question-card");
const mathOverlay = document.getElementById("math-overlay");
const mathCard = document.getElementById("math-card");

// Pause & Results Overlays
const pauseOverlay = document.getElementById("pause-overlay");
const pauseEyebrow = document.getElementById("pause-eyebrow");
const pauseLevelTitle = document.getElementById("pause-level-title");
const pauseLangSwitch = document.getElementById("pause-lang-switch");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const pauseAvatarBtn = document.getElementById("pause-avatar-btn");
const pauseClassBtn = document.getElementById("pause-class-btn");
const pauseTitleBtn = document.getElementById("pause-title-btn");

const resultsOverlay = document.getElementById("results-overlay");
const resultsCard = document.getElementById("results-card");

// Modals
const avatarDialog = document.getElementById("avatar-dialog");
const classroomDialog = document.getElementById("classroom-dialog");

// Visitor Token Headers
const VISITOR_STORAGE_KEY = "geminisland_visitor_token_v1";
let cachedVisitorToken = (() => {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(VISITOR_STORAGE_KEY) : null;
  } catch {
    return null;
  }
})();

function buildVisitorHeaders(extra = {}) {
  const headers = { ...extra };
  if (cachedVisitorToken) headers["x-meadow-visitor"] = cachedVisitorToken;
  return headers;
}

function escapeHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRunTimer(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  return `${String(mins).padStart(2, "0")}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
}

let toastTimer = null;
function showToast(text, durationMs = 3200) {
  if (!text || !weaveToast) return;
  weaveToast.textContent = text;
  weaveToast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    weaveToast.hidden = true;
  }, durationMs);
}

// App State
let uiState = "title"; // "title" | "playing" | "question" | "math" | "paused" | "gameover"
let selectedLevel = 1;
let stations = [];
let answersByTask = {};
let gateCorrectness = new Array(10).fill(null);
let activeQuestion = null; // { gateIndex, station, task, checked, showHint, selectedTileIndices, isMasteryTrial }
let activeMathQuestion = null; // { question, chosen, correct, timedOut }
let activeMathMode = "stamina"; // "stamina" | "tnt"
let activeTntCrate = null;
let tntDeadlineMs = 0;
let tntRemainingSec = 10;
let tntTimerId = null;
let lastTntBeepSec = 11;
let mathResumeTimer = null;
let vocabBannerTimer = null;
let comboStreak = 0;
let maxComboStreak = 0;
let unmasteredGateIndices = [];
let mistakeHistory = [];
let pendingFinishSummary = null;
let lastResultsSummary = null;
let latestSessionInfo = { joined: false, hosting: false, student: null, room: null };
let pendingEnterRunAfterAvatar = false;
let sawTouchInput = false;
let joyPointerId = null;
let activeWorldPrompt = null;
let worldPromptWrongTimer = null;

function clearTntTimer() {
  if (tntTimerId) {
    clearInterval(tntTimerId);
    tntTimerId = null;
  }
}

function showVocabBanner(orb) {
  if (!orb || !vocabBanner) return;
  const meaningSuffix = getLang() === "en" && orb.meaningEn ? ` (${orb.meaningEn})` : "";
  vocabBanner.innerHTML = `
    <div class="vocab-banner-eyebrow">${escapeHtml(t("vocabBannerEyebrow"))}</div>
    <div class="vocab-banner-term">${escapeHtml(orb.termDe)}${escapeHtml(meaningSuffix)}</div>
    <div class="vocab-banner-tip">${escapeHtml(pickLang(orb.tipDe, orb.tipEn))}</div>
  `;
  vocabBanner.hidden = false;
  if (vocabBannerTimer) clearTimeout(vocabBannerTimer);
  vocabBannerTimer = setTimeout(() => {
    vocabBanner.hidden = true;
  }, 4400);
}

function renderWorldPromptBanner(info, wrongMsg = "") {
  if (!worldPromptBanner) return;
  if ((!info && !wrongMsg) || uiState !== "playing") {
    worldPromptBanner.hidden = true;
    return;
  }
  const isBridge = info?.mode === "word_bridge";
  const eyebrow = isBridge
    ? t("sentenceBridgeEyebrow", { done: info?.done ?? 0, total: info?.total ?? 0 })
    : t("choiceWallEyebrow");
  const promptText = info?.promptDe || "";
  const subText = wrongMsg || info?.hintDe || "";
  worldPromptBanner.className =
    "world-prompt-banner" + (isBridge ? " is-bridge" : "") + (wrongMsg ? " is-wrong" : "");
  worldPromptBanner.innerHTML = `
    <div class="world-prompt-eyebrow">${escapeHtml(eyebrow)}</div>
    ${promptText ? `<div class="world-prompt-text">${escapeHtml(promptText)}</div>` : ""}
    ${subText ? `<div class="world-prompt-sub">${escapeHtml(subText)}</div>` : ""}
  `;
  worldPromptBanner.hidden = false;
}

function setUiState(nextState) {
  if (nextState !== "math") {
    clearTntTimer();
    if (mathResumeTimer) {
      clearTimeout(mathResumeTimer);
      mathResumeTimer = null;
    }
  }
  uiState = nextState;
  document.body.dataset.state = nextState;
  engine?.setGameState(nextState);

  titleOverlay.hidden = nextState !== "title";
  gameHud.hidden = nextState === "title";
  questionOverlay.hidden = nextState !== "question";
  if (mathOverlay) {
    mathOverlay.hidden = nextState !== "math";
    mathOverlay.classList.toggle("is-tnt-overlay", nextState === "math" && activeMathMode === "tnt");
  }
  pauseOverlay.hidden = nextState !== "paused";
  resultsOverlay.hidden = nextState !== "gameover";
  if (nextState !== "playing") {
    if (vocabBanner) vocabBanner.hidden = true;
    if (worldPromptBanner) worldPromptBanner.hidden = true;
  } else if (activeWorldPrompt) {
    renderWorldPromptBanner(activeWorldPrompt);
  }

  syncMobileControlsVisibility();
}

function isTouchOrMobileViewport() {
  if (sawTouchInput) return true;
  if (window.matchMedia?.("(pointer: coarse)")?.matches) return true;
  if ((navigator.maxTouchPoints || 0) > 0 && window.innerWidth <= 1180) return true;
  return window.innerWidth <= 820;
}

function syncMobileControlsVisibility() {
  const show = uiState === "playing" && isTouchOrMobileViewport();
  mobileControls.hidden = !show;
  if (!show) resetJoystick();
}

function syncMuteUi() {
  const muted = soundFX.isMuted();
  if (muteBtn) muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  if (muteIconOn) muteIconOn.hidden = muted;
  if (muteIconOff) muteIconOff.hidden = !muted;
}

function syncAutoRunUi(enabled) {
  if (autoRunBtn) {
    autoRunBtn.classList.toggle("is-active", enabled);
    autoRunBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
  }
}

function syncSlapUi(slapEnabled, cooldownFrac = 0) {
  const pvpOn = Boolean(slapEnabled);
  const cooling = cooldownFrac > 0.01;
  if (hudSlapBtn) {
    hudSlapBtn.disabled = false;
    hudSlapBtn.classList.toggle("is-pvp-off", !pvpOn);
    hudSlapBtn.classList.toggle("is-cooldown", cooling);
    hudSlapBtn.title = pvpOn ? t("slapHudTitleOn") : t("slapHudTitleOff");
    const lbl = hudSlapBtn.querySelector(".hud-btn-text");
    if (lbl) lbl.textContent = pvpOn ? t("slapHudBtn") : t("slapBotBtn");
  }
  if (mobileSlapBtn) {
    mobileSlapBtn.hidden = false;
    mobileSlapBtn.classList.toggle("is-cooldown", cooling);
    mobileSlapBtn.textContent = t("mobileSlapLabel");
  }
}

function syncComboPill() {
  if (!hudComboPill) return;
  if (comboStreak >= 2) {
    const mult = Math.min(4, 1 + Math.floor(comboStreak / 2));
    hudComboPill.textContent = t("comboStreakBadge", { streak: comboStreak, mult });
    hudComboPill.hidden = false;
  } else {
    hudComboPill.hidden = true;
  }
}

function syncStaminaUi(staminaVal = 100, overcharge = false, sprinting = false) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(staminaVal) || 0)));
  if (staminaFill) {
    staminaFill.style.width = `${pct}%`;
    staminaFill.classList.toggle("is-low", pct <= 25 && !overcharge);
    staminaFill.classList.toggle("is-overcharge", Boolean(overcharge));
  }
  if (hudStaminaPct) {
    hudStaminaPct.textContent = overcharge ? t("boostBadge") : `${pct}%`;
    hudStaminaPct.classList.toggle("is-overcharge", Boolean(overcharge));
  }
  hudMathBtn?.classList.toggle("is-low", pct <= 35 && !overcharge);
  mobileMathBtn?.classList.toggle("is-low", pct <= 35 && !overcharge);
  mobileSprintBtn?.classList.toggle("is-active", Boolean(sprinting));
}

function buildGateHudElements(course) {
  const gates = course?.gates || [];
  const count = gates.length || 10;

  if (hudGatePips) {
    hudGatePips.innerHTML = Array.from({ length: count }, (_, idx) => {
      return `<span class="gate-pip">${idx + 1}</span>`;
    }).join("");
  }

  if (trackBar) {
    trackBar.querySelectorAll(".track-marker").forEach((el) => el.remove());
    const crownEl = trackBar.querySelector(".track-crown-mark");
    gates.forEach((g, idx) => {
      const marker = document.createElement("span");
      marker.className = "track-marker";
      marker.style.left = `${Math.round((g.progressPct || 0) * 100)}%`;
      marker.title = t("gateTitle", { n: idx + 1 });
      if (crownEl) trackBar.insertBefore(marker, crownEl);
      else trackBar.appendChild(marker);
    });
    trackMarkers = trackBar.querySelectorAll(".track-marker");
  }
}

function syncTrackMarkers(gateMarkers) {
  if (!Array.isArray(gateMarkers) || !gateMarkers.length) return;
  if (trackMarkers.length !== gateMarkers.length && trackBar) {
    const crownEl = trackBar.querySelector(".track-crown-mark");
    trackBar.querySelectorAll(".track-marker").forEach((el) => el.remove());
    gateMarkers.forEach((pct, idx) => {
      const marker = document.createElement("span");
      marker.className = "track-marker";
      marker.style.left = `${Math.round((pct || 0) * 100)}%`;
      marker.title = t("gateTitle", { n: idx + 1 });
      if (crownEl) trackBar.insertBefore(marker, crownEl);
      else trackBar.appendChild(marker);
    });
    trackMarkers = trackBar.querySelectorAll(".track-marker");
  } else {
    trackMarkers.forEach((m, idx) => {
      const pct = gateMarkers[idx];
      if (typeof pct === "number" && Number.isFinite(pct)) {
        m.style.left = `${Math.round(pct * 100)}%`;
      }
    });
  }
}

function performLocalSlap() {
  if (uiState !== "playing") return;
  const res = engine.triggerLocalSlap();
  if (!res?.ok) return;
  if (res.payload) {
    mpClient?.sendSlap?.(res.payload);
  }
}

function syncAvatarSwatchDot(app) {
  const col = app?.topColor || app?.hatColor || "#4c82d4";
  if (titleAvatarDot) titleAvatarDot.style.backgroundColor = col;
}

function syncGatePips() {
  if (!hudGatePips) return;
  const pips = hudGatePips.querySelectorAll(".gate-pip");
  pips.forEach((pip, idx) => {
    pip.classList.remove("is-done", "is-wrong");
    const state = gateCorrectness[idx];
    if (state === true) pip.classList.add("is-done");
    else if (state === false) pip.classList.add("is-wrong");
  });
  trackMarkers.forEach((m, idx) => {
    m.classList.toggle("is-open", gateCorrectness[idx] !== null && gateCorrectness[idx] !== undefined);
  });
}

function syncTitleHeader() {
  const { joined, hosting, student, room } = latestSessionInfo;
  if (titleClassLabel) {
    titleClassLabel.textContent = joined && room && student
      ? t("classPrefix", { code: room.code, name: student.name })
      : hosting && room
        ? t("rosterPrefix", { code: room.code })
        : t("joinHostClass");
  }
  if (hudClassBadge) {
    if (joined && room && student) {
      hudClassBadge.textContent = `${room.code} · ${student.name}`;
      hudClassBadge.hidden = false;
    } else if (hosting && room) {
      hudClassBadge.textContent = `${t("clTeacherName")} ${room.code}`;
      hudClassBadge.hidden = false;
    } else {
      hudClassBadge.hidden = true;
    }
  }
}

function renderTitleLevelGrid() {
  if (!titleLevelGrid || !stations.length) return;
  const prog = classroomCtrl?.getProgressState?.() || {
    unlockedLevel: 1,
    completedStationIds: [],
    stationStars: {},
  };
  const unlockedMax = Math.max(1, prog.unlockedLevel || 1);

  if (selectedLevel > unlockedMax) selectedLevel = unlockedMax;

  titleLevelGrid.innerHTML = stations
    .map((st) => {
      const locked = st.level > unlockedMax;
      const isSelected = st.level === selectedLevel;
      const stars = Number(prog.stationStars?.[st.id] || 0);
      const starsText = locked
        ? t("levelLocked")
        : stars > 0
          ? "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars))
          : t("levelReady");
      return `
        <button
          type="button"
          class="level-tile ${isSelected ? "is-selected" : ""}"
          data-level-select="${st.level}"
          ${locked ? "disabled" : ""}
        >
          <div class="level-tile-top">
            <span>${escapeHtml(t("levelWord", { level: st.level }))}</span>
            <span class="level-tile-stars">${escapeHtml(starsText)}</span>
          </div>
          <div class="level-tile-title">${escapeHtml(st.title)}</div>
          <div class="level-tile-topic">${escapeHtml(pickLang(st.topicDe, st.topicEn))}</div>
        </button>
      `;
    })
    .join("");

  const activeSt = stations.find((s) => s.level === selectedLevel) || stations[0];
  if (startRunLabel && activeSt) {
    startRunLabel.textContent = t("startLevelBtn", {
      level: activeSt.level,
      title: activeSt.title,
    });
  }
}

function applyStaticTranslations() {
  document.documentElement.lang = getLang();
  document.title = t("pageTitle");
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) descMeta.setAttribute("content", t("pageDesc"));

  if (titlePremise) titlePremise.textContent = t("titlePremise");
  if (titleAvatarLabel) titleAvatarLabel.textContent = t("runnerBtn");
  if (titleControlsHint) titleControlsHint.textContent = t("controlsHint");
  if (titleLangSwitch) titleLangSwitch.innerHTML = renderLangSwitchHtml("title-lang");
  if (pauseLangSwitch) pauseLangSwitch.innerHTML = renderLangSwitchHtml("pause-lang");

  if (hudGatesTitle) hudGatesTitle.textContent = t("gatesHudTitle");
  if (hudCenter) hudCenter.setAttribute("aria-label", t("trackAria"));
  if (trackCrownMark) trackCrownMark.title = t("finishCrownTitle");
  if (staminaPill) staminaPill.title = t("staminaTitle");
  if (hudMathBtn) {
    hudMathBtn.textContent = t("mathHudBtn");
    hudMathBtn.title = t("mathHudTitle");
  }
  if (autoRunBtn) autoRunBtn.title = t("autoHudTitle");
  if (autorunText) autorunText.textContent = t("autoHudBtn");
  if (muteBtn) muteBtn.title = t("muteTitle");
  if (hudPauseBtn) hudPauseBtn.title = t("pauseTitle");

  if (mobileMathBtn) mobileMathBtn.setAttribute("aria-label", t("mobileMathAria"));
  if (mobileSprintBtn) mobileSprintBtn.textContent = t("mobileSprintLabel");
  if (mobileSlapBtn) mobileSlapBtn.textContent = t("mobileSlapLabel");
  if (mobileJumpBtn) mobileJumpBtn.textContent = t("mobileJumpLabel");

  if (pauseEyebrow) pauseEyebrow.textContent = t("pausedEyebrow");
  if (resumeBtn) resumeBtn.textContent = t("resumeRunBtn");
  if (pauseRestartBtn) pauseRestartBtn.textContent = t("restartCourseBtn");
  if (pauseAvatarBtn) pauseAvatarBtn.textContent = t("customizeRunnerBtn");
  if (pauseClassBtn) pauseClassBtn.textContent = t("classroomRosterBtn");
  if (pauseTitleBtn) pauseTitleBtn.textContent = t("levelSelectBtn");

  const course = engine?.getCurrentCourse?.();
  if (course) {
    if (hudLevelLabel) {
      hudLevelLabel.textContent = `${t("lvlShort", { level: course.level })} · ${course.title}`;
    }
    if (pauseLevelTitle) {
      pauseLevelTitle.textContent = `${t("levelWord", { level: course.level })} · ${course.title}`;
    }
  }
  trackMarkers.forEach((m, idx) => {
    m.title = t("gateTitle", { n: idx + 1 });
  });

  syncTitleHeader();
  syncComboPill();
  syncSlapUi(engine?.isSlapEnabled?.() ?? true, 0);
  renderTitleLevelGrid();
  engine?.refreshLocalizedTextures?.();

  if (uiState === "question" && activeQuestion) renderQuestionCard();
  else if (uiState === "math" && activeMathQuestion) renderMathCard();
  else if (uiState === "gameover" && lastResultsSummary) renderResultsOverlay();
  else if (uiState === "playing" && activeWorldPrompt) renderWorldPromptBanner(activeWorldPrompt);
}

function startCourseRun(levelNum = selectedLevel) {
  clearTntTimer();
  selectedLevel = Math.max(1, Math.min(stations.length || 6, levelNum));
  answersByTask = {};
  activeQuestion = null;
  activeMathQuestion = null;
  activeMathMode = "stamina";
  activeTntCrate = null;
  comboStreak = 0;
  maxComboStreak = 0;
  unmasteredGateIndices = [];
  mistakeHistory = [];
  pendingFinishSummary = null;
  lastResultsSummary = null;
  activeWorldPrompt = null;
  if (worldPromptWrongTimer) {
    clearTimeout(worldPromptWrongTimer);
    worldPromptWrongTimer = null;
  }
  if (vocabBanner) vocabBanner.hidden = true;
  if (worldPromptBanner) worldPromptBanner.hidden = true;

  engine.loadLevel(selectedLevel);
  engine.setMasteryPendingCount(0);
  const course = engine.getCurrentCourse();
  const totalGates = course?.gates?.length || 10;
  gateCorrectness = new Array(totalGates).fill(null);
  buildGateHudElements(course);
  syncGatePips();
  syncComboPill();

  if (hudLevelLabel && course) {
    hudLevelLabel.textContent = `${t("lvlShort", { level: course.level })} · ${course.title}`;
  }
  if (pauseLevelTitle && course) {
    pauseLevelTitle.textContent = `${t("levelWord", { level: course.level })} · ${course.title}`;
  }
  setUiState("playing");
  soundFX.ensureCtx();
}

// ---------------- Question Gate & Mastery Trial Modal ----------------

function renderQuestionCard() {
  if (!activeQuestion || !questionCard) return;
  const { gateIndex, station, task, checked, showHint, selectedTileIndices, isMasteryTrial } = activeQuestion;

  const promptHtml = escapeHtml(task.promptDe).replace(
    "___",
    `<span class="gr-blank">${
      checked?.correct ? escapeHtml(checked.correctAnswerDisplay) : "____"
    }</span>`,
  );

  let interactionHtml = "";
  if (task.kind === "choice") {
    const chosenVal = activeQuestion.lastSubmitted ?? answersByTask[task.id];
    const optsHtml = task.options
      .map((opt, idx) => {
        let stateCls = "";
        if (checked) {
          if (opt === checked.correctAnswerDisplay) stateCls = "is-correct";
          else if (opt === chosenVal && !checked.correct) stateCls = "is-wrong";
        }
        return `
          <button
            type="button"
            class="gr-option-btn ${stateCls}"
            data-q-option="${escapeHtml(opt)}"
            ${checked ? "disabled" : ""}
          >
            <span class="gr-option-key">${idx + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      })
      .join("");
    interactionHtml = `<div class="gr-options-grid">${optsHtml}</div>`;
  } else {
    const selectedWords = selectedTileIndices.map((i) => task.tiles[i]);
    const builtHtml = selectedWords.length
      ? selectedWords
          .map(
            (word, orderIdx) => `
              <button
                type="button"
                class="gr-tile-btn is-placed"
                data-q-remove-pos="${orderIdx}"
                ${checked ? "disabled" : ""}
              >
                ${escapeHtml(word)}
              </button>
            `,
          )
          .join("")
      : `<span class="gr-tray-placeholder">${escapeHtml(t("wordOrderPlaceholder"))}</span>`;

    const bankHtml = task.tiles
      .map((word, idx) => {
        const used = selectedTileIndices.includes(idx);
        return `
          <button
            type="button"
            class="gr-tile-btn ${used ? "is-used" : ""}"
            data-q-pick-tile="${idx}"
            ${used || checked ? "disabled" : ""}
          >
            ${escapeHtml(word)}
          </button>
        `;
      })
      .join("");

    interactionHtml = `
      <div class="gr-tray">${builtHtml}</div>
      <div class="gr-bank">${bankHtml}</div>
      ${
        !checked
          ? `
        <div class="gr-word-actions">
          <button type="button" class="cl-btn cl-btn-secondary" data-q-clear ${
            selectedWords.length ? "" : "disabled"
          }>${escapeHtml(t("clearBtn"))}</button>
          <button type="button" class="cl-btn cl-btn-primary" data-q-check-tiles ${
            selectedWords.length === task.tiles.length ? "" : "disabled"
          }>${escapeHtml(t("checkSentenceBtn"))}</button>
        </div>
      `
          : ""
      }
    `;
  }

  let feedbackHtml = "";
  if (checked) {
    const explanationText = pickLang(checked.explanationDe || checked.explanation, checked.explanation);
    if (isMasteryTrial) {
      if (checked.correct) {
        const remAfter = unmasteredGateIndices.length;
        const btnText = remAfter > 0 ? t("masteryNextBtn") : t("masteryUnlockFinish");
        feedbackHtml = `
          <div class="gr-feedback is-pass">
            <div class="gr-feedback-head">${escapeHtml(t("correctMasteryHead"))}</div>
            <div class="gr-feedback-body">${escapeHtml(explanationText)}</div>
          </div>
          <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-q-smash>
            ${escapeHtml(btnText)}
          </button>
        `;
      } else {
        feedbackHtml = `
          <div class="gr-feedback is-fail">
            <div class="gr-feedback-head">${escapeHtml(t("masteryWrongRetry"))}</div>
            <div class="gr-feedback-body">${escapeHtml(explanationText)}</div>
          </div>
          <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-q-mastery-retry>
            ${escapeHtml(t("tryAgainBtn"))}
          </button>
        `;
      }
    } else {
      const headText = checked.correct
        ? t("correctGateHead", { streak: Math.max(1, comboStreak) })
        : t("solutionPrefix", { answer: checked.correctAnswerDisplay });
      const extraWrongNote = !checked.correct
        ? `<div class="gr-feedback-body"><strong>${escapeHtml(t("wrongGateQueuedNote"))}</strong></div>`
        : "";
      feedbackHtml = `
        <div class="gr-feedback ${checked.correct ? "is-pass" : "is-fail"}">
          <div class="gr-feedback-head">${escapeHtml(headText)}</div>
          <div class="gr-feedback-body">${escapeHtml(explanationText)}</div>
          ${extraWrongNote}
        </div>
        <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-q-smash>
          ${escapeHtml(t("smashKeepRunning"))}
        </button>
      `;
    }
  }

  const totalGates = gateCorrectness.length || 10;
  const tagText = isMasteryTrial
    ? t("masteryTrialTag", {
        idx: 1,
        total: Math.max(1, unmasteredGateIndices.length + (checked?.correct ? 1 : 0)),
      })
    : t("questionGateTag", {
        idx: gateIndex + 1,
        total: totalGates,
        level: station.level,
      });

  const hintText = pickLang(task.promptHintDe || task.promptHint, task.promptHint);

  questionCard.innerHTML = `
    <div class="gr-header">
      <div>
        <div class="gr-level-tag ${isMasteryTrial ? "mastery-tag" : ""}">${escapeHtml(tagText)}</div>
        <h2 class="gr-title">${escapeHtml(station.title)}</h2>
        <p class="gr-topic">${escapeHtml(pickLang(station.topicDe, station.topicEn))}</p>
        ${isMasteryTrial ? `<p class="mastery-note">${escapeHtml(t("masteryTrialNote"))}</p>` : ""}
      </div>
    </div>

    <div class="gr-prompt-card">
      <div class="gr-prompt-de">${promptHtml}</div>
      <div class="gr-hint-row">
        <button type="button" class="cl-link-btn" data-q-hint>
          ${escapeHtml(showHint ? t("grammarTipHide") : t("grammarTipShow"))}
        </button>
        ${showHint ? `<span class="gr-hint-text">${escapeHtml(hintText)}</span>` : ""}
      </div>
    </div>

    ${interactionHtml}
    ${feedbackHtml}
  `;
}

function openQuestionGate(gate) {
  const station = stations.find((s) => s.level === selectedLevel);
  const task = station?.tasks?.[gate.index] || station?.tasks?.find((tItem) => tItem.id === gate.taskId);
  if (!station || !task) {
    engine.unlockGate(gate.index);
    return;
  }
  activeQuestion = {
    gateIndex: gate.index,
    station,
    task,
    checked: null,
    lastSubmitted: null,
    showHint: false,
    selectedTileIndices: [],
    isMasteryTrial: false,
  };
  renderQuestionCard();
  setUiState("question");
}

function openNextMasteryTrialQuestion() {
  if (!unmasteredGateIndices.length) {
    activeQuestion = null;
    if (pendingFinishSummary) {
      const s = pendingFinishSummary;
      pendingFinishSummary = null;
      void handleFinishComplete(s);
    } else {
      setUiState("playing");
    }
    return;
  }
  const nextGateIdx = unmasteredGateIndices[0];
  const course = engine.getCurrentCourse();
  const gate = course?.gates?.[nextGateIdx];
  const station = stations.find((s) => s.level === selectedLevel);
  const task =
    station?.tasks?.[nextGateIdx] ||
    (gate ? station?.tasks?.find((tItem) => tItem.id === gate.taskId) : null);

  if (!station || !task) {
    unmasteredGateIndices.shift();
    engine.setMasteryPendingCount(unmasteredGateIndices.length);
    openNextMasteryTrialQuestion();
    return;
  }

  activeQuestion = {
    gateIndex: nextGateIdx,
    station,
    task,
    checked: null,
    lastSubmitted: null,
    showHint: false,
    selectedTileIndices: [],
    isMasteryTrial: true,
  };
  renderQuestionCard();
  setUiState("question");
}

async function submitGateAnswer(answerVal) {
  if (!activeQuestion || activeQuestion.checked) return;
  const { gateIndex, station, task, isMasteryTrial } = activeQuestion;
  activeQuestion.lastSubmitted = answerVal;

  const res = await classroomCtrl.checkSingleTask(station.id, task.id, answerVal);
  if (!res?.ok) return;

  activeQuestion.checked = res;

  if (isMasteryTrial) {
    if (res.correct) {
      answersByTask[task.id] = answerVal;
      gateCorrectness[gateIndex] = true;
      unmasteredGateIndices = unmasteredGateIndices.filter((idx) => idx !== gateIndex);
      engine.setMasteryPendingCount(unmasteredGateIndices.length);
      soundFX.playCorrect();
    } else {
      soundFX.playWrong();
    }
    syncGatePips();
    renderQuestionCard();
    return;
  }

  answersByTask[task.id] = answerVal;
  gateCorrectness[gateIndex] = Boolean(res.correct);

  if (res.correct) {
    comboStreak += 1;
    maxComboStreak = Math.max(maxComboStreak, comboStreak);
    if (comboStreak >= 2) {
      engine.triggerComboSurge(2.5);
      showToast(t("toastComboBoost", { streak: comboStreak }), 1900);
    }
    soundFX.playCorrect();
  } else {
    comboStreak = 0;
    if (!unmasteredGateIndices.includes(gateIndex)) {
      unmasteredGateIndices.push(gateIndex);
    }
    engine.setMasteryPendingCount(unmasteredGateIndices.length);
    const chosenDisplay = Array.isArray(answerVal) ? answerVal.join(" ") : String(answerVal ?? "");
    mistakeHistory.push({
      gateIndex,
      taskId: task.id,
      promptDe: task.promptDe,
      chosenDisplay,
      correctDisplay: res.correctAnswerDisplay || "",
      explanationDe: res.explanationDe || res.explanation || "",
      explanationEn: res.explanation || res.explanationDe || "",
    });
    showToast(t("toastWrongGateMark"), 2400);
    soundFX.playWrong();
  }

  syncGatePips();
  syncComboPill();
  renderQuestionCard();
}

function smashActiveGateAndResume() {
  if (!activeQuestion || !activeQuestion.checked) return;
  if (activeQuestion.isMasteryTrial) {
    if (!activeQuestion.checked.correct) {
      activeQuestion.checked = null;
      activeQuestion.lastSubmitted = null;
      activeQuestion.selectedTileIndices = [];
      renderQuestionCard();
      return;
    }
    openNextMasteryTrialQuestion();
    return;
  }
  const gateIdx = activeQuestion.gateIndex;
  activeQuestion = null;
  engine.unlockGate(gateIdx);
  setUiState("playing");
}

// ---------------- Math Stamina Refill & 10s TNT Defusal Modal ----------------

function updateTntTimerDom() {
  if (activeMathMode !== "tnt" || !mathCard) return;
  const totalSec = Math.max(5, Number(activeTntCrate?.countdownSec) || 10);
  const pct = Math.max(0, Math.min(100, (tntRemainingSec / totalSec) * 100));
  const txtEl = mathCard.querySelector("#tnt-timer-text");
  const fillEl = mathCard.querySelector("#tnt-timer-fill");
  const urgent = tntRemainingSec <= 3.5;
  mathCard.classList.toggle("is-urgent", urgent);
  if (txtEl) {
    txtEl.textContent = t("tntCountdownLabel", { sec: tntRemainingSec.toFixed(1) });
    txtEl.classList.toggle("is-urgent", urgent);
  }
  if (fillEl) {
    fillEl.style.width = `${pct.toFixed(1)}%`;
    fillEl.classList.toggle("is-urgent", urgent);
  }
}

function renderMathCard() {
  if (!activeMathQuestion || !mathCard) return;
  const { question, chosen, correct, timedOut } = activeMathQuestion;
  const isTnt = activeMathMode === "tnt";
  const mathHint = pickLang(question.hintDe || question.hint, question.hint);

  const optsHtml = question.options
    .map((val, idx) => {
      let cls = "";
      if (correct !== null) {
        if (val === question.correctAnswer) cls = "is-correct";
        else if (val === chosen && !correct) cls = "is-wrong";
      }
      return `
        <button
          type="button"
          class="gr-option-btn ${cls}"
          data-math-option="${val}"
          ${correct !== null ? "disabled" : ""}
        >
          <span class="gr-option-key">${idx + 1}</span>
          <span>${val}</span>
        </button>
      `;
    })
    .join("");

  let feedbackHtml = "";
  if (isTnt) {
    if (correct === true) {
      feedbackHtml = `
        <div class="gr-feedback is-pass">
          <div class="gr-feedback-head">${escapeHtml(t("tntDefusedHead", { bonus: 200 }))}</div>
          <div class="gr-feedback-body">${escapeHtml(question.prompt)} → <strong>${question.correctAnswer}</strong></div>
        </div>
        <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-math-resume>
          ${escapeHtml(t("mathResumeBtn"))}
        </button>
      `;
    } else if (correct === false) {
      feedbackHtml = `
        <div class="gr-feedback is-fail">
          <div class="gr-feedback-head">${escapeHtml(timedOut ? t("tntBoomHead") : t("mathFailHead", { hint: mathHint }))}</div>
          <div class="gr-feedback-body">${escapeHtml(t("tntBoomSub", { answer: question.correctAnswer }))}</div>
        </div>
        <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-math-resume>
          ${escapeHtml(t("tntBoomBtn"))}
        </button>
      `;
    }
  } else {
    feedbackHtml =
      correct === true
        ? `
          <div class="gr-feedback is-pass">
            <div class="gr-feedback-head">${escapeHtml(t("mathPassHead"))}</div>
            <div class="gr-feedback-body">${escapeHtml(question.prompt)} → <strong>${question.correctAnswer}</strong></div>
          </div>
          <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-math-resume>
            ${escapeHtml(t("mathResumeBtn"))}
          </button>
        `
        : correct === false
          ? `
            <div class="gr-feedback is-fail">
              <div class="gr-feedback-head">${escapeHtml(t("mathFailHead", { hint: mathHint }))}</div>
              <div class="gr-feedback-body">${escapeHtml(t("mathAnswerLine", { answer: question.correctAnswer }))}</div>
            </div>
            <div class="gr-footer-actions">
              <button type="button" class="cl-btn cl-btn-primary" data-math-new>${escapeHtml(t("mathTryAnother"))}</button>
              <button type="button" class="cl-btn cl-btn-secondary" data-math-cancel>${escapeHtml(t("backToRun"))}</button>
            </div>
          `
          : `
            <div class="gr-footer-actions">
              <button type="button" class="cl-btn cl-btn-ghost" data-math-cancel>${escapeHtml(t("cancelEsc"))}</button>
            </div>
          `;
  }

  const totalSec = Math.max(5, Number(activeTntCrate?.countdownSec) || 10);
  const pct = Math.max(0, Math.min(100, (tntRemainingSec / totalSec) * 100));
  const urgent = tntRemainingSec <= 3.5;

  mathOverlay?.classList.toggle("is-tnt-overlay", isTnt);
  mathCard.classList.toggle("tnt-card", isTnt);
  mathCard.classList.toggle("is-urgent", isTnt && urgent);
  mathCard.innerHTML = `
    <div class="gr-header">
      <div>
        <div class="gr-level-tag ${isTnt ? "is-tnt" : ""}">${escapeHtml(isTnt ? t("tntTag") : t("mathTag"))}</div>
        <h2 class="gr-title">${escapeHtml(isTnt ? t("tntTitle") : t("mathTitle"))}</h2>
        <p class="gr-topic">${escapeHtml(isTnt ? t("tntSub") : t("mathSub"))}</p>
      </div>
    </div>

    ${
      isTnt
        ? `
      <div class="tnt-timer-wrap">
        <div class="tnt-timer-bar">
          <div id="tnt-timer-fill" class="tnt-timer-fill ${urgent ? "is-urgent" : ""}" style="width: ${pct.toFixed(1)}%"></div>
        </div>
        <span id="tnt-timer-text" class="tnt-timer-text tabular-nums ${urgent ? "is-urgent" : ""}">${escapeHtml(
            t("tntCountdownLabel", { sec: tntRemainingSec.toFixed(1) }),
          )}</span>
      </div>
    `
        : ""
    }

    <div class="gr-prompt-card math-prompt-card">
      <div class="math-prompt-text">${escapeHtml(question.prompt)}</div>
    </div>

    <div class="gr-options-grid math-options-grid">${optsHtml}</div>
    ${feedbackHtml}
  `;
}

function openMathRefillQuiz() {
  if (uiState !== "playing") return;
  clearTntTimer();
  activeMathMode = "stamina";
  activeTntCrate = null;
  activeMathQuestion = {
    question: generateMathQuizQuestion(selectedLevel),
    chosen: null,
    correct: null,
    timedOut: false,
  };
  renderMathCard();
  setUiState("math");
}

function handleTntTimeout() {
  if (!activeMathQuestion || activeMathMode !== "tnt") return;
  clearTntTimer();
  comboStreak = 0;
  syncComboPill();
  const crateId = activeTntCrate?.id;
  closeMathAndResume();
  if (crateId) {
    engine.triggerTntBlastLaunch(crateId, 1.4);
  }
  showToast(t("tntBoomFlightToast"), 2500);
}

function openTntCrateQuiz(crate) {
  if (uiState !== "playing" || !crate) return;
  clearTntTimer();
  activeMathMode = "tnt";
  activeTntCrate = crate;
  const totalSec = Math.max(5, Number(crate.countdownSec) || 10);
  tntRemainingSec = totalSec;
  tntDeadlineMs = performance.now() + totalSec * 1000;
  lastTntBeepSec = Math.ceil(totalSec);
  activeMathQuestion = {
    question: generateMathQuizQuestion(selectedLevel),
    chosen: null,
    correct: null,
    timedOut: false,
  };
  renderMathCard();
  setUiState("math");

  tntTimerId = setInterval(() => {
    if (uiState !== "math" || activeMathMode !== "tnt" || !activeMathQuestion || activeMathQuestion.correct !== null) {
      clearTntTimer();
      return;
    }
    tntRemainingSec = Math.max(0, (tntDeadlineMs - performance.now()) / 1000);
    updateTntTimerDom();
    const nextSecInt = Math.ceil(tntRemainingSec);
    if (tntRemainingSec > 0 && nextSecInt < lastTntBeepSec) {
      lastTntBeepSec = nextSecInt;
      if (nextSecInt <= 5) {
        soundFX.playTntTick(nextSecInt <= 3);
      }
    }
    if (tntRemainingSec <= 0) {
      handleTntTimeout();
    }
  }, 50);
}

function submitMathAnswer(val) {
  if (!activeMathQuestion || activeMathQuestion.correct !== null) return;
  const num = Number(val);
  const isRight = checkMathQuizAnswer(activeMathQuestion.question, num);
  activeMathQuestion.chosen = num;
  activeMathQuestion.correct = isRight;

  if (activeMathMode === "tnt") {
    clearTntTimer();
    const crateId = activeTntCrate?.id;
    if (isRight) {
      comboStreak += 1;
      maxComboStreak = Math.max(maxComboStreak, comboStreak);
      syncComboPill();
      closeMathAndResume();
      if (crateId) {
        engine.defuseTntCrate(crateId);
      }
      if (comboStreak >= 2) {
        engine.triggerComboSurge(2.5);
      }
      showToast(t("toastTntDefused"), 2200);
    } else {
      comboStreak = 0;
      syncComboPill();
      closeMathAndResume();
      if (crateId) {
        engine.triggerTntBlastLaunch(crateId, 1.4);
      }
      showToast(t("tntBoomFlightToast"), 2500);
    }
    return;
  }

  if (isRight) {
    soundFX.playStaminaRefill();
    engine.refillStaminaFromMath(6);
    renderMathCard();
    if (mathResumeTimer) clearTimeout(mathResumeTimer);
    mathResumeTimer = setTimeout(() => {
      if (uiState === "math") closeMathAndResume();
    }, 850);
  } else {
    soundFX.playWrong();
    renderMathCard();
  }
}

function closeMathAndResume() {
  clearTntTimer();
  if (mathResumeTimer) {
    clearTimeout(mathResumeTimer);
    mathResumeTimer = null;
  }
  activeMathQuestion = null;
  activeTntCrate = null;
  activeMathMode = "stamina";
  if (uiState === "math") {
    setUiState("playing");
  }
}

// ---------------- Results Overlay & Mistake Review ----------------

function renderResultsOverlay() {
  if (!lastResultsSummary || !resultsCard) return;
  const {
    runSummary,
    passed,
    stars,
    correctCount,
    totalTasks,
    nextStation,
    station,
    tntDefusedCount,
    vocabCollectedCount,
  } = lastResultsSummary;
  const starsStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";

  const reviewHtml = mistakeHistory.length
    ? `
      <div class="mistake-review">
        <div class="mistake-review-title">${escapeHtml(t("mistakeReviewTitle", { count: mistakeHistory.length }))}</div>
        <div class="mistake-review-list">
          ${mistakeHistory
            .map((m) => {
              const exp = pickLang(m.explanationDe, m.explanationEn);
              return `
                <div class="mistake-item">
                  <div class="mistake-item-prompt">#${m.gateIndex + 1} · ${escapeHtml(m.promptDe)}</div>
                  <div class="mistake-item-answers">
                    <span class="mistake-wrong">${escapeHtml(t("yourAnswerLabel"))} ${escapeHtml(m.chosenDisplay)}</span>
                    <span class="mistake-right">${escapeHtml(t("correctAnswerLabel"))} ${escapeHtml(m.correctDisplay)}</span>
                  </div>
                  ${exp ? `<div class="mistake-item-exp">${escapeHtml(exp)}</div>` : ""}
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `
    : `<div class="mistake-perfect-banner">${escapeHtml(t("mistakeReviewPerfect", { total: totalTasks }))}</div>`;

  resultsCard.innerHTML = `
    <div class="cl-eyebrow">${escapeHtml(t("levelWord", { level: station.level }))} &middot; ${escapeHtml(station.title)}</div>
    <div class="gr-stars ${passed ? "" : "is-retry"}">${starsStr}</div>
    <h2 class="gr-summary-title">
      ${escapeHtml(
        passed
          ? nextStation
            ? t("courseClearTitle", { next: nextStation.level })
            : t("allCoursesDoneTitle")
          : t("scoreLowTitle"),
      )}
    </h2>
    <p class="gr-summary-sub">
      ${escapeHtml(
        passed
          ? t("crossCrownSub", { correct: correctCount, total: totalTasks })
          : t("scoreLowSub", {
              correct: correctCount,
              total: totalTasks,
              need: station.passingScore,
              next: station.level + 1,
            }),
      )}
    </p>

    <div class="results-stats-grid">
      <div class="result-stat-box">
        <div class="result-stat-val">${formatRunTimer(runSummary.elapsedSec)}</div>
        <div class="result-stat-label">${escapeHtml(t("clearTimeLabel"))}</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">${correctCount}/${totalTasks}</div>
        <div class="result-stat-label">${escapeHtml(t("grammarGatesLabel"))}</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">&#9733; ${runSummary.starsCollected}/${runSummary.totalStars}</div>
        <div class="result-stat-label">${escapeHtml(t("courseStarsLabel"))}</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">${Math.max(0, maxComboStreak)}</div>
        <div class="result-stat-label">${escapeHtml(t("streakStatLabel"))}</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">${tntDefusedCount}</div>
        <div class="result-stat-label">${escapeHtml(t("tntStatLabel"))}</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">${vocabCollectedCount}</div>
        <div class="result-stat-label">${escapeHtml(t("vocabStatLabel"))}</div>
      </div>
    </div>

    ${reviewHtml}

    <div class="gr-footer-actions">
      ${
        passed && nextStation
          ? `<button type="button" class="start-run-btn" data-start="true" data-res-next="${nextStation.level}">${escapeHtml(t("nextLevelBtn", { level: nextStation.level, title: nextStation.title }))}</button>`
          : `<button type="button" class="start-run-btn" data-start="true" data-res-retry>${escapeHtml(t("runAgainBtn", { level: station.level }))}</button>`
      }
      <button type="button" class="cl-btn cl-btn-secondary cl-btn-lg" data-res-title>
        ${escapeHtml(t("levelSelectBtn"))}
      </button>
    </div>
  `;
}

async function handleFinishComplete(runSummary) {
  const station = stations.find((s) => s.level === runSummary.level);
  if (!station) return;

  resultsCard.innerHTML = `
    <div class="cl-eyebrow">${escapeHtml(t("finishReachedEyebrow"))}</div>
    <h2 class="gr-summary-title">${escapeHtml(t("checkingResultsTitle", { level: station.level }))}</h2>
  `;
  setUiState("gameover");

  const res = await classroomCtrl.submitCourseCompletion(station.id, answersByTask);
  const ev = res?.ok ? res.evaluation : null;
  const passed = ev ? ev.passed : true;
  const stars = ev ? ev.stars : 3;
  const fallbackTotal = gateCorrectness.length || 10;
  const correctCount = ev ? ev.correctCount : fallbackTotal;
  const totalTasks = ev ? ev.totalTasks : fallbackTotal;
  const nextStation = stations.find((s) => s.level === station.level + 1) || null;
  const snap = engine.getSnapshot();

  if (passed) soundFX.playVictory();
  else soundFX.playRetry();

  renderTitleLevelGrid();

  lastResultsSummary = {
    runSummary,
    ev,
    passed,
    stars,
    correctCount,
    totalTasks,
    nextStation,
    station,
    tntDefusedCount: snap.tntDefusedCount || 0,
    vocabCollectedCount: snap.vocabCollectedCount || 0,
  };
  renderResultsOverlay();
}

async function handleReachFinishCrown(runSummary) {
  if (unmasteredGateIndices.length > 0) {
    pendingFinishSummary = runSummary;
    showToast(t("toastMasteryStart", { count: unmasteredGateIndices.length }), 2800);
    openNextMasteryTrialQuestion();
    return;
  }
  await handleFinishComplete(runSummary);
}

// ---------------- Engine, Classroom & Avatar Initialization ----------------

let mpClient = null;

const engine = createRunnerEngine(worldCanvas, {
  onCourseLoaded(course) {
    if (hudLevelLabel && course) {
      hudLevelLabel.textContent = `${t("lvlShort", { level: course.level })} · ${course.title}`;
    }
    if (pauseLevelTitle && course) {
      pauseLevelTitle.textContent = `${t("levelWord", { level: course.level })} · ${course.title}`;
    }
    if (course?.gates) {
      buildGateHudElements(course);
    }
    if (mpClient) {
      mpClient.sendProfile(engine.getLocalAppearance());
      mpClient.forcePoseSync();
    }
  },
  onHudUpdate(info) {
    if (trackFill) {
      trackFill.style.width = `${Math.round((info.progressPct || 0) * 100)}%`;
    }
    if (info.gateMarkers) {
      syncTrackMarkers(info.gateMarkers);
    }
    if (hudTimer) {
      hudTimer.textContent = formatRunTimer(info.elapsedSec);
    }
    if (hudStars) {
      hudStars.textContent = `${info.starsCollected}`;
    }
    syncAutoRunUi(Boolean(info.autoRun));
    syncSlapUi(info.slapEnabled !== false, info.slapCooldownFrac || 0);
    syncStaminaUi(info.stamina, info.staminaOvercharge, info.sprinting);
  },
  onReachQuestionGate(gate) {
    openQuestionGate(gate);
  },
  onApproachInWorldGate(info) {
    activeWorldPrompt = info || null;
    if (worldPromptWrongTimer) {
      clearTimeout(worldPromptWrongTimer);
      worldPromptWrongTimer = null;
    }
    renderWorldPromptBanner(activeWorldPrompt);
  },
  onInWorldSwitchProgress({ done, total, word, wordSwitch }) {
    if (activeWorldPrompt && activeWorldPrompt.mode === "word_bridge") {
      activeWorldPrompt = { ...activeWorldPrompt, done, total };
      renderWorldPromptBanner(activeWorldPrompt);
    } else if (wordSwitch) {
      activeWorldPrompt = {
        mode: "word_bridge",
        gateIndex: wordSwitch.gateIndex,
        taskId: wordSwitch.taskId,
        promptDe: wordSwitch.promptDe,
        hintDe: wordSwitch.hintDe,
        done,
        total,
      };
      renderWorldPromptBanner(activeWorldPrompt);
    }
    showToast(t("sentenceBridgeStep", { done, total, word }), 1400);
  },
  onInWorldGateResult({ mode, gateIndex, taskId, correct, firstAttempt, chosen, wall, wordSwitch }) {
    const station = stations.find((s) => s.level === selectedLevel);
    const task =
      station?.tasks?.[gateIndex] || station?.tasks?.find((item) => item.id === taskId) || null;
    const hintText =
      pickLang(
        task?.promptHintDe || task?.promptHint || wall?.hintDe || wordSwitch?.hintDe,
        task?.promptHint || wall?.hintDe || wordSwitch?.hintDe,
      ) || "";

    if (correct) {
      if (gateCorrectness[gateIndex] === null) {
        gateCorrectness[gateIndex] = Boolean(firstAttempt);
      }
      if (firstAttempt) {
        answersByTask[taskId] =
          mode === "word_bridge" && wordSwitch ? [...wordSwitch.correctOrder] : chosen;
      }
      comboStreak += 1;
      maxComboStreak = Math.max(maxComboStreak, comboStreak);
      if (comboStreak >= 2) {
        engine.triggerComboSurge(2.5);
      }
      activeWorldPrompt = null;
      if (worldPromptBanner) worldPromptBanner.hidden = true;
      showToast(
        mode === "choice_wall"
          ? t("choiceWallPass", { answer: chosen, streak: comboStreak })
          : t("sentenceBridgeOpen", { idx: gateIndex + 1 }),
        2100,
      );
      syncGatePips();
      syncComboPill();
      return;
    }

    comboStreak = 0;
    syncComboPill();
    if (firstAttempt) {
      answersByTask[taskId] = mode === "word_bridge" ? [chosen] : chosen;
      gateCorrectness[gateIndex] = false;
      if (!unmasteredGateIndices.includes(gateIndex)) {
        unmasteredGateIndices.push(gateIndex);
      }
      engine.setMasteryPendingCount(unmasteredGateIndices.length);
      const correctDisplay = task
        ? Array.isArray(task.correctOrder)
          ? task.correctOrder.join(" ")
          : task.correctOption || ""
        : wall?.correctAnswer || wordSwitch?.correctOrder?.join(" ") || "";
      mistakeHistory.push({
        gateIndex,
        taskId,
        promptDe: task?.promptDe || wall?.promptDe || wordSwitch?.promptDe || "",
        chosenDisplay: String(chosen ?? ""),
        correctDisplay,
        explanationDe: task?.explanationDe || wall?.explanationDe || "",
        explanationEn: task?.explanation || task?.explanationDe || "",
      });
      syncGatePips();
    }

    if (mode === "word_bridge" && activeWorldPrompt) {
      activeWorldPrompt = { ...activeWorldPrompt, done: 0 };
    }
    const errMsg =
      mode === "choice_wall"
        ? t("choiceWallWrong", { hint: hintText })
        : t("sentenceBridgeWrong", { hint: hintText });
    showToast(errMsg, 2200);
    renderWorldPromptBanner(activeWorldPrompt, errMsg);
    if (worldPromptWrongTimer) clearTimeout(worldPromptWrongTimer);
    worldPromptWrongTimer = setTimeout(() => {
      renderWorldPromptBanner(activeWorldPrompt);
    }, 1800);
  },
  onReachTntCrate(crate) {
    openTntCrateQuiz(crate);
  },
  onClimbZoneChange(zone) {
    if (uiState !== "playing") return;
    if (zone) {
      showToast(t("toastClimbEnter"), 3200);
    } else {
      showToast(t("toastClimbExit"), 2000);
    }
  },
  onMidCheckpoint() {
    showToast(t("toastMidCheckpoint"), 1900);
  },
  onCollectVocabOrb(orb) {
    showVocabBanner(orb);
  },
  onCheckpointRespawn() {
    showToast(t("toastRespawn"), 2100);
  },
  onSlapImpact({ hit, victim, hitEnemy, targetName, attackerName }) {
    if (hitEnemy) showToast(t("toastEnemySmashed"), 1400);
    else if (hit) showToast(t("toastSlappedTarget", { name: targetName }), 1900);
    else if (victim) showToast(t("toastSlappedBy", { name: attackerName }), 1900);
  },
  onReachFinish(summary) {
    void handleReachFinishCrown(summary);
  },
});

window.__geminIslandEngine = engine;
window.__geminIslandSnapshot = () => engine.getSnapshot();

const characterBuilder = createCharacterBuilderController({
  dialogEl: avatarDialog,
  onChange(app) {
    engine.setLocalAppearance(app);
    syncAvatarSwatchDot(app);
  },
  onSave(app) {
    engine.setLocalAppearance(app);
    syncAvatarSwatchDot(app);
    if (classroomCtrl.isJoinedPlayer() && app?.name) {
      void classroomCtrl.syncStudentProfile({
        name: app.name,
        ...(app.topColor ? { color: app.topColor } : {}),
      });
    }
    mpClient?.sendProfile?.(app);
    if (pendingEnterRunAfterAvatar) {
      pendingEnterRunAfterAvatar = false;
      const prog = classroomCtrl.getProgressState();
      const targetLvl = Math.min(stations.length || 6, Math.max(1, prog.unlockedLevel || 1));
      startCourseRun(targetLvl);
    }
  },
});

avatarDialog?.addEventListener("close", () => {
  if (pendingEnterRunAfterAvatar) {
    pendingEnterRunAfterAvatar = false;
    const prog = classroomCtrl.getProgressState();
    const targetLvl = Math.min(stations.length || 6, Math.max(1, prog.unlockedLevel || 1));
    startCourseRun(targetLvl);
  }
});

const classroomCtrl = createClassroomController({
  hudEl: null,
  classroomBtnEl: null,
  hudCodeEl: null,
  hudLevelEl: null,
  nextStationBtnEl: null,
  classroomDialogEl: classroomDialog,
  grammarDialogEl: null,
  buildHeaders: buildVisitorHeaders,
  getActiveLevel: () => selectedLevel,
  onShowToast: (msg) => showToast(msg),
  onFocusStation(stationId) {
    const st = stations.find((s) => s.id === stationId);
    if (st) {
      selectedLevel = st.level;
      renderTitleLevelGrid();
      startCourseRun(st.level);
    }
  },
  onOpenAvatarBuilder() {
    characterBuilder.open(engine.getLocalAppearance());
  },
  onStudentFreshJoined({ student }) {
    pendingEnterRunAfterAvatar = true;
    const nextApp = {
      ...engine.getLocalAppearance(),
      name: student?.name || engine.getLocalAppearance().name,
      ...(student?.color ? { topColor: student.color } : {}),
    };
    engine.setLocalAppearance(nextApp);
    syncAvatarSwatchDot(nextApp);
    characterBuilder.open(nextApp);
  },
  onRoomSettingsChanged({ slapEnabled }) {
    engine.setSlapEnabled(slapEnabled);
    syncSlapUi(slapEnabled, 0);
  },
  onPlayerSessionChanged({ joined, hosting, student, room, reconnectRoom }) {
    latestSessionInfo = {
      joined: Boolean(joined),
      hosting: Boolean(hosting),
      student: student || null,
      room: room || null,
    };
    syncTitleHeader();
    if (joined && student) {
      const nextApp = {
        ...engine.getLocalAppearance(),
        name: student.name,
        ...(student.color ? { topColor: student.color } : {}),
      };
      characterBuilder.setAppearance(nextApp);
      engine.setLocalAppearance(nextApp);
      syncAvatarSwatchDot(nextApp);
      mpClient?.sendProfile?.(nextApp);
    }
    const slapOn = classroomCtrl.getSlapEnabled();
    engine.setSlapEnabled(slapOn);
    syncSlapUi(slapOn, 0);
    renderTitleLevelGrid();
    if (reconnectRoom) mpClient?.reconnectRoom?.();
  },
});

mpClient = createMultiplayerClient({
  multiplayerEnabled: true,
  getLocalPose: () => engine.getLocalMultiplayerPose(),
  getLocalProfile: () => engine.getLocalAppearance(),
  getRoomContext: () => classroomCtrl.getRoomContext(),
  getExtraHeaders: () => buildVisitorHeaders(),
  onWorldMessage(msg) {
    if (msg?.type === "classroom_progress") {
      classroomCtrl.handleRoomProgressMessage(msg);
    }
  },
  onWelcome(msg) {
    engine.syncMultiplayerWelcome(msg?.players || []);
    updateOnlineCount(msg?.onlineCount);
    if (typeof msg?.slapEnabled === "boolean") {
      engine.setSlapEnabled(msg.slapEnabled);
      syncSlapUi(msg.slapEnabled, 0);
      classroomCtrl.handleRoomSettingsMessage({
        slapEnabled: msg.slapEnabled,
        roomCode: classroomCtrl.getRoomContext().roomCode,
      });
    }
  },
  onPeerJoin(player, msg) {
    engine.upsertRemotePlayer(player);
    updateOnlineCount(msg?.onlineCount);
  },
  onPeerPose(poseMsg) {
    engine.updateRemotePlayerPose(poseMsg);
  },
  onPeerProfile(profileMsg) {
    engine.updateRemotePlayerProfile(profileMsg);
  },
  onPeerEmote(emoteMsg) {
    engine.triggerRemotePlayerEmote(emoteMsg);
  },
  onPeerSlap(slapMsg, selfId) {
    engine.applyNetworkSlap(slapMsg, selfId);
  },
  onRoomSettings(settingsMsg) {
    classroomCtrl.handleRoomSettingsMessage(settingsMsg);
    if (typeof settingsMsg?.slapEnabled === "boolean") {
      showToast(settingsMsg.slapEnabled ? t("toastSlapOn") : t("toastSlapOff"), 2200);
    }
  },
  onPeerLeave(id, msg) {
    engine.removeRemotePlayer(id);
    updateOnlineCount(msg?.onlineCount);
  },
  onOnlineCountChange: updateOnlineCount,
});

function updateOnlineCount(count) {
  if (!onlinePill || typeof count !== "number" || !Number.isFinite(count) || count < 1) {
    if (onlinePill) onlinePill.hidden = true;
    return;
  }
  if (onlineCountEl) onlineCountEl.textContent = String(Math.max(1, Math.trunc(count)));
  onlinePill.hidden = false;
}

// ---------------- Event Listeners ----------------

titleLevelGrid?.addEventListener("click", (e) => {
  const btn = e.target instanceof Element ? e.target.closest("[data-level-select]") : null;
  if (!btn || btn.hasAttribute("disabled")) return;
  const lvl = Number(btn.getAttribute("data-level-select"));
  if (Number.isInteger(lvl)) {
    selectedLevel = lvl;
    engine.loadLevel(lvl);
    renderTitleLevelGrid();
  }
});

startRunBtn?.addEventListener("click", () => {
  startCourseRun(selectedLevel);
});

const handleLangClick = (e) => {
  const btn = e.target instanceof Element ? e.target.closest("[data-lang-set]") : null;
  if (btn) setLang(btn.getAttribute("data-lang-set"));
};
titleLangSwitch?.addEventListener("click", handleLangClick);
pauseLangSwitch?.addEventListener("click", handleLangClick);

titleClassBtn?.addEventListener("click", () => {
  classroomCtrl.openClassroomDialog("join");
});

titleAvatarBtn?.addEventListener("click", () => {
  characterBuilder.open(engine.getLocalAppearance());
});

hudSlapBtn?.addEventListener("click", () => {
  performLocalSlap();
  hudSlapBtn.blur();
});

hudMathBtn?.addEventListener("click", () => {
  openMathRefillQuiz();
  hudMathBtn.blur();
});

autoRunBtn?.addEventListener("click", () => {
  engine.setAutoRun(!engine.isAutoRun());
  autoRunBtn.blur();
});

muteBtn?.addEventListener("click", () => {
  soundFX.toggleMute();
  syncMuteUi();
  muteBtn.blur();
});

hudPauseBtn?.addEventListener("click", () => {
  if (uiState === "playing") setUiState("paused");
  hudPauseBtn.blur();
});

resumeBtn?.addEventListener("click", () => {
  if (uiState === "paused") setUiState("playing");
});

pauseRestartBtn?.addEventListener("click", () => {
  startCourseRun(selectedLevel);
});

pauseAvatarBtn?.addEventListener("click", () => {
  characterBuilder.open(engine.getLocalAppearance());
});

pauseClassBtn?.addEventListener("click", () => {
  classroomCtrl.openClassroomDialog("join");
});

pauseTitleBtn?.addEventListener("click", () => {
  renderTitleLevelGrid();
  setUiState("title");
});

questionCard?.addEventListener("click", (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;

  if (target.closest("[data-q-hint]") && activeQuestion) {
    activeQuestion.showHint = !activeQuestion.showHint;
    renderQuestionCard();
    return;
  }

  const optBtn = target.closest("[data-q-option]");
  if (optBtn) {
    const val = optBtn.getAttribute("data-q-option");
    if (val !== null) void submitGateAnswer(val);
    return;
  }

  const pickBtn = target.closest("[data-q-pick-tile]");
  if (pickBtn && activeQuestion && !activeQuestion.checked) {
    const idx = Number(pickBtn.getAttribute("data-q-pick-tile"));
    if (Number.isInteger(idx) && !activeQuestion.selectedTileIndices.includes(idx)) {
      activeQuestion.selectedTileIndices.push(idx);
      renderQuestionCard();
    }
    return;
  }

  const remBtn = target.closest("[data-q-remove-pos]");
  if (remBtn && activeQuestion && !activeQuestion.checked) {
    const pos = Number(remBtn.getAttribute("data-q-remove-pos"));
    if (Number.isInteger(pos)) {
      activeQuestion.selectedTileIndices.splice(pos, 1);
      renderQuestionCard();
    }
    return;
  }

  if (target.closest("[data-q-clear]") && activeQuestion && !activeQuestion.checked) {
    activeQuestion.selectedTileIndices = [];
    renderQuestionCard();
    return;
  }

  if (target.closest("[data-q-check-tiles]") && activeQuestion && !activeQuestion.checked) {
    const words = activeQuestion.selectedTileIndices.map((i) => activeQuestion.task.tiles[i]);
    void submitGateAnswer(words);
    return;
  }

  if (target.closest("[data-q-mastery-retry]") && activeQuestion) {
    activeQuestion.checked = null;
    activeQuestion.lastSubmitted = null;
    activeQuestion.selectedTileIndices = [];
    renderQuestionCard();
    return;
  }

  if (target.closest("[data-q-smash]")) {
    smashActiveGateAndResume();
  }
});

mathCard?.addEventListener("click", (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;

  const optBtn = target.closest("[data-math-option]");
  if (optBtn) {
    submitMathAnswer(optBtn.getAttribute("data-math-option"));
    return;
  }
  if (target.closest("[data-math-resume]") || target.closest("[data-math-cancel]")) {
    closeMathAndResume();
    return;
  }
  if (target.closest("[data-math-new]")) {
    activeMathQuestion = {
      question: generateMathQuizQuestion(selectedLevel),
      chosen: null,
      correct: null,
    };
    renderMathCard();
  }
});

resultsCard?.addEventListener("click", (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;

  const nextBtn = target.closest("[data-res-next]");
  if (nextBtn) {
    const nextLvl = Number(nextBtn.getAttribute("data-res-next"));
    if (Number.isInteger(nextLvl)) {
      startCourseRun(nextLvl);
      return;
    }
  }
  if (target.closest("[data-res-retry]")) {
    startCourseRun(selectedLevel);
    return;
  }
  if (target.closest("[data-res-title]")) {
    renderTitleLevelGrid();
    setUiState("title");
  }
});

// Keyboard Shortcuts for Title, Gate Answers (1-4 / Enter), Math Refill (X / 1-4), Pause (Esc / P), Mute (M)
window.addEventListener("keydown", (e) => {
  const tag = e.target instanceof Element ? e.target.tagName : "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (avatarDialog?.open || classroomDialog?.open) return;

  if (e.code === "KeyM" && !e.repeat) {
    soundFX.toggleMute();
    syncMuteUi();
    return;
  }

  if (uiState === "title") {
    if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault();
      startCourseRun(selectedLevel);
    }
    return;
  }

  if (uiState === "question" && activeQuestion) {
    if (!activeQuestion.checked && activeQuestion.task.kind === "choice") {
      const keyNum = Number(e.key);
      if (keyNum >= 1 && keyNum <= activeQuestion.task.options.length) {
        e.preventDefault();
        void submitGateAnswer(activeQuestion.task.options[keyNum - 1]);
        return;
      }
    }
    if (activeQuestion.isMasteryTrial && e.code === "Escape") {
      e.preventDefault();
      activeQuestion = null;
      pendingFinishSummary = null;
      engine.resetFinishTrigger();
      setUiState("playing");
      return;
    }
    if (activeQuestion.checked && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      smashActiveGateAndResume();
    }
    return;
  }

  if (uiState === "math" && activeMathQuestion) {
    if (activeMathQuestion.correct === null) {
      const keyNum = Number(e.key);
      if (keyNum >= 1 && keyNum <= activeMathQuestion.question.options.length) {
        e.preventDefault();
        submitMathAnswer(activeMathQuestion.question.options[keyNum - 1]);
        return;
      }
      if (e.code === "Escape" && activeMathMode !== "tnt") {
        e.preventDefault();
        closeMathAndResume();
      }
    } else if (e.code === "Enter" || e.code === "Space" || e.code === "Escape") {
      e.preventDefault();
      closeMathAndResume();
    }
    return;
  }

  if (uiState === "playing" && e.code === "KeyF" && !e.repeat) {
    e.preventDefault();
    performLocalSlap();
    return;
  }

  if (uiState === "playing" && e.code === "KeyX" && !e.repeat) {
    e.preventDefault();
    openMathRefillQuiz();
    return;
  }

  if (uiState === "playing" && (e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
    e.preventDefault();
    setUiState("paused");
    return;
  }

  if (uiState === "paused" && (e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
    e.preventDefault();
    setUiState("playing");
    return;
  }

  if (uiState === "gameover" && (e.code === "Enter" || e.code === "Space")) {
    e.preventDefault();
    const startBtn = resultsCard?.querySelector('[data-start="true"]');
    if (startBtn instanceof HTMLElement) startBtn.click();
  }
});

// Mobile Virtual Joystick & Jump Button
function resetJoystick() {
  joyPointerId = null;
  walkJoystick?.classList.remove("is-active");
  walkJoystickKnob?.setAttribute("transform", "translate(0 0)");
  walkJoyUp?.classList.remove("is-lit");
  walkJoyDown?.classList.remove("is-lit");
  walkJoyLeft?.classList.remove("is-lit");
  walkJoyRight?.classList.remove("is-lit");
  engine.setJoystickInput(0, 0);
}

function updateJoystickFromPoint(clientX, clientY) {
  if (!walkJoystick) return;
  const rect = walkJoystick.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxPx = Math.max(24, rect.width * 0.31);
  const dx = clientX - cx;
  const dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(maxPx, dist);
  const ux = dist > 1e-4 ? dx / dist : 0;
  const uy = dist > 1e-4 ? dy / dist : 0;

  walkJoystickKnob?.setAttribute(
    "transform",
    `translate(${(ux * (clamped / maxPx) * 34).toFixed(1)} ${(uy * (clamped / maxPx) * 34).toFixed(1)})`,
  );

  const mag = clamped / maxPx;
  const eff = mag <= 0.08 ? 0 : (mag - 0.08) / 0.92;
  const right = ux * eff;
  const fwd = -uy * eff;
  walkJoyUp?.classList.toggle("is-lit", fwd > 0.25);
  walkJoyDown?.classList.toggle("is-lit", fwd < -0.25);
  walkJoyLeft?.classList.toggle("is-lit", right < -0.25);
  walkJoyRight?.classList.toggle("is-lit", right > 0.25);
  engine.setJoystickInput(right, fwd);
}

walkJoystick?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (joyPointerId !== null) return;
  joyPointerId = e.pointerId;
  walkJoystick.classList.add("is-active");
  try {
    walkJoystick.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  updateJoystickFromPoint(e.clientX, e.clientY);
});

walkJoystick?.addEventListener("pointermove", (e) => {
  if (joyPointerId !== e.pointerId) return;
  e.preventDefault();
  updateJoystickFromPoint(e.clientX, e.clientY);
});

const endJoystick = (e) => {
  if (joyPointerId !== e.pointerId) return;
  resetJoystick();
};
walkJoystick?.addEventListener("pointerup", endJoystick);
walkJoystick?.addEventListener("pointercancel", endJoystick);

mobileMathBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  openMathRefillQuiz();
});

const stopMobileSprint = (e) => {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  engine.setMobileSprint(false);
};

mobileSprintBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  engine.setMobileSprint(true);
});
mobileSprintBtn?.addEventListener("pointerup", stopMobileSprint);
mobileSprintBtn?.addEventListener("pointercancel", stopMobileSprint);
mobileSprintBtn?.addEventListener("pointerleave", stopMobileSprint);

mobileSlapBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  performLocalSlap();
});

mobileJumpBtn?.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  engine.triggerJump();
});
mobileJumpBtn?.addEventListener("pointerup", () => engine.releaseJump());
mobileJumpBtn?.addEventListener("pointercancel", () => engine.releaseJump());

window.addEventListener(
  "pointerdown",
  (e) => {
    if (e.pointerType === "touch" && !sawTouchInput) {
      sawTouchInput = true;
      syncMobileControlsVisibility();
    }
  },
  { passive: true },
);
window.addEventListener("resize", syncMobileControlsVisibility);

// ---------------- Boot ----------------

onLangChange(() => {
  applyStaticTranslations();
});

async function boot() {
  applyStaticTranslations();
  syncMuteUi();
  syncAvatarSwatchDot(engine.getLocalAppearance());
  const loadedStations = await classroomCtrl.init({ initialJoinCode });
  stations = Array.isArray(loadedStations) && loadedStations.length ? loadedStations : [];
  const prog = classroomCtrl.getProgressState();
  selectedLevel = Math.min(stations.length || 6, Math.max(1, prog.unlockedLevel || 1));
  renderTitleLevelGrid();
  engine.loadLevel(selectedLevel);

  if (autoStartParam) {
    startCourseRun(selectedLevel);
  } else {
    setUiState("title");
  }
}

void boot();

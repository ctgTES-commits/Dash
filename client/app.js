import { createRunnerEngine } from "./voxel/runner_engine.js";
import { soundFX } from "./voxel/sound_fx.js";
import { createCharacterBuilderController } from "./character_builder.js";
import { createClassroomController } from "./classroom_ui.js";
import { createMultiplayerClient } from "./multiplayer_client.js";

const urlParams = new URLSearchParams(location.search);
const initialJoinCode = urlParams.get("join") || urlParams.get("room") || "";
const autoStartParam = urlParams.get("autostart") === "1";

const worldCanvas = document.getElementById("world-canvas");
const weaveToast = document.getElementById("weave-toast");

// Overlays
const titleOverlay = document.getElementById("title-overlay");
const titleLevelGrid = document.getElementById("title-level-grid");
const startRunBtn = document.getElementById("start-run-btn");
const startRunLabel = document.getElementById("start-run-label");
const titleClassBtn = document.getElementById("title-class-btn");
const titleClassLabel = document.getElementById("title-class-label");
const titleAvatarBtn = document.getElementById("title-avatar-btn");
const titleAvatarDot = document.getElementById("title-avatar-dot");

// Playing HUD
const gameHud = document.getElementById("game-hud");
const hudLevelLabel = document.getElementById("hud-level-label");
const hudGatePips = document.getElementById("hud-gate-pips");
const hudClassBadge = document.getElementById("hud-class-badge");
const trackFill = document.getElementById("track-fill");
const trackMarkers = document.querySelectorAll(".track-marker");
const hudTimer = document.getElementById("hud-timer");
const hudStars = document.getElementById("hud-stars");
const onlinePill = document.getElementById("online-pill");
const onlineCountEl = document.getElementById("online-count");
const hudSlapBtn = document.getElementById("hud-slap-btn");
const autoRunBtn = document.getElementById("autorun-btn");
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
const mobileSlapBtn = document.getElementById("mobile-slap-btn");
const mobileJumpBtn = document.getElementById("mobile-jump-btn");

// Question Gate Modal
const questionOverlay = document.getElementById("question-overlay");
const questionCard = document.getElementById("question-card");

// Pause & Results Overlays
const pauseOverlay = document.getElementById("pause-overlay");
const pauseLevelTitle = document.getElementById("pause-level-title");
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
let uiState = "title"; // "title" | "playing" | "question" | "paused" | "gameover"
let selectedLevel = 1;
let stations = [];
let answersByTask = {};
let gateCorrectness = [null, null, null, null];
let activeQuestion = null; // { gateIndex, station, task, checked, showHint, selectedTileIndices }
let sawTouchInput = false;
let joyPointerId = null;

function setUiState(nextState) {
  uiState = nextState;
  document.body.dataset.state = nextState;
  engine?.setGameState(nextState);

  titleOverlay.hidden = nextState !== "title";
  gameHud.hidden = nextState === "title";
  questionOverlay.hidden = nextState !== "question";
  pauseOverlay.hidden = nextState !== "paused";
  resultsOverlay.hidden = nextState !== "gameover";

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
  const enabled = Boolean(slapEnabled);
  const cooling = enabled && cooldownFrac > 0.01;
  if (hudSlapBtn) {
    hudSlapBtn.disabled = !enabled;
    hudSlapBtn.classList.toggle("is-disabled", !enabled);
    hudSlapBtn.classList.toggle("is-cooldown", cooling);
    hudSlapBtn.title = enabled ? "Slap nearby runner (F)" : "Player Slap turned off by host";
    const lbl = hudSlapBtn.querySelector(".hud-btn-text");
    if (lbl) lbl.textContent = enabled ? "Slap [F]" : "Slap Off";
  }
  if (mobileSlapBtn) {
    mobileSlapBtn.hidden = !enabled;
    mobileSlapBtn.classList.toggle("is-cooldown", cooling);
  }
}

function syncTrackMarkers(gateMarkers) {
  if (!Array.isArray(gateMarkers) || !gateMarkers.length) return;
  trackMarkers.forEach((m, idx) => {
    const pct = gateMarkers[idx];
    if (typeof pct === "number" && Number.isFinite(pct)) {
      m.style.left = `${Math.round(pct * 100)}%`;
    }
  });
}

function performLocalSlap() {
  if (uiState !== "playing") return;
  const res = engine.triggerLocalSlap();
  if (!res?.ok) {
    if (res?.reason === "disabled") {
      showToast("Slap is turned off by the host.", 1800);
    }
    return;
  }
  mpClient?.sendSlap?.(res.payload);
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
    m.classList.toggle("is-open", gateCorrectness[idx] !== null);
  });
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
        ? "Locked"
        : stars > 0
          ? "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars))
          : "Ready";
      return `
        <button
          type="button"
          class="level-tile ${isSelected ? "is-selected" : ""}"
          data-level-select="${st.level}"
          ${locked ? "disabled" : ""}
        >
          <div class="level-tile-top">
            <span>Level ${st.level}</span>
            <span class="level-tile-stars">${starsText}</span>
          </div>
          <div class="level-tile-title">${escapeHtml(st.title)}</div>
          <div class="level-tile-topic">${escapeHtml(st.topicDe)}</div>
        </button>
      `;
    })
    .join("");

  const activeSt = stations.find((s) => s.level === selectedLevel) || stations[0];
  if (startRunLabel && activeSt) {
    startRunLabel.textContent = `Start Level ${activeSt.level}: ${activeSt.title}`;
  }
}

function startCourseRun(levelNum = selectedLevel) {
  selectedLevel = Math.max(1, Math.min(stations.length || 6, levelNum));
  answersByTask = {};
  gateCorrectness = [null, null, null, null];
  activeQuestion = null;
  syncGatePips();

  engine.loadLevel(selectedLevel);
  const course = engine.getCurrentCourse();
  if (hudLevelLabel && course) {
    hudLevelLabel.textContent = `Lvl ${course.level} · ${course.title}`;
  }
  if (pauseLevelTitle && course) {
    pauseLevelTitle.textContent = `Level ${course.level} · ${course.title}`;
  }
  setUiState("playing");
  soundFX.ensureCtx();
}

// ---------------- Question Gate Modal ----------------

function renderQuestionCard() {
  if (!activeQuestion || !questionCard) return;
  const { gateIndex, station, task, checked, showHint, selectedTileIndices } = activeQuestion;

  const promptHtml = escapeHtml(task.promptDe).replace(
    "___",
    `<span class="gr-blank">${
      checked?.correct ? escapeHtml(checked.correctAnswerDisplay) : "____"
    }</span>`,
  );

  let interactionHtml = "";
  if (task.kind === "choice") {
    const chosenVal = answersByTask[task.id];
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
      : `<span class="gr-tray-placeholder">Tap word tiles below in German word order…</span>`;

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
          }>Clear</button>
          <button type="button" class="cl-btn cl-btn-primary" data-q-check-tiles ${
            selectedWords.length === task.tiles.length ? "" : "disabled"
          }>Check Sentence</button>
        </div>
      `
          : ""
      }
    `;
  }

  const feedbackHtml = checked
    ? `
      <div class="gr-feedback ${checked.correct ? "is-pass" : "is-fail"}">
        <div class="gr-feedback-head">
          ${checked.correct ? "Richtig! Gate Unlocked!" : `Lösung: ${escapeHtml(checked.correctAnswerDisplay)}`}
        </div>
        <div class="gr-feedback-body">${escapeHtml(checked.explanation)}</div>
      </div>
      <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-q-smash>
        Smash Gate &amp; Keep Running! (Enter)
      </button>
    `
    : "";

  questionCard.innerHTML = `
    <div class="gr-header">
      <div>
        <div class="gr-level-tag">Question Gate ${gateIndex + 1} / 4 &middot; Level ${station.level}</div>
        <h2 class="gr-title">${escapeHtml(station.title)}</h2>
        <p class="gr-topic">${escapeHtml(station.topicDe)}</p>
      </div>
    </div>

    <div class="gr-prompt-card">
      <div class="gr-prompt-de">${promptHtml}</div>
      <div class="gr-hint-row">
        <button type="button" class="cl-link-btn" data-q-hint>
          ${showHint ? "Hide Tip" : "Grammar Tip"}
        </button>
        ${showHint ? `<span class="gr-hint-text">${escapeHtml(task.promptHint)}</span>` : ""}
      </div>
    </div>

    ${interactionHtml}
    ${feedbackHtml}
  `;
}

function openQuestionGate(gate) {
  const station = stations.find((s) => s.level === selectedLevel);
  const task = station?.tasks?.[gate.index] || station?.tasks?.find((t) => t.id === gate.taskId);
  if (!station || !task) {
    engine.unlockGate(gate.index);
    return;
  }
  activeQuestion = {
    gateIndex: gate.index,
    station,
    task,
    checked: null,
    showHint: false,
    selectedTileIndices: [],
  };
  renderQuestionCard();
  setUiState("question");
}

async function submitGateAnswer(answerVal) {
  if (!activeQuestion || activeQuestion.checked) return;
  const { gateIndex, station, task } = activeQuestion;
  answersByTask[task.id] = answerVal;

  const res = await classroomCtrl.checkSingleTask(station.id, task.id, answerVal);
  if (!res?.ok) return;

  activeQuestion.checked = res;
  gateCorrectness[gateIndex] = Boolean(res.correct);
  syncGatePips();

  if (res.correct) soundFX.playCorrect();
  else soundFX.playWrong();

  renderQuestionCard();
}

function smashActiveGateAndResume() {
  if (!activeQuestion || !activeQuestion.checked) return;
  const gateIdx = activeQuestion.gateIndex;
  activeQuestion = null;
  engine.unlockGate(gateIdx);
  setUiState("playing");
}

// ---------------- Results Overlay ----------------

async function handleReachFinishCrown(runSummary) {
  const station = stations.find((s) => s.level === runSummary.level);
  if (!station) return;

  resultsCard.innerHTML = `
    <div class="cl-eyebrow">Finish Crown Reached!</div>
    <h2 class="gr-summary-title">Checking Level ${station.level} Results…</h2>
  `;
  setUiState("gameover");

  const res = await classroomCtrl.submitCourseCompletion(station.id, answersByTask);
  const ev = res?.ok ? res.evaluation : null;
  const passed = ev ? ev.passed : true;
  const stars = ev ? ev.stars : 3;
  const correctCount = ev ? ev.correctCount : 4;
  const totalTasks = ev ? ev.totalTasks : 4;
  const starsStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";
  const nextStation = stations.find((s) => s.level === station.level + 1) || null;

  if (passed) soundFX.playVictory();
  else soundFX.playRetry();

  renderTitleLevelGrid();

  resultsCard.innerHTML = `
    <div class="cl-eyebrow">Level ${station.level} &middot; ${escapeHtml(station.title)}</div>
    <div class="gr-stars ${passed ? "" : "is-retry"}">${starsStr}</div>
    <h2 class="gr-summary-title">
      ${
        passed
          ? nextStation
            ? `Course Clear! Level ${nextStation.level} Unlocked`
            : "All 6 Courses Conquered!"
          : "Reached Finish — Grammar Score Too Low"
      }
    </h2>
    <p class="gr-summary-sub">
      ${
        passed
          ? `You crossed the Finish Crown and answered ${correctCount}/${totalTasks} grammar gates correctly!`
          : `You answered ${correctCount}/${totalTasks} gates correctly (need ${station.passingScore} to unlock Level ${station.level + 1}).`
      }
    </p>

    <div class="results-stats-grid">
      <div class="result-stat-box">
        <div class="result-stat-val">${formatRunTimer(runSummary.elapsedSec)}</div>
        <div class="result-stat-label">Clear Time</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">${correctCount}/${totalTasks}</div>
        <div class="result-stat-label">Grammar Gates</div>
      </div>
      <div class="result-stat-box">
        <div class="result-stat-val">&#9733; ${runSummary.starsCollected}/${runSummary.totalStars}</div>
        <div class="result-stat-label">Course Stars</div>
      </div>
    </div>

    <div class="gr-footer-actions">
      ${
        passed && nextStation
          ? `<button type="button" class="start-run-btn" data-start="true" data-res-next="${nextStation.level}">Next: Level ${nextStation.level} (${escapeHtml(nextStation.title)})</button>`
          : `<button type="button" class="start-run-btn" data-start="true" data-res-retry>Run Level ${station.level} Again</button>`
      }
      <button type="button" class="cl-btn cl-btn-secondary cl-btn-lg" data-res-title>
        Level Select
      </button>
    </div>
  `;
}

// ---------------- Engine, Classroom & Avatar Initialization ----------------

const engine = createRunnerEngine(worldCanvas, {
  onCourseLoaded(course) {
    if (hudLevelLabel && course) {
      hudLevelLabel.textContent = `Lvl ${course.level} · ${course.title}`;
    }
    if (course?.gates) {
      syncTrackMarkers(course.gates.map((g) => g.progressPct));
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
  },
  onReachQuestionGate(gate) {
    openQuestionGate(gate);
  },
  onCheckpointRespawn() {
    showToast("Respawned at last checkpoint!", 2100);
  },
  onSlapImpact({ hit, victim, targetName, attackerName }) {
    if (hit) showToast(`Slapped ${targetName}!`, 1900);
    else if (victim) showToast(`Slapped by ${attackerName}!`, 1900);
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
    mpClient?.sendProfile?.(app);
  },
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
  onRoomSettingsChanged({ slapEnabled }) {
    engine.setSlapEnabled(slapEnabled);
    syncSlapUi(slapEnabled, 0);
  },
  onPlayerSessionChanged({ joined, hosting, student, room, reconnectRoom }) {
    if (titleClassLabel) {
      titleClassLabel.textContent = joined
        ? `Class ${room.code} · ${student.name}`
        : hosting
          ? `Roster (${room.code})`
          : "Join / Host Class";
    }
    if (hudClassBadge) {
      if (joined && room && student) {
        hudClassBadge.textContent = `${room.code} · ${student.name}`;
        hudClassBadge.hidden = false;
      } else if (hosting && room) {
        hudClassBadge.textContent = `Host ${room.code}`;
        hudClassBadge.hidden = false;
      } else {
        hudClassBadge.hidden = true;
      }
    }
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

const mpClient = createMultiplayerClient({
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
      showToast(
        settingsMsg.slapEnabled ? "Host turned Player Slap ON!" : "Host turned Player Slap OFF.",
        2200,
      );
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

  if (target.closest("[data-q-smash]")) {
    smashActiveGateAndResume();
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

// Keyboard Shortcuts for Title, Gate Answers (1-4 / Enter), Pause (Esc / P), Mute (M)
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
    if (activeQuestion.checked && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      smashActiveGateAndResume();
    }
    return;
  }

  if (uiState === "playing" && e.code === "KeyF" && !e.repeat) {
    e.preventDefault();
    performLocalSlap();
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

async function boot() {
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

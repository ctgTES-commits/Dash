// Classroom Join / Teacher Host & German Grammar Challenge UI for GeminIsland

const STORAGE_CLASSROOM_KEY = "geminisland_classroom_session_v1";
const STORAGE_SOLO_PROGRESS_KEY = "geminisland_grammar_solo_v1";

const STUDENT_COLORS = [
  { label: "Cobalt", hex: "#3b82f6" },
  { label: "Meadow", hex: "#2c7a4b" },
  { label: "Coral", hex: "#d96b43" },
  { label: "Plum", hex: "#7c5cdb" },
  { label: "Teal", hex: "#1c8c99" },
  { label: "Amber", hex: "#d49a1a" },
];

let audioCtx = null;
function playGrammarFeedbackTone(isCorrect) {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const notes = isCorrect ? [523.25, 659.25, 783.99] : [260, 210];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isCorrect ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      gain.gain.setValueAtTime(0.001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.065 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.16);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.18);
    });
  } catch {
    // Ignore WebAudio autoplay restrictions
  }
}

function normalizeCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

function escapeHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readJsonStorage(key) {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJsonStorage(key, value) {
  try {
    if (typeof localStorage !== "undefined") {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors in restricted iframes
  }
}

export function createClassroomController({
  hudEl,
  classroomBtnEl,
  hudCodeEl,
  hudLevelEl,
  nextStationBtnEl,
  classroomDialogEl,
  grammarDialogEl,
  buildHeaders,
  onShowToast,
  onPlayerSessionChanged,
  onRoomSettingsChanged,
  onFocusStation,
  onOpenAvatarBuilder,
} = {}) {
  let stations = [];
  let savedSession = readJsonStorage(STORAGE_CLASSROOM_KEY);
  let soloProgress = readJsonStorage(STORAGE_SOLO_PROGRESS_KEY) || {
    unlockedLevel: 1,
    completedStationIds: [],
    stationStars: {},
    totalScore: 0,
  };

  // Active state
  let activeRole = savedSession?.role || null; // "student" | "host" | null
  let activeRoom = savedSession?.room || null;
  let activeStudent = savedSession?.student || null;
  let hostToken = savedSession?.hostToken || null;

  // Dialog UI state
  let classroomTab = "join"; // "join" | "host"
  let joinCodeDraft = "";
  let joinNameDraft = savedSession?.student?.name || "";
  let joinColorDraft = savedSession?.student?.color || STUDENT_COLORS[0].hex;
  let classroomError = "";
  let hostTitleDraft = "";
  let hostSlapEnabledDraft = true;
  let copiedLinkTimer = null;
  let copiedLinkActive = false;
  let roomRefreshTimer = null;

  // Active grammar challenge state
  let currentStationId = null;
  let currentTaskIndex = 0;
  let answersByTask = {};
  let checkedCurrentTask = null;
  let showHint = false;
  let selectedTileIndices = [];
  let stationSummary = null;
  let busySubmit = false;

  function isJoinedPlayer() {
    return Boolean(activeRole === "student" && activeRoom?.code && activeStudent?.id);
  }

  function isHostingRoom() {
    return Boolean(activeRole === "host" && activeRoom?.code);
  }

  function getProgressState() {
    if (isJoinedPlayer() && activeStudent) {
      return {
        unlockedLevel: activeStudent.unlockedLevel || 1,
        completedStationIds: activeStudent.completedStationIds || [],
        stationStars: activeStudent.stationStars || {},
        totalScore: activeStudent.totalScore || 0,
      };
    }
    return {
      unlockedLevel: soloProgress.unlockedLevel || 1,
      completedStationIds: soloProgress.completedStationIds || [],
      stationStars: soloProgress.stationStars || {},
      totalScore: soloProgress.totalScore || 0,
    };
  }

  function getNextTargetStation() {
    if (!stations.length) return null;
    const prog = getProgressState();
    const doneSet = new Set(prog.completedStationIds || []);
    const nextIncomplete = stations.find(
      (s) => s.level <= prog.unlockedLevel && !doneSet.has(s.id),
    );
    if (nextIncomplete) return nextIncomplete;
    const byUnlocked = stations.find((s) => s.level === prog.unlockedLevel);
    return byUnlocked || stations[stations.length - 1];
  }

  function persistSession() {
    if (!activeRole || !activeRoom?.code) {
      writeJsonStorage(STORAGE_CLASSROOM_KEY, null);
      return;
    }
    writeJsonStorage(STORAGE_CLASSROOM_KEY, {
      role: activeRole,
      room: activeRoom,
      student: activeStudent,
      hostToken,
    });
  }

  function persistSoloProgress() {
    writeJsonStorage(STORAGE_SOLO_PROGRESS_KEY, soloProgress);
  }

  function getRoomContext() {
    if (isJoinedPlayer()) {
      return {
        roomCode: activeRoom.code,
        studentId: activeStudent.id,
        level: Math.min(stations.length || 6, activeStudent.unlockedLevel || 1),
        name: activeStudent.name,
      };
    }
    if (isHostingRoom()) {
      return {
        roomCode: activeRoom.code,
        studentId: null,
        level: 1,
        name: "Teacher",
      };
    }
    return {
      roomCode: "PUBLIC",
      studentId: null,
      level: 1,
    };
  }

  function buildJoinShareUrl(code) {
    try {
      const u = new URL(window.location.href);
      u.search = "";
      u.hash = "";
      u.searchParams.set("join", code);
      return u.toString();
    } catch {
      return `${window.location.origin}/?join=${encodeURIComponent(code)}`;
    }
  }

  function syncHud() {
    if (!hudEl) return;
    const prog = getProgressState();
    const total = stations.length || 6;
    const completedCount = (prog.completedStationIds || []).length;
    const nextSt = getNextTargetStation();

    if (hudCodeEl) {
      if (isJoinedPlayer()) {
        hudCodeEl.textContent = `${activeRoom.code} · ${activeStudent.name}`;
        hudCodeEl.hidden = false;
      } else if (isHostingRoom()) {
        hudCodeEl.textContent = `Class ${activeRoom.code} (${activeRoom.studentCount || 0})`;
        hudCodeEl.hidden = false;
      } else {
        hudCodeEl.hidden = true;
      }
    }

    if (hudLevelEl) {
      if (isHostingRoom()) {
        hudLevelEl.textContent = "Teacher Host";
      } else if (completedCount >= total) {
        hudLevelEl.textContent = `All ${total} Done`;
      } else {
        hudLevelEl.textContent = `Lvl ${Math.min(total, prog.unlockedLevel || 1)}/${total}`;
      }
      hudLevelEl.hidden = !isJoinedPlayer() && !isHostingRoom() && completedCount === 0;
    }

    if (classroomBtnEl) {
      if (isJoinedPlayer()) {
        classroomBtnEl.textContent = "Class";
      } else if (isHostingRoom()) {
        classroomBtnEl.textContent = "Roster";
      } else {
        classroomBtnEl.textContent = "Join / Host Class";
      }
    }

    if (nextStationBtnEl) {
      if (nextSt) {
        nextStationBtnEl.hidden = false;
        nextStationBtnEl.textContent =
          completedCount >= total
            ? `Review Lvl ${nextSt.level}`
            : `Next: Lvl ${nextSt.level} ${nextSt.title}`;
      } else {
        nextStationBtnEl.hidden = true;
      }
    }
  }

  function emitSessionChange(reconnectRoom = false) {
    syncHud();
    onPlayerSessionChanged?.({
      joined: isJoinedPlayer(),
      hosting: isHostingRoom(),
      student: activeStudent,
      room: activeRoom,
      progress: getProgressState(),
      reconnectRoom,
    });
  }

  function renderClassroomDialog() {
    if (!classroomDialogEl) return;
    const room = activeRoom;
    const joined = isJoinedPlayer();
    const hosting = isHostingRoom();

    if (joined || hosting) {
      const shareUrl = buildJoinShareUrl(room.code);
      const students = Array.isArray(room.students) ? room.students : [];
      const rowsHtml = students.length
        ? students
            .map((st) => {
              const totalStars = Object.values(st.stationStars || {}).reduce(
                (acc, v) => acc + (Number(v) || 0),
                0,
              );
              const doneCount = (st.completedStationIds || []).length;
              const totalLevels = stations.length || 6;
              const isMe = activeStudent && st.id === activeStudent.id;
              return `
                <tr class="${isMe ? "is-self" : ""}">
                  <td>
                    <span class="cr-dot" style="background:${escapeHtml(st.color || "#3b82f6")}"></span>
                    <span>${escapeHtml(st.name)}${isMe ? " (You)" : ""}</span>
                  </td>
                  <td>${doneCount >= totalLevels ? "Done" : `Level ${st.unlockedLevel}`}</td>
                  <td>${doneCount}/${totalLevels}</td>
                  <td>${totalStars} ★</td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="4" class="cr-empty-row">Waiting for students to join via code or link…</td></tr>`;

      classroomDialogEl.innerHTML = `
        <div class="cl-shell">
          <div class="cl-header">
            <div>
              <div class="cl-eyebrow">${hosting ? "Teacher Classroom Session" : "Joined Classroom"}</div>
              <h2 class="cl-title">${escapeHtml(room.title || `Class ${room.code}`)}</h2>
            </div>
            <button type="button" class="cb-close-btn cl-close-btn" data-cl-close aria-label="Close">&times;</button>
          </div>

          <div class="cl-code-card">
            <div class="cl-code-block">
              <span class="cl-code-label">iPad Join Code</span>
              <span class="cl-code-value">${escapeHtml(room.code)}</span>
            </div>
            <div class="cl-link-actions">
              <button type="button" class="cl-btn cl-btn-primary" data-cl-copy-link>
                ${copiedLinkActive ? "Link Copied!" : "Copy iPad Join Link"}
              </button>
              <button type="button" class="cl-btn cl-btn-secondary" data-cl-refresh>
                Refresh
              </button>
            </div>
            <div class="cl-share-url" title="${escapeHtml(shareUrl)}">${escapeHtml(shareUrl)}</div>
          </div>

          <div class="cl-setting-bar">
            <div>
              <div class="cl-setting-title">Player Slap Mode</div>
              <div class="cl-setting-sub">
                ${
                  room.slapEnabled !== false
                    ? "On — players can slap &amp; knock down nearby runners (F / iPad button)"
                    : "Off — non-contact race mode"
                }
              </div>
            </div>
            ${
              hosting && hostToken
                ? `<button type="button" class="cl-toggle-pill ${room.slapEnabled !== false ? "is-on" : ""}" data-cl-toggle-slap aria-pressed="${room.slapEnabled !== false ? "true" : "false"}">${room.slapEnabled !== false ? "ON" : "OFF"}</button>`
                : `<span class="cl-setting-badge ${room.slapEnabled !== false ? "is-on" : ""}">${room.slapEnabled !== false ? "ON" : "OFF"}</span>`
            }
          </div>

          <div class="cl-roster-head">
            <span>Students (${students.length})</span>
            ${
              joined
                ? `<button type="button" class="cl-link-btn" data-cl-customize>Customize Avatar</button>`
                : ""
            }
          </div>

          <div class="cl-table-wrap">
            <table class="cl-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Places</th>
                  <th>Stars</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>

          <div class="cl-footer">
            ${
              hosting
                ? `<button type="button" class="cl-btn cl-btn-secondary" data-cl-switch-student>Also Join as Player</button>`
                : `<button type="button" class="cl-btn cl-btn-primary" data-cl-goto-next>Go to Next Course</button>`
            }
            <button type="button" class="cl-btn cl-btn-ghost" data-cl-leave>
              ${hosting ? "Close Host View" : "Leave Class"}
            </button>
          </div>
        </div>
      `;
      return;
    }

    const swatchesHtml = STUDENT_COLORS.map(
      (c) => `
        <button
          type="button"
          class="cl-swatch ${joinColorDraft === c.hex ? "is-active" : ""}"
          data-cl-color="${escapeHtml(c.hex)}"
          style="background:${escapeHtml(c.hex)}"
          aria-label="${escapeHtml(c.label)}"
        ></button>
      `,
    ).join("");

    classroomDialogEl.innerHTML = `
      <div class="cl-shell">
        <div class="cl-header">
          <div>
            <div class="cl-eyebrow">GeminIsland Deutsch</div>
            <h2 class="cl-title">Classroom &amp; iPad Player Join</h2>
          </div>
          <button type="button" class="cb-close-btn cl-close-btn" data-cl-close aria-label="Close">&times;</button>
        </div>

        <div class="cl-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            class="cl-tab ${classroomTab === "join" ? "is-active" : ""}"
            aria-selected="${classroomTab === "join" ? "true" : "false"}"
            data-cl-tab="join"
          >
            Join as Student
          </button>
          <button
            type="button"
            role="tab"
            class="cl-tab ${classroomTab === "host" ? "is-active" : ""}"
            aria-selected="${classroomTab === "host" ? "true" : "false"}"
            data-cl-tab="host"
          >
            Create Class (Teacher)
          </button>
        </div>

        ${
          classroomTab === "join"
            ? `
          <form class="cl-form" data-cl-join-form>
            <label class="cl-field">
              <span>Class Code</span>
              <input
                type="text"
                name="code"
                class="cl-input cl-input-code"
                maxlength="8"
                autocomplete="off"
                autocapitalize="characters"
                placeholder="e.g. K7M4P2"
                value="${escapeHtml(joinCodeDraft)}"
                required
              />
            </label>

            <label class="cl-field">
              <span>Your First Name</span>
              <input
                type="text"
                name="name"
                class="cl-input"
                maxlength="16"
                autocomplete="given-name"
                placeholder="e.g. Lukas or Maya"
                value="${escapeHtml(joinNameDraft)}"
                required
              />
            </label>

            <div class="cl-field">
              <span>Player Color</span>
              <div class="cl-swatches">${swatchesHtml}</div>
            </div>

            ${classroomError ? `<p class="cl-error" role="alert">${escapeHtml(classroomError)}</p>` : ""}

            <button type="submit" class="cl-btn cl-btn-primary cl-btn-lg">
              Join Island as Player
            </button>
          </form>
        `
            : `
          <form class="cl-form" data-cl-host-form>
            <p class="cl-lead">
              Generate a 6-character code and direct link for students to join this island on their iPads and track their German grammar level progress live.
            </p>
            <label class="cl-field">
              <span>Class Name (optional)</span>
              <input
                type="text"
                name="title"
                class="cl-input"
                maxlength="40"
                placeholder="e.g. Deutsch Klasse 7B"
                value="${escapeHtml(hostTitleDraft)}"
              />
            </label>

            <label class="cl-toggle-row">
              <input
                type="checkbox"
                name="slapEnabled"
                ${hostSlapEnabledDraft ? "checked" : ""}
              />
              <span>Allow Player Slap (knock down other runners)</span>
            </label>

            ${classroomError ? `<p class="cl-error" role="alert">${escapeHtml(classroomError)}</p>` : ""}

            <button type="submit" class="cl-btn cl-btn-primary cl-btn-lg">
              Create iPad Class Link &amp; Code
            </button>
          </form>
        `
        }
      </div>
    `;
  }

  function renderGrammarDialog() {
    if (!grammarDialogEl) return;
    const station = stations.find((s) => s.id === currentStationId);
    if (!station) return;

    const prog = getProgressState();
    const isLocked = station.level > (prog.unlockedLevel || 1);
    const totalTasks = station.tasks?.length || 0;

    if (isLocked) {
      const neededLvl = Math.max(1, station.level - 1);
      grammarDialogEl.innerHTML = `
        <div class="gr-shell">
          <div class="gr-header">
            <div>
              <div class="gr-level-tag is-locked">Level ${station.level} · Locked</div>
              <h2 class="gr-title">${escapeHtml(station.title)}</h2>
              <p class="gr-topic">${escapeHtml(station.topicDe)} · ${escapeHtml(station.placeName)}</p>
            </div>
            <button type="button" class="cb-close-btn gr-close-btn" data-gr-close aria-label="Close">&times;</button>
          </div>
          <div class="gr-locked-box">
            <p class="gr-locked-copy">
              Complete <strong>Level ${neededLvl}</strong> first to unlock this German grammar station!
            </p>
            <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-gr-goto-unlocked>
              Go to Level ${prog.unlockedLevel || 1}
            </button>
          </div>
        </div>
      `;
      return;
    }

    if (stationSummary) {
      const { evaluation, unlockedNextLevel } = stationSummary;
      const nextStation = stations.find((s) => s.level === station.level + 1) || null;
      const starsStr =
        evaluation.stars > 0
          ? "★".repeat(evaluation.stars) + "☆".repeat(Math.max(0, 3 - evaluation.stars))
          : "☆☆☆";

      grammarDialogEl.innerHTML = `
        <div class="gr-shell">
          <div class="gr-header">
            <div>
              <div class="gr-level-tag">Level ${station.level} of ${stations.length}</div>
              <h2 class="gr-title">${escapeHtml(station.title)}</h2>
              <p class="gr-topic">${escapeHtml(station.topicDe)}</p>
            </div>
            <button type="button" class="cb-close-btn gr-close-btn" data-gr-close aria-label="Close">&times;</button>
          </div>

          <div class="gr-summary">
            <div class="gr-stars ${evaluation.passed ? "is-pass" : "is-retry"}">${starsStr}</div>
            <h3 class="gr-summary-title">
              ${
                evaluation.passed
                  ? unlockedNextLevel && nextStation
                    ? `Level ${nextStation.level} Unlocked!`
                    : "Station Complete!"
                  : "Almost there — try again!"
              }
            </h3>
            <p class="gr-summary-sub">
              You answered <strong>${evaluation.correctCount} of ${evaluation.totalTasks}</strong> correctly
              ${evaluation.passed ? "" : `(need ${station.passingScore} to unlock Level ${station.level + 1})`}.
            </p>

            <div class="gr-footer-actions">
              ${
                evaluation.passed && nextStation
                  ? `<button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-gr-goto-station="${escapeHtml(nextStation.id)}">Go to Level ${nextStation.level}: ${escapeHtml(nextStation.title)}</button>`
                  : ""
              }
              <button type="button" class="cl-btn ${evaluation.passed && nextStation ? "cl-btn-secondary" : "cl-btn-primary"} cl-btn-lg" data-gr-retry>
                ${evaluation.passed ? "Practice Again" : "Try Again"}
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const task = station.tasks[currentTaskIndex];
    if (!task) return;

    const stepsHtml = station.tasks
      .map((t, idx) => {
        const cls =
          idx < currentTaskIndex ? "is-done" : idx === currentTaskIndex ? "is-current" : "";
        return `<span class="gr-step-seg ${cls}"></span>`;
      })
      .join("");

    const promptHtml = escapeHtml(task.promptDe).replace(
      "___",
      `<span class="gr-blank">${
        checkedCurrentTask?.correct
          ? escapeHtml(checkedCurrentTask.correctAnswerDisplay)
          : "____"
      }</span>`,
    );

    let interactionHtml = "";
    if (task.kind === "choice") {
      const chosenVal = answersByTask[task.id];
      const optsHtml = task.options
        .map((opt) => {
          let stateCls = "";
          if (checkedCurrentTask) {
            if (opt === checkedCurrentTask.correctAnswerDisplay) stateCls = "is-correct";
            else if (opt === chosenVal && !checkedCurrentTask.correct) stateCls = "is-wrong";
          } else if (chosenVal === opt) {
            stateCls = "is-selected";
          }
          return `
            <button
              type="button"
              class="gr-option-btn ${stateCls}"
              data-gr-option="${escapeHtml(opt)}"
              ${checkedCurrentTask ? "disabled" : ""}
            >
              ${escapeHtml(opt)}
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
                  data-gr-remove-pos="${orderIdx}"
                  ${checkedCurrentTask ? "disabled" : ""}
                >
                  ${escapeHtml(word)}
                </button>
              `,
            )
            .join("")
        : `<span class="gr-tray-placeholder">Tap word tiles below in the right German word order…</span>`;

      const bankHtml = task.tiles
        .map((word, idx) => {
          const used = selectedTileIndices.includes(idx);
          return `
            <button
              type="button"
              class="gr-tile-btn ${used ? "is-used" : ""}"
              data-gr-pick-tile="${idx}"
              ${used || checkedCurrentTask ? "disabled" : ""}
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
          !checkedCurrentTask
            ? `
          <div class="gr-word-actions">
            <button type="button" class="cl-btn cl-btn-secondary" data-gr-clear-tiles ${
              selectedWords.length ? "" : "disabled"
            }>
              Clear
            </button>
            <button type="button" class="cl-btn cl-btn-primary" data-gr-check-tiles ${
              selectedWords.length === task.tiles.length ? "" : "disabled"
            }>
              Check Sentence
            </button>
          </div>
        `
            : ""
        }
      `;
    }

    const feedbackHtml = checkedCurrentTask
      ? `
        <div class="gr-feedback ${checkedCurrentTask.correct ? "is-pass" : "is-fail"}">
          <div class="gr-feedback-head">
            ${checkedCurrentTask.correct ? "Richtig!" : `Lösung: ${escapeHtml(checkedCurrentTask.correctAnswerDisplay)}`}
          </div>
          <div class="gr-feedback-body">${escapeHtml(checkedCurrentTask.explanation)}</div>
        </div>
        <button type="button" class="cl-btn cl-btn-primary cl-btn-lg" data-gr-next ${busySubmit ? "disabled" : ""}>
          ${
            currentTaskIndex + 1 >= totalTasks
              ? busySubmit
                ? "Checking Level…"
                : "Finish Level"
              : "Next Task →"
          }
        </button>
      `
      : "";

    grammarDialogEl.innerHTML = `
      <div class="gr-shell">
        <div class="gr-header">
          <div>
            <div class="gr-level-tag">Level ${station.level} of ${stations.length} · ${escapeHtml(station.placeName)}</div>
            <h2 class="gr-title">${escapeHtml(station.title)}</h2>
            <p class="gr-topic">${escapeHtml(station.topicDe)}</p>
          </div>
          <button type="button" class="cb-close-btn gr-close-btn" data-gr-close aria-label="Close">&times;</button>
        </div>

        <div class="gr-progress-row">
          <div class="gr-steps">${stepsHtml}</div>
          <span class="gr-step-label">Task ${currentTaskIndex + 1} / ${totalTasks}</span>
        </div>

        <div class="gr-prompt-card">
          <div class="gr-prompt-de">${promptHtml}</div>
          <div class="gr-hint-row">
            <button type="button" class="cl-link-btn" data-gr-toggle-hint>
              ${showHint ? "Hide Tip" : "Grammar Tip"}
            </button>
            ${showHint ? `<span class="gr-hint-text">${escapeHtml(task.promptHint)}</span>` : ""}
          </div>
        </div>

        ${interactionHtml}
        ${feedbackHtml}
      </div>
    `;
  }

  async function refreshRoomFromServer(code = activeRoom?.code) {
    if (!code) return null;
    try {
      const res = await fetch(`/api/classroom/${encodeURIComponent(code)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data?.ok || !data.room) return null;
      activeRoom = data.room;
      if (isJoinedPlayer() && activeStudent?.id) {
        const updatedSelf = data.room.students?.find((s) => s.id === activeStudent.id);
        if (updatedSelf) activeStudent = updatedSelf;
      }
      if (Array.isArray(data.stations) && data.stations.length) {
        stations = data.stations;
      }
      persistSession();
      syncHud();
      if (classroomDialogEl?.open) {
        renderClassroomDialog();
      }
      return data.room;
    } catch {
      return null;
    }
  }

  async function joinRoomAsStudent({ code, name, color, studentId }) {
    const cleanCode = normalizeCode(code);
    const cleanName = String(name || "").trim();
    classroomError = "";
    try {
      const res = await fetch(`/api/classroom/${encodeURIComponent(cleanCode)}/join`, {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({
          name: cleanName,
          color: color || joinColorDraft,
          ...(studentId ? { studentId } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        classroomError = data?.error || "Could not join classroom.";
        if (classroomDialogEl?.open) renderClassroomDialog();
        return { ok: false, error: classroomError };
      }

      if (Array.isArray(data.stations) && data.stations.length) {
        stations = data.stations;
      }
      activeRole = "student";
      activeRoom = data.room;
      activeStudent = data.student;
      hostToken = null;
      joinCodeDraft = data.room.code;
      joinNameDraft = data.student.name;
      joinColorDraft = data.student.color || joinColorDraft;
      persistSession();
      emitSessionChange(true);
      return { ok: true, student: data.student, room: data.room };
    } catch {
      classroomError = "Network issue while joining classroom.";
      if (classroomDialogEl?.open) renderClassroomDialog();
      return { ok: false, error: classroomError };
    }
  }

  async function createClassAsHost(title, slapEnabled = true) {
    classroomError = "";
    try {
      const res = await fetch("/api/classroom/create", {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({ title, slapEnabled: Boolean(slapEnabled) }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        classroomError = data?.error || "Could not create classroom session.";
        if (classroomDialogEl?.open) renderClassroomDialog();
        return { ok: false, error: classroomError };
      }
      if (Array.isArray(data.stations) && data.stations.length) {
        stations = data.stations;
      }
      activeRole = "host";
      activeRoom = data.room;
      activeStudent = null;
      hostToken = data.hostToken || null;
      joinCodeDraft = data.room.code;
      persistSession();
      emitSessionChange(true);
      onRoomSettingsChanged?.({ slapEnabled: data.room.slapEnabled !== false, room: data.room });
      if (classroomDialogEl?.open) renderClassroomDialog();
      return { ok: true, room: data.room };
    } catch {
      classroomError = "Network issue while creating classroom.";
      if (classroomDialogEl?.open) renderClassroomDialog();
      return { ok: false, error: classroomError };
    }
  }

  async function toggleHostSlapSetting() {
    if (!isHostingRoom() || !activeRoom?.code || !hostToken) return null;
    const nextSlap = activeRoom.slapEnabled === false;
    try {
      const res = await fetch(`/api/classroom/${encodeURIComponent(activeRoom.code)}/settings`, {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({ hostToken, slapEnabled: nextSlap }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.room) {
        onShowToast?.(data?.error || "Could not update room settings.");
        return null;
      }
      activeRoom = data.room;
      persistSession();
      onRoomSettingsChanged?.({ slapEnabled: data.room.slapEnabled !== false, room: data.room });
      onShowToast?.(
        data.room.slapEnabled !== false ? "Player Slap turned ON" : "Player Slap turned OFF",
      );
      if (classroomDialogEl?.open) renderClassroomDialog();
      return data.room;
    } catch {
      return null;
    }
  }

  async function checkCurrentTaskAnswer(answerVal) {
    const station = stations.find((s) => s.id === currentStationId);
    const task = station?.tasks?.[currentTaskIndex];
    if (!station || !task || checkedCurrentTask) return;

    answersByTask[task.id] = answerVal;
    try {
      const res = await fetch("/api/grammar/check-task", {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({
          stationId: station.id,
          taskId: task.id,
          answer: answerVal,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) return;
      checkedCurrentTask = {
        correct: Boolean(data.correct),
        explanation: data.explanation || "",
        correctAnswerDisplay: data.correctAnswerDisplay || "",
      };
      playGrammarFeedbackTone(checkedCurrentTask.correct);
      renderGrammarDialog();
    } catch {
      // Ignore transient hiccup
    }
  }

  async function finishStationAttempt() {
    const station = stations.find((s) => s.id === currentStationId);
    if (!station || busySubmit) return;
    busySubmit = true;
    renderGrammarDialog();

    try {
      if (isJoinedPlayer()) {
        const res = await fetch(
          `/api/classroom/${encodeURIComponent(activeRoom.code)}/submit`,
          {
            method: "POST",
            headers: buildHeaders({
              "content-type": "application/json",
              "x-meadow-client": "1",
            }),
            body: JSON.stringify({
              studentId: activeStudent.id,
              stationId: station.id,
              answers: answersByTask,
            }),
          },
        );
        const data = await res.json();
        if (res.ok && data?.ok) {
          activeStudent = data.student;
          activeRoom = data.room;
          persistSession();
          stationSummary = {
            evaluation: data.evaluation,
            unlockedNextLevel: Boolean(data.unlockedNextLevel),
          };
          emitSessionChange(false);
          if (data.unlockedNextLevel) {
            onShowToast?.(`Level ${Math.min(stations.length, activeStudent.unlockedLevel)} unlocked!`);
          }
        }
      } else {
        const res = await fetch("/api/grammar/complete-solo", {
          method: "POST",
          headers: buildHeaders({
            "content-type": "application/json",
            "x-meadow-client": "1",
          }),
          body: JSON.stringify({
            stationId: station.id,
            answers: answersByTask,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.ok) {
          const ev = data.evaluation;
          let unlockedNextLevel = false;
          if (ev.passed) {
            if (!soloProgress.completedStationIds.includes(station.id)) {
              soloProgress.completedStationIds.push(station.id);
            }
            const prevStars = soloProgress.stationStars[station.id] || 0;
            if (ev.stars > prevStars) soloProgress.stationStars[station.id] = ev.stars;
            if (station.level >= soloProgress.unlockedLevel && soloProgress.unlockedLevel < stations.length + 1) {
              soloProgress.unlockedLevel = Math.min(stations.length + 1, station.level + 1);
              unlockedNextLevel = true;
            }
            persistSoloProgress();
          }
          stationSummary = { evaluation: ev, unlockedNextLevel };
          emitSessionChange(false);
        }
      }
    } finally {
      busySubmit = false;
      renderGrammarDialog();
    }
  }

  function openClassroomDialog(initialTab = "join", prefillCode = "") {
    if (prefillCode) joinCodeDraft = normalizeCode(prefillCode);
    classroomTab = initialTab;
    classroomError = "";
    renderClassroomDialog();
    if (!classroomDialogEl.open) {
      classroomDialogEl.showModal();
    }
    if (isJoinedPlayer() || isHostingRoom()) {
      void refreshRoomFromServer();
      if (roomRefreshTimer) clearInterval(roomRefreshTimer);
      roomRefreshTimer = setInterval(() => {
        if (classroomDialogEl.open && (isJoinedPlayer() || isHostingRoom())) {
          void refreshRoomFromServer();
        }
      }, 4_500);
    }
  }

  function openStationChallenge(stationId) {
    const station = stations.find((s) => s.id === stationId);
    if (!station || !grammarDialogEl) return false;
    currentStationId = station.id;
    currentTaskIndex = 0;
    answersByTask = {};
    checkedCurrentTask = null;
    showHint = false;
    selectedTileIndices = [];
    stationSummary = null;
    busySubmit = false;
    renderGrammarDialog();
    if (!grammarDialogEl.open) {
      grammarDialogEl.showModal();
    }
    return true;
  }

  function handleRoomProgressMessage(msg) {
    if (!msg || msg.type !== "classroom_progress" || !msg.room) return;
    if (!activeRoom || activeRoom.code !== msg.room.code) return;
    activeRoom = msg.room;
    if (isJoinedPlayer() && activeStudent?.id && msg.student?.id === activeStudent.id) {
      activeStudent = msg.student;
      persistSession();
      emitSessionChange(false);
    } else {
      syncHud();
    }
    if (classroomDialogEl?.open) {
      renderClassroomDialog();
    }
  }

  function handleRoomSettingsMessage(msg) {
    if (!msg || typeof msg.slapEnabled !== "boolean") return;
    if (activeRoom && (!msg.roomCode || activeRoom.code === msg.roomCode)) {
      activeRoom = {
        ...activeRoom,
        ...(msg.room && typeof msg.room === "object" ? msg.room : {}),
        slapEnabled: msg.slapEnabled,
      };
      persistSession();
      if (classroomDialogEl?.open) {
        renderClassroomDialog();
      }
    }
    onRoomSettingsChanged?.({ slapEnabled: msg.slapEnabled, room: activeRoom });
  }

  async function init({ initialJoinCode = "" } = {}) {
    try {
      const res = await fetch("/api/grammar/stations");
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.stations)) {
          stations = data.stations;
        }
      }
    } catch {
      // ignore offline
    }

    const cleanUrlCode = normalizeCode(initialJoinCode);
    if (cleanUrlCode.length >= 4) {
      // Check if student already joined this exact class before
      if (
        savedSession?.role === "student" &&
        savedSession?.room?.code === cleanUrlCode &&
        savedSession?.student?.id
      ) {
        const reJoined = await joinRoomAsStudent({
          code: cleanUrlCode,
          name: savedSession.student.name,
          color: savedSession.student.color,
          studentId: savedSession.student.id,
        });
        if (reJoined.ok) {
          onShowToast?.(`Welcome back, ${reJoined.student.name}! (${reJoined.room.code})`);
          const target = getNextTargetStation();
          if (target) setTimeout(() => onFocusStation?.(target.id), 450);
          return stations;
        }
      }
      // Validate room exists and open iPad Join dialog cleanly prefilled
      const found = await refreshRoomFromServer(cleanUrlCode);
      activeRole = null;
      activeRoom = null;
      activeStudent = null;
      emitSessionChange(false);
      if (found) {
        openClassroomDialog("join", cleanUrlCode);
      } else {
        classroomError = `Class code "${cleanUrlCode}" was not found or expired.`;
        openClassroomDialog("join", cleanUrlCode);
      }
      return stations;
    }

    // Resume saved session if room still exists on server
    if (savedSession?.room?.code) {
      const existingRoom = await refreshRoomFromServer(savedSession.room.code);
      if (existingRoom && savedSession.role === "student" && savedSession.student?.id) {
        const reJoined = await joinRoomAsStudent({
          code: savedSession.room.code,
          name: savedSession.student.name,
          color: savedSession.student.color,
          studentId: savedSession.student.id,
        });
        if (reJoined.ok) return stations;
      } else if (existingRoom && savedSession.role === "host") {
        activeRole = "host";
        activeRoom = existingRoom;
        emitSessionChange(true);
        return stations;
      }
      // Saved room expired
      activeRole = null;
      activeRoom = null;
      activeStudent = null;
      persistSession();
    }

    emitSessionChange(false);
    return stations;
  }

  // Event listeners
  classroomBtnEl?.addEventListener("click", () => {
    openClassroomDialog(isJoinedPlayer() || isHostingRoom() ? "join" : "join");
  });

  nextStationBtnEl?.addEventListener("click", () => {
    const nextSt = getNextTargetStation();
    if (nextSt) {
      onFocusStation?.(nextSt.id);
    }
  });

  classroomDialogEl?.addEventListener("close", () => {
    if (roomRefreshTimer) {
      clearInterval(roomRefreshTimer);
      roomRefreshTimer = null;
    }
  });

  classroomDialogEl?.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    if (target.closest("[data-cl-close]")) {
      classroomDialogEl.close();
      return;
    }
    const tabBtn = target.closest("[data-cl-tab]");
    if (tabBtn) {
      classroomTab = tabBtn.getAttribute("data-cl-tab") || "join";
      classroomError = "";
      renderClassroomDialog();
      return;
    }
    const colorBtn = target.closest("[data-cl-color]");
    if (colorBtn) {
      joinColorDraft = colorBtn.getAttribute("data-cl-color") || joinColorDraft;
      renderClassroomDialog();
      return;
    }
    if (target.closest("[data-cl-copy-link]") && activeRoom?.code) {
      const url = buildJoinShareUrl(activeRoom.code);
      navigator.clipboard?.writeText?.(url).catch(() => {});
      copiedLinkActive = true;
      renderClassroomDialog();
      if (copiedLinkTimer) clearTimeout(copiedLinkTimer);
      copiedLinkTimer = setTimeout(() => {
        copiedLinkActive = false;
        if (classroomDialogEl.open) renderClassroomDialog();
      }, 2200);
      onShowToast?.(`Copied link for class ${activeRoom.code}!`);
      return;
    }
    if (target.closest("[data-cl-toggle-slap]")) {
      void toggleHostSlapSetting();
      return;
    }
    if (target.closest("[data-cl-refresh]")) {
      void refreshRoomFromServer();
      return;
    }
    if (target.closest("[data-cl-customize]")) {
      classroomDialogEl.close();
      onOpenAvatarBuilder?.();
      return;
    }
    if (target.closest("[data-cl-goto-next]")) {
      classroomDialogEl.close();
      const nextSt = getNextTargetStation();
      if (nextSt) onFocusStation?.(nextSt.id);
      return;
    }
    if (target.closest("[data-cl-switch-student]")) {
      const code = activeRoom?.code || "";
      activeRole = null;
      activeRoom = null;
      activeStudent = null;
      hostToken = null;
      persistSession();
      emitSessionChange(true);
      openClassroomDialog("join", code);
      return;
    }
    if (target.closest("[data-cl-leave]")) {
      activeRole = null;
      activeRoom = null;
      activeStudent = null;
      hostToken = null;
      persistSession();
      emitSessionChange(true);
      classroomDialogEl.close();
    }
  });

  classroomDialogEl?.addEventListener("input", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.name === "code") {
      const norm = normalizeCode(el.value);
      if (el.value !== norm) el.value = norm;
      joinCodeDraft = norm;
    } else if (el.name === "name") {
      joinNameDraft = el.value;
    } else if (el.name === "title") {
      hostTitleDraft = el.value;
    } else if (el.name === "slapEnabled") {
      hostSlapEnabledDraft = el.checked;
    }
  });

  classroomDialogEl?.addEventListener("change", (e) => {
    const el = e.target;
    if (el instanceof HTMLInputElement && el.name === "slapEnabled") {
      hostSlapEnabledDraft = el.checked;
    }
  });

  classroomDialogEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.hasAttribute("data-cl-join-form")) {
      const fd = new FormData(form);
      const res = await joinRoomAsStudent({
        code: fd.get("code"),
        name: fd.get("name"),
        color: joinColorDraft,
      });
      if (res.ok) {
        classroomDialogEl.close();
        onShowToast?.(`Joined ${res.room.title} as ${res.student.name}!`);
        const nextSt = getNextTargetStation();
        if (nextSt) onFocusStation?.(nextSt.id);
      }
      return;
    }

    if (form.hasAttribute("data-cl-host-form")) {
      const fd = new FormData(form);
      const slapCheck = form.querySelector('input[name="slapEnabled"]');
      const allowSlap = slapCheck instanceof HTMLInputElement ? slapCheck.checked : true;
      await createClassAsHost(fd.get("title"), allowSlap);
    }
  });

  grammarDialogEl?.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    if (target.closest("[data-gr-close]")) {
      grammarDialogEl.close();
      return;
    }
    if (target.closest("[data-gr-toggle-hint]")) {
      showHint = !showHint;
      renderGrammarDialog();
      return;
    }
    if (target.closest("[data-gr-goto-unlocked]")) {
      grammarDialogEl.close();
      const prog = getProgressState();
      const targetSt = stations.find((s) => s.level === (prog.unlockedLevel || 1)) || stations[0];
      if (targetSt) onFocusStation?.(targetSt.id);
      return;
    }
    const gotoBtn = target.closest("[data-gr-goto-station]");
    if (gotoBtn) {
      const sid = gotoBtn.getAttribute("data-gr-goto-station");
      grammarDialogEl.close();
      if (sid) onFocusStation?.(sid);
      return;
    }
    if (target.closest("[data-gr-retry]")) {
      openStationChallenge(currentStationId);
      return;
    }

    const optBtn = target.closest("[data-gr-option]");
    if (optBtn) {
      const chosen = optBtn.getAttribute("data-gr-option");
      if (chosen !== null) void checkCurrentTaskAnswer(chosen);
      return;
    }

    const pickTileBtn = target.closest("[data-gr-pick-tile]");
    if (pickTileBtn) {
      const idx = Number(pickTileBtn.getAttribute("data-gr-pick-tile"));
      if (Number.isInteger(idx) && !selectedTileIndices.includes(idx)) {
        selectedTileIndices.push(idx);
        renderGrammarDialog();
      }
      return;
    }

    const remTileBtn = target.closest("[data-gr-remove-pos]");
    if (remTileBtn) {
      const pos = Number(remTileBtn.getAttribute("data-gr-remove-pos"));
      if (Number.isInteger(pos) && pos >= 0 && pos < selectedTileIndices.length) {
        selectedTileIndices.splice(pos, 1);
        renderGrammarDialog();
      }
      return;
    }

    if (target.closest("[data-gr-clear-tiles]")) {
      selectedTileIndices = [];
      renderGrammarDialog();
      return;
    }

    if (target.closest("[data-gr-check-tiles]")) {
      const station = stations.find((s) => s.id === currentStationId);
      const task = station?.tasks?.[currentTaskIndex];
      if (task?.kind === "word_order") {
        const sentenceTokens = selectedTileIndices.map((i) => task.tiles[i]);
        void checkCurrentTaskAnswer(sentenceTokens);
      }
      return;
    }

    if (target.closest("[data-gr-next]")) {
      const station = stations.find((s) => s.id === currentStationId);
      if (!station) return;
      if (currentTaskIndex + 1 < station.tasks.length) {
        currentTaskIndex += 1;
        checkedCurrentTask = null;
        showHint = false;
        selectedTileIndices = [];
        renderGrammarDialog();
      } else {
        void finishStationAttempt();
      }
    }
  });

  async function checkSingleTask(stationId, taskId, answerVal) {
    try {
      const res = await fetch("/api/grammar/check-task", {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({
          stationId,
          taskId,
          answer: answerVal,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        return { ok: false, error: data?.error || "Check failed" };
      }
      return {
        ok: true,
        correct: Boolean(data.correct),
        explanation: data.explanation || "",
        correctAnswerDisplay: data.correctAnswerDisplay || "",
      };
    } catch {
      return { ok: false, error: "Network error" };
    }
  }

  async function submitCourseCompletion(stationId, answersMap) {
    const station = stations.find((s) => s.id === stationId);
    if (!station) return { ok: false, error: "Station not found" };

    try {
      if (isJoinedPlayer()) {
        const res = await fetch(
          `/api/classroom/${encodeURIComponent(activeRoom.code)}/submit`,
          {
            method: "POST",
            headers: buildHeaders({
              "content-type": "application/json",
              "x-meadow-client": "1",
            }),
            body: JSON.stringify({
              studentId: activeStudent.id,
              stationId: station.id,
              answers: answersMap,
            }),
          },
        );
        const data = await res.json();
        if (res.ok && data?.ok) {
          activeStudent = data.student;
          activeRoom = data.room;
          persistSession();
          emitSessionChange(false);
          return {
            ok: true,
            evaluation: data.evaluation,
            unlockedNextLevel: Boolean(data.unlockedNextLevel),
          };
        }
      }

      const res = await fetch("/api/grammar/complete-solo", {
        method: "POST",
        headers: buildHeaders({
          "content-type": "application/json",
          "x-meadow-client": "1",
        }),
        body: JSON.stringify({
          stationId: station.id,
          answers: answersMap,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        const ev = data.evaluation;
        let unlockedNextLevel = false;
        if (ev.passed) {
          if (!soloProgress.completedStationIds.includes(station.id)) {
            soloProgress.completedStationIds.push(station.id);
          }
          const prevStars = soloProgress.stationStars[station.id] || 0;
          if (ev.stars > prevStars) soloProgress.stationStars[station.id] = ev.stars;
          if (station.level >= soloProgress.unlockedLevel && soloProgress.unlockedLevel < stations.length + 1) {
            soloProgress.unlockedLevel = Math.min(stations.length + 1, station.level + 1);
            unlockedNextLevel = true;
          }
          persistSoloProgress();
        }
        emitSessionChange(false);
        return { ok: true, evaluation: ev, unlockedNextLevel };
      }
      return { ok: false, error: data?.error || "Submit failed" };
    } catch {
      return { ok: false, error: "Network error" };
    }
  }

  return {
    init,
    openClassroomDialog,
    openStationChallenge,
    checkSingleTask,
    submitCourseCompletion,
    getRoomContext,
    getStations: () => stations,
    getProgressState,
    getSlapEnabled: () => (activeRoom ? activeRoom.slapEnabled !== false : true),
    isJoinedPlayer,
    isHostingRoom,
    handleRoomProgressMessage,
    handleRoomSettingsMessage,
    setStudentNameLocally(newName) {
      if (activeStudent) {
        activeStudent.name = String(newName || activeStudent.name).slice(0, 16);
        persistSession();
        syncHud();
      }
    },
  };
}

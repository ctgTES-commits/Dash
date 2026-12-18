// Procedural Web Audio Synthesizer for GeminIsland Dash Runner SFX

class RunnerSoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastStepAt = 0;
    try {
      this.muted = typeof localStorage !== "undefined" && localStorage.getItem("geminisland_muted_v1") === "1";
    } catch {
      this.muted = false;
    }
  }

  ensureCtx() {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(next) {
    this.muted = Boolean(next);
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("geminisland_muted_v1", this.muted ? "1" : "0");
      }
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  tone({ freq = 440, endFreq = null, type = "triangle", gain = 0.08, dur = 0.14, delay = 0 } = {}) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (typeof endFreq === "number" && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.002, gain), now + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playJump() {
    this.tone({ freq: 290, endFreq: 610, type: "sine", gain: 0.09, dur: 0.14 });
  }

  playDoubleJump() {
    this.tone({ freq: 440, endFreq: 960, type: "sine", gain: 0.095, dur: 0.15 });
    this.tone({ freq: 660, endFreq: 1320, type: "triangle", gain: 0.06, dur: 0.14, delay: 0.03 });
  }

  playEnemyStomp() {
    this.tone({ freq: 220, endFreq: 640, type: "triangle", gain: 0.11, dur: 0.14 });
    this.tone({ freq: 520, endFreq: 920, type: "sine", gain: 0.075, dur: 0.15, delay: 0.04 });
  }

  playEnemySlap() {
    this.tone({ freq: 480, endFreq: 110, type: "triangle", gain: 0.125, dur: 0.12 });
    this.tone({ freq: 280, endFreq: 860, type: "sine", gain: 0.065, dur: 0.14, delay: 0.04 });
  }

  playStaminaRefill() {
    this.tone({ freq: 523.25, endFreq: 783.99, type: "triangle", gain: 0.085, dur: 0.12 });
    this.tone({ freq: 783.99, endFreq: 1046.5, type: "sine", gain: 0.09, dur: 0.18, delay: 0.07 });
  }

  playTntStart() {
    this.tone({ freq: 587.33, endFreq: 880, type: "square", gain: 0.055, dur: 0.09 });
    this.tone({ freq: 880, endFreq: 698.46, type: "triangle", gain: 0.07, dur: 0.12, delay: 0.08 });
  }

  playTntTick(urgent = false) {
    this.tone({
      freq: urgent ? 1046.5 : 740,
      endFreq: urgent ? 920 : 660,
      type: urgent ? "square" : "triangle",
      gain: urgent ? 0.07 : 0.045,
      dur: urgent ? 0.075 : 0.055,
    });
  }

  playExplosion() {
    this.tone({ freq: 155, endFreq: 36, type: "sawtooth", gain: 0.16, dur: 0.42 });
    this.tone({ freq: 98, endFreq: 28, type: "triangle", gain: 0.14, dur: 0.48, delay: 0.03 });
  }

  playVocabOrb() {
    this.tone({ freq: 659.25, endFreq: 987.77, type: "sine", gain: 0.085, dur: 0.12 });
    this.tone({ freq: 987.77, endFreq: 1318.5, type: "triangle", gain: 0.075, dur: 0.16, delay: 0.06 });
  }

  playCrumble() {
    this.tone({ freq: 165, endFreq: 85, type: "sawtooth", gain: 0.045, dur: 0.12 });
  }

  playLand() {
    this.tone({ freq: 145, endFreq: 72, type: "triangle", gain: 0.06, dur: 0.08 });
  }

  playFootstep(nowMs) {
    if (nowMs - this.lastStepAt < 215) return;
    this.lastStepAt = nowMs;
    this.tone({ freq: 170 + Math.random() * 35, endFreq: 105, type: "sine", gain: 0.022, dur: 0.045 });
  }

  playBoost() {
    this.tone({ freq: 420, endFreq: 980, type: "sawtooth", gain: 0.065, dur: 0.22 });
    this.tone({ freq: 620, endFreq: 1240, type: "triangle", gain: 0.06, dur: 0.2, delay: 0.05 });
  }

  playBumper() {
    this.tone({ freq: 240, endFreq: 520, type: "sine", gain: 0.11, dur: 0.16 });
    this.tone({ freq: 360, endFreq: 190, type: "triangle", gain: 0.08, dur: 0.14, delay: 0.04 });
  }

  playJumpPad() {
    this.tone({ freq: 220, endFreq: 880, type: "sine", gain: 0.11, dur: 0.24 });
    this.tone({ freq: 340, endFreq: 1120, type: "triangle", gain: 0.075, dur: 0.22, delay: 0.04 });
  }

  playSlap(hit = true) {
    if (hit) {
      this.tone({ freq: 520, endFreq: 120, type: "triangle", gain: 0.13, dur: 0.11 });
      this.tone({ freq: 210, endFreq: 75, type: "sawtooth", gain: 0.095, dur: 0.16, delay: 0.025 });
    } else {
      this.tone({ freq: 380, endFreq: 210, type: "sine", gain: 0.055, dur: 0.09 });
    }
  }

  playHit() {
    this.tone({ freq: 190, endFreq: 68, type: "sawtooth", gain: 0.1, dur: 0.18 });
  }

  playStar() {
    this.tone({ freq: 740, endFreq: 1108, type: "triangle", gain: 0.08, dur: 0.1 });
    this.tone({ freq: 1108, endFreq: 1480, type: "sine", gain: 0.065, dur: 0.13, delay: 0.05 });
  }

  playGateTrigger() {
    this.tone({ freq: 392, type: "triangle", gain: 0.075, dur: 0.1 });
    this.tone({ freq: 523.25, type: "triangle", gain: 0.08, dur: 0.14, delay: 0.07 });
  }

  playGateUnlock() {
    this.tone({ freq: 523.25, type: "triangle", gain: 0.085, dur: 0.12 });
    this.tone({ freq: 659.25, type: "triangle", gain: 0.085, dur: 0.12, delay: 0.07 });
    this.tone({ freq: 1046.5, type: "sine", gain: 0.095, dur: 0.22, delay: 0.14 });
  }

  playCorrect() {
    this.tone({ freq: 523.25, type: "triangle", gain: 0.08, dur: 0.12 });
    this.tone({ freq: 659.25, type: "triangle", gain: 0.08, dur: 0.12, delay: 0.07 });
    this.tone({ freq: 783.99, type: "triangle", gain: 0.09, dur: 0.18, delay: 0.14 });
  }

  playWrong() {
    this.tone({ freq: 270, endFreq: 210, type: "sawtooth", gain: 0.065, dur: 0.15 });
    this.tone({ freq: 205, endFreq: 155, type: "sawtooth", gain: 0.065, dur: 0.18, delay: 0.11 });
  }

  playFall() {
    this.tone({ freq: 340, endFreq: 105, type: "sine", gain: 0.085, dur: 0.34 });
  }

  playWallShatter() {
    this.tone({ freq: 440, endFreq: 880, type: "triangle", gain: 0.1, dur: 0.14 });
    this.tone({ freq: 659.25, endFreq: 1318.5, type: "sine", gain: 0.09, dur: 0.2, delay: 0.05 });
  }

  playBrickBounce() {
    this.tone({ freq: 185, endFreq: 85, type: "sawtooth", gain: 0.12, dur: 0.18 });
    this.tone({ freq: 130, endFreq: 68, type: "square", gain: 0.07, dur: 0.16, delay: 0.04 });
  }

  playSwitchStep(stepIdx = 0) {
    const base = 440 * Math.pow(1.12246, Math.min(8, Math.max(0, stepIdx)));
    this.tone({ freq: base, endFreq: base * 1.15, type: "triangle", gain: 0.095, dur: 0.13 });
  }

  playBridgeComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone({ freq: f, type: "sine", gain: 0.085, dur: 0.18, delay: idx * 0.055 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone({ freq: f, type: "triangle", gain: 0.09, dur: idx === 3 ? 0.38 : 0.14, delay: idx * 0.09 });
    });
  }

  playRetry() {
    this.tone({ freq: 392, type: "triangle", gain: 0.075, dur: 0.14 });
    this.tone({ freq: 329.63, type: "triangle", gain: 0.075, dur: 0.16, delay: 0.1 });
    this.tone({ freq: 293.66, type: "triangle", gain: 0.075, dur: 0.24, delay: 0.2 });
  }
}

export const soundFX = new RunnerSoundFX();

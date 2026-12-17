// Deterministic 3D Winding Obstacle-Course Generator, Crumbling Platforms, Enemies, Jump Pads & 10-Gate Progression
// Pure TypeScript module with zero DOM/Three.js dependencies so it is 100% unit-testable.

import {
  GERMAN_GRAMMAR_STATIONS,
  VOCAB_ORBS_BY_LEVEL,
  type GrammarStationSpec,
  type VocabOrbSpec,
} from "./german_curriculum";

export interface CourseTheme {
  id: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  waterColor: string;
  trackMain: string;
  trackTrim: string;
  trackAlt: string;
  hazardColor: string;
  accentColor: string;
}

export interface CoursePlatform {
  id: string;
  kind: "static" | "moving" | "ramp" | "crumbling" | "checkpoint" | "finish";
  // Center X, top surface Y, center Z
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  thickness: number;
  // Heading in radians (0 = -Z North, +PI/2 = -X West/Left, -PI/2 = +X East/Right)
  yaw?: number;
  // Optional ramp end height (at +localZ edge vs -localZ edge)
  yStart?: number;
  yEnd?: number;
  // Optional moving platform oscillation
  moveAxis?: "x" | "z" | "y" | "lateral";
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  // Optional crumbling platform timings
  collapseDelay?: number;
  respawnDelay?: number;
  // Optional checkpoint / gate linkage
  gateIndex?: number; // 0..9+
  colorOverride?: string;
}

export interface CourseObstacle {
  id: string;
  kind: "spinner" | "pendulum" | "bumper" | "boost" | "jumppad";
  x: number;
  y: number;
  z: number;
  yaw?: number;
  // Spinner props
  armRadius?: number;
  armThickness?: number;
  barHeight?: number;
  speed?: number;
  phase?: number;
  // Pendulum props
  pivotHeight?: number;
  armLength?: number;
  swingAmp?: number;
  hammerRadius?: number;
  // Bumper props
  radius?: number;
  bounceForce?: number;
  // Boost / Jump Pad props
  width?: number;
  length?: number;
  jumpVy?: number;
  forwardBoost?: number;
}

export interface CourseEnemy {
  id: string;
  kind: "patrol_bot" | "charger_beetle";
  x: number;
  y: number;
  z: number;
  yaw: number;
  patrolAxis: "lateral" | "forward";
  patrolSpan: number;
  speed: number;
  phase: number;
  radius: number;
  height: number;
  knockForce: number;
}

export interface CourseCollectible {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface CourseTntCrate {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  height: number;
  countdownSec: number;
  platformId?: string;
}

export interface CourseVocabOrb {
  id: string;
  x: number;
  y: number;
  z: number;
  termDe: string;
  meaningEn: string;
  tipDe: string;
  tipEn: string;
}

export interface CourseQuestionGate {
  index: number; // 0..9+
  taskId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  platformId: string;
  progressPct: number;
}

export interface CourseWaypoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
  cumDist: number;
}

export interface RunnerCourse {
  level: number;
  stationId: string;
  title: string;
  placeName: string;
  topicDe: string;
  topicEn: string;
  theme: CourseTheme;
  spawn: { x: number; y: number; z: number; yaw: number };
  finish: { x: number; y: number; z: number; yaw: number; width: number };
  totalLength: number;
  waypoints: CourseWaypoint[];
  platforms: CoursePlatform[];
  obstacles: CourseObstacle[];
  enemies: CourseEnemy[];
  gates: CourseQuestionGate[];
  collectibles: CourseCollectible[];
  tntCrates: CourseTntCrate[];
  vocabOrbs: CourseVocabOrb[];
  voidY: number;
}

export const COURSE_THEMES: Record<number, CourseTheme> = {
  1: {
    id: "meadow_plaza",
    skyTop: "#6db3f2",
    skyHorizon: "#cce9fb",
    fogColor: "#c9e7fa",
    waterColor: "#4fa8de",
    trackMain: "#e8dfc8",
    trackTrim: "#2c7a4b",
    trackAlt: "#86c864",
    hazardColor: "#df5246",
    accentColor: "#f4c44e",
  },
  2: {
    id: "windmill_bakery",
    skyTop: "#6ca6eb",
    skyHorizon: "#fbe2c8",
    fogColor: "#f6dfca",
    waterColor: "#469fd4",
    trackMain: "#f2eadb",
    trackTrim: "#d96b43",
    trackAlt: "#c9935b",
    hazardColor: "#be3438",
    accentColor: "#ffb642",
  },
  3: {
    id: "matcha_library",
    skyTop: "#5f9ee6",
    skyHorizon: "#d6eef8",
    fogColor: "#d3ecf7",
    waterColor: "#398ec4",
    trackMain: "#f5f2ec",
    trackTrim: "#2589a8",
    trackAlt: "#deb07c",
    hazardColor: "#e66a2e",
    accentColor: "#47b0a3",
  },
  4: {
    id: "botanical_garden",
    skyTop: "#679be8",
    skyHorizon: "#e4defa",
    fogColor: "#e0daf6",
    waterColor: "#499ad1",
    trackMain: "#ede8f5",
    trackTrim: "#7c5cdb",
    trackAlt: "#78c86c",
    hazardColor: "#d95ca3",
    accentColor: "#f6d55c",
  },
  5: {
    id: "alpine_frost",
    skyTop: "#558be0",
    skyHorizon: "#d9ecff",
    fogColor: "#d7ebff",
    waterColor: "#2f78b8",
    trackMain: "#f3f7fc",
    trackTrim: "#2b63c9",
    trackAlt: "#b4c0cc",
    hazardColor: "#df5246",
    accentColor: "#5ce6db",
  },
  6: {
    id: "starlight_launchpad",
    skyTop: "#3d5fa8",
    skyHorizon: "#c4d8f7",
    fogColor: "#bfd3f5",
    waterColor: "#356cb0",
    trackMain: "#e2e6ee",
    trackTrim: "#d6456b",
    trackAlt: "#5b63b8",
    hazardColor: "#ff5a1f",
    accentColor: "#f4c44e",
  },
};

function getStationForLevel(level: number): GrammarStationSpec {
  const clamped = Math.max(1, Math.min(GERMAN_GRAMMAR_STATIONS.length, Math.trunc(level)));
  return GERMAN_GRAMMAR_STATIONS[clamped - 1];
}

function forwardVec(yaw: number): { fx: number; fz: number; rx: number; rz: number } {
  return {
    fx: -Math.sin(yaw),
    fz: -Math.cos(yaw),
    rx: Math.cos(yaw),
    rz: -Math.sin(yaw),
  };
}

function worldToLocalXZ(
  wx: number,
  wz: number,
  cx: number,
  cz: number,
  yaw: number,
): { lx: number; lz: number } {
  const dx = wx - cx;
  const dz = wz - cz;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

class CourseBuilder {
  public readonly lvl: number;
  public readonly station: GrammarStationSpec;
  public readonly speedScale: number;
  public readonly platforms: CoursePlatform[] = [];
  public readonly obstacles: CourseObstacle[] = [];
  public readonly enemies: CourseEnemy[] = [];
  public readonly gates: CourseQuestionGate[] = [];
  public readonly collectibles: CourseCollectible[] = [];
  public readonly tntCrates: CourseTntCrate[] = [];
  public readonly vocabOrbs: CourseVocabOrb[] = [];
  public readonly waypoints: CourseWaypoint[] = [];

  public x = 0;
  public y = 0;
  public z = 0;
  public yaw = 0;
  private cumDist = 0;
  private seq = 0;

  constructor(level: number) {
    this.station = getStationForLevel(level);
    this.lvl = this.station.level;
    this.speedScale = 0.92 + (this.lvl - 1) * 0.12;
    this.waypoints.push({ x: 0, y: 0, z: 0, yaw: 0, cumDist: 0 });
  }

  private uid(tag: string): string {
    this.seq += 1;
    return `l${this.lvl}-${tag}-${this.seq}`;
  }

  private recordWaypoint(x: number, y: number, z: number, yaw: number): void {
    const prev = this.waypoints[this.waypoints.length - 1];
    const step = prev ? Math.hypot(x - prev.x, z - prev.z) : 0;
    this.cumDist += step;
    this.waypoints.push({ x, y, z, yaw, cumDist: this.cumDist });
  }

  public advance(dist: number, dy = 0): void {
    const { fx, fz } = forwardVec(this.yaw);
    this.x += fx * dist;
    this.z += fz * dist;
    this.y += dy;
    this.recordWaypoint(this.x, this.y, this.z, this.yaw);
  }

  public addStartPlaza(width = 11.5, length = 14): void {
    const { fx, fz } = forwardVec(this.yaw);
    const centerOffset = length * 0.5 - 5;
    this.platforms.push({
      id: this.uid("start"),
      kind: "static",
      x: this.x + fx * centerOffset,
      y: this.y,
      z: this.z + fz * centerOffset,
      width,
      length,
      thickness: 2.0,
      yaw: this.yaw,
    });
    this.advance(length - 5, 0);
  }

  public addStraight(
    length: number,
    width: number,
    opts?: { gapBefore?: number; riseBefore?: number },
  ): CoursePlatform {
    if (opts?.gapBefore || opts?.riseBefore) {
      this.advance(opts.gapBefore || 0, opts.riseBefore || 0);
    }
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const plat: CoursePlatform = {
      id: this.uid("plat"),
      kind: "static",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.5,
      yaw: this.yaw,
    };
    this.platforms.push(plat);
    this.advance(length, 0);
    return plat;
  }

  public addTurn(deltaYaw: number, hubSize = 8.8, gapBefore = 0): void {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (hubSize * 0.5);
    const cz = this.z + fz * (hubSize * 0.5);
    this.platforms.push({
      id: this.uid("corner"),
      kind: "static",
      x: cx,
      y: this.y,
      z: cz,
      width: hubSize,
      length: hubSize,
      thickness: 1.65,
      yaw: this.yaw,
    });
    this.x = cx;
    this.z = cz;
    this.yaw += deltaYaw;
    this.recordWaypoint(this.x, this.y, this.z, this.yaw);
    const nextDir = forwardVec(this.yaw);
    this.x += nextDir.fx * (hubSize * 0.5);
    this.z += nextDir.fz * (hubSize * 0.5);
    this.recordWaypoint(this.x, this.y, this.z, this.yaw);
  }

  public addRamp(length: number, rise: number, width: number, gapBefore = 0): CoursePlatform {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const yStart = this.y;
    const yEnd = this.y + rise;
    const plat: CoursePlatform = {
      id: this.uid("ramp"),
      kind: "ramp",
      x: cx,
      y: (yStart + yEnd) * 0.5,
      yStart,
      yEnd,
      z: cz,
      width,
      length,
      thickness: 1.5,
      yaw: this.yaw,
    };
    this.platforms.push(plat);
    this.advance(length, rise);
    return plat;
  }

  public addMovingBridge(
    length: number,
    width: number,
    amp: number,
    speed: number,
    phase = 0,
    gap = 2.6,
    dy = 0.15,
  ): CoursePlatform {
    this.advance(gap, dy);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const plat: CoursePlatform = {
      id: this.uid("mov"),
      kind: "moving",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.25,
      yaw: this.yaw,
      moveAxis: "lateral",
      moveAmp: amp,
      moveSpeed: speed * this.speedScale,
      movePhase: phase,
    };
    this.platforms.push(plat);
    this.advance(length + gap, 0);
    return plat;
  }

  public addCrumblingStones(
    count: number,
    size = 3.6,
    gap = 2.7,
    zigzagOffset = 1.4,
    riseEach = 0.25,
    collapseDelay = 0.65,
  ): void {
    for (let i = 0; i < count; i++) {
      this.advance(gap, riseEach);
      const { fx, fz, rx, rz } = forwardVec(this.yaw);
      const side = i % 2 === 0 ? -1 : 1;
      const lat = side * zigzagOffset;
      const cx = this.x + fx * (size * 0.5) + rx * lat;
      const cz = this.z + fz * (size * 0.5) + rz * lat;
      this.platforms.push({
        id: this.uid("crumb"),
        kind: "crumbling",
        x: cx,
        y: this.y,
        z: cz,
        width: size,
        length: size,
        thickness: 1.15,
        yaw: this.yaw,
        collapseDelay: Math.max(0.42, collapseDelay - (this.lvl - 1) * 0.03),
        respawnDelay: 2.35,
      });
      this.addStarAt(cx, this.y, cz);
      this.advance(size, 0);
    }
    this.advance(gap, 0);
  }

  public addCrumblingBridge(
    tiles: number,
    tileLen = 4.2,
    width = 4.6,
    gapBetween = 1.3,
    collapseDelay = 0.62,
  ): void {
    this.advance(1.8, 0.1);
    for (let i = 0; i < tiles; i++) {
      const { fx, fz } = forwardVec(this.yaw);
      const cx = this.x + fx * (tileLen * 0.5);
      const cz = this.z + fz * (tileLen * 0.5);
      this.platforms.push({
        id: this.uid("cbridge"),
        kind: "crumbling",
        x: cx,
        y: this.y,
        z: cz,
        width,
        length: tileLen,
        thickness: 1.1,
        yaw: this.yaw,
        collapseDelay: Math.max(0.42, collapseDelay - (this.lvl - 1) * 0.03),
        respawnDelay: 2.3,
      });
      if (i % 2 === 1) this.addStarAt(cx, this.y, cz);
      this.advance(tileLen + gapBetween, 0);
    }
    this.advance(1.2, 0);
  }

  public addSteppingStones(
    count: number,
    size: number,
    gap: number,
    zigzagOffset: number,
    riseEach = 0.25,
  ): void {
    for (let i = 0; i < count; i++) {
      this.advance(gap, riseEach);
      const { fx, fz, rx, rz } = forwardVec(this.yaw);
      const side = i % 2 === 0 ? -1 : 1;
      const lat = side * zigzagOffset;
      const cx = this.x + fx * (size * 0.5) + rx * lat;
      const cz = this.z + fz * (size * 0.5) + rz * lat;
      this.platforms.push({
        id: this.uid("step"),
        kind: "static",
        x: cx,
        y: this.y,
        z: cz,
        width: size,
        length: size,
        thickness: 1.35,
        yaw: this.yaw,
      });
      this.addStarAt(cx, this.y, cz);
      this.advance(size, 0);
    }
    this.advance(gap, 0);
  }

  public addSplitLanes(
    length: number,
    laneWidth: number,
    laneOffset: number,
    withBridge = true,
  ): { leftX: number; leftZ: number; rightX: number; rightZ: number } {
    this.advance(2.2, 0);
    const { fx, fz, rx, rz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);

    const lx = cx - rx * laneOffset;
    const lz = cz - rz * laneOffset;
    const rightX = cx + rx * laneOffset;
    const rightZ = cz + rz * laneOffset;

    this.platforms.push({
      id: this.uid("laneL"),
      kind: "static",
      x: lx,
      y: this.y,
      z: lz,
      width: laneWidth,
      length,
      thickness: 1.4,
      yaw: this.yaw,
    });
    this.platforms.push({
      id: this.uid("laneR"),
      kind: "static",
      x: rightX,
      y: this.y,
      z: rightZ,
      width: laneWidth,
      length,
      thickness: 1.4,
      yaw: this.yaw,
    });

    if (withBridge) {
      this.platforms.push({
        id: this.uid("laneMid"),
        kind: "static",
        x: cx,
        y: this.y,
        z: cz,
        width: laneOffset * 2 - laneWidth + 1.4,
        length: 4.8,
        thickness: 1.3,
        yaw: this.yaw,
      });
    }

    this.addStarRowOnSegment(lx, this.y, lz, this.yaw, -length * 0.35, length * 0.35, 2);
    this.addStarRowOnSegment(rightX, this.y, rightZ, this.yaw, -length * 0.35, length * 0.35, 2);

    this.advance(length + 2.2, 0);
    return { leftX: lx, leftZ: lz, rightX, rightZ };
  }

  public addJumpPadVault(
    launchLen = 7.5,
    launchWidth = 8.0,
    gapLen = 8.2,
    riseY = 2.4,
    landingLen = 8.5,
    landingWidth = 8.4,
    jumpVy = 18.6,
  ): CoursePlatform {
    const launchPlat = this.addStraight(launchLen, launchWidth);
    const { fx, fz } = forwardVec(this.yaw);
    this.obstacles.push({
      id: this.uid("jpad"),
      kind: "jumppad",
      x: launchPlat.x + fx * (launchLen * 0.5 - 2.1),
      y: launchPlat.y,
      z: launchPlat.z + fz * (launchLen * 0.5 - 2.1),
      yaw: this.yaw,
      width: 3.5,
      length: 3.5,
      jumpVy,
      forwardBoost: 12.6,
    });
    for (let i = 0; i < 3; i++) {
      const t = (i + 1) / 4;
      const dist = gapLen * t;
      const arcY = this.y + riseY * t + Math.sin(t * Math.PI) * 3.2;
      this.collectibles.push({
        id: this.uid("arcstar"),
        x: this.x + fx * dist,
        y: arcY + 0.6,
        z: this.z + fz * dist,
      });
    }
    this.advance(gapLen, riseY);
    return this.addStraight(landingLen, landingWidth);
  }

  public addSpinnerAt(x: number, y: number, z: number, armRadius = 3.8, speed = 1.65, phase = 0): void {
    this.obstacles.push({
      id: this.uid("spin"),
      kind: "spinner",
      x,
      y,
      z,
      armRadius,
      armThickness: 0.68,
      barHeight: 0.64,
      speed: speed * this.speedScale,
      phase,
    });
  }

  public addPendulumAt(x: number, y: number, z: number, yaw = 0, phase = 0, speed = 1.75): void {
    this.obstacles.push({
      id: this.uid("pend"),
      kind: "pendulum",
      x,
      y,
      z,
      yaw,
      pivotHeight: 5.2,
      armLength: 4.15,
      swingAmp: 0.96,
      hammerRadius: 0.96,
      speed: speed * this.speedScale,
      phase,
    });
  }

  public addBumperPairAt(
    cx: number,
    y: number,
    cz: number,
    yaw: number,
    lateral = 2.2,
    zStagger = 1.6,
    bounce = 12.5,
  ): void {
    const { fx, fz, rx, rz } = forwardVec(yaw);
    this.obstacles.push({
      id: this.uid("bumpL"),
      kind: "bumper",
      x: cx - rx * lateral + fx * zStagger,
      y,
      z: cz - rz * lateral + fz * zStagger,
      radius: 1.0,
      bounceForce: bounce,
    });
    this.obstacles.push({
      id: this.uid("bumpR"),
      kind: "bumper",
      x: cx + rx * lateral - fx * zStagger,
      y,
      z: cz + rz * lateral - fz * zStagger,
      radius: 1.0,
      bounceForce: bounce,
    });
  }

  public addBoostAt(x: number, y: number, z: number, yaw: number): void {
    this.obstacles.push({
      id: this.uid("boost"),
      kind: "boost",
      x,
      y,
      z,
      yaw,
      width: 3.1,
      length: 3.3,
    });
  }

  public addEnemyAt(
    kind: "patrol_bot" | "charger_beetle",
    x: number,
    y: number,
    z: number,
    yaw: number,
    opts?: { patrolAxis?: "lateral" | "forward"; patrolSpan?: number; speed?: number; phase?: number; knockForce?: number },
  ): void {
    const isCharger = kind === "charger_beetle";
    this.enemies.push({
      id: this.uid(isCharger ? "beetle" : "bot"),
      kind,
      x,
      y,
      z,
      yaw,
      patrolAxis: opts?.patrolAxis || (isCharger ? "forward" : "lateral"),
      patrolSpan: opts?.patrolSpan ?? (isCharger ? 4.2 : 2.3),
      speed: (opts?.speed ?? (isCharger ? 1.55 : 1.8)) * this.speedScale,
      phase: opts?.phase ?? 0,
      radius: isCharger ? 0.85 : 0.78,
      height: isCharger ? 1.35 : 1.5,
      knockForce: opts?.knockForce ?? (isCharger ? 13.8 : 11.8),
    });
  }

  public addStarAt(x: number, y: number, z: number): void {
    this.collectibles.push({
      id: this.uid("star"),
      x,
      y: y + 0.85,
      z,
    });
  }

  public addTntCrateAt(
    plat: CoursePlatform,
    opts?: { lateral?: number; forward?: number; countdownSec?: number },
  ): void {
    const yaw = plat.yaw || 0;
    const { fx, fz, rx, rz } = forwardVec(yaw);
    const lat = opts?.lateral ?? 0;
    const fwd = opts?.forward ?? 0;
    const surfY =
      plat.kind === "ramp" && typeof plat.yStart === "number" && typeof plat.yEnd === "number"
        ? (plat.yStart + plat.yEnd) * 0.5
        : plat.y;
    this.tntCrates.push({
      id: this.uid("tnt"),
      x: plat.x + fx * fwd + rx * lat,
      y: surfY,
      z: plat.z + fz * fwd + rz * lat,
      yaw,
      size: 1.4,
      height: 1.15,
      countdownSec: opts?.countdownSec ?? 10,
      platformId: plat.id,
    });
  }

  public addVocabOrbAt(
    spec: VocabOrbSpec | undefined,
    plat: CoursePlatform,
    opts?: { lateral?: number; forward?: number },
  ): void {
    if (!spec) return;
    const yaw = plat.yaw || 0;
    const { fx, fz, rx, rz } = forwardVec(yaw);
    const lat = opts?.lateral ?? 0;
    const fwd = opts?.forward ?? 0;
    const surfY =
      plat.kind === "ramp" && typeof plat.yStart === "number" && typeof plat.yEnd === "number"
        ? (plat.yStart + plat.yEnd) * 0.5
        : plat.y;
    this.vocabOrbs.push({
      id: spec.id,
      x: plat.x + fx * fwd + rx * lat,
      y: surfY + 1.25,
      z: plat.z + fz * fwd + rz * lat,
      termDe: spec.termDe,
      meaningEn: spec.meaningEn,
      tipDe: spec.tipDe,
      tipEn: spec.tipEn,
    });
  }

  public addStarRowOnSegment(
    cx: number,
    y: number,
    cz: number,
    yaw: number,
    localFrom: number,
    localTo: number,
    count: number,
    lateral = 0,
  ): void {
    const { fx, fz, rx, rz } = forwardVec(yaw);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const fwd = localFrom + (localTo - localFrom) * t;
      this.collectibles.push({
        id: this.uid("srow"),
        x: cx + fx * fwd + rx * lateral,
        y: y + 0.85,
        z: cz + fz * fwd + rz * lateral,
      });
    }
  }

  public addQuestionGate(gateIndex: number, width = 9.8, length = 7.4, gapBefore = 1.6): CoursePlatform {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const platId = `l${this.lvl}-cp${gateIndex + 1}`;
    const plat: CoursePlatform = {
      id: platId,
      kind: "checkpoint",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.8,
      yaw: this.yaw,
      gateIndex,
    };
    this.platforms.push(plat);
    this.gates.push({
      index: gateIndex,
      taskId: this.station.tasks[gateIndex]?.id || `l${this.lvl}-t${gateIndex + 1}`,
      x: cx,
      y: this.y,
      z: cz,
      yaw: this.yaw,
      width: Math.min(width - 1.4, 8.6),
      platformId: platId,
      progressPct: 0,
    });
    this.advance(length, 0);
    return plat;
  }

  public addFinishCrown(width = 13.0, length = 12.0): { x: number; y: number; z: number; yaw: number; width: number } {
    this.advance(2.2, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    this.platforms.push({
      id: `l${this.lvl}-finish`,
      kind: "finish",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 2.4,
      yaw: this.yaw,
    });
    this.advance(length * 0.5, 0);
    return {
      x: cx,
      y: this.y,
      z: cz,
      yaw: this.yaw,
      width: Math.min(width - 2.4, 10.2),
    };
  }

  public build(theme: CourseTheme): RunnerCourse {
    const finish = this.addFinishCrown();
    const totalLength = Math.max(1, this.cumDist);
    for (const g of this.gates) {
      const sample = samplePointOnWaypoints(this.waypoints, totalLength, g.x, g.z);
      g.progressPct = sample.progressPct;
    }
    return {
      level: this.lvl,
      stationId: this.station.id,
      title: this.station.title,
      placeName: this.station.placeName,
      topicDe: this.station.topicDe,
      topicEn: this.station.topicEn,
      theme,
      spawn: { x: 0, y: 0, z: 0, yaw: 0 },
      finish,
      totalLength,
      waypoints: this.waypoints,
      platforms: this.platforms,
      obstacles: this.obstacles,
      enemies: this.enemies,
      gates: this.gates,
      collectibles: this.collectibles,
      tntCrates: this.tntCrates,
      vocabOrbs: this.vocabOrbs,
      voidY: -10.5,
    };
  }
}

export function buildRunnerCourse(level: number): RunnerCourse {
  const b = new CourseBuilder(level);
  const theme = COURSE_THEMES[b.lvl] || COURSE_THEMES[1];
  const HALF_PI = Math.PI / 2;

  b.addStartPlaza(11.5, 14);

  const levelOrbs = VOCAB_ORBS_BY_LEVEL[b.lvl] || [];

  if (b.lvl === 1) {
    // Level 1 (Artikel-Tor): Serpentine 10-gate course with ramps, jump pads, crumbling stones, TNT crates & patrol bots!
    const p0 = b.addStraight(12, 8.2);
    b.addSpinnerAt(p0.x, p0.y, p0.z, 3.6, 1.45, 0.2);
    b.addStarRowOnSegment(p0.x, p0.y, p0.z, b.yaw, -4, 4, 2, 2.2);
    b.addTntCrateAt(p0, { lateral: -2.2, forward: -3.2 });
    b.addVocabOrbAt(levelOrbs[0], p0, { lateral: 2.3, forward: 2.8 });
    b.addQuestionGate(0); // Facing North

    b.addTurn(-HALF_PI, 9.0); // Right -> East (+X)
    const p1 = b.addRamp(11, 1.5, 7.6);
    b.addBoostAt(p1.x, (p1.yStart! + p1.yEnd!) * 0.5, p1.z, p1.yaw!);
    const e1 = b.addStraight(11, 7.2, { gapBefore: 2.2 });
    b.addEnemyAt("patrol_bot", e1.x, e1.y, e1.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.2, speed: 1.65 });
    b.addQuestionGate(1);

    b.addCrumblingStones(3, 3.9, 2.3, 1.2, 0.2, 0.72);
    b.addQuestionGate(2);

    b.addTurn(HALF_PI, 9.0); // Left -> North (-Z)
    const land3 = b.addJumpPadVault(7.5, 8.0, 7.6, 2.2, 9, 8.2, 18.2);
    b.addVocabOrbAt(levelOrbs[1], land3, { lateral: 0, forward: 1.5 });
    b.addQuestionGate(3);

    b.addTurn(HALF_PI, 9.0); // Left -> West (-X)
    const s4 = b.addStraight(13, 7.6);
    b.addBumperPairAt(s4.x, s4.y, s4.z, b.yaw, 2.1, 1.8, 12);
    b.addEnemyAt("charger_beetle", s4.x, s4.y, s4.z, b.yaw, { patrolAxis: "forward", patrolSpan: 3.8, speed: 1.4 });
    b.addTntCrateAt(s4, { lateral: 2.2, forward: -3.5 });
    b.addQuestionGate(4);

    b.addMovingBridge(9.0, 5.6, 2.4, 1.15, 0, 2.2, 0.15);
    const s5 = b.addStraight(11, 7.4);
    b.addEnemyAt("patrol_bot", s5.x, s5.y, s5.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.3, speed: 1.8, phase: 1.1 });
    b.addQuestionGate(5);

    const lanes6 = b.addSplitLanes(15, 3.7, 3.3);
    b.addPendulumAt(lanes6.leftX, b.y, lanes6.leftZ, b.yaw, 0.3);
    b.addEnemyAt("patrol_bot", lanes6.rightX, b.y, lanes6.rightZ, b.yaw, { patrolAxis: "lateral", patrolSpan: 1.1, speed: 2.0 });
    b.addQuestionGate(6);

    b.addTurn(-HALF_PI, 9.0); // Right -> North (-Z)
    b.addCrumblingBridge(3, 4.1, 5.2, 1.35, 0.68);
    b.addQuestionGate(7);

    b.addTurn(-HALF_PI, 9.0); // Right -> East (+X)
    const s8 = b.addStraight(14, 7.8);
    b.addSpinnerAt(s8.x, s8.y, s8.z, 3.6, -1.65, 0.6);
    b.addEnemyAt("charger_beetle", s8.x, s8.y, s8.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.0, speed: 1.55, phase: 0.7 });
    b.addTntCrateAt(s8, { lateral: -2.1, forward: 3.6 });
    b.addQuestionGate(8);

    b.addTurn(HALF_PI, 9.0); // Left -> North (-Z)
    b.addSteppingStones(3, 4.0, 2.5, 1.4, 0.25);
    const s9 = b.addStraight(11, 8.2);
    b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.6, speed: 1.9 });
    b.addVocabOrbAt(levelOrbs[2], s9, { lateral: -2.3, forward: 2.2 });
    b.addQuestionGate(9);

    const finR = b.addRamp(11, 1.6, 7.8, 1.8);
    b.addBoostAt(finR.x, (finR.yStart! + finR.yEnd!) * 0.5, finR.z, finR.yaw!);
    return b.build(theme);
  }

  if (b.lvl === 2) {
    // Level 2 (Verb-Bäckerei): West-first bakery climb, pendulum gauntlet, TNT crates, beetle chargers & double jump stones
    const p0 = b.addStraight(12, 7.8);
    b.addBumperPairAt(p0.x, p0.y, p0.z, b.yaw, 2.1, 1.8, 12.2);
    b.addVocabOrbAt(levelOrbs[0], p0, { lateral: 0, forward: -3.2 });
    b.addQuestionGate(0);

    b.addTurn(HALF_PI, 8.8); // Left -> West (-X)
    const r1 = b.addRamp(12, 1.8, 7.4);
    b.addPendulumAt(r1.x, (r1.yStart! + r1.yEnd!) * 0.5, r1.z, r1.yaw!, 0.4);
    const e1 = b.addStraight(11, 7.0);
    b.addEnemyAt("patrol_bot", e1.x, e1.y, e1.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.2, speed: 1.8 });
    b.addTntCrateAt(e1, { lateral: 2.0, forward: -2.6 });
    b.addQuestionGate(1);

    b.addCrumblingStones(3, 3.7, 2.6, 1.4, 0.25, 0.65);
    b.addQuestionGate(2);

    b.addTurn(-HALF_PI, 8.8); // Right -> North (-Z)
    const land3 = b.addJumpPadVault(7.2, 7.8, 8.2, 2.5, 9.5, 8.0, 18.6);
    b.addVocabOrbAt(levelOrbs[1], land3, { lateral: -2.0, forward: 1.5 });
    b.addQuestionGate(3);

    b.addTurn(-HALF_PI, 8.8); // Right -> East (+X)
    const s4 = b.addStraight(14, 7.5);
    b.addSpinnerAt(s4.x, s4.y, s4.z, 3.7, 1.75, 0.3);
    b.addEnemyAt("charger_beetle", s4.x, s4.y, s4.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.2, speed: 1.6 });
    b.addTntCrateAt(s4, { lateral: -2.1, forward: 3.4 });
    b.addQuestionGate(4);

    b.addMovingBridge(9.0, 5.4, 2.6, 1.25, Math.PI * 0.5, 2.3, 0.15);
    b.addQuestionGate(5);

    const lanes6 = b.addSplitLanes(16, 3.6, 3.3);
    b.addBoostAt(lanes6.leftX, b.y, lanes6.leftZ, b.yaw);
    b.addEnemyAt("patrol_bot", lanes6.leftX, b.y, lanes6.leftZ, b.yaw, { patrolAxis: "lateral", patrolSpan: 1.1, speed: 2.0 });
    b.addPendulumAt(lanes6.rightX, b.y, lanes6.rightZ, b.yaw, 1.1);
    b.addQuestionGate(6);

    b.addTurn(HALF_PI, 8.8); // Left -> North (-Z)
    b.addCrumblingBridge(3, 4.0, 4.8, 1.5, 0.62);
    b.addQuestionGate(7);

    b.addTurn(HALF_PI, 8.8); // Left -> West (-X)
    const s8 = b.addStraight(15, 7.6);
    b.addSpinnerAt(s8.x, s8.y, s8.z, 3.7, -1.85, 0.8);
    b.addEnemyAt("charger_beetle", s8.x, s8.y, s8.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.4, speed: 1.7 });
    b.addTntCrateAt(s8, { lateral: 2.1, forward: -3.5 });
    b.addQuestionGate(8);

    b.addTurn(-HALF_PI, 8.8); // Right -> North (-Z)
    b.addSteppingStones(3, 3.8, 2.7, 1.6, 0.3);
    const s9 = b.addStraight(11, 8.0);
    b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.5, speed: 2.0 });
    b.addVocabOrbAt(levelOrbs[2], s9, { lateral: 2.1, forward: 2.0 });
    b.addQuestionGate(9);

    b.addJumpPadVault(7.5, 7.8, 7.5, 2.2, 7.5, 8.4, 18.2);
    return b.build(theme);
  }

  if (b.lvl === 3) {
    // Level 3 (Fälle-Bibliothek): Sharp Switchbacks, Narrow Split Bridges, Elevated Crumble Vaults & TNT crates
    const p0 = b.addStraight(12, 7.6);
    b.addPendulumAt(p0.x, p0.y, p0.z, b.yaw, 0.2);
    b.addEnemyAt("patrol_bot", p0.x, p0.y, p0.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.1, speed: 1.85 });
    b.addVocabOrbAt(levelOrbs[0], p0, { lateral: -2.0, forward: -3.0 });
    b.addQuestionGate(0);

    b.addTurn(-HALF_PI, 8.6); // Right -> East
    b.addMovingBridge(9.0, 5.2, 2.7, 1.3, 0, 2.4, 0.2);
    const p1 = b.addStraight(10, 7.4);
    b.addSpinnerAt(p1.x, p1.y, p1.z, 3.6, 1.8, 0);
    b.addTntCrateAt(p1, { lateral: 2.1, forward: -2.5 });
    b.addQuestionGate(1);

    b.addCrumblingStones(4, 3.6, 2.6, 1.5, 0.25, 0.6);
    b.addQuestionGate(2);

    b.addTurn(HALF_PI, 8.6); // Left -> North
    const lanes3 = b.addSplitLanes(16, 3.5, 3.3);
    b.addBoostAt(lanes3.leftX, b.y, lanes3.leftZ, b.yaw);
    b.addEnemyAt("charger_beetle", lanes3.leftX, b.y, lanes3.leftZ, b.yaw, { patrolAxis: "forward", patrolSpan: 4.5, speed: 1.75 });
    b.addBumperPairAt(lanes3.rightX, b.y, lanes3.rightZ, b.yaw, 0.8, 2.5, 12.5);
    b.addQuestionGate(3);

    b.addTurn(HALF_PI, 8.6); // Left -> West
    const r4 = b.addRamp(11, 2.0, 7.2);
    b.addEnemyAt("patrol_bot", r4.x, (r4.yStart! + r4.yEnd!) * 0.5, r4.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.1, speed: 1.9 });
    b.addQuestionGate(4);

    const land5 = b.addJumpPadVault(7.2, 7.6, 8.6, 2.6, 9.0, 7.8, 18.8);
    b.addVocabOrbAt(levelOrbs[1], land5, { lateral: 1.9, forward: 1.2 });
    b.addTntCrateAt(land5, { lateral: -1.9, forward: -1.2 });
    b.addQuestionGate(5);

    b.addCrumblingBridge(4, 3.8, 4.5, 1.6, 0.58);
    b.addQuestionGate(6);

    b.addTurn(-HALF_PI, 8.6); // Right -> North
    const s7 = b.addStraight(14, 7.6);
    b.addSpinnerAt(s7.x, s7.y, s7.z, 3.6, -1.9, 0.5);
    b.addEnemyAt("charger_beetle", s7.x, s7.y, s7.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.2, speed: 1.8 });
    b.addTntCrateAt(s7, { lateral: -2.0, forward: 3.4 });
    b.addQuestionGate(7);

    b.addTurn(-HALF_PI, 8.6); // Right -> East
    b.addSteppingStones(3, 3.7, 2.8, 1.7, 0.3);
    const s8 = b.addStraight(11, 7.4);
    b.addPendulumAt(s8.x, s8.y, s8.z, b.yaw, 1.0);
    b.addQuestionGate(8);

    b.addTurn(HALF_PI, 8.6); // Left -> North
    const s9 = b.addStraight(13, 8.0, { gapBefore: 2.2 });
    b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.5, speed: 2.1 });
    b.addEnemyAt("charger_beetle", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "forward", patrolSpan: 3.5, speed: 1.7, phase: 1.4 });
    b.addVocabOrbAt(levelOrbs[2], s9, { lateral: 2.1, forward: 2.8 });
    b.addQuestionGate(9);

    const finR = b.addRamp(11, 1.8, 7.6, 2.0);
    b.addBoostAt(finR.x, (finR.yStart! + finR.yEnd!) * 0.5, finR.z, finR.yaw!);
    return b.build(theme);
  }

  if (b.lvl === 4) {
    // Level 4 (Dativ-Garten): 45° Diagonal Botanical Helix + Dual Chargers + TNT crates + Crumbling Sky Tiles
    const r0 = b.addRamp(11, 1.6, 7.6);
    b.addBoostAt(r0.x, (r0.yStart! + r0.yEnd!) * 0.5, r0.z, r0.yaw!);
    b.addTurn(Math.PI / 4, 8.8); // 45° NW
    const p0 = b.addStraight(11, 7.4);
    b.addSpinnerAt(p0.x, p0.y, p0.z, 3.5, -1.85, 0.3);
    b.addVocabOrbAt(levelOrbs[0], p0, { lateral: 2.0, forward: 2.8 });
    b.addQuestionGate(0);

    b.addTurn(Math.PI / 4, 8.8); // Complete 90° West
    const e1 = b.addStraight(13, 7.2);
    b.addEnemyAt("charger_beetle", e1.x, e1.y, e1.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.0, speed: 1.8 });
    b.addTntCrateAt(e1, { lateral: -2.0, forward: -3.0 });
    b.addQuestionGate(1);

    const land2 = b.addJumpPadVault(7.2, 7.4, 8.8, 2.7, 9.0, 7.8, 19.0);
    b.addVocabOrbAt(levelOrbs[1], land2, { lateral: -1.8, forward: 1.4 });
    b.addQuestionGate(2);

    b.addTurn(-HALF_PI, 8.6); // Right -> North
    b.addMovingBridge(9.0, 5.0, 2.8, 1.38, 0.5, 2.4, 0.2);
    b.addQuestionGate(3);

    b.addCrumblingStones(4, 3.5, 2.8, 1.65, 0.3, 0.56);
    b.addQuestionGate(4);

    b.addTurn(-HALF_PI, 8.6); // Right -> East
    const s5 = b.addStraight(13, 7.4);
    b.addBumperPairAt(s5.x, s5.y, s5.z, b.yaw, 2.2, 1.8, 13);
    b.addEnemyAt("patrol_bot", s5.x, s5.y, s5.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.3, speed: 2.1 });
    b.addTntCrateAt(s5, { lateral: 2.0, forward: -3.2 });
    b.addQuestionGate(5);

    const lanes6 = b.addSplitLanes(16, 3.4, 3.4);
    b.addPendulumAt(lanes6.leftX, b.y, lanes6.leftZ, b.yaw, 0.1);
    b.addEnemyAt("charger_beetle", lanes6.rightX, b.y, lanes6.rightZ, b.yaw, { patrolAxis: "forward", patrolSpan: 4.2, speed: 1.9 });
    b.addQuestionGate(6);

    b.addTurn(HALF_PI, 8.6); // Left -> North
    b.addCrumblingBridge(4, 3.7, 4.3, 1.75, 0.54);
    b.addQuestionGate(7);

    b.addTurn(HALF_PI, 8.6); // Left -> West
    const s8 = b.addStraight(13, 7.4);
    b.addSpinnerAt(s8.x, s8.y, s8.z, 3.6, 2.0, 0);
    b.addPendulumAt(s8.x, s8.y, s8.z, b.yaw, 1.2);
    b.addTntCrateAt(s8, { lateral: -2.0, forward: 3.4 });
    b.addSteppingStones(3, 3.6, 2.8, 1.7, 0.35);
    b.addQuestionGate(8);

    b.addTurn(-HALF_PI, 8.6); // Right -> North
    const s9 = b.addStraight(12, 7.8);
    b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.5, speed: 2.2 });
    b.addEnemyAt("charger_beetle", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "forward", patrolSpan: 3.5, speed: 1.85 });
    b.addVocabOrbAt(levelOrbs[2], s9, { lateral: 2.1, forward: 2.6 });
    b.addQuestionGate(9);

    b.addJumpPadVault(7.2, 7.6, 8.2, 2.4, 7.5, 8.4, 18.8);
    return b.build(theme);
  }

  if (b.lvl === 5) {
    // Level 5 (Perfekt-Hügel): Alpine Mountain Switchbacks, Double Jump Abyss Gaps, Rapid Beetles & TNT crates
    const r0 = b.addRamp(12, 2.2, 7.6);
    b.addSpinnerAt(r0.x, (r0.yStart! + r0.yEnd!) * 0.5, r0.z, 3.5, 1.9, 0);
    b.addVocabOrbAt(levelOrbs[0], r0, { lateral: -2.0, forward: -2.5 });
    b.addQuestionGate(0);

    b.addTurn(-HALF_PI, 8.4); // Right -> East
    b.addMovingBridge(8.8, 4.9, 2.9, 1.45, 0, 2.5, 0.2);
    const e1 = b.addStraight(11, 7.0);
    b.addEnemyAt("charger_beetle", e1.x, e1.y, e1.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.0, speed: 1.95 });
    b.addTntCrateAt(e1, { lateral: 2.0, forward: -2.8 });
    b.addQuestionGate(1);

    b.addCrumblingBridge(4, 3.7, 4.2, 1.85, 0.52);
    b.addQuestionGate(2);

    b.addTurn(HALF_PI, 8.4); // Left -> North
    const land3 = b.addJumpPadVault(7.2, 7.4, 9.0, 2.8, 9.0, 7.6, 19.2);
    b.addVocabOrbAt(levelOrbs[1], land3, { lateral: 1.8, forward: 1.2 });
    b.addQuestionGate(3);

    b.addTurn(HALF_PI, 8.4); // Left -> West
    const lanes4 = b.addSplitLanes(17, 3.3, 3.4);
    b.addPendulumAt(lanes4.leftX, b.y, lanes4.leftZ, b.yaw, 0);
    b.addPendulumAt(lanes4.rightX, b.y, lanes4.rightZ, b.yaw, Math.PI);
    b.addEnemyAt("patrol_bot", lanes4.leftX, b.y, lanes4.leftZ, b.yaw, { patrolAxis: "lateral", patrolSpan: 1.0, speed: 2.2 });
    b.addQuestionGate(4);

    b.addCrumblingStones(4, 3.4, 2.9, 1.8, 0.35, 0.52);
    b.addQuestionGate(5);

    b.addTurn(-HALF_PI, 8.4); // Right -> North
    const s6 = b.addStraight(14, 7.4);
    b.addSpinnerAt(s6.x, s6.y, s6.z, 3.6, -2.1, 0.5);
    b.addBumperPairAt(s6.x, s6.y, s6.z, b.yaw, 2.4, 2.0, 13.5);
    b.addTntCrateAt(s6, { lateral: -2.0, forward: 3.4 });
    b.addQuestionGate(6);

    b.addTurn(-HALF_PI, 8.4); // Right -> East
    const r7 = b.addRamp(12, 2.2, 7.2);
    b.addBoostAt(r7.x, (r7.yStart! + r7.yEnd!) * 0.5, r7.z, r7.yaw!);
    b.addEnemyAt("patrol_bot", r7.x, (r7.yStart! + r7.yEnd!) * 0.5, r7.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.1, speed: 2.15 });
    b.addQuestionGate(7);

    b.addSteppingStones(4, 3.5, 2.9, 1.8, 0.3);
    b.addQuestionGate(8);

    b.addTurn(HALF_PI, 8.4); // Left -> North
    const s9 = b.addStraight(14, 7.6);
    b.addEnemyAt("charger_beetle", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.5, speed: 2.0 });
    b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.4, speed: 2.25, phase: 1.0 });
    b.addTntCrateAt(s9, { lateral: 2.1, forward: -3.5 });
    b.addVocabOrbAt(levelOrbs[2], s9, { lateral: -2.1, forward: 2.8 });
    b.addQuestionGate(9);

    b.addJumpPadVault(7.2, 7.4, 8.6, 2.6, 7.5, 8.2, 19.2);
    return b.build(theme);
  }

  // Level 6 (Satzbau-Rampe): Grand Finale Sky Fortress — every mechanic at peak speed!
  const s0 = b.addStraight(12, 7.4);
  b.addSpinnerAt(s0.x, s0.y, s0.z, 3.6, 2.05, 0.2);
  b.addEnemyAt("patrol_bot", s0.x, s0.y, s0.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.2, speed: 2.1 });
  b.addTntCrateAt(s0, { lateral: -2.0, forward: -3.0 });
  b.addVocabOrbAt(levelOrbs[0], s0, { lateral: 2.0, forward: 2.6 });
  b.addQuestionGate(0);

  b.addTurn(HALF_PI, 8.4); // Left -> West
  b.addRamp(12, 2.2, 7.2);
  b.addCrumblingBridge(4, 3.6, 4.1, 1.9, 0.48);
  b.addQuestionGate(1);

  const land2 = b.addJumpPadVault(7.0, 7.2, 9.2, 2.9, 9.0, 7.6, 19.6);
  b.addVocabOrbAt(levelOrbs[1], land2, { lateral: -1.8, forward: 1.5 });
  b.addQuestionGate(2);

  b.addTurn(-HALF_PI, 8.4); // Right -> North
  b.addMovingBridge(8.8, 4.8, 3.0, 1.55, 0.4, 2.5, 0.2);
  b.addQuestionGate(3);

  b.addTurn(-HALF_PI, 8.4); // Right -> East
  const lanes4 = b.addSplitLanes(17, 3.2, 3.4);
  b.addPendulumAt(lanes4.leftX, b.y, lanes4.leftZ, b.yaw, 0.3);
  b.addSpinnerAt(lanes4.rightX, b.y, lanes4.rightZ, 2.6, -2.25, 0.8);
  b.addBoostAt(lanes4.rightX, b.y, lanes4.rightZ, b.yaw);
  b.addEnemyAt("charger_beetle", lanes4.rightX, b.y, lanes4.rightZ, b.yaw, { patrolAxis: "forward", patrolSpan: 4.5, speed: 2.05 });
  b.addQuestionGate(4);

  b.addCrumblingStones(5, 3.3, 3.0, 1.85, 0.35, 0.48);
  b.addQuestionGate(5);

  b.addTurn(HALF_PI, 8.4); // Left -> North
  const s6 = b.addStraight(14, 7.4);
  b.addSpinnerAt(s6.x, s6.y, s6.z, 3.6, 2.15, 0);
  b.addBumperPairAt(s6.x, s6.y, s6.z, b.yaw, 2.4, 2.0, 14);
  b.addTntCrateAt(s6, { lateral: 2.0, forward: -3.2 });
  b.addQuestionGate(6);

  b.addTurn(HALF_PI, 8.4); // Left -> West
  b.addSteppingStones(4, 3.4, 3.0, 1.85, 0.32);
  const s7 = b.addStraight(11, 7.4);
  b.addEnemyAt("charger_beetle", s7.x, s7.y, s7.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.2, speed: 2.1 });
  b.addTntCrateAt(s7, { lateral: -2.0, forward: 2.8 });
  b.addQuestionGate(7);

  b.addTurn(-HALF_PI, 8.4); // Right -> North
  b.addCrumblingBridge(4, 3.6, 4.1, 1.95, 0.46);
  b.addQuestionGate(8);

  const s9 = b.addStraight(14, 7.6);
  b.addPendulumAt(s9.x, s9.y, s9.z, b.yaw, 0.8);
  b.addEnemyAt("patrol_bot", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 2.4, speed: 2.3 });
  b.addEnemyAt("charger_beetle", s9.x, s9.y, s9.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.0, speed: 2.05, phase: 1.3 });
  b.addVocabOrbAt(levelOrbs[2], s9, { lateral: 2.0, forward: -3.2 });
  b.addQuestionGate(9);

  const rFin = b.addRamp(11, 2.0, 7.4, 1.8);
  b.addBoostAt(rFin.x, (rFin.yStart! + rFin.yEnd!) * 0.5, rFin.z, rFin.yaw!);
  b.addJumpPadVault(7.2, 7.6, 8.6, 2.6, 7.5, 8.4, 19.4);
  return b.build(theme);
}

export interface PlatformTransform {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export function getPlatformTransformAt(p: CoursePlatform, timeSec: number): PlatformTransform {
  if (p.kind !== "moving" || !p.moveAxis || !p.moveAmp || !p.moveSpeed) {
    return { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 };
  }
  const w = p.moveSpeed;
  const theta = timeSec * w + (p.movePhase || 0);
  const offset = Math.sin(theta) * p.moveAmp;
  const vel = Math.cos(theta) * p.moveAmp * w;

  if (p.moveAxis === "lateral") {
    const yaw = p.yaw || 0;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    return {
      x: p.x + rx * offset,
      y: p.y,
      z: p.z + rz * offset,
      vx: rx * vel,
      vy: 0,
      vz: rz * vel,
    };
  }

  return {
    x: p.moveAxis === "x" ? p.x + offset : p.x,
    y: p.moveAxis === "y" ? p.y + offset : p.y,
    z: p.moveAxis === "z" ? p.z + offset : p.z,
    vx: p.moveAxis === "x" ? vel : 0,
    vy: p.moveAxis === "y" ? vel : 0,
    vz: p.moveAxis === "z" ? vel : 0,
  };
}

export interface SurfaceSample {
  platform: CoursePlatform;
  surfaceY: number;
  carryVx: number;
  carryVz: number;
}

/**
 * Finds the highest walkable platform surface beneath (px, py, pz) within player radius,
 * supporting arbitrarily yaw-rotated static platforms, moving bridges, crumbling tiles, checkpoints, and sloped ramps.
 */
export function sampleCourseSurfaceAt(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  timeSec: number,
  collapsedPlatformIds?: ReadonlySet<string>,
): SurfaceSample | null {
  let best: SurfaceSample | null = null;
  const pad = playerRadius * 0.72;

  for (const p of course.platforms) {
    if (collapsedPlatformIds?.has(p.id)) {
      continue;
    }

    const tr = getPlatformTransformAt(p, timeSec);
    const yaw = p.yaw || 0;
    const { lx, lz } = worldToLocalXZ(px, pz, tr.x, tr.z, yaw);
    const halfW = p.width * 0.5 + pad;
    const halfL = p.length * 0.5 + pad;

    if (Math.abs(lx) > halfW || Math.abs(lz) > halfL) {
      continue;
    }

    let surfY = tr.y;
    if (p.kind === "ramp" && typeof p.yStart === "number" && typeof p.yEnd === "number") {
      const halfSpan = Math.max(0.001, p.length * 0.5);
      const t = Math.max(0, Math.min(1, (halfSpan - lz) / (halfSpan * 2)));
      surfY = p.yStart + (p.yEnd - p.yStart) * t;
    }

    if (surfY <= py + 1.05 && surfY >= py - p.thickness - 1.35) {
      if (!best || surfY > best.surfaceY) {
        best = {
          platform: p,
          surfaceY: surfY,
          carryVx: tr.vx,
          carryVz: tr.vz,
        };
      }
    }
  }
  return best;
}

export interface TrackProgressSample {
  progressPct: number;
  nearestYaw: number;
  distFromCenter: number;
}

function samplePointOnWaypoints(
  waypoints: CourseWaypoint[],
  totalLength: number,
  px: number,
  pz: number,
): TrackProgressSample {
  if (!waypoints.length) {
    return { progressPct: 0, nearestYaw: 0, distFromCenter: 0 };
  }
  if (waypoints.length === 1) {
    return {
      progressPct: 0,
      nearestYaw: waypoints[0].yaw,
      distFromCenter: Math.hypot(px - waypoints[0].x, pz - waypoints[0].z),
    };
  }

  let bestDistSq = Infinity;
  let bestCumDist = 0;
  let bestYaw = waypoints[0].yaw;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / lenSq)) : 0;
    const projX = a.x + dx * t;
    const projZ = a.z + dz * t;
    const dSq = (px - projX) * (px - projX) + (pz - projZ) * (pz - projZ);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestCumDist = a.cumDist + (b.cumDist - a.cumDist) * t;
      bestYaw = b.yaw;
    }
  }

  return {
    progressPct: Math.max(0, Math.min(1, bestCumDist / Math.max(1, totalLength))),
    nearestYaw: bestYaw,
    distFromCenter: Math.sqrt(bestDistSq),
  };
}

export function sampleCourseTrackProgress(
  course: RunnerCourse,
  px: number,
  pz: number,
): TrackProgressSample {
  return samplePointOnWaypoints(course.waypoints, course.totalLength, px, pz);
}

export interface EnemyStateSample {
  x: number;
  y: number;
  z: number;
  yaw: number;
  charging: boolean;
}

export function getEnemyStateAt(enemy: CourseEnemy, timeSec: number): EnemyStateSample {
  const { fx, fz, rx, rz } = forwardVec(enemy.yaw);
  const w = enemy.speed;
  const theta = timeSec * w + enemy.phase;

  // Charger beetles lunge more sharply when moving forward
  const rawOffset =
    enemy.kind === "charger_beetle"
      ? (Math.sin(theta) + 0.25 * Math.sin(theta * 2)) * 0.9 * enemy.patrolSpan
      : Math.sin(theta) * enemy.patrolSpan;
  const velSign = Math.cos(theta) >= 0 ? 1 : -1;
  const charging = enemy.kind === "charger_beetle" && Math.abs(Math.cos(theta)) > 0.65;

  const axX = enemy.patrolAxis === "forward" ? fx : rx;
  const axZ = enemy.patrolAxis === "forward" ? fz : rz;

  const facingYaw = Math.atan2(-axX * velSign, -axZ * velSign);
  return {
    x: enemy.x + axX * rawOffset,
    y: enemy.y,
    z: enemy.z + axZ * rawOffset,
    yaw: facingYaw,
    charging,
  };
}

export interface EnemyCollisionResult {
  enemyId: string;
  kind: "patrol_bot" | "charger_beetle";
  interaction: "stomp" | "hit";
  bounceVy: number;
  knockVx: number;
  knockVy: number;
  knockVz: number;
}

export function evaluateEnemyCollisions(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerVy: number,
  playerRadius: number,
  playerHeight: number,
  timeSec: number,
  defeatedEnemyIds?: ReadonlySet<string>,
): EnemyCollisionResult | null {
  for (const enemy of course.enemies) {
    if (defeatedEnemyIds?.has(enemy.id)) continue;
    const pos = getEnemyStateAt(enemy, timeSec);
    const dx = px - pos.x;
    const dz = pz - pos.z;
    const distXZ = Math.hypot(dx, dz);
    const hitRad = enemy.radius + playerRadius;

    // Crash Bandicoot style bounce stomp when landing on enemy's head
    if (
      distXZ <= hitRad + 0.24 &&
      playerVy <= 1.2 &&
      py >= pos.y + enemy.height * 0.42 &&
      py <= pos.y + enemy.height + 0.85
    ) {
      return {
        enemyId: enemy.id,
        kind: enemy.kind,
        interaction: "stomp",
        bounceVy: 13.8,
        knockVx: 0,
        knockVy: 13.8,
        knockVz: 0,
      };
    }

    // Side/body collision pushes the player off track
    if (
      distXZ <= hitRad &&
      py <= pos.y + enemy.height * 0.9 &&
      py + playerHeight >= pos.y
    ) {
      const nx = distXZ > 0.001 ? dx / distXZ : -Math.sin(pos.yaw);
      const nz = distXZ > 0.001 ? dz / distXZ : -Math.cos(pos.yaw);
      return {
        enemyId: enemy.id,
        kind: enemy.kind,
        interaction: "hit",
        bounceVy: 0,
        knockVx: nx * enemy.knockForce,
        knockVy: 6.8,
        knockVz: nz * enemy.knockForce,
      };
    }
  }
  return null;
}

export interface ObstacleHitResult {
  kind: "spinner" | "pendulum" | "bumper" | "boost" | "jumppad";
  obstacleId: string;
  knockVx: number;
  knockVy: number;
  knockVz: number;
  isHazard: boolean;
}

export function getSpinnerAngle(obs: CourseObstacle, timeSec: number): number {
  return timeSec * (obs.speed || 1.5) + (obs.phase || 0);
}

export function getPendulumHammerPos(
  obs: CourseObstacle,
  timeSec: number,
): { x: number; y: number; z: number; swingAngle: number } {
  const amp = obs.swingAmp || 0.9;
  const w = obs.speed || 1.6;
  const theta = Math.sin(timeSec * w + (obs.phase || 0)) * amp;
  const pivotY = obs.y + (obs.pivotHeight || 5.0);
  const armLen = obs.armLength || 4.0;
  const yaw = obs.yaw || 0;
  const lateralOffset = Math.sin(theta) * armLen;
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  return {
    x: obs.x + rx * lateralOffset,
    y: pivotY - Math.cos(theta) * armLen,
    z: obs.z + rz * lateralOffset,
    swingAngle: theta,
  };
}

/**
 * Evaluates live collisions between the runner cylinder and spinners, pendulums, bumpers, boost pads, and jump pads.
 */
export function evaluateObstacleCollisions(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  playerHeight: number,
  timeSec: number,
): ObstacleHitResult | null {
  for (const obs of course.obstacles) {
    if (obs.kind === "boost" || obs.kind === "jumppad") {
      const yaw = obs.yaw || 0;
      const { lx, lz } = worldToLocalXZ(px, pz, obs.x, obs.z, yaw);
      const hw = (obs.width || 3.2) * 0.5 + playerRadius * 0.45;
      const hl = (obs.length || 3.2) * 0.5 + playerRadius * 0.45;
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hl && Math.abs(py - obs.y) <= 1.05) {
        const { fx, fz } = forwardVec(yaw);
        if (obs.kind === "jumppad") {
          const fBoost = obs.forwardBoost ?? 12.2;
          return {
            kind: "jumppad",
            obstacleId: obs.id,
            knockVx: fx * fBoost,
            knockVy: obs.jumpVy ?? 18.2,
            knockVz: fz * fBoost,
            isHazard: false,
          };
        }
        return {
          kind: "boost",
          obstacleId: obs.id,
          knockVx: fx,
          knockVy: 0,
          knockVz: fz,
          isHazard: false,
        };
      }
      continue;
    }

    if (obs.kind === "bumper") {
      const r = (obs.radius || 1.0) + playerRadius;
      const dx = px - obs.x;
      const dz = pz - obs.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= r && py <= obs.y + 1.4 && py + playerHeight >= obs.y) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : 1;
        const force = obs.bounceForce || 12;
        return {
          kind: "bumper",
          obstacleId: obs.id,
          knockVx: nx * force,
          knockVy: 6.2,
          knockVz: nz * force,
          isHazard: true,
        };
      }
      continue;
    }

    if (obs.kind === "spinner") {
      const barBottom = obs.y + 0.12;
      const barTop = obs.y + (obs.barHeight || 0.65) + 0.35;
      if (py > barTop || py + playerHeight < barBottom) continue;

      const angle = getSpinnerAngle(obs, timeSec);
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const relX = px - obs.x;
      const relZ = pz - obs.z;
      const proj = relX * dirX + relZ * dirZ;
      const armR = obs.armRadius || 4.0;
      const clampedProj = Math.max(-armR, Math.min(armR, proj));
      const closestX = dirX * clampedProj;
      const closestZ = dirZ * clampedProj;
      const perpX = relX - closestX;
      const perpZ = relZ - closestZ;
      const perpDist = Math.hypot(perpX, perpZ);
      const hitDist = (obs.armThickness || 0.65) * 0.5 + playerRadius;
      if (perpDist <= hitDist) {
        const sign = (obs.speed || 1) >= 0 ? 1 : -1;
        const tangX = -dirZ * clampedProj * sign;
        const tangZ = dirX * clampedProj * sign;
        const pushX = perpX * 1.4 + tangX * 0.9;
        const pushZ = perpZ * 1.4 + tangZ * 0.9;
        const pLen = Math.hypot(pushX, pushZ) || 1;
        return {
          kind: "spinner",
          obstacleId: obs.id,
          knockVx: (pushX / pLen) * 11.5,
          knockVy: 5.4,
          knockVz: (pushZ / pLen) * 11.5,
          isHazard: true,
        };
      }
      continue;
    }

    if (obs.kind === "pendulum") {
      const hp = getPendulumHammerPos(obs, timeSec);
      const hr = (obs.hammerRadius || 0.9) + playerRadius;
      const dx = px - hp.x;
      const dz = pz - hp.z;
      const distXZ = Math.hypot(dx, dz);
      const hammerBottom = hp.y - (obs.hammerRadius || 0.9);
      const hammerTop = hp.y + (obs.hammerRadius || 0.9);
      if (distXZ <= hr && py <= hammerTop && py + playerHeight >= hammerBottom) {
        const nx = distXZ > 0.001 ? dx / distXZ : 1;
        const nz = distXZ > 0.001 ? dz / distXZ : 0;
        return {
          kind: "pendulum",
          obstacleId: obs.id,
          knockVx: nx * 12.0,
          knockVy: 5.6,
          knockVz: nz * 12.0,
          isHazard: true,
        };
      }
    }
  }
  return null;
}

export interface GateProgressCheck {
  blockingGate: CourseQuestionGate | null;
  triggeredGate: CourseQuestionGate | null;
  canCrossFinish: boolean;
  reachedFinish: boolean;
  answeredCount: number;
  totalGates: number;
}

/**
 * Checks rotated Question Gates (any heading angle) and ensures the Finish Crown Arch
 * unlocks only once ALL questions in the level are answered.
 */
export function evaluateCourseGates(
  course: RunnerCourse,
  pz: number,
  px: number,
  answeredTaskIds: ReadonlySet<string>,
  py = 0,
): GateProgressCheck {
  const totalGates = course.gates.length;
  let answeredCount = 0;
  let blockingGate: CourseQuestionGate | null = null;
  let triggeredGate: CourseQuestionGate | null = null;

  for (const gate of course.gates) {
    const isAnswered = answeredTaskIds.has(gate.taskId);
    if (isAnswered) {
      answeredCount++;
      continue;
    }
    if (!blockingGate) {
      blockingGate = gate;
    }
    const { lx, lz } = worldToLocalXZ(px, pz, gate.x, gate.z, gate.yaw);
    if (
      !triggeredGate &&
      lz <= 2.3 &&
      lz >= -2.6 &&
      Math.abs(lx) <= gate.width * 0.56 &&
      Math.abs(py - gate.y) <= 4.2
    ) {
      triggeredGate = gate;
    }
  }

  const canCrossFinish = answeredCount >= totalGates;
  const finLoc = worldToLocalXZ(px, pz, course.finish.x, course.finish.z, course.finish.yaw);
  const reachedFinish =
    canCrossFinish &&
    finLoc.lz <= 2.5 &&
    finLoc.lz >= -4.5 &&
    Math.abs(finLoc.lx) <= course.finish.width * 0.58 &&
    Math.abs(py - course.finish.y) <= 4.5;

  return {
    blockingGate,
    triggeredGate,
    canCrossFinish,
    reachedFinish,
    answeredCount,
    totalGates,
  };
}

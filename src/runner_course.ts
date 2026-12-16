// Deterministic 3D Winding Obstacle-Course Generator, Kinematics, Jump Pads & Gate Progression
// Pure TypeScript module with zero DOM/Three.js dependencies so it is 100% unit-testable.

import { GERMAN_GRAMMAR_STATIONS, type GrammarStationSpec } from "./german_curriculum";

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
  kind: "static" | "moving" | "ramp" | "checkpoint" | "finish";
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
  // Optional checkpoint / gate linkage
  gateIndex?: number; // 0..3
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

export interface CourseCollectible {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface CourseQuestionGate {
  index: number; // 0..3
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
  gates: CourseQuestionGate[];
  collectibles: CourseCollectible[];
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
  public readonly gates: CourseQuestionGate[] = [];
  public readonly collectibles: CourseCollectible[] = [];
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
    this.speedScale = 0.88 + (this.lvl - 1) * 0.13;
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

  public addStartPlaza(width = 12, length = 15): void {
    // Cursor starts at spawn (0, 0, 0); plaza spans slightly behind (+5m) and ahead (-10m)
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

  public addStraight(length: number, width: number, opts?: { gapBefore?: number; riseBefore?: number }): CoursePlatform {
    if (opts?.gapBefore) {
      this.advance(opts.gapBefore, opts.riseBefore || 0);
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

  public addTurn(deltaYaw: number, hubSize = 9.5, gapBefore = 0): void {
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
      thickness: 1.7,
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
    gap = 2.4,
    dy = 0.1,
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

  public addSteppingStones(count: number, size: number, gap: number, zigzagOffset: number, riseEach = 0.25): void {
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

  public addSplitLanes(length: number, laneWidth: number, laneOffset: number, withBridge = true): { leftX: number; leftZ: number; rightX: number; rightZ: number } {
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
        length: 5.5,
        thickness: 1.3,
        yaw: this.yaw,
      });
    }

    this.addStarRowOnSegment(lx, this.y, lz, this.yaw, -length * 0.35, length * 0.35, 3);
    this.addStarRowOnSegment(rightX, this.y, rightZ, this.yaw, -length * 0.35, length * 0.35, 3);

    this.advance(length + 2.2, 0);
    return { leftX: lx, leftZ: lz, rightX, rightZ };
  }

  public addJumpPadVault(
    launchLen = 8,
    launchWidth = 9,
    gapLen = 7.2,
    riseY = 2.4,
    landingLen = 10,
    landingWidth = 10,
    jumpVy = 18.2,
  ): void {
    const launchPlat = this.addStraight(launchLen, launchWidth);
    const { fx, fz } = forwardVec(this.yaw);
    // Place jump pad near the front edge of launch platform
    this.obstacles.push({
      id: this.uid("jpad"),
      kind: "jumppad",
      x: launchPlat.x + fx * (launchLen * 0.5 - 2.3),
      y: launchPlat.y,
      z: launchPlat.z + fz * (launchLen * 0.5 - 2.3),
      yaw: this.yaw,
      width: 3.6,
      length: 3.6,
      jumpVy,
      forwardBoost: 12.2,
    });
    // Sky arc stars across the jump gap
    for (let i = 0; i < 3; i++) {
      const t = (i + 1) / 4;
      const dist = gapLen * t;
      const arcY = this.y + riseY * t + Math.sin(t * Math.PI) * 3.1;
      this.collectibles.push({
        id: this.uid("arcstar"),
        x: this.x + fx * dist,
        y: arcY + 0.6,
        z: this.z + fz * dist,
      });
    }
    this.advance(gapLen, riseY);
    this.addStraight(landingLen, landingWidth);
  }

  public addSpinnerAt(x: number, y: number, z: number, armRadius = 4.0, speed = 1.45, phase = 0): void {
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

  public addPendulumAt(x: number, y: number, z: number, yaw = 0, phase = 0, speed = 1.65): void {
    this.obstacles.push({
      id: this.uid("pend"),
      kind: "pendulum",
      x,
      y,
      z,
      yaw,
      pivotHeight: 5.2,
      armLength: 4.15,
      swingAmp: 0.92,
      hammerRadius: 0.94,
      speed: speed * this.speedScale,
      phase,
    });
  }

  public addBumperPairAt(cx: number, y: number, cz: number, yaw: number, lateral = 2.4, zStagger = 1.6, bounce = 12): void {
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
      width: 3.2,
      length: 3.4,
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

  public addQuestionGate(gateIndex: number, width = 11.2, length = 8.4, gapBefore = 1.8): void {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const platId = `l${this.lvl}-cp${gateIndex + 1}`;
    this.platforms.push({
      id: platId,
      kind: "checkpoint",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.85,
      yaw: this.yaw,
      gateIndex,
    });
    this.gates.push({
      index: gateIndex,
      taskId: this.station.tasks[gateIndex]?.id || `l${this.lvl}-t${gateIndex + 1}`,
      x: cx,
      y: this.y,
      z: cz,
      yaw: this.yaw,
      width: Math.min(width - 1.5, 9.4),
      platformId: platId,
      progressPct: 0, // computed on build()
    });
    this.advance(length, 0);
  }

  public addFinishCrown(width = 13.5, length = 13): { x: number; y: number; z: number; yaw: number; width: number } {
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
      width: Math.min(width - 2.5, 10.5),
    };
  }

  public build(theme: CourseTheme): RunnerCourse {
    const finish = this.addFinishCrown();
    const totalLength = Math.max(1, this.cumDist);
    // Compute exact normalized progress markers for the 4 gates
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
      gates: this.gates,
      collectibles: this.collectibles,
      voidY: -9.5,
    };
  }
}

export function buildRunnerCourse(level: number): RunnerCourse {
  const b = new CourseBuilder(level);
  const theme = COURSE_THEMES[b.lvl] || COURSE_THEMES[1];
  const HALF_PI = Math.PI / 2;

  b.addStartPlaza(12, 15);

  if (b.lvl === 1) {
    // Level 1 (Artikel-Tor): Friendly S-Curve with Right Turn, Ramp, Left Turn, Jump Pad & Spinners!
    const p1 = b.addStraight(14, 9.5);
    b.addSpinnerAt(p1.x, p1.y, p1.z, 3.9, 1.35, 0.3);
    b.addStarRowOnSegment(p1.x, p1.y, p1.z, b.yaw, -5, 4, 3, 2.5);

    b.addTurn(-HALF_PI, 10); // Right turn -> facing East (+X)
    const r1 = b.addRamp(12, 1.6, 8.8);
    b.addBoostAt(r1.x, (r1.yStart! + r1.yEnd!) * 0.5, r1.z, r1.yaw!);
    b.addQuestionGate(0);

    b.addMovingBridge(9.5, 6.4, 2.5, 1.05, 0, 2.2, 0.1);
    b.addTurn(HALF_PI, 10); // Left turn -> facing North (-Z)
    b.addJumpPadVault(8.5, 9.2, 6.8, 2.2, 10, 9.5, 18.0);
    const p2 = b.addStraight(12, 9.5, { gapBefore: 2.0 });
    b.addBumperPairAt(p2.x, p2.y, p2.z, b.yaw, 2.3, 1.8, 11.5);
    b.addQuestionGate(1);

    b.addTurn(HALF_PI, 10); // Left turn -> facing West (-X)
    const lanes = b.addSplitLanes(17, 4.3, 3.5);
    b.addPendulumAt(lanes.leftX, b.y, lanes.leftZ, b.yaw, 0.2);
    b.addPendulumAt(lanes.rightX, b.y, lanes.rightZ, b.yaw, Math.PI * 0.8);
    b.addQuestionGate(2);

    b.addTurn(-HALF_PI, 10); // Right turn -> facing North (-Z)
    const p4 = b.addStraight(16, 10.5, { gapBefore: 2.0 });
    b.addSpinnerAt(p4.x, p4.y, p4.z, 4.3, -1.55, 0.7);
    b.addStarRowOnSegment(p4.x, p4.y, p4.z, b.yaw, -5, 5, 3, -2.8);
    b.addQuestionGate(3);

    const finR = b.addRamp(11, 1.4, 8.5, 1.8);
    b.addBoostAt(finR.x, (finR.yStart! + finR.yEnd!) * 0.5, finR.z, finR.yaw!);
    return b.build(theme);
  }

  if (b.lvl === 2) {
    // Level 2 (Verb-Bäckerei): Left Spiral Bakery + Pendulum Bridges + Double Jump Pad Tower!
    const p1 = b.addStraight(13, 9.2);
    b.addBumperPairAt(p1.x, p1.y, p1.z, b.yaw, 2.2, 2.0, 12);
    b.addTurn(HALF_PI, 10); // Left -> West (-X)
    const r1 = b.addRamp(12, 1.8, 8.8);
    b.addPendulumAt(r1.x, (r1.yStart! + r1.yEnd!) * 0.5, r1.z, r1.yaw!, 0.4);
    b.addQuestionGate(0);

    b.addSteppingStones(3, 4.4, 2.2, 1.6, 0.3);
    b.addTurn(-HALF_PI, 9.8); // Right -> North (-Z)
    b.addJumpPadVault(8.5, 9.0, 7.2, 2.4, 11, 9.5, 18.4);
    b.addQuestionGate(1);

    b.addTurn(-HALF_PI, 9.8); // Right -> East (+X)
    const p3 = b.addStraight(15, 9.5);
    b.addSpinnerAt(p3.x, p3.y, p3.z, 4.1, 1.65, 0.5);
    b.addBoostAt(p3.x, p3.y, p3.z, b.yaw);
    b.addMovingBridge(9.5, 6.2, 2.7, 1.15, Math.PI, 2.2, 0.1);
    b.addQuestionGate(2);

    b.addTurn(HALF_PI, 9.8); // Left -> North (-Z)
    const p4 = b.addStraight(16, 10.5, { gapBefore: 1.8 });
    b.addSpinnerAt(p4.x, p4.y, p4.z, 4.4, -1.7, 1.1);
    b.addBumperPairAt(p4.x, p4.y, p4.z, b.yaw, 2.8, 0, 12.5);
    b.addQuestionGate(3);

    b.addJumpPadVault(7.5, 8.5, 6.5, 1.8, 7, 9.0, 17.6);
    return b.build(theme);
  }

  if (b.lvl === 3) {
    // Level 3 (Fälle-Bibliothek): Sharp Switchbacks, Split Library Bridges, Elevated Jump Vaults
    const p1 = b.addStraight(13, 9.0);
    b.addPendulumAt(p1.x, p1.y, p1.z, b.yaw, 0.2);
    b.addTurn(-HALF_PI, 9.5); // Right -> East
    b.addMovingBridge(9.5, 6.2, 2.6, 1.2, 0, 2.2, 0.2);
    const p1b = b.addStraight(11, 9.2);
    b.addSpinnerAt(p1b.x, p1b.y, p1b.z, 4.0, 1.6, 0);
    b.addQuestionGate(0);

    b.addTurn(HALF_PI, 9.5); // Left -> North
    const lanes = b.addSplitLanes(18, 4.0, 3.4);
    b.addBoostAt(lanes.leftX, b.y, lanes.leftZ, b.yaw);
    b.addBumperPairAt(lanes.rightX, b.y, lanes.rightZ, b.yaw, 0.8, 2.5, 12);
    b.addTurn(HALF_PI, 9.5); // Left -> West
    b.addRamp(12, 2.0, 8.4);
    b.addQuestionGate(1);

    b.addJumpPadVault(8.5, 9.0, 7.4, 2.5, 11, 9.4, 18.6);
    b.addTurn(-HALF_PI, 9.5); // Right -> North
    b.addSteppingStones(3, 4.2, 2.3, 1.8, 0.25);
    b.addQuestionGate(2);

    const p4 = b.addStraight(16, 10.4, { gapBefore: 2.0 });
    b.addSpinnerAt(p4.x, p4.y, p4.z, 4.3, 1.8, 0.4);
    b.addPendulumAt(p4.x, p4.y, p4.z, b.yaw, 1.2);
    b.addQuestionGate(3);

    const finR = b.addRamp(11, 1.6, 8.4, 1.8);
    b.addBoostAt(finR.x, (finR.yStart! + finR.yEnd!) * 0.5, finR.z, finR.yaw!);
    return b.build(theme);
  }

  if (b.lvl === 4) {
    // Level 4 (Dativ-Garten): Botanical Terrace Helix + Diagonal 45° Corner + Zigzag Stones
    const r0 = b.addRamp(12, 1.6, 9.2);
    b.addBoostAt(r0.x, (r0.yStart! + r0.yEnd!) * 0.5, r0.z, r0.yaw!);
    b.addTurn(Math.PI / 4, 10); // 45° diagonal left turn!
    const p1 = b.addStraight(13, 9.2);
    b.addSpinnerAt(p1.x, p1.y, p1.z, 4.0, -1.7, 0.3);
    b.addQuestionGate(0);

    b.addTurn(Math.PI / 4, 10); // Complete 90° West
    b.addJumpPadVault(8.5, 8.8, 7.6, 2.6, 10.5, 9.2, 18.8);
    b.addTurn(-HALF_PI, 9.5); // Right -> North
    b.addMovingBridge(9.5, 6.0, 2.8, 1.25, 0.5, 2.2, 0.2);
    b.addQuestionGate(1);

    b.addSteppingStones(4, 4.0, 2.3, 1.85, 0.35);
    b.addTurn(-HALF_PI, 9.5); // Right -> East
    const p3 = b.addStraight(13, 9.5);
    b.addBumperPairAt(p3.x, p3.y, p3.z, b.yaw, 2.5, 2.0, 13);
    b.addQuestionGate(2);

    b.addTurn(HALF_PI, 9.5); // Left -> North
    const p4 = b.addStraight(17, 10.5, { gapBefore: 2.0 });
    b.addSpinnerAt(p4.x, p4.y, p4.z, 4.4, 1.9, 0);
    b.addPendulumAt(p4.x, p4.y, p4.z, b.yaw, 0.9);
    b.addQuestionGate(3);

    b.addJumpPadVault(8.0, 8.4, 7.0, 2.0, 8.0, 9.0, 18.2);
    return b.build(theme);
  }

  if (b.lvl === 5) {
    // Level 5 (Perfekt-Hügel): Alpine Mountain Switchbacks climbing high with double Jump Pads!
    const r1 = b.addRamp(13, 2.2, 9.0);
    b.addSpinnerAt(r1.x, (r1.yStart! + r1.yEnd!) * 0.5, r1.z, 3.8, 1.8, 0);
    b.addTurn(-HALF_PI, 9.5); // Right -> East
    b.addMovingBridge(9.2, 6.0, 2.9, 1.35, 0, 2.3, 0.2);
    b.addQuestionGate(0);

    b.addJumpPadVault(8.2, 8.8, 7.5, 2.6, 10, 9.2, 18.8);
    b.addTurn(HALF_PI, 9.5); // Left -> North
    const r2 = b.addRamp(13, 2.2, 8.8);
    b.addBoostAt(r2.x, (r2.yStart! + r2.yEnd!) * 0.5, r2.z, r2.yaw!);
    b.addQuestionGate(1);

    b.addTurn(HALF_PI, 9.5); // Left -> West
    const lanes = b.addSplitLanes(18, 3.9, 3.5);
    b.addPendulumAt(lanes.leftX, b.y, lanes.leftZ, b.yaw, 0);
    b.addPendulumAt(lanes.rightX, b.y, lanes.rightZ, b.yaw, Math.PI);
    b.addQuestionGate(2);

    b.addTurn(-HALF_PI, 9.5); // Right -> North
    b.addSteppingStones(3, 4.0, 2.4, 1.9, 0.4);
    const p4 = b.addStraight(16, 10.4);
    b.addSpinnerAt(p4.x, p4.y, p4.z, 4.4, -2.0, 0.5);
    b.addBumperPairAt(p4.x, p4.y, p4.z, b.yaw, 2.8, 2.2, 13.5);
    b.addQuestionGate(3);

    b.addJumpPadVault(8.0, 8.5, 7.6, 2.4, 8.0, 9.0, 18.8);
    return b.build(theme);
  }

  // Level 6 (Satzbau-Rampe): Grand Starlight Launchpad — all mechanics + epic switchback climb!
  const s1 = b.addStraight(13, 9.2);
  b.addSpinnerAt(s1.x, s1.y, s1.z, 4.0, 1.95, 0.2);
  b.addTurn(HALF_PI, 9.6); // Left -> West
  b.addRamp(12, 2.2, 8.8);
  b.addQuestionGate(0);

  b.addJumpPadVault(8.2, 8.8, 7.8, 2.8, 10.5, 9.2, 19.2);
  b.addTurn(-HALF_PI, 9.5); // Right -> North
  b.addMovingBridge(9.5, 6.0, 3.0, 1.45, 0.4, 2.3, 0.2);
  b.addQuestionGate(1);

  b.addTurn(-HALF_PI, 9.5); // Right -> East
  const lanes = b.addSplitLanes(19, 3.9, 3.6);
  b.addPendulumAt(lanes.leftX, b.y, lanes.leftZ, b.yaw, 0.3);
  b.addSpinnerAt(lanes.rightX, b.y, lanes.rightZ, 2.8, -2.2, 0.8);
  b.addBoostAt(lanes.rightX, b.y, lanes.rightZ, b.yaw);
  b.addQuestionGate(2);

  b.addTurn(HALF_PI, 9.5); // Left -> North
  b.addSteppingStones(4, 3.9, 2.4, 1.9, 0.35);
  const p4 = b.addStraight(17, 10.6);
  b.addSpinnerAt(p4.x, p4.y, p4.z, 4.5, 2.1, 0);
  b.addBumperPairAt(p4.x, p4.y, p4.z, b.yaw, 3.0, 2.4, 14);
  b.addQuestionGate(3);

  const rFin = b.addRamp(11, 2.0, 8.6, 1.8);
  b.addBoostAt(rFin.x, (rFin.yStart! + rFin.yEnd!) * 0.5, rFin.z, rFin.yaw!);
  b.addJumpPadVault(8.0, 8.6, 7.4, 2.4, 7.5, 9.0, 19.0);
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
 * supporting arbitrarily yaw-rotated static platforms, moving bridges, checkpoints, and sloped ramps.
 */
export function sampleCourseSurfaceAt(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  timeSec: number,
): SurfaceSample | null {
  let best: SurfaceSample | null = null;
  const pad = playerRadius * 0.72;

  for (const p of course.platforms) {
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
      // +localZ edge is yStart (entry), -localZ edge is yEnd (exit)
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
    return { progressPct: 0, nearestYaw: waypoints[0].yaw, distFromCenter: Math.hypot(px - waypoints[0].x, pz - waypoints[0].z) };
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
  // Swing perpendicular to the track direction (along local right vector)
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
 * unlocks only once ALL 4 questions in the level are answered.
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

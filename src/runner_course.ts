// Deterministic 3D Winding Obstacle-Course Generator, Fall-Guys Skill Obstacles,
// In-World Choice Walls & Sentence Bridges, Enemies, Jump Pads & 10-Gate Progression.
// Pure TypeScript module with zero DOM/Three.js dependencies so it is 100% unit-testable.

import {
  GERMAN_GRAMMAR_STATIONS,
  VOCAB_ORBS_BY_LEVEL,
  evaluateTaskAnswer,
  type GrammarStationSpec,
  type GrammarTaskChoice,
  type GrammarTaskWordOrder,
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

export type CoursePlatformKind =
  | "static"
  | "moving"
  | "ramp"
  | "crumbling"
  | "checkpoint"
  | "finish"
  | "ice"
  | "conveyor"
  | "seesaw"
  | "hex"
  | "bridge_segment";

export interface CoursePlatform {
  id: string;
  kind: CoursePlatformKind;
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
  moveAxis?: "x" | "z" | "y" | "lateral" | "forward";
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  // Optional crumbling / hex collapse timings
  collapseDelay?: number;
  respawnDelay?: number;
  hexRadius?: number;
  // Conveyor & Ice surface physics
  conveyorSpeed?: number; // + forward, - reverse
  friction?: number; // 1.0 normal, ~0.14 ice
  // Seesaw beam tilt physics
  tiltAmp?: number;
  tiltSpeed?: number;
  tiltPhase?: number;
  // Progressive word-bridge linkage
  bridgeStepIndex?: number;
  taskId?: string;
  // Optional checkpoint / gate linkage
  gateIndex?: number; // 0..9+
  midClimbCheckpoint?: boolean;
  colorOverride?: string;
}

export interface CourseObstacle {
  id: string;
  kind: "spinner" | "pendulum" | "bumper" | "boost" | "jumppad" | "piston";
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
  // Boost / Jump Pad / Piston props
  width?: number;
  length?: number;
  height?: number;
  jumpVy?: number;
  forwardBoost?: number;
  // Piston props
  side?: -1 | 1;
  restOffset?: number;
  strokeDist?: number;
  knockForce?: number;
}

export interface CourseEnemy {
  id: string;
  kind: "patrol_bot" | "charger_beetle" | "hopper_slime" | "roller_golem";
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

export type GateInteractionMode = "modal" | "choice_wall" | "word_bridge";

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
  interactionMode: GateInteractionMode;
  promptDe?: string;
  options?: string[];
}

export interface CourseChoiceWallPanel {
  id: string;
  optionText: string;
  isCorrect: boolean;
  colorHex: string;
  localX: number;
  width: number;
}

export interface CourseChoiceWall {
  id: string;
  gateIndex: number;
  taskId: string;
  promptDe: string;
  hintDe: string;
  hintEn: string;
  explanationDe: string;
  explanationEn: string;
  correctAnswer: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  totalWidth: number;
  height: number;
  panels: CourseChoiceWallPanel[];
}

export interface CourseWordSwitchPlate {
  id: string;
  word: string;
  expectedIndices: number[];
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  length: number;
}

export interface CourseWordSwitch {
  id: string;
  gateIndex: number;
  taskId: string;
  promptDe: string;
  hintDe: string;
  hintEn: string;
  explanationDe: string;
  explanationEn: string;
  correctOrder: string[];
  courtyardX: number;
  courtyardY: number;
  courtyardZ: number;
  yaw: number;
  plates: CourseWordSwitchPlate[];
}

export interface CourseWaypoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
  cumDist: number;
}

export interface CourseClimbZone {
  id: string;
  x: number;
  yBase: number;
  yTop: number;
  z: number;
  yaw: number;
  length: number;
  corridorWidth: number;
}

export interface CourseWall {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  length: number;
  height: number;
  wallJump?: boolean;
  colorOverride?: string;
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
  walls: CourseWall[];
  obstacles: CourseObstacle[];
  enemies: CourseEnemy[];
  gates: CourseQuestionGate[];
  choiceWalls: CourseChoiceWall[];
  wordSwitches: CourseWordSwitch[];
  climbZones: CourseClimbZone[];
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

const CHOICE_WALL_COLORS = ["#2563eb", "#db2777", "#d97706", "#7c3aed"];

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
  public readonly walls: CourseWall[] = [];
  public readonly obstacles: CourseObstacle[] = [];
  public readonly enemies: CourseEnemy[] = [];
  public readonly gates: CourseQuestionGate[] = [];
  public readonly choiceWalls: CourseChoiceWall[] = [];
  public readonly wordSwitches: CourseWordSwitch[] = [];
  public readonly climbZones: CourseClimbZone[] = [];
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
    this.speedScale = 0.86 + (this.lvl - 1) * 0.08;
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

  public addStartPlaza(width = 28.0, length = 22.0): void {
    const { fx, fz } = forwardVec(this.yaw);
    const centerOffset = length * 0.5 - 6;
    this.platforms.push({
      id: this.uid("start"),
      kind: "static",
      x: this.x + fx * centerOffset,
      y: this.y,
      z: this.z + fz * centerOffset,
      width,
      length,
      thickness: 2.2,
      yaw: this.yaw,
    });
    this.advance(length - 6, 0);
  }

  public addStraight(
    length: number,
    width = 22.0,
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
      thickness: 1.65,
      yaw: this.yaw,
    };
    this.platforms.push(plat);
    this.advance(length, 0);
    return plat;
  }

  public addIceLane(length = 18, width = 21.0, gapBefore = 0): CoursePlatform {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const plat: CoursePlatform = {
      id: this.uid("ice"),
      kind: "ice",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.6,
      yaw: this.yaw,
      friction: 0.22,
      colorOverride: "#b7ecff",
    };
    this.platforms.push(plat);
    this.addStarRowOnSegment(cx, this.y, cz, this.yaw, -length * 0.35, length * 0.35, 3, -5.2);
    this.addStarRowOnSegment(cx, this.y, cz, this.yaw, -length * 0.35, length * 0.35, 3, 5.2);
    this.advance(length, 0);
    return plat;
  }

  public addConveyorLane(length = 18, width = 21.0, conveyorSpeed = 4.2, gapBefore = 0): CoursePlatform {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const plat: CoursePlatform = {
      id: this.uid("conv"),
      kind: "conveyor",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.65,
      yaw: this.yaw,
      conveyorSpeed,
    };
    this.platforms.push(plat);
    this.addStarRowOnSegment(cx, this.y, cz, this.yaw, -length * 0.32, length * 0.32, 3, 0);
    this.advance(length, 0);
    return plat;
  }

  public addSeesawBridge(
    count = 2,
    width = 22.0,
    length = 12.6,
    tiltAmp = 0.2,
    tiltSpeed = 1.05,
    gap = 1.6,
  ): void {
    this.advance(gap, 0.12);
    for (let i = 0; i < count; i++) {
      const { fx, fz } = forwardVec(this.yaw);
      const cx = this.x + fx * (length * 0.5);
      const cz = this.z + fz * (length * 0.5);
      this.platforms.push({
        id: this.uid("seesaw"),
        kind: "seesaw",
        x: cx,
        y: this.y,
        z: cz,
        width,
        length,
        thickness: 1.2,
        yaw: this.yaw,
        friction: 0.24,
        tiltAmp,
        tiltSpeed: tiltSpeed * this.speedScale,
        tiltPhase: i * 1.6,
      });
      this.addStarAt(cx, this.y + 0.55, cz);
      this.advance(length + gap, 0);
    }
  }

  /** Narrower choke-point balance bridge ("Engstelle") sized comfortably for 20 runners. */
  public addChokeBridge(
    length = 18.0,
    narrowWidth = 9.0,
    opts?: { gapBefore?: number; spinner?: boolean; bumpers?: boolean },
  ): CoursePlatform {
    if (opts?.gapBefore) this.advance(opts.gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const plat: CoursePlatform = {
      id: this.uid("choke"),
      kind: "static",
      x: cx,
      y: this.y,
      z: cz,
      width: narrowWidth,
      length,
      thickness: 1.5,
      yaw: this.yaw,
      colorOverride: "#f4d38c",
    };
    this.platforms.push(plat);
    this.addStarRowOnSegment(cx, this.y, cz, this.yaw, -length * 0.35, length * 0.35, 3, 0);
    if (opts?.spinner) {
      this.addSpinnerAt(cx, this.y, cz, Math.min(5.2, narrowWidth * 0.56), 1.4, 0.4);
    }
    if (opts?.bumpers) {
      this.addBumperPairAt(cx, this.y, cz, this.yaw, narrowWidth * 0.26, 3.2, 19.5);
    }
    this.advance(length, 0);
    return plat;
  }

  /**
   * Dead-Cells / Celeste-style Multi-Tier 2D Side-View Vertical Climbing Citadel!
   * Transitions camera laterally so 20 classmates climb a wide switchback tower featuring
   * trampolines, a 2D gliding shuttle platform, crumbling bridge, mid-climb checkpoint pad,
   * twin wall-jump chimney (+ accessible Y-elevator route), ice rampart with hazards & TNT,
   * then smoothly restores the 3D chase camera upon reaching the summit plaza.
   */
  public addVerticalClimbTower(riseTotal = 24.5): CoursePlatform {
    const startLanding = this.addStraight(10.0, 21.0, { gapBefore: 1.4 });
    const { fx, fz } = forwardVec(this.yaw);
    const anchorX = this.x;
    const anchorZ = this.z;
    const baseY = this.y;
    const ledgeWidth = 13.0;
    const atF = (f: number) => ({
      x: anchorX + fx * f,
      z: anchorZ + fz * f,
    });

    // Stage 1: Entry Base Deck + Trampoline #1 (F: 0 .. 14, Y: baseY)
    const p1 = atF(7.0);
    this.platforms.push({
      id: this.uid("climb1"),
      kind: "static",
      x: p1.x,
      y: baseY,
      z: p1.z,
      width: ledgeWidth,
      length: 14.0,
      thickness: 1.5,
      yaw: this.yaw,
      colorOverride: "#cbd5e1",
    });
    const jp1 = atF(11.6);
    this.obstacles.push({
      id: this.uid("clpad1"),
      kind: "jumppad",
      x: jp1.x,
      y: baseY,
      z: jp1.z,
      yaw: this.yaw,
      width: 9.0,
      length: 4.2,
      jumpVy: 21.2,
      forwardBoost: 6.2,
    });
    this.addStarRowOnSegment(atF(14.5).x, baseY + 3.2, atF(14.5).z, this.yaw, -1.5, 1.5, 2, 0);

    // Stage 2 (Switchback Left): Upper Landing 2A -> 2D Forward Shuttle -> Crumbling Ledge -> Mid-Climb Checkpoint
    const yTier2 = baseY + 5.6;
    const p2a = atF(16.5);
    this.platforms.push({
      id: this.uid("climb2a"),
      kind: "static",
      x: p2a.x,
      y: yTier2,
      z: p2a.z,
      width: ledgeWidth,
      length: 12.0,
      thickness: 1.4,
      yaw: this.yaw,
      colorOverride: "#cbd5e1",
    });
    this.addEnemyAt("hopper_slime", p2a.x, yTier2, p2a.z, this.yaw, {
      patrolAxis: "forward",
      patrolSpan: 3.6,
      speed: 1.35,
    });

    // Moving 2D forward-axis shuttle bridging F: 1..8..10 at Y + 7.2
    const pShuttle = atF(4.0);
    this.platforms.push({
      id: this.uid("clshuttle"),
      kind: "moving",
      x: pShuttle.x,
      y: baseY + 7.2,
      z: pShuttle.z,
      width: ledgeWidth,
      length: 7.8,
      thickness: 1.25,
      yaw: this.yaw,
      moveAxis: "forward",
      moveAmp: 3.8,
      moveSpeed: 1.15 * this.speedScale,
      movePhase: 0,
    });
    this.addStarAt(pShuttle.x, baseY + 7.6, pShuttle.z);
    // Visual spinning warning below the shuttle chasm
    this.addSpinnerAt(pShuttle.x, baseY + 3.6, pShuttle.z, 4.4, 1.45, 0.3);

    // Crumbling bridge step 2B (F: -8.0 .. -1.5, Y + 8.6)
    const pCrumb = atF(-4.75);
    this.platforms.push({
      id: this.uid("clcrumb"),
      kind: "crumbling",
      x: pCrumb.x,
      y: baseY + 8.6,
      z: pCrumb.z,
      width: ledgeWidth,
      length: 6.5,
      thickness: 1.2,
      yaw: this.yaw,
      collapseDelay: 1.05,
      respawnDelay: 2.0,
    });

    // Stage 3 Landing: Glowing Mid-Climb Checkpoint Pad (F: -19.5 .. -9.0, Y + 9.4)
    const yMid = baseY + 9.4;
    const pCp = atF(-14.25);
    this.platforms.push({
      id: this.uid("clcp"),
      kind: "checkpoint",
      midClimbCheckpoint: true,
      x: pCp.x,
      y: yMid,
      z: pCp.z,
      width: ledgeWidth,
      length: 10.5,
      thickness: 1.5,
      yaw: this.yaw,
      colorOverride: "#22d3ee",
    });

    // Accessible Left Vertical Y-Elevator Lift + High Bridge Balcony (F: -25 .. -10.5)
    const pElev = atF(-22.5);
    this.platforms.push({
      id: this.uid("clelev"),
      kind: "moving",
      x: pElev.x,
      y: baseY + 13.3,
      z: pElev.z,
      width: ledgeWidth,
      length: 7.0,
      thickness: 1.3,
      yaw: this.yaw,
      moveAxis: "y",
      moveAmp: 3.85,
      moveSpeed: 1.15 * this.speedScale,
      movePhase: 0,
    });

    const yStage4 = baseY + 17.2;
    const pHighLeft = atF(-14.5);
    this.platforms.push({
      id: this.uid("clhl"),
      kind: "static",
      x: pHighLeft.x,
      y: yStage4,
      z: pHighLeft.z,
      width: ledgeWidth,
      length: 8.0,
      thickness: 1.4,
      yaw: this.yaw,
      colorOverride: "#cbd5e1",
    });
    const jpOverChimney = atF(-12.0);
    this.obstacles.push({
      id: this.uid("clpad_arch"),
      kind: "jumppad",
      x: jpOverChimney.x,
      y: yStage4,
      z: jpOverChimney.z,
      yaw: this.yaw,
      width: 9.0,
      length: 3.8,
      jumpVy: 15.8,
      forwardBoost: 11.8,
    });

    // Fast Pro Route: Twin Wall-Jump Chimney (F = -8.8 and F = -1.2)
    // Right wall ends lower (yStage4 - 0.8) so kicking off Left Wall clears directly onto Stage 4 (F >= 0)!
    const wLeft = atF(-8.8);
    this.walls.push({
      id: this.uid("clwL"),
      x: wLeft.x,
      y: yMid + 1.4,
      z: wLeft.z,
      yaw: this.yaw,
      width: ledgeWidth,
      length: 1.35,
      height: 7.4,
      wallJump: true,
      colorOverride: "#334155",
    });
    const wRight = atF(-1.2);
    this.walls.push({
      id: this.uid("clwR"),
      x: wRight.x,
      y: yMid + 1.4,
      z: wRight.z,
      yaw: this.yaw,
      width: ledgeWidth,
      length: 1.35,
      height: 5.4,
      wallJump: true,
      colorOverride: "#334155",
    });
    const wMid = atF(-5.0);
    this.addStarAt(wMid.x, yMid + 3.1, wMid.z);
    this.addStarAt(wMid.x, yMid + 5.3, wMid.z);
    this.addStarAt(wMid.x, yMid + 7.5, wMid.z);

    // Stage 4: Upper Ice Rampart (F: 0 .. 22.5, Y + 17.2) with Golem + TNT + Bonus Alcove + Summit Jump Pad
    const pIce = atF(11.25);
    const icePlat: CoursePlatform = {
      id: this.uid("clice"),
      kind: "ice",
      x: pIce.x,
      y: yStage4,
      z: pIce.z,
      width: ledgeWidth,
      length: 22.5,
      thickness: 1.45,
      yaw: this.yaw,
      friction: 0.2,
      colorOverride: "#b7ecff",
    };
    this.platforms.push(icePlat);
    this.addEnemyAt("roller_golem", pIce.x, yStage4, pIce.z, this.yaw, {
      patrolAxis: "forward",
      patrolSpan: 5.2,
      speed: 1.35,
    });
    this.addTntCrateAt(icePlat, { lateral: -3.2, forward: -5.4 });

    // Optional elevated Bonus Alcove above ice deck
    const pAlcove = atF(11.5);
    this.platforms.push({
      id: this.uid("clalcove"),
      kind: "static",
      x: pAlcove.x,
      y: yStage4 + 3.8,
      z: pAlcove.z,
      width: ledgeWidth * 0.72,
      length: 6.4,
      thickness: 0.9,
      yaw: this.yaw,
      colorOverride: "#fde68a",
    });
    this.addStarRowOnSegment(pAlcove.x, yStage4 + 3.8, pAlcove.z, this.yaw, -2.0, 2.0, 3, 0);

    // Super Trampoline #3 up to Stage 5 Summit
    const jp3 = atF(20.0);
    this.obstacles.push({
      id: this.uid("clpad3"),
      kind: "jumppad",
      x: jp3.x,
      y: yStage4,
      z: jp3.z,
      yaw: this.yaw,
      width: 9.2,
      length: 4.2,
      jumpVy: 21.8,
      forwardBoost: 10.2,
    });

    // Stage 5: Summit Balcony (F: 24.5 .. 37.5, Y = baseY + riseTotal)
    const ySummit = baseY + riseTotal;
    const pSummit = atF(31.0);
    this.platforms.push({
      id: this.uid("climb5"),
      kind: "static",
      x: pSummit.x,
      y: ySummit,
      z: pSummit.z,
      width: ledgeWidth,
      length: 13.0,
      thickness: 1.5,
      yaw: this.yaw,
      colorOverride: "#cbd5e1",
    });
    this.addStarRowOnSegment(pSummit.x, ySummit, pSummit.z, this.yaw, -4.0, 4.0, 3, 0);

    // ClimbZone bounding all switchback segments from F = -26.0 .. +37.5
    const minF = -26.0;
    const maxF = 37.5;
    const zoneCenter = atF((minF + maxF) * 0.5);
    this.climbZones.push({
      id: this.uid("climbzone"),
      x: zoneCenter.x,
      yBase: baseY,
      yTop: ySummit,
      z: zoneCenter.z,
      yaw: this.yaw,
      length: maxF - minF,
      corridorWidth: ledgeWidth,
    });

    // Advance builder cursor cleanly to Summit Balcony exit and build wide Summit 3D Plaza!
    this.advance(maxF, riseTotal);
    void startLanding;
    return this.addStraight(14.0, 22.0);
  }

  public addHexField(
    rows = 4,
    cols = 5,
    hexRadius = 3.1,
    collapseDelay = 0.92,
    gapBefore = 1.5,
  ): void {
    this.advance(gapBefore, 0.12);
    const { fx, fz, rx, rz } = forwardVec(this.yaw);
    const rowSpacing = hexRadius * 1.66;
    const colSpacing = hexRadius * 1.86;
    for (let r = 0; r < rows; r++) {
      const fwd = r * rowSpacing + hexRadius;
      const stagger = r % 2 === 1 ? colSpacing * 0.36 : -colSpacing * 0.12;
      for (let c = 0; c < cols; c++) {
        const lat = (c - (cols - 1) * 0.5) * colSpacing + stagger;
        const cx = this.x + fx * fwd + rx * lat;
        const cz = this.z + fz * fwd + rz * lat;
        this.platforms.push({
          id: this.uid("hex"),
          kind: "hex",
          x: cx,
          y: this.y,
          z: cz,
          width: hexRadius * 2,
          length: hexRadius * 2,
          thickness: 0.95,
          yaw: this.yaw,
          hexRadius,
          collapseDelay: Math.max(0.68, collapseDelay - (this.lvl - 1) * 0.03),
          respawnDelay: 2.25,
        });
        if ((r + c) % 3 === 1) {
          this.addStarAt(cx, this.y, cz);
        }
      }
    }
    this.advance(rows * rowSpacing + hexRadius + gapBefore, 0);
  }

  public addTurn(deltaYaw: number, hubSize = 23.0, gapBefore = 0): void {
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
      thickness: 1.75,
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

  public addRamp(length: number, rise: number, width = 21.5, gapBefore = 0): CoursePlatform {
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
      thickness: 1.65,
      yaw: this.yaw,
    };
    this.platforms.push(plat);
    this.advance(length, rise);
    return plat;
  }

  public addMovingBridge(
    length: number,
    width = 14.5,
    amp = 2.8,
    speed = 1.0,
    phase = 0,
    gap = 1.6,
    dy = 0.12,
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
      thickness: 1.3,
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
    size = 8.6,
    gap = 1.6,
    zigzagOffset = 2.0,
    riseEach = 0.2,
    collapseDelay = 0.95,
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
        thickness: 1.2,
        yaw: this.yaw,
        collapseDelay: Math.max(0.68, collapseDelay - (this.lvl - 1) * 0.03),
        respawnDelay: 2.25,
      });
      this.addStarAt(cx, this.y, cz);
      this.advance(size, 0);
    }
    this.advance(gap, 0);
  }

  public addCrumblingBridge(
    tiles: number,
    tileLen = 6.0,
    width = 13.5,
    gapBetween = 1.15,
    collapseDelay = 0.95,
  ): void {
    this.advance(1.5, 0.1);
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
        thickness: 1.15,
        yaw: this.yaw,
        collapseDelay: Math.max(0.68, collapseDelay - (this.lvl - 1) * 0.03),
        respawnDelay: 2.25,
      });
      if (i % 2 === 1) this.addStarAt(cx, this.y, cz);
      this.advance(tileLen + gapBetween, 0);
    }
    this.advance(1.2, 0);
  }

  public addSteppingStones(
    count: number,
    size = 8.6,
    gap = 1.7,
    zigzagOffset = 2.0,
    riseEach = 0.22,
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
        thickness: 1.4,
        yaw: this.yaw,
      });
      this.addStarAt(cx, this.y, cz);
      this.advance(size, 0);
    }
    this.advance(gap, 0);
  }

  public addSplitLanes(
    length = 22,
    laneWidth = 10.5,
    laneOffset = 7.8,
    withBridge = true,
  ): { leftX: number; leftZ: number; rightX: number; rightZ: number } {
    this.advance(1.8, 0);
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
      thickness: 1.5,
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
      thickness: 1.5,
      yaw: this.yaw,
    });

    if (withBridge) {
      this.platforms.push({
        id: this.uid("laneMid"),
        kind: "static",
        x: cx,
        y: this.y,
        z: cz,
        width: Math.max(6.2, laneOffset * 2 - laneWidth + 2.4),
        length: 7.4,
        thickness: 1.4,
        yaw: this.yaw,
      });
    }

    this.addStarRowOnSegment(lx, this.y, lz, this.yaw, -length * 0.35, length * 0.35, 3);
    this.addStarRowOnSegment(rightX, this.y, rightZ, this.yaw, -length * 0.35, length * 0.35, 3);

    this.advance(length + 1.8, 0);
    return { leftX: lx, leftZ: lz, rightX, rightZ };
  }

  public addJumpPadVault(
    launchLen = 10.0,
    launchWidth = 21.5,
    gapLen = 7.4,
    riseY = 2.3,
    landingLen = 12.0,
    landingWidth = 22.0,
    jumpVy = 19.2,
  ): CoursePlatform {
    const launchPlat = this.addStraight(launchLen, launchWidth);
    const { fx, fz } = forwardVec(this.yaw);
    this.obstacles.push({
      id: this.uid("jpad"),
      kind: "jumppad",
      x: launchPlat.x + fx * (launchLen * 0.5 - 2.6),
      y: launchPlat.y,
      z: launchPlat.z + fz * (launchLen * 0.5 - 2.6),
      yaw: this.yaw,
      width: 9.6,
      length: 5.2,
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

  public addSpinnerAt(x: number, y: number, z: number, armRadius = 6.4, speed = 1.4, phase = 0): void {
    this.obstacles.push({
      id: this.uid("spin"),
      kind: "spinner",
      x,
      y,
      z,
      armRadius,
      armThickness: 0.85,
      barHeight: 0.72,
      speed: speed * this.speedScale,
      phase,
    });
  }

  public addPendulumAt(x: number, y: number, z: number, yaw = 0, phase = 0, speed = 1.45): void {
    this.obstacles.push({
      id: this.uid("pend"),
      kind: "pendulum",
      x,
      y,
      z,
      yaw,
      pivotHeight: 7.0,
      armLength: 5.2,
      swingAmp: 0.92,
      hammerRadius: 1.25,
      speed: speed * this.speedScale,
      phase,
    });
  }

  public addPistonAt(
    cx: number,
    y: number,
    cz: number,
    yaw: number,
    side: -1 | 1,
    opts?: { restOffset?: number; strokeDist?: number; speed?: number; phase?: number; knockForce?: number },
  ): void {
    this.obstacles.push({
      id: this.uid("piston"),
      kind: "piston",
      x: cx,
      y,
      z: cz,
      yaw,
      side,
      restOffset: opts?.restOffset ?? 10.6,
      strokeDist: opts?.strokeDist ?? 10.8,
      width: 2.6,
      length: 3.2,
      height: 2.4,
      speed: (opts?.speed ?? 1.65) * this.speedScale,
      phase: opts?.phase ?? (side < 0 ? 0 : Math.PI),
      knockForce: opts?.knockForce ?? 24.0,
    });
  }

  public addPistonGauntlet(plat: CoursePlatform, count = 2): void {
    const yaw = plat.yaw || 0;
    const { fx, fz } = forwardVec(yaw);
    const halfTrack = Math.max(8.5, plat.width * 0.5 + 0.15);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * (plat.length * 0.52);
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      this.addPistonAt(plat.x + fx * t, plat.y, plat.z + fz * t, yaw, side, {
        restOffset: halfTrack,
        strokeDist: Math.max(8.8, plat.width * 0.52),
        phase: i * 1.9,
      });
    }
  }

  public addBumperPairAt(
    cx: number,
    y: number,
    cz: number,
    yaw: number,
    lateral = 3.8,
    zStagger = 2.4,
    bounce = 21.5,
  ): void {
    const { fx, fz, rx, rz } = forwardVec(yaw);
    this.obstacles.push({
      id: this.uid("bumpL"),
      kind: "bumper",
      x: cx - rx * lateral + fx * zStagger,
      y,
      z: cz - rz * lateral + fz * zStagger,
      radius: 1.45,
      bounceForce: bounce,
    });
    this.obstacles.push({
      id: this.uid("bumpR"),
      kind: "bumper",
      x: cx + rx * lateral - fx * zStagger,
      y,
      z: cz + rz * lateral - fz * zStagger,
      radius: 1.45,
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
      width: 5.2,
      length: 4.2,
    });
  }

  public addEnemyAt(
    kind: "patrol_bot" | "charger_beetle" | "hopper_slime" | "roller_golem",
    x: number,
    y: number,
    z: number,
    yaw: number,
    opts?: { patrolAxis?: "lateral" | "forward"; patrolSpan?: number; speed?: number; phase?: number; knockForce?: number },
  ): void {
    const defaults = {
      patrol_bot: { axis: "lateral" as const, span: 4.4, speed: 1.85, rad: 1.05, h: 1.75, knock: 21.5 },
      charger_beetle: { axis: "forward" as const, span: 5.4, speed: 1.65, rad: 1.15, h: 1.55, knock: 25.0 },
      hopper_slime: { axis: "lateral" as const, span: 4.6, speed: 1.55, rad: 1.15, h: 1.55, knock: 22.5 },
      roller_golem: { axis: "forward" as const, span: 6.0, speed: 1.9, rad: 1.35, h: 2.05, knock: 27.5 },
    }[kind];
    this.enemies.push({
      id: this.uid(kind),
      kind,
      x,
      y,
      z,
      yaw,
      patrolAxis: opts?.patrolAxis || defaults.axis,
      patrolSpan: opts?.patrolSpan ?? defaults.span,
      speed: (opts?.speed ?? defaults.speed) * this.speedScale,
      phase: opts?.phase ?? 0,
      radius: defaults.rad,
      height: defaults.h,
      knockForce: opts?.knockForce ?? defaults.knock,
    });
  }

  public addStarAt(x: number, y: number, z: number): void {
    this.collectibles.push({
      id: this.uid("star"),
      x,
      y: y + 0.9,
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
      size: 1.75,
      height: 1.45,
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
      y: surfY + 1.3,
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
        y: y + 0.9,
        z: cz + fz * fwd + rz * lateral,
      });
    }
  }

  public addQuestionGate(
    gateIndex: number,
    width = 23.0,
    length = 8.8,
    gapBefore = 1.4,
    interactionMode: GateInteractionMode = "modal",
  ): CoursePlatform {
    if (gapBefore > 0) this.advance(gapBefore, 0);
    const { fx, fz } = forwardVec(this.yaw);
    const cx = this.x + fx * (length * 0.5);
    const cz = this.z + fz * (length * 0.5);
    const platId = `l${this.lvl}-cp${gateIndex + 1}`;
    const task = this.station.tasks[gateIndex];
    const plat: CoursePlatform = {
      id: platId,
      kind: "checkpoint",
      x: cx,
      y: this.y,
      z: cz,
      width,
      length,
      thickness: 1.9,
      yaw: this.yaw,
      gateIndex,
    };
    this.platforms.push(plat);
    this.gates.push({
      index: gateIndex,
      taskId: task?.id || `l${this.lvl}-t${gateIndex + 1}`,
      x: cx,
      y: this.y,
      z: cz,
      yaw: this.yaw,
      width: Math.min(width - 1.5, 21.0),
      platformId: platId,
      progressPct: 0,
      interactionMode,
      promptDe: task?.promptDe,
      options: task?.kind === "choice" ? task.options : undefined,
    });
    this.advance(length, 0);
    return plat;
  }

  /**
   * SAMR Modification (M): Destructible 3D Answer Walls right inside the raceway!
   * Runners read the overhead German sentence prompt and smash straight through the matching door panel.
   */
  public addChoiceWallGate(gateIndex: number, width = 23.0, length = 9.2, gapBefore = 1.4): CoursePlatform {
    const task = this.station.tasks[gateIndex];
    if (!task || task.kind !== "choice") {
      return this.addQuestionGate(gateIndex, width, length, gapBefore, "modal");
    }
    const plat = this.addQuestionGate(gateIndex, width, length, gapBefore, "choice_wall");
    const gate = this.gates[this.gates.length - 1];
    const evalMeta = evaluateTaskAnswer(this.station.id, task.id, task.correctAnswer);
    const explanationDe = evalMeta.ok ? evalMeta.explanationDe : task.explanation;
    const explanationEn = evalMeta.ok ? evalMeta.explanation : task.explanation;
    const hintDe = task.promptHint;

    const totalWidth = Math.min(gate.width - 0.6, 19.6);
    const count = Math.max(2, task.options.length);
    const slotW = totalWidth / count;
    const panelW = slotW - 0.34;
    const panels: CourseChoiceWallPanel[] = (task as GrammarTaskChoice).options.map((opt, idx) => ({
      id: `${task.id}-panel-${idx}`,
      optionText: opt,
      isCorrect: opt.trim().toLowerCase() === task.correctAnswer.trim().toLowerCase(),
      colorHex: CHOICE_WALL_COLORS[idx % CHOICE_WALL_COLORS.length],
      localX: (idx - (count - 1) * 0.5) * slotW,
      width: panelW,
    }));

    this.choiceWalls.push({
      id: this.uid("cwall"),
      gateIndex,
      taskId: task.id,
      promptDe: task.promptDe,
      hintDe,
      hintEn: task.promptHint,
      explanationDe,
      explanationEn,
      correctAnswer: task.correctAnswer,
      x: gate.x,
      y: gate.y,
      z: gate.z,
      yaw: gate.yaw,
      totalWidth,
      height: 3.7,
      panels,
    });
    return plat;
  }

  /**
   * SAMR Modification (M): Physical Sentence-Bridge Courtyard & Gap!
   * Runners step onto giant German word pressure plates in the right grammatical sequence
   * to construct the emerald bridge segment by segment across a chasm up to Gate 10.
   */
  public addWordBridgeGate(gateIndex = 9, gapBefore = 1.4): CoursePlatform {
    const task = this.station.tasks[gateIndex];
    if (!task || task.kind !== "word_order") {
      return this.addQuestionGate(gateIndex, 23.0, 8.8, gapBefore, "modal");
    }
    const woTask = task as GrammarTaskWordOrder;

    // 1) Spacious courtyard with giant floor word pressure plates for 20 classmates
    const courtLen = 15.5;
    const courtWidth = 24.0;
    const courtyard = this.addStraight(courtLen, courtWidth, { gapBefore });
    courtyard.colorOverride = "#f5efe0";

    const evalMeta = evaluateTaskAnswer(this.station.id, woTask.id, woTask.correctOrder);
    const explanationDe = evalMeta.ok ? evalMeta.explanationDe : woTask.explanation;
    const explanationEn = evalMeta.ok ? evalMeta.explanation : woTask.explanation;

    const { fx, fz, rx, rz } = forwardVec(this.yaw);
    const tileCount = woTask.tiles.length;
    const cols = Math.ceil(tileCount / 2);
    const plates: CourseWordSwitchPlate[] = woTask.tiles.map((word, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const colsInRow = row === 0 ? cols : tileCount - cols;
      const latSpacing = 6.0;
      const fwdSpacing = 5.6;
      const lat = (col - (colsInRow - 1) * 0.5) * latSpacing;
      const fwd = (row - 0.5) * fwdSpacing;
      const expectedIndices: number[] = [];
      woTask.correctOrder.forEach((cw, ci) => {
        if (cw.toLowerCase() === word.toLowerCase()) expectedIndices.push(ci);
      });
      return {
        id: `${woTask.id}-sw-${idx}`,
        word,
        expectedIndices,
        x: courtyard.x + fx * fwd + rx * lat,
        y: courtyard.y,
        z: courtyard.z + fz * fwd + rz * lat,
        yaw: this.yaw,
        width: 4.0,
        length: 3.0,
      };
    });

    this.wordSwitches.push({
      id: this.uid("wswitch"),
      gateIndex,
      taskId: woTask.id,
      promptDe: woTask.promptDe,
      hintDe: woTask.promptHint,
      hintEn: woTask.promptHint,
      explanationDe,
      explanationEn,
      correctOrder: [...woTask.correctOrder],
      courtyardX: courtyard.x,
      courtyardY: courtyard.y,
      courtyardZ: courtyard.z,
      yaw: this.yaw,
      plates,
    });

    // 2) Chasm spanned by wide sequential bridge_segment planks unlocked by stepping word switches
    const chasmLen = 11.8;
    const segCount = Math.max(1, woTask.correctOrder.length);
    const segLen = chasmLen / segCount + 0.28;
    this.advance(0.6, 0);
    for (let s = 0; s < segCount; s++) {
      const segDir = forwardVec(this.yaw);
      const segCenterFwd = (s + 0.5) * (chasmLen / segCount);
      this.platforms.push({
        id: `${woTask.id}-bseg-${s}`,
        kind: "bridge_segment",
        x: this.x + segDir.fx * segCenterFwd,
        y: this.y,
        z: this.z + segDir.fz * segCenterFwd,
        width: 14.5,
        length: segLen,
        thickness: 0.9,
        yaw: this.yaw,
        bridgeStepIndex: s,
        taskId: woTask.id,
        colorOverride: "#5ef28c",
      });
    }
    this.advance(chasmLen + 0.6, 0);

    // 3) Landing plaza holding Gate 10
    return this.addQuestionGate(gateIndex, 23.0, 9.0, 0.2, "word_bridge");
  }

  public addFinishCrown(width = 28.0, length = 18.0): { x: number; y: number; z: number; yaw: number; width: number } {
    this.advance(1.8, 0);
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
      thickness: 2.6,
      yaw: this.yaw,
    });
    this.advance(length * 0.5, 0);
    return {
      x: cx,
      y: this.y,
      z: cz,
      yaw: this.yaw,
      width: Math.min(width - 4.0, 24.0),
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
      walls: this.walls,
      obstacles: this.obstacles,
      enemies: this.enemies,
      gates: this.gates,
      choiceWalls: this.choiceWalls,
      wordSwitches: this.wordSwitches,
      climbZones: this.climbZones,
      collectibles: this.collectibles,
      tntCrates: this.tntCrates,
      vocabOrbs: this.vocabOrbs,
      voidY: -14.0,
    };
  }
}

export function buildRunnerCourse(level: number): RunnerCourse {
  const b = new CourseBuilder(level);
  const theme = COURSE_THEMES[b.lvl] || COURSE_THEMES[1];
  const HALF_PI = Math.PI / 2;

  b.addStartPlaza(28.0, 22.0);

  const levelOrbs = VOCAB_ORBS_BY_LEVEL[b.lvl] || [];
  const monsterCycle: Array<"patrol_bot" | "charger_beetle" | "hopper_slime" | "roller_golem"> = [
    "patrol_bot",
    "charger_beetle",
    "hopper_slime",
    "roller_golem",
  ];

  // Shared helper to craft 3x longer ~52-66m sections between every gate with wide 20-player roads!
  const addMegaGauntlet = (
    gateSlot: number,
    variant: number,
    opts?: { includeTnt?: boolean; orb?: VocabOrbSpec; climbTower?: boolean },
  ) => {
    const enemyA = monsterCycle[(b.lvl + gateSlot) % monsterCycle.length];
    const enemyB = monsterCycle[(b.lvl + gateSlot + 1) % monsterCycle.length];
    const enemyC = monsterCycle[(b.lvl + gateSlot + 2) % monsterCycle.length];

    if (opts?.climbTower) {
      const pre = b.addStraight(18, 22.0);
      b.addSpinnerAt(pre.x, pre.y, pre.z, 6.2, 1.4, 0.2);
      b.addEnemyAt(enemyA, pre.x, pre.y, pre.z, b.yaw, { patrolSpan: 6.0, speed: 1.5 });
      const summit = b.addVerticalClimbTower(24.5);
      b.addEnemyAt(enemyB, summit.x, summit.y, summit.z, b.yaw, { patrolAxis: "lateral", patrolSpan: 5.5, speed: 1.4 });
      if (opts.orb) b.addVocabOrbAt(opts.orb, summit, { lateral: -5.5, forward: 2.0 });
      return;
    }

    if (variant === 0) {
      const sA = b.addStraight(22, 22.0);
      b.addSpinnerAt(sA.x, sA.y, sA.z, 6.4, 1.35, 0.2);
      b.addEnemyAt(enemyA, sA.x, sA.y, sA.z, b.yaw, { patrolSpan: 6.2, speed: 1.45 });
      if (opts?.includeTnt) b.addTntCrateAt(sA, { lateral: -6.2, forward: -4.5 });
      const ch = b.addChokeBridge(18, 9.2, { gapBefore: 1.4, bumpers: true });
      const sB = b.addIceLane(20, 21.5, 1.4);
      b.addPendulumAt(sB.x, sB.y, sB.z, b.yaw, 0.4, 1.45);
      b.addEnemyAt(enemyB, sB.x, sB.y, sB.z, b.yaw, { patrolSpan: 6.0, speed: 1.4 });
      if (opts?.orb) b.addVocabOrbAt(opts.orb, ch, { lateral: 0, forward: 3.5 });
    } else if (variant === 1) {
      const rA = b.addRamp(15, 1.8, 21.5);
      b.addBoostAt(rA.x, (rA.yStart! + rA.yEnd!) * 0.5, rA.z, rA.yaw!);
      const conv = b.addConveyorLane(20, 21.5, b.lvl % 2 === 0 ? 4.4 : -3.8, 1.2);
      b.addPistonGauntlet(conv, 2);
      b.addEnemyAt(enemyA, conv.x, conv.y, conv.z, b.yaw, { patrolSpan: 5.5, speed: 1.4 });
      if (opts?.includeTnt) b.addTntCrateAt(conv, { lateral: 6.0, forward: -4.2 });
      const sC = b.addStraight(18, 22.0, { gapBefore: 1.4 });
      b.addBumperPairAt(sC.x, sC.y, sC.z, b.yaw, 5.2, 2.5, 20.0);
      b.addEnemyAt(enemyB, sC.x, sC.y, sC.z, b.yaw, { patrolSpan: 6.0, speed: 1.4 });
      if (opts?.orb) b.addVocabOrbAt(opts.orb, sC, { lateral: -5.8, forward: 3.0 });
    } else if (variant === 2) {
      b.addSeesawBridge(2, 22.0, 12.6, 0.2, 1.05, 1.6);
      const ch = b.addChokeBridge(18, 9.0, { gapBefore: 1.4, spinner: true });
      b.addTntCrateAt(ch, { lateral: -2.6, forward: -4.8 });
      const cr = b.addStraight(18, 22.0, { gapBefore: 1.5 });
      b.addEnemyAt(enemyA, cr.x, cr.y, cr.z, b.yaw, { patrolSpan: 6.0, speed: 1.4 });
      b.addEnemyAt(enemyC, cr.x, cr.y, cr.z, b.yaw, { patrolAxis: "forward", patrolSpan: 4.8, phase: 1.4, speed: 1.45 });
      if (opts?.orb) b.addVocabOrbAt(opts.orb, cr, { lateral: 5.8, forward: 3.2 });
    } else if (variant === 3) {
      const lanes = b.addSplitLanes(24, 10.5, 7.8);
      b.addBoostAt(lanes.leftX, b.y, lanes.leftZ, b.yaw);
      b.addEnemyAt(enemyA, lanes.leftX, b.y, lanes.leftZ, b.yaw, { patrolSpan: 3.2, speed: 1.35 });
      b.addPendulumAt(lanes.rightX, b.y, lanes.rightZ, b.yaw, 0.6, 1.4);
      b.addEnemyAt(enemyB, lanes.rightX, b.y, lanes.rightZ, b.yaw, { patrolAxis: "forward", patrolSpan: 5.5, speed: 1.35 });
      const ice = b.addIceLane(18, 21.5, 1.4);
      b.addSpinnerAt(ice.x, ice.y, ice.z, 6.4, -1.45, 0.5);
      if (opts?.includeTnt) b.addTntCrateAt(ice, { lateral: -6.0, forward: 4.2 });
      if (opts?.orb) b.addVocabOrbAt(opts.orb, ice, { lateral: 6.0, forward: -4.0 });
      b.addMovingBridge(12.0, 14.5, 2.8, 1.0, 0.4, 1.6, 0.1);
    } else {
      b.addHexField(4, 5, 3.1, 0.92, 1.5);
      const land = b.addJumpPadVault(10.0, 21.5, 7.4, 2.3, 16.0, 22.0, 19.2);
      b.addPistonGauntlet(land, 2);
      b.addEnemyAt(enemyA, land.x, land.y, land.z, b.yaw, { patrolSpan: 5.5, speed: 1.4 });
      if (opts?.includeTnt) b.addTntCrateAt(land, { lateral: 5.8, forward: 3.6 });
      b.addCrumblingBridge(3, 6.0, 13.5, 1.15, 0.95);
      if (opts?.orb) b.addVocabOrbAt(opts.orb, land, { lateral: -5.8, forward: -3.0 });
    }
  };

  // Monotonically advancing North/East/West serpentine path so 3x longer sections NEVER self-intersect!
  const turnPlan: number[] =
    b.lvl % 2 === 1
      ? [0, -HALF_PI, HALF_PI, HALF_PI, -HALF_PI, 0, -HALF_PI, HALF_PI, HALF_PI, -HALF_PI]
      : [0, HALF_PI, -HALF_PI, -HALF_PI, HALF_PI, 0, HALF_PI, -HALF_PI, -HALF_PI, HALF_PI];

  const tntGateSlots = new Set([0, 1, 3, 4, 6, 8]);
  const orbSlots = new Map<number, number>([
    [0, 0],
    [4, 1],
    [8, 2],
  ]);
  const climbGateSlot = b.lvl % 2 === 1 ? 5 : 3;

  for (let gateIdx = 0; gateIdx < 10; gateIdx++) {
    const tYaw = turnPlan[gateIdx];
    if (tYaw !== 0) {
      b.addTurn(tYaw, 23.0);
    }

    const variant = gateIdx === 1 ? 1 : (gateIdx + b.lvl) % 5;
    const isClimb = gateIdx === climbGateSlot;
    const orbIdx = orbSlots.get(gateIdx);

    addMegaGauntlet(gateIdx, variant, {
      includeTnt: tntGateSlots.has(gateIdx),
      orb: orbIdx !== undefined ? levelOrbs[orbIdx] : undefined,
      climbTower: isClimb,
    });

    if (gateIdx === 1 || gateIdx === 4 || gateIdx === 7) {
      b.addChoiceWallGate(gateIdx);
    } else if (gateIdx === 9) {
      b.addWordBridgeGate(9);
    } else {
      b.addQuestionGate(gateIdx);
    }
  }

  const finR = b.addRamp(14, 1.8, 21.5, 1.5);
  b.addBoostAt(finR.x, (finR.yStart! + finR.yEnd!) * 0.5, finR.z, finR.yaw!);
  b.addJumpPadVault(10.0, 21.5, 7.4, 2.3, 12.0, 22.0, 19.2);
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

export function getSeesawAngle(p: CoursePlatform, timeSec: number): number {
  if (p.kind !== "seesaw" || !p.tiltAmp) return 0;
  return Math.sin(timeSec * (p.tiltSpeed || 1.25) + (p.tiltPhase || 0)) * p.tiltAmp;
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

  if (p.moveAxis === "forward") {
    const { fx, fz } = forwardVec(p.yaw || 0);
    return {
      x: p.x + fx * offset,
      y: p.y,
      z: p.z + fz * offset,
      vx: fx * vel,
      vy: 0,
      vz: fz * vel,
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
  carryVy: number;
  carryVz: number;
  friction: number;
  tiltAngle: number;
}

/**
 * Finds the highest walkable platform surface beneath (px, py, pz) within player radius,
 * supporting arbitrarily yaw-rotated static platforms, moving bridges, crumbling & hex tiles,
 * ice slides, conveyor belts, seesaws, progressive sentence bridge planks, checkpoints, and sloped ramps.
 */
export function sampleCourseSurfaceAt(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  timeSec: number,
  collapsedPlatformIds?: ReadonlySet<string>,
  revealedBridgeSteps?: ReadonlyMap<string, number>,
): SurfaceSample | null {
  let best: SurfaceSample | null = null;
  const pad = playerRadius * 0.72;

  for (const p of course.platforms) {
    if (collapsedPlatformIds?.has(p.id)) {
      continue;
    }
    if (p.kind === "bridge_segment" && typeof p.bridgeStepIndex === "number") {
      const unlockedSteps = revealedBridgeSteps?.get(p.taskId || "") ?? 0;
      if (p.bridgeStepIndex >= unlockedSteps) {
        continue;
      }
    }

    const tr = getPlatformTransformAt(p, timeSec);
    const yaw = p.yaw || 0;
    const { lx, lz } = worldToLocalXZ(px, pz, tr.x, tr.z, yaw);

    if (p.kind === "hex") {
      const hr = (p.hexRadius || p.width * 0.5) + pad;
      const ax = Math.abs(lx);
      const az = Math.abs(lz);
      if (ax > hr || az > hr * 0.9 || ax * 0.5 + az * 0.866 > hr) {
        continue;
      }
    } else {
      const halfW = p.width * 0.5 + pad;
      const halfL = p.length * 0.5 + pad;
      if (Math.abs(lx) > halfW || Math.abs(lz) > halfL) {
        continue;
      }
    }

    let surfY = tr.y;
    let carryVx = tr.vx;
    let carryVz = tr.vz;
    let tiltAngle = 0;

    if (p.kind === "ramp" && typeof p.yStart === "number" && typeof p.yEnd === "number") {
      const halfSpan = Math.max(0.001, p.length * 0.5);
      const t = Math.max(0, Math.min(1, (halfSpan - lz) / (halfSpan * 2)));
      surfY = p.yStart + (p.yEnd - p.yStart) * t;
    } else if (p.kind === "seesaw") {
      tiltAngle = getSeesawAngle(p, timeSec);
      const clampedLx = Math.max(-p.width * 0.5, Math.min(p.width * 0.5, lx));
      surfY = tr.y + clampedLx * Math.sin(tiltAngle);
      const { rx, rz } = forwardVec(yaw);
      const slideMag = -Math.sin(tiltAngle) * 10.2;
      carryVx += rx * slideMag;
      carryVz += rz * slideMag;
    } else if (p.kind === "conveyor" && p.conveyorSpeed) {
      const { fx, fz } = forwardVec(yaw);
      carryVx += fx * p.conveyorSpeed;
      carryVz += fz * p.conveyorSpeed;
    }

    const friction =
      p.kind === "ice" || p.kind === "seesaw" ? (p.friction ?? 0.18) : (p.friction ?? 1.0);

    const topTol = p.kind === "seesaw" ? 2.8 : 1.15;
    const botTol = p.kind === "seesaw" ? p.thickness + 2.2 : p.thickness + 1.45;
    if (surfY <= py + topTol && surfY >= py - botTol) {
      if (!best || surfY > best.surfaceY) {
        best = {
          platform: p,
          surfaceY: surfY,
          carryVx,
          carryVy: tr.vy,
          carryVz,
          friction,
          tiltAngle,
        };
      }
    }
  }
  return best;
}

export interface WallCollisionResult {
  wall: CourseWall;
  resolvedX: number;
  resolvedZ: number;
  nx: number;
  nz: number;
  canWallJump: boolean;
}

/**
 * Resolves solid AABB/oriented-box collisions against CourseWalls (including 2D chimney walls),
 * returning push-out position and surface outward normal so engine can apply wall-slide & wall-jump.
 */
export function evaluateWallCollisions(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  playerHeight: number,
): WallCollisionResult | null {
  for (const wall of course.walls || []) {
    if (py + playerHeight <= wall.y + 0.08 || py >= wall.y + wall.height - 0.08) {
      continue;
    }
    const yaw = wall.yaw || 0;
    const { lx, lz } = worldToLocalXZ(px, pz, wall.x, wall.z, yaw);
    const hw = wall.width * 0.5 + playerRadius;
    const hl = wall.length * 0.5 + playerRadius;
    if (Math.abs(lx) < hw && Math.abs(lz) < hl) {
      const penX = hw - Math.abs(lx);
      const penZ = hl - Math.abs(lz);
      const { fx, fz, rx, rz } = forwardVec(yaw);
      if (penZ <= penX) {
        const signZ = lz >= 0 ? 1 : -1;
        const clampedLz = signZ * hl;
        const nx = -fx * signZ;
        const nz = -fz * signZ;
        return {
          wall,
          resolvedX: wall.x + rx * lx - fx * clampedLz,
          resolvedZ: wall.z + rz * lx - fz * clampedLz,
          nx,
          nz,
          canWallJump: Boolean(wall.wallJump),
        };
      }
      const signX = lx >= 0 ? 1 : -1;
      const clampedLx = signX * hw;
      const nx = rx * signX;
      const nz = rz * signX;
      return {
        wall,
        resolvedX: wall.x + rx * clampedLx - fx * lz,
        resolvedZ: wall.z + rz * clampedLx - fz * lz,
        nx,
        nz,
        canWallJump: Boolean(wall.wallJump),
      };
    }
  }
  return null;
}

export function getActiveClimbZone(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
): CourseClimbZone | null {
  for (const zone of course.climbZones || []) {
    const { lx, lz } = worldToLocalXZ(px, pz, zone.x, zone.z, zone.yaw);
    const halfL = zone.length * 0.5;
    if (
      Math.abs(lx) <= zone.corridorWidth * 0.95 &&
      lz <= halfL + 2.0 &&
      lz >= -halfL - 1.0 &&
      py >= zone.yBase - 3.5 &&
      py <= zone.yTop + 4.8
    ) {
      if (py >= zone.yTop - 0.35 && lz <= -halfL + 3.2) {
        return null;
      }
      return zone;
    }
  }
  return null;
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

  const rawOffset =
    enemy.kind === "charger_beetle"
      ? (Math.sin(theta) + 0.25 * Math.sin(theta * 2)) * 0.9 * enemy.patrolSpan
      : Math.sin(theta) * enemy.patrolSpan;
  const velSign = Math.cos(theta) >= 0 ? 1 : -1;
  const charging =
    (enemy.kind === "charger_beetle" || enemy.kind === "roller_golem") &&
    Math.abs(Math.cos(theta)) > 0.65;
  const hopY = enemy.kind === "hopper_slime" ? Math.abs(Math.sin(theta * 1.45)) * 2.4 : 0;

  const axX = enemy.patrolAxis === "forward" ? fx : rx;
  const axZ = enemy.patrolAxis === "forward" ? fz : rz;

  const facingYaw = Math.atan2(-axX * velSign, -axZ * velSign);
  return {
    x: enemy.x + axX * rawOffset,
    y: enemy.y + hopY,
    z: enemy.z + axZ * rawOffset,
    yaw: facingYaw,
    charging,
  };
}

export interface EnemyCollisionResult {
  enemyId: string;
  kind: "patrol_bot" | "charger_beetle" | "hopper_slime" | "roller_golem";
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

    // Bounce stomp when landing cleanly on enemy's head
    if (
      distXZ <= hitRad + 0.24 &&
      playerVy <= 1.2 &&
      py >= pos.y + enemy.height * 0.45 &&
      py <= pos.y + enemy.height + 0.9
    ) {
      return {
        enemyId: enemy.id,
        kind: enemy.kind,
        interaction: "stomp",
        bounceVy: 14.2,
        knockVx: 0,
        knockVy: 14.2,
        knockVz: 0,
      };
    }

    // Side/body collision launches runner far off the track
    if (
      distXZ <= hitRad &&
      py <= pos.y + enemy.height * 0.92 &&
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
        knockVy: 9.2,
        knockVz: nz * enemy.knockForce,
      };
    }
  }
  return null;
}

export interface ObstacleHitResult {
  kind: "spinner" | "pendulum" | "bumper" | "boost" | "jumppad" | "piston";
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
  const amp = obs.swingAmp || 0.95;
  const w = obs.speed || 1.65;
  const theta = Math.sin(timeSec * w + (obs.phase || 0)) * amp;
  const pivotY = obs.y + (obs.pivotHeight || 6.0);
  const armLen = obs.armLength || 5.0;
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

export function getPistonStateAt(
  obs: CourseObstacle,
  timeSec: number,
): {
  ext: number;
  side: -1 | 1;
  punchDir: number;
  restLat: number;
  headLat: number;
  headX: number;
  headY: number;
  headZ: number;
} {
  const yaw = obs.yaw || 0;
  const { rx, rz } = forwardVec(yaw);
  const side: -1 | 1 = obs.side === 1 ? 1 : -1;
  const punchDir = -side;
  const restLat = side * (obs.restOffset ?? 7.4);
  const strokeDist = obs.strokeDist ?? 8.6;
  const phase = timeSec * (obs.speed || 2.05) + (obs.phase || 0);
  // Crisp hold-and-punch envelope [0..1]
  const wave = 0.5 + 0.5 * Math.sin(phase);
  const ext = Math.pow(wave, 1.45);
  const headLat = restLat + punchDir * ext * strokeDist;
  const h = obs.height ?? 2.4;
  return {
    ext,
    side,
    punchDir,
    restLat,
    headLat,
    headX: obs.x + rx * headLat,
    headY: obs.y + h * 0.5,
    headZ: obs.z + rz * headLat,
  };
}

/**
 * Evaluates live collisions between the runner cylinder and spinners, pendulums, pistons, bumpers, boost pads, and jump pads.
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
      const hw = (obs.width || 4.8) * 0.5 + playerRadius * 0.45;
      const hl = (obs.length || 4.2) * 0.5 + playerRadius * 0.45;
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hl && Math.abs(py - obs.y) <= 1.15) {
        const { fx, fz } = forwardVec(yaw);
        if (obs.kind === "jumppad") {
          const fBoost = obs.forwardBoost ?? 12.8;
          return {
            kind: "jumppad",
            obstacleId: obs.id,
            knockVx: fx * fBoost,
            knockVy: obs.jumpVy ?? 18.8,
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

    if (obs.kind === "piston") {
      const ps = getPistonStateAt(obs, timeSec);
      const yaw = obs.yaw || 0;
      const { lx, lz } = worldToLocalXZ(px, pz, ps.headX, ps.headZ, yaw);
      const hw = (obs.width ?? 2.6) * 0.5 + playerRadius;
      const hl = (obs.length ?? 3.0) * 0.5 + playerRadius;
      const topY = obs.y + (obs.height ?? 2.4);
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hl && py <= topY && py + playerHeight >= obs.y) {
        const { rx, rz } = forwardVec(yaw);
        const force = obs.knockForce ?? 25.0;
        const dx = px - ps.headX;
        const dz = pz - ps.headZ;
        const dist = Math.hypot(dx, dz) || 1;
        const pushX = rx * ps.punchDir * 0.88 + (dx / dist) * 0.2;
        const pushZ = rz * ps.punchDir * 0.88 + (dz / dist) * 0.2;
        const pLen = Math.hypot(pushX, pushZ) || 1;
        return {
          kind: "piston",
          obstacleId: obs.id,
          knockVx: (pushX / pLen) * force,
          knockVy: 9.6,
          knockVz: (pushZ / pLen) * force,
          isHazard: true,
        };
      }
      continue;
    }

    if (obs.kind === "bumper") {
      const r = (obs.radius || 1.45) + playerRadius;
      const dx = px - obs.x;
      const dz = pz - obs.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= r && py <= obs.y + 1.65 && py + playerHeight >= obs.y) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const nz = dist > 0.001 ? dz / dist : 1;
        const force = obs.bounceForce || 21.5;
        return {
          kind: "bumper",
          obstacleId: obs.id,
          knockVx: nx * force,
          knockVy: 8.6,
          knockVz: nz * force,
          isHazard: true,
        };
      }
      continue;
    }

    if (obs.kind === "spinner") {
      const barBottom = obs.y + 0.12;
      const barTop = obs.y + (obs.barHeight || 0.72) + 0.42;
      if (py > barTop || py + playerHeight < barBottom) continue;

      const angle = getSpinnerAngle(obs, timeSec);
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const relX = px - obs.x;
      const relZ = pz - obs.z;
      const proj = relX * dirX + relZ * dirZ;
      const armR = obs.armRadius || 6.0;
      const clampedProj = Math.max(-armR, Math.min(armR, proj));
      const closestX = dirX * clampedProj;
      const closestZ = dirZ * clampedProj;
      const perpX = relX - closestX;
      const perpZ = relZ - closestZ;
      const perpDist = Math.hypot(perpX, perpZ);
      const hitDist = (obs.armThickness || 0.85) * 0.5 + playerRadius;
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
          knockVx: (pushX / pLen) * 21.5,
          knockVy: 8.8,
          knockVz: (pushZ / pLen) * 21.5,
          isHazard: true,
        };
      }
      continue;
    }

    if (obs.kind === "pendulum") {
      const hp = getPendulumHammerPos(obs, timeSec);
      const hr = (obs.hammerRadius || 1.4) + playerRadius;
      const dx = px - hp.x;
      const dz = pz - hp.z;
      const distXZ = Math.hypot(dx, dz);
      const hammerBottom = hp.y - (obs.hammerRadius || 1.4);
      const hammerTop = hp.y + (obs.hammerRadius || 1.4);
      if (distXZ <= hr && py <= hammerTop && py + playerHeight >= hammerBottom) {
        const nx = distXZ > 0.001 ? dx / distXZ : 1;
        const nz = distXZ > 0.001 ? dz / distXZ : 0;
        return {
          kind: "pendulum",
          obstacleId: obs.id,
          knockVx: nx * 23.5,
          knockVy: 9.6,
          knockVz: nz * 23.5,
          isHazard: true,
        };
      }
    }
  }
  return null;
}

export interface ChoiceWallCollisionResult {
  wall: CourseChoiceWall;
  panel: CourseChoiceWallPanel;
  isCorrect: boolean;
  knockVx: number;
  knockVy: number;
  knockVz: number;
}

export function evaluateChoiceWallCollisions(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  answeredTaskIds: ReadonlySet<string>,
): ChoiceWallCollisionResult | null {
  for (const wall of course.choiceWalls) {
    if (answeredTaskIds.has(wall.taskId)) continue;
    const { lx, lz } = worldToLocalXZ(px, pz, wall.x, wall.z, wall.yaw);
    if (
      Math.abs(lz) <= 0.72 + playerRadius &&
      Math.abs(lx) <= wall.totalWidth * 0.52 &&
      py <= wall.y + wall.height &&
      py + 1.55 >= wall.y
    ) {
      let bestPanel = wall.panels[0];
      let bestDist = Infinity;
      for (const p of wall.panels) {
        const d = Math.abs(lx - p.localX);
        if (d < bestDist) {
          bestDist = d;
          bestPanel = p;
        }
      }
      if (!bestPanel) continue;
      const { fx, fz } = forwardVec(wall.yaw);
      return {
        wall,
        panel: bestPanel,
        isCorrect: bestPanel.isCorrect,
        knockVx: bestPanel.isCorrect ? 0 : -fx * 16.5,
        knockVy: bestPanel.isCorrect ? 0 : 6.0,
        knockVz: bestPanel.isCorrect ? 0 : -fz * 16.5,
      };
    }
  }
  return null;
}

export interface WordSwitchStepResult {
  wordSwitch: CourseWordSwitch;
  plate: CourseWordSwitchPlate;
  matched: boolean;
  stepIndex: number;
  completed: boolean;
}

export function evaluateWordSwitchStep(
  course: RunnerCourse,
  px: number,
  py: number,
  pz: number,
  playerRadius: number,
  stepsByTask: ReadonlyMap<string, number>,
): WordSwitchStepResult | null {
  for (const ws of course.wordSwitches) {
    const stepIdx = stepsByTask.get(ws.taskId) ?? 0;
    if (stepIdx >= ws.correctOrder.length) continue;
    for (const plate of ws.plates) {
      const { lx, lz } = worldToLocalXZ(px, pz, plate.x, plate.z, plate.yaw);
      const hw = plate.width * 0.5 + playerRadius * 0.3;
      const hl = plate.length * 0.5 + playerRadius * 0.3;
      if (Math.abs(lx) <= hw && Math.abs(lz) <= hl && Math.abs(py - plate.y) <= 0.85) {
        const matched = plate.expectedIndices.includes(stepIdx);
        return {
          wordSwitch: ws,
          plate,
          matched,
          stepIndex: stepIdx,
          completed: matched && stepIdx + 1 >= ws.correctOrder.length,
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
      gate.interactionMode === "modal" &&
      lz <= 2.4 &&
      lz >= -2.7 &&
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
    finLoc.lz <= 2.6 &&
    finLoc.lz >= -4.8 &&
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

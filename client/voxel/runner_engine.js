// 3D Voxel Obstacle-Course Runner Engine (Temple Run / Fall Guys / Stumble Guys inspired)
// Built on the GeminIsland chamfered-bevel AO Voxel Engine & articulated Avatar Rig.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  RemotePlayerManager,
  buildCharacterAvatarRig,
  loadSavedAppearance,
  sanitizeAppearance,
} from "./character_system.js";
import { soundFX } from "./sound_fx.js";
import { t } from "../i18n.js";
import { PALETTE, Vox, buildVoxelMesh } from "./vox.js";
import {
  buildRunnerCourse,
  evaluateChoiceWallCollisions,
  evaluateCourseGates,
  evaluateEnemyCollisions,
  evaluateObstacleCollisions,
  evaluateWallCollisions,
  evaluateWordSwitchStep,
  getActiveClimbZone,
  getEnemyStateAt,
  getPendulumHammerPos,
  getPistonStateAt,
  getPlatformTransformAt,
  getSeesawAngle,
  getSpinnerAngle,
  sampleCourseSurfaceAt,
  sampleCourseTrackProgress,
} from "../../src/runner_course.ts";

const PLAYER_RADIUS = 0.42;
const PLAYER_HEIGHT = 1.55;
const BASE_RUN_SPEED = 9.4;
const SPRINT_RUN_SPEED = 14.0;
const BOOST_RUN_SPEED = 15.8;
const JUMP_VELOCITY = 11.9;
const DOUBLE_JUMP_VELOCITY = 11.4;
const GRAVITY = -29.5;
const COYOTE_TIME = 0.11;
const JUMP_BUFFER_TIME = 0.13;
const SLAP_COOLDOWN_SEC = 1.05;
const STAMINA_MAX = 100;
const STAMINA_DRAIN_PER_SEC = 23;
const STAMINA_REGEN_PER_SEC = 13;
const STAMINA_REGEN_DELAY = 0.85;

function wrapAnglePi(a) {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function lerpYawAngle(from, to, alpha) {
  return from + wrapAnglePi(to - from) * alpha;
}

function worldToLocalXZ(wx, wz, cx, cz, yaw) {
  const dx = wx - cx;
  const dz = wz - cz;
  const c = Math.cos(yaw || 0);
  const s = Math.sin(yaw || 0);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

function localToWorldXZ(lx, lz, cx, cz, yaw) {
  const c = Math.cos(yaw || 0);
  const s = Math.sin(yaw || 0);
  return {
    wx: cx + lx * c + lz * s,
    wz: cz - lx * s + lz * c,
  };
}

function forwardVec(yaw = 0) {
  const y = yaw || 0;
  return {
    fx: -Math.sin(y),
    fz: -Math.cos(y),
    rx: Math.cos(y),
    rz: -Math.sin(y),
  };
}

function detectSoftwareWebGL() {
  if (typeof document === "undefined") return false;
  let gl = null;
  let loseExt = null;
  const c = document.createElement("canvas");
  c.width = 2;
  c.height = 2;
  try {
    gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (!gl) gl = c.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    if (!gl) return true;
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
      : String(gl.getParameter(THREE.VERSION ? gl.RENDERER : 0x1f01) || "");
    loseExt = gl.getExtension("WEBGL_lose_context");
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  } finally {
    try {
      loseExt?.loseContext?.();
    } catch {
      // ignore
    }
  }
}

function createRadialShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, "rgba(14, 24, 18, 0.55)");
  g.addColorStop(0.55, "rgba(14, 24, 18, 0.24)");
  g.addColorStop(1.0, "rgba(14, 24, 18, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBannerTexture(label, subLabel, bgHex = "#161b18", accentHex = "#f4c44e") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = accentHex;
  ctx.font = "800 32px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(subLabel, 256, 46);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 50px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
  ctx.fillText(label, 256, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWideSignTexture(mainText, subText, bgHex = "#15201c", accentHex = "#f4c44e") {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 1004, 236);

  ctx.fillStyle = accentHex;
  ctx.font = "800 36px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(subText, 512, 62);

  ctx.fillStyle = "#ffffff";
  const safeMain = String(mainText || "");
  const fontSize = safeMain.length > 42 ? 42 : safeMain.length > 30 ? 50 : 58;
  ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif`;
  ctx.fillText(safeMain, 512, 160);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPanelWordTexture(wordText, bgHex = "#2563eb", borderHex = "#ffffff") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, 484, 356);

  ctx.fillStyle = "rgba(15, 22, 18, 0.24)";
  ctx.fillRect(36, 118, 440, 148);

  ctx.fillStyle = "#ffffff";
  const label = String(wordText || "");
  const fontSize = label.length > 14 ? 54 : label.length > 9 ? 68 : 84;
  ctx.font = `900 ${fontSize}px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function disposeGroupResources(group) {
  group.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.userData?.ownedByCourse) {
          if (m.map && m.map.userData?.ownedByCourse) m.map.dispose();
          m.dispose();
        }
      }
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

export function createRunnerEngine(canvas, callbacks = {}) {
  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSoftwareGl,
    powerPreference: isSoftwareGl ? "low-power" : "high-performance",
    stencil: false,
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.25, 420);

  // Environment IBL for crisp PBR voxel & gold highlights
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  // Lighting: Sun key light + cool sky/ground hemi + bright rim
  const hemiLight = new THREE.HemisphereLight(0xdff3ff, 0x7cb868, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dd, 2.35);
  sunLight.position.set(24, 42, 22);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.bias = -0.0006;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x8ecaff, 0.58);
  rimLight.position.set(-22, 18, -28);
  scene.add(rimLight);

  // Gradient Sky Dome
  const skyGeo = new THREE.SphereGeometry(240, 16, 12);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color("#6db3f2") },
    uHorizonColor: { value: new THREE.Color("#cce9fb") },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.45, 0.0, 1.0);
        gl_FragColor = vec4(mix(uHorizonColor, uTopColor, pow(h, 0.68)), 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Sparkling Ocean / Lagoon Plane below track
  const waterGeo = new THREE.PlaneGeometry(520, 620, 4, 4);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#4fa8de"),
    roughness: 0.24,
    metalness: 0.14,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -10.8, -100);
  waterMesh.receiveShadow = !isSoftwareGl;
  scene.add(waterMesh);

  // Local Player Rig & Ground Contact Shadow Disc
  let localAppearance = loadSavedAppearance();
  const localRig = buildCharacterAvatarRig(localAppearance, {
    isLocalPlayer: true,
    scale: 0.145,
    castShadow: !isSoftwareGl,
  });
  scene.add(localRig.root);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createRadialShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  scene.add(contactShadow);

  // Multiplayer Remote Players
  const remoteMgr = new RemotePlayerManager({ castShadow: !isSoftwareGl });
  scene.add(remoteMgr.group);

  // Pooled InstancedMesh Voxel Particles (zero per-frame allocations)
  const MAX_PARTICLES = 120;
  const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.05,
  });
  const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleInst.frustumCulled = false;
  scene.add(particleInst);

  const particles = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    life: 0.5,
    scale: 1,
    color: new THREE.Color("#ffffff"),
  }));
  let particleCursor = 0;
  const pDummy = new THREE.Object3D();

  // Initialize hidden particle instances
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pDummy.scale.setScalar(0);
    pDummy.updateMatrix();
    particleInst.setMatrixAt(i, pDummy.matrix);
    particleInst.setColorAt(i, particles[i].color);
  }
  particleInst.instanceMatrix.needsUpdate = true;
  if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;

  function spawnParticleBurst(x, y, z, count, hexColor, speed = 5.5, life = 0.55, scale = 1.0) {
    const col = new THREE.Color(hexColor);
    for (let i = 0; i < count; i++) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.45;
      p.y = y + Math.random() * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.45;
      const a = Math.random() * Math.PI * 2;
      const horiz = (0.35 + Math.random() * 0.85) * speed;
      p.vx = Math.cos(a) * horiz;
      p.vy = (0.4 + Math.random() * 0.9) * speed;
      p.vz = Math.sin(a) * horiz;
      p.age = 0;
      p.life = life * (0.75 + Math.random() * 0.5);
      p.scale = scale * (0.75 + Math.random() * 0.55);
      p.color.copy(col);
      particleInst.setColorAt(particleCursor === 0 ? MAX_PARTICLES - 1 : particleCursor - 1, col);
    }
    if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;
  }

  // Course Scene Container & Dynamic References
  const courseGroup = new THREE.Group();
  scene.add(courseGroup);

  let currentCourse = null;
  let movingPlatformMeshes = [];
  let crumblingPlatformNodes = [];
  let seesawPlatformMeshes = [];
  let conveyorPlatformMeshes = [];
  let bridgeSegmentNodes = [];
  let collapsedPlatformIds = new Set();
  let activatedCheckpointIds = new Set();
  let spinnerObjects = [];
  let pendulumObjects = [];
  let pistonObjects = [];
  let bumperObjects = [];
  let enemyNodes = [];
  let defeatedEnemyIds = new Set();
  let starObjects = [];
  let tntCrateNodes = [];
  let vocabOrbNodes = [];
  let gateObjects = [];
  let choiceWallNodes = [];
  let wordSwitchNodes = [];
  let boostPadObjects = [];
  let jumpPadObjects = [];
  let finishLockBarrier = null;
  let finishCrownMesh = null;
  let finishArchSignMat = null;
  let scenicPropBalloons = [];

  // Runtime Game State
  let gameState = "title"; // "title" | "playing" | "question" | "math" | "paused" | "gameover"
  let currentLevel = 1;
  let autoRun = false;
  let mobileSprintHeld = false;
  let slapEnabled = true;
  let courseTime = 0;
  let runElapsedSec = 0;
  let starsCollected = 0;
  let bonusScore = 0;
  let answeredTaskIds = new Set();
  let bridgeStepsByTask = new Map();
  let lockedSwitchPlateIds = new Set();
  let choiceWallMissedTasks = new Set();
  let wordBridgeMissedTasks = new Set();
  let lastSteppedPlateId = null;
  let wordBridgeCooldown = 0;
  let reportedApproachKey = "";
  let collectedStarIds = new Set();
  let masteryPendingCount = 0;
  let tntFocusCrateId = null;
  let tntBlastFlight = { active: false, timer: 0, crateId: null };

  // Checkpoint / Respawn state
  let checkpointPos = { x: 0, y: 0, z: 0, yaw: 0 };

  // Player Physics State
  const player = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    grounded: true,
    groundY: 0,
    standingPlatformId: null,
    jumpsRemaining: 2,
    flipTimer: 0,
    stamina: STAMINA_MAX,
    staminaRegenDelay: 0,
    staminaOverchargeTimer: 0,
    isSprinting: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    launchLockTimer: 0,
    wallSlideTimer: 0,
    wallTouchNormal: null,
    boostTimer: 0,
    knockTimer: 0,
    knockdownTimer: 0,
    hitCooldown: 0,
    jumpPadCooldown: 0,
    slapCooldown: 0,
    waveTimer: 0,
    squashY: 1,
    squashXZ: 1,
  };

  let hitstopTimer = 0;
  let shakeTrauma = 0;
  let activeGateIndex = null;
  let activeClimbZone = null;
  let reportedClimbZoneId = null;
  let finishReachedSent = false;

  // Input & Camera State
  const keys = new Set();
  let joyX = 0;
  let joyY = 0;
  let jumpHeld = false;
  let camYaw = 0;
  let camOrbitYawOffset = 0;
  let camOrbitPitchOffset = 0;
  let draggingCam = false;
  let camPointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;

  // Scratch objects
  const camTargetPos = new THREE.Vector3(0, 5.2, 8.8);
  const camTargetLook = new THREE.Vector3(0, 1.4, -6);
  const camPos = new THREE.Vector3(0, 5.2, 8.8);
  const camLook = new THREE.Vector3(0, 1.4, -6);

  // ---------------- Voxel Course Asset Builders ----------------

  function createOwnedMaterial(params) {
    const mat = new THREE.MeshStandardMaterial(params);
    mat.userData.ownedByCourse = true;
    return mat;
  }

  function buildPlatformNode(p, theme) {
    const unit = 0.5;
    const vxHalfW = Math.max(2, Math.round((p.width * 0.5) / unit));
    const vxHalfL = Math.max(2, Math.round((p.length * 0.5) / unit));
    const vxH = Math.max(2, Math.round(p.thickness / unit));

    if (p.kind === "ramp") {
      // Smooth sloped prism + left/right trim rails for crisp physical footing matching sampleCourseSurfaceAt
      const grp = new THREE.Group();
      const yStart = p.yStart ?? p.y;
      const yEnd = p.yEnd ?? p.y;
      const halfL = p.length * 0.5;
      const rise = yEnd - yStart;
      const slopeLen = Math.hypot(p.length, rise);
      const slopeAngle = Math.atan2(rise, p.length);

      const deckGeo = new THREE.BoxGeometry(Math.max(1.2, p.width - 0.96), p.thickness, Math.max(0.8, slopeLen - 0.04));
      const deckMat = createOwnedMaterial({ color: theme.trackMain, roughness: 0.72, metalness: 0.05 });
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.set(0, (yStart + yEnd) * 0.5 - p.thickness * 0.5, 0);
      deck.rotation.x = slopeAngle;
      deck.castShadow = !isSoftwareGl;
      deck.receiveShadow = !isSoftwareGl;
      grp.add(deck);

      const curbGeo = new THREE.BoxGeometry(0.46, p.thickness + 0.24, Math.max(0.8, slopeLen - 0.08));
      const curbMat = createOwnedMaterial({ color: theme.trackTrim, roughness: 0.6, metalness: 0.08 });
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, curbMat);
        curb.position.set(side * (p.width * 0.5 - 0.23), (yStart + yEnd) * 0.5 - p.thickness * 0.5 + 0.1, 0);
        curb.rotation.x = slopeAngle;
        curb.castShadow = !isSoftwareGl;
        curb.receiveShadow = !isSoftwareGl;
        grp.add(curb);
      }

      // Chevron stripes along ramp
      const stripeMat = createOwnedMaterial({ color: theme.accentColor, roughness: 0.5, metalness: 0.1 });
      const stripeGeo = new THREE.BoxGeometry(p.width * 0.42, 0.06, 0.55);
      for (let i = -2; i <= 2; i++) {
        const zOff = i * (p.length / 6);
        const t = (halfL - zOff) / Math.max(0.01, p.length);
        const sy = yStart + (yEnd - yStart) * t;
        const stripe = new THREE.Mesh(stripeGeo, stripeMat);
        stripe.position.set(0, sy + 0.035, zOff);
        stripe.rotation.x = slopeAngle;
        grp.add(stripe);
      }

      grp.position.set(p.x, 0, p.z);
      grp.rotation.y = p.yaw || 0;
      return grp;
    }

    if (p.kind === "ice") {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y - 0.004, p.z);
      grp.rotation.y = p.yaw || 0;
      const deckMat = createOwnedMaterial({
        color: new THREE.Color("#9fe7ff"),
        roughness: 0.1,
        metalness: 0.18,
      });
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1.2, p.width - 0.96), p.thickness, Math.max(0.8, p.length - 0.06)),
        deckMat,
      );
      deck.position.set(0, -p.thickness * 0.5, 0);
      deck.castShadow = !isSoftwareGl;
      deck.receiveShadow = !isSoftwareGl;
      grp.add(deck);

      const frostMat = createOwnedMaterial({
        color: new THREE.Color("#ffffff"),
        roughness: 0.25,
        metalness: 0.05,
        emissive: new THREE.Color("#7dd3fc"),
        emissiveIntensity: 0.25,
      });
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, p.thickness + 0.18, Math.max(0.8, p.length - 0.08)),
          frostMat,
        );
        curb.position.set(side * (p.width * 0.5 - 0.23), -p.thickness * 0.5 + 0.08, 0);
        grp.add(curb);
      }
      for (let zOff = -p.length * 0.35; zOff <= p.length * 0.35; zOff += 4.2) {
        const gleam = new THREE.Mesh(new THREE.BoxGeometry(p.width * 0.65, 0.04, 0.45), frostMat);
        gleam.position.set(0, 0.025, zOff);
        gleam.rotation.y = 0.25;
        grp.add(gleam);
      }
      return grp;
    }

    if (p.kind === "conveyor") {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y - 0.004, p.z);
      grp.rotation.y = p.yaw || 0;
      const dirSign = (p.conveyorSpeed || 0) >= 0 ? 1 : -1;

      const baseMat = createOwnedMaterial({ color: "#1e293b", roughness: 0.75, metalness: 0.12 });
      const baseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1.2, p.width - 1.0), p.thickness, Math.max(0.8, p.length - 0.06)),
        baseMat,
      );
      baseMesh.position.set(0, -p.thickness * 0.5, 0);
      baseMesh.castShadow = !isSoftwareGl;
      baseMesh.receiveShadow = !isSoftwareGl;
      grp.add(baseMesh);

      const trimColor = dirSign > 0 ? "#22c55e" : "#f97316";
      const railMat = createOwnedMaterial({ color: trimColor, roughness: 0.45, metalness: 0.1 });
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, p.thickness + 0.18, Math.max(0.8, p.length - 0.08)),
          railMat,
        );
        rail.position.set(side * (p.width * 0.5 - 0.24), -p.thickness * 0.5 + 0.08, 0);
        grp.add(rail);
      }

      const chevMat = createOwnedMaterial({
        color: dirSign > 0 ? "#5ef28c" : "#fb923c",
        emissive: new THREE.Color(dirSign > 0 ? "#22c55e" : "#f97316"),
        emissiveIntensity: 0.55,
        roughness: 0.35,
      });
      const chevrons = [];
      const count = 6;
      for (let i = 0; i < count; i++) {
        const barGrp = new THREE.Group();
        const wSpan = p.width * 0.32;
        const leftBar = new THREE.Mesh(new THREE.BoxGeometry(wSpan, 0.08, 0.38), chevMat);
        leftBar.position.set(-wSpan * 0.42, 0.045, dirSign > 0 ? 0.36 : -0.36);
        leftBar.rotation.y = dirSign > 0 ? -0.45 : 0.45;
        const rightBar = new THREE.Mesh(new THREE.BoxGeometry(wSpan, 0.08, 0.38), chevMat);
        rightBar.position.set(wSpan * 0.42, 0.045, dirSign > 0 ? 0.36 : -0.36);
        rightBar.rotation.y = dirSign > 0 ? 0.45 : -0.45;
        barGrp.add(leftBar, rightBar);
        grp.add(barGrp);
        chevrons.push(barGrp);
      }
      conveyorPlatformMeshes.push({ grp, chevrons, platform: p });
      return grp;
    }

    if (p.kind === "seesaw") {
      const grp = new THREE.Group();
      grp.position.set(p.x, p.y, p.z);
      grp.rotation.y = p.yaw || 0;

      const axleMat = createOwnedMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.35 });
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, p.length + 0.5, 10), axleMat);
      axle.rotation.x = Math.PI * 0.5;
      axle.position.set(0, -p.thickness * 0.92, 0);
      grp.add(axle);

      const deckPivot = new THREE.Group();
      const plankMat = createOwnedMaterial({
        color: new THREE.Color("#9fe7ff"),
        roughness: 0.1,
        metalness: 0.16,
      });
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1.4, p.width - 1.0), p.thickness * 0.64, Math.max(0.8, p.length - 0.06)),
        plankMat,
      );
      plank.position.set(0, -p.thickness * 0.32, 0);
      plank.castShadow = !isSoftwareGl;
      plank.receiveShadow = !isSoftwareGl;
      deckPivot.add(plank);

      const edgeMat = createOwnedMaterial({
        color: new THREE.Color("#e0f2fe"),
        emissive: new THREE.Color("#38bdf8"),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      for (const side of [-1, 1]) {
        const edge = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, p.thickness * 0.78, Math.max(0.8, p.length - 0.08)),
          edgeMat,
        );
        edge.position.set(side * (p.width * 0.5 - 0.24), -p.thickness * 0.32, 0);
        deckPivot.add(edge);
      }
      const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, Math.max(0.6, p.length - 0.5)), axleMat);
      midLine.position.set(0, 0.03, 0);
      deckPivot.add(midLine);

      for (let zOff = -p.length * 0.32; zOff <= p.length * 0.32; zOff += 3.6) {
        const frost = new THREE.Mesh(new THREE.BoxGeometry(p.width * 0.44, 0.04, 0.36), edgeMat);
        frost.position.set(0, 0.025, zOff);
        deckPivot.add(frost);
      }

      grp.add(deckPivot);
      seesawPlatformMeshes.push({ mesh: deckPivot, platform: p });
      return grp;
    }

    if (p.kind === "hex") {
      const hr = p.hexRadius || p.width * 0.5;
      const hexGeo = new THREE.CylinderGeometry(hr * 0.96, hr * 0.9, p.thickness, 6);
      const hexColors = ["#f43f5e", "#f59e0b", "#06b6d4", "#8b5cf6"];
      const cIdx = Math.abs(Math.round(p.x + p.z)) % hexColors.length;
      const hexMat = createOwnedMaterial({
        color: new THREE.Color(hexColors[cIdx]),
        roughness: 0.42,
        metalness: 0.1,
      });
      const mesh = new THREE.Mesh(hexGeo, hexMat);
      mesh.position.set(p.x, p.y - p.thickness * 0.5, p.z);
      mesh.rotation.y = (p.yaw || 0) + Math.PI / 6;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      return mesh;
    }

    if (p.kind === "bridge_segment") {
      const segMat = createOwnedMaterial({
        color: new THREE.Color("#22c55e"),
        emissive: new THREE.Color("#16a34a"),
        emissiveIntensity: 0.45,
        roughness: 0.35,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.width, p.thickness, p.length), segMat);
      mesh.position.set(p.x, p.y - p.thickness * 0.5, p.z);
      mesh.rotation.y = p.yaw || 0;
      mesh.visible = false;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      bridgeSegmentNodes.push({
        mesh,
        platform: p,
        taskId: p.taskId || "",
        stepIndex: p.bridgeStepIndex ?? 0,
      });
      return mesh;
    }

    const vox = new Vox(100 + p.id.length * 17);
    const mainCol = p.colorOverride || theme.trackMain;
    const trimCol = theme.trackTrim;
    const altCol = theme.trackAlt;

    // Top deck & underside body
    vox.box(-vxHalfW, -vxH, -vxHalfL, vxHalfW, 0, vxHalfL, mainCol);
    vox.box(-vxHalfW, -vxH, -vxHalfL, vxHalfW, -vxH + 1, vxHalfL, trimCol);

    // Left and right trim rails
    vox.box(-vxHalfW, -1, -vxHalfL, -vxHalfW + 1, 0, vxHalfL, trimCol);
    vox.box(vxHalfW - 1, -1, -vxHalfL, vxHalfW, 0, vxHalfL, trimCol);

    if (p.kind === "finish") {
      // Checkered black/cream victory deck + gold trim border
      for (let x = -vxHalfW + 1; x < vxHalfW - 1; x++) {
        for (let z = -vxHalfL + 1; z < vxHalfL - 1; z++) {
          const isGoldRim =
            x === -vxHalfW + 1 || x === vxHalfW - 2 || z === -vxHalfL + 1 || z === vxHalfL - 2;
          const col = isGoldRim ? "gold" : (x + z) % 2 === 0 ? "charcoal" : "cream";
          vox.put(x, -1, z, col);
        }
      }
    } else if (p.kind === "checkpoint") {
      // Glowing checkpoint pad center stripe
      vox.box(-vxHalfW + 2, -1, -2, vxHalfW - 2, 0, 2, theme.accentColor);
      vox.box(-2, -1, -2, 2, 0, 2, "white", 0.35);
    } else if (p.kind === "moving") {
      // Moving hover platform stripes + bottom thrusters
      vox.box(-vxHalfW + 1, -1, -vxHalfL + 1, vxHalfW - 1, 0, -vxHalfL + 2, theme.accentColor);
      vox.box(-vxHalfW + 1, -1, vxHalfL - 2, vxHalfW - 1, 0, vxHalfL - 1, theme.accentColor);
      vox.box(-2, -vxH - 1, -2, 2, -vxH, 2, "screenCyan", 0.9);
    } else if (p.kind === "crumbling") {
      // Cracked terra-cotta & gold warning tiles so crumbling platforms read clearly at a glance
      for (let x = -vxHalfW + 1; x < vxHalfW - 1; x++) {
        for (let z = -vxHalfL + 1; z < vxHalfL - 1; z++) {
          const isCrack = (x + z * 2) % 3 === 0;
          vox.put(x, -1, z, isCrack ? "#d97724" : "#f6c97a");
        }
      }
      vox.box(-vxHalfW, -vxH, -vxHalfL, vxHalfW, -vxH + 1, vxHalfL, "#8a4218");
    } else {
      // Subtle center lane guide pavers
      for (let z = -vxHalfL + 2; z < vxHalfL - 2; z += 4) {
        vox.box(-1, -1, z, 1, 0, z + 2, altCol);
      }
    }

    const mesh = buildVoxelMesh(vox, {
      scale: unit,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    const actualW = vxHalfW * 2 * unit;
    const actualL = vxHalfL * 2 * unit;
    mesh.scale.set(
      Math.max(0.4, (p.width - 0.04) / Math.max(0.5, actualW)),
      1,
      Math.max(0.4, (p.length - 0.06) / Math.max(0.5, actualL)),
    );
    const yTieBreak = p.id.includes("corner")
      ? -0.016
      : p.kind === "checkpoint"
        ? 0.008
        : -0.006;
    mesh.position.set(p.x, p.y + yTieBreak, p.z);
    mesh.rotation.y = p.yaw || 0;
    return mesh;
  }

  function buildEnemyNode(enemy, theme) {
    const grp = new THREE.Group();
    grp.position.set(enemy.x, enemy.y, enemy.z);

    const bodyPivot = new THREE.Group();
    const seed =
      enemy.kind === "charger_beetle"
        ? 731
        : enemy.kind === "hopper_slime"
          ? 743
          : enemy.kind === "roller_golem"
            ? 757
            : 719;
    const vox = new Vox(seed);

    if (enemy.kind === "charger_beetle") {
      // Armored spiky beetle shell + glowing visor + front horn
      vox.roundedBox(-3, 1, -3, 3, 4, 3, 1.0, "#7b1fa2");
      vox.box(-2, 4, -2, 2, 5, 2, "#ff5a1f", 0.35);
      vox.box(-2, 2, -4, 2, 3, -3, "charcoal");
      vox.put(-1, 2, -4, "#ffeb3b", 0.9);
      vox.put(1, 2, -4, "#ffeb3b", 0.9);
      vox.box(0, 3, -5, 0, 5, -4, "gold", 0.4);
      vox.box(-3, 0, -2, -2, 1, -1, "charcoal");
      vox.box(2, 0, -2, 3, 1, -1, "charcoal");
      vox.box(-3, 0, 1, -2, 1, 2, "charcoal");
      vox.box(2, 0, 1, 3, 1, 2, "charcoal");
    } else if (enemy.kind === "hopper_slime") {
      // Neon-green bouncy frog-slime with glowing lime core & big eyes
      vox.roundedBox(-3, 0, -3, 3, 4, 3, 1.0, "#16a34a");
      vox.box(-2, 1, -2, 2, 3, 2, "#4ade80", 0.35);
      vox.box(-2, 4, -3, -1, 5, -2, "white");
      vox.box(1, 4, -3, 2, 5, -2, "white");
      vox.put(-2, 4, -3, "charcoal");
      vox.put(2, 4, -3, "charcoal");
      vox.box(-1, 1, -3, 1, 2, -3, "#fb7185");
    } else if (enemy.kind === "roller_golem") {
      // Spiked dark-slate & lava-orange rolling boulder golem
      vox.roundedBox(-3, 1, -3, 3, 7, 3, 1.5, "#334155");
      vox.box(-3, 3, -3, 3, 5, 3, "#f97316", 0.55);
      vox.box(0, 7, 0, 0, 8, 0, "gold", 0.5);
      vox.box(0, 0, 0, 0, 1, 0, "gold", 0.5);
      vox.box(-4, 3, 0, -3, 4, 0, "gold", 0.5);
      vox.box(3, 3, 0, 4, 4, 0, "gold", 0.5);
      vox.put(-1, 5, -3, "#fef08a", 0.95);
      vox.put(1, 5, -3, "#fef08a", 0.95);
    } else {
      // Patrol Bot: Crash-style blocky chomper robot with bouncy top spikes
      vox.box(-2, 0, -2, -1, 1, 0, "charcoal");
      vox.box(1, 0, -2, 2, 1, 0, "charcoal");
      vox.box(-2, 1, -2, 2, 5, 2, theme.hazardColor);
      vox.box(-2, 3, -3, 2, 4, -2, "charcoal");
      vox.put(-1, 3, -3, "#ffe066", 0.95);
      vox.put(1, 3, -3, "#ffe066", 0.95);
      vox.box(-1, 5, -1, 1, 6, 1, "amber", 0.4);
      vox.put(0, 7, 0, "gold", 0.5);
    }

    const mesh = buildVoxelMesh(vox, {
      scale: enemy.kind === "roller_golem" ? 0.25 : 0.23,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    if (enemy.kind === "roller_golem") {
      mesh.position.y = -0.9;
      bodyPivot.position.y = 0.9;
    }
    bodyPivot.add(mesh);
    grp.add(bodyPivot);

    return {
      grp,
      bodyPivot,
      enemy,
      defeatedUntil: 0,
      flyTimer: 0,
      flyVx: 0,
      flyVy: 0,
      flyVz: 0,
    };
  }

  function buildSpinnerNode(obs, theme) {
    const grp = new THREE.Group();
    grp.position.set(obs.x, obs.y, obs.z);

    // Center stationary hub
    const hubVox = new Vox(202);
    hubVox.cylinderAxis("y", 0, 0, 0, 4, 2.2, "charcoal");
    hubVox.cylinderAxis("y", 0, 0, 4, 6, 1.8, theme.accentColor);
    const hubMesh = buildVoxelMesh(hubVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(hubMesh);

    // Spinning sweeper bar
    const armR = Math.max(1.5, obs.armRadius || 4.0);
    const armHalfCells = Math.round(armR / 0.25);
    const barHalfH = Math.max(1, Math.round((obs.barHeight || 0.65) * 0.5 / 0.25));
    const armVox = new Vox(203);
    armVox.box(-armHalfCells, 1, -1, armHalfCells, 1 + barHalfH * 2, 2, (x) =>
      Math.floor((x + 64) / 2) % 2 === 0 ? theme.hazardColor : "amber",
    );
    // Padded tip caps
    armVox.box(-armHalfCells - 1, 1, -2, -armHalfCells + 1, 2 + barHalfH * 2, 3, "white");
    armVox.box(armHalfCells - 1, 1, -2, armHalfCells + 1, 2 + barHalfH * 2, 3, "white");

    const armPivot = new THREE.Group();
    const armMesh = buildVoxelMesh(armVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    armPivot.add(armMesh);
    grp.add(armPivot);

    return { grp, armPivot, obs };
  }

  function buildPendulumNode(obs, theme) {
    const grp = new THREE.Group();
    grp.position.set(obs.x, obs.y, obs.z);
    grp.rotation.y = obs.yaw || 0;
    const pivotH = obs.pivotHeight || 6.75;
    const armLen = obs.armLength || 4.9;
    const swingAmp = obs.swingAmp || 0.96;
    const rad = obs.hammerRadius || 1.25;
    const span = Math.max(7.4, armLen * Math.sin(swingAmp) + rad + 1.4);

    // Support gantry frame
    const frameVox = new Vox(303);
    const topCellY = Math.round(pivotH / 0.25);
    const legHalfX = Math.round(span / 0.25);
    frameVox.box(-legHalfX - 1, 0, -1, -legHalfX + 1, topCellY + 2, 2, "slate");
    frameVox.box(legHalfX - 1, 0, -1, legHalfX + 1, topCellY + 2, 2, "slate");
    frameVox.box(-legHalfX - 1, topCellY, -1, legHalfX + 1, topCellY + 2, 2, theme.trackTrim);
    frameVox.box(-2, topCellY - 1, -2, 2, topCellY + 2, 3, "gold");
    const frameMesh = buildVoxelMesh(frameVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(frameMesh);

    // Swinging pivot at (0, pivotH, 0)
    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, pivotH, 0);
    const hammerCells = Math.round(armLen / 0.25);
    const radCells = Math.max(2, Math.round((obs.hammerRadius || 0.9) / 0.25));
    const malVox = new Vox(304);
    malVox.box(-1, -hammerCells, -1, 1, 0, 1, "steelLight");
    malVox.roundedBox(
      -radCells,
      -hammerCells - radCells + 1,
      -radCells,
      radCells,
      -hammerCells + radCells - 1,
      radCells,
      1.2,
      theme.hazardColor,
    );
    malVox.box(-radCells, -hammerCells - 1, -radCells - 1, radCells, -hammerCells + 1, radCells + 1, "gold");
    const malMesh = buildVoxelMesh(malVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    swingPivot.add(malMesh);
    grp.add(swingPivot);

    return { grp, swingPivot, obs };
  }

  function buildBumperNode(obs, theme) {
    const grp = new THREE.Group();
    grp.position.set(obs.x, obs.y, obs.z);
    const radCells = Math.max(2, Math.round((obs.radius || 1.45) / 0.25));
    const vox = new Vox(404);
    vox.cylinderAxis("y", 0, 0, 0, 2, radCells * 0.85, "charcoal");
    vox.cylinderAxis("y", 0, 0, 2, 5, radCells, theme.hazardColor);
    vox.cylinderAxis("y", 0, 0, 3, 4, radCells + 0.5, "amber", 0.55);
    vox.dome(0, 5, 0, radCells * 0.85, "pink");
    const mesh = buildVoxelMesh(vox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(mesh);
    return { grp, obs, popTimer: 0 };
  }

  function buildPistonNode(obs, theme) {
    const grp = new THREE.Group();
    grp.position.set(obs.x, obs.y, obs.z);
    grp.rotation.y = obs.yaw || 0;

    const side = obs.side === 1 ? 1 : -1;
    const restLat = side * (obs.restOffset ?? 7.4);
    const h = obs.height ?? 2.4;

    // Anchor housing pylon at track edge
    const housingMat = createOwnedMaterial({ color: "#1e293b", roughness: 0.5, metalness: 0.25 });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, h + 1.1, (obs.length ?? 3.0) + 0.4), housingMat);
    housing.position.set(restLat + side * 0.55, (h + 1.1) * 0.5, 0);
    housing.castShadow = !isSoftwareGl;
    grp.add(housing);

    // Chrome telescoping rod
    const rodMat = createOwnedMaterial({ color: "#cbd5e1", roughness: 0.25, metalness: 0.65 });
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 10), rodMat);
    rodMesh.rotation.z = Math.PI * 0.5;
    rodMesh.position.set(restLat, h * 0.5, 0);
    grp.add(rodMesh);

    // Oversized boxing-glove / bumper wall punch head
    const headGroup = new THREE.Group();
    const punchMat = createOwnedMaterial({
      color: new THREE.Color("#ef4444"),
      emissive: new THREE.Color("#b91c1c"),
      emissiveIntensity: 0.28,
      roughness: 0.38,
    });
    const padMat = createOwnedMaterial({ color: theme.accentColor, roughness: 0.35 });
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(obs.width ?? 2.6, h, obs.length ?? 3.0), punchMat);
    headBox.castShadow = !isSoftwareGl;
    headBox.receiveShadow = !isSoftwareGl;
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.86, (obs.length ?? 3.0) * 0.9), padMat);
    cuff.position.set(-side * ((obs.width ?? 2.6) * 0.42), 0, 0);
    headGroup.add(headBox, cuff);
    headGroup.position.set(restLat, h * 0.5, 0);
    grp.add(headGroup);

    return { grp, rodMesh, headGroup, obs };
  }

  function buildBoostPadNode(obs) {
    const vox = new Vox(505);
    const hw = Math.max(3, Math.round((obs.width || 3.2) * 0.5 / 0.25));
    const hl = Math.max(3, Math.round((obs.length || 3.2) * 0.5 / 0.25));
    vox.box(-hw, 0, -hl, hw, 1, hl, "charcoal");
    vox.box(-hw + 1, 0, -hl + 1, hw - 1, 1, hl - 1, "screenCyan", 0.75);
    // Pointing forward chevron (-Z)
    for (let i = 0; i < 4; i++) {
      vox.put(-i, 0, -hl + 2 + i, "gold", 1.0);
      vox.put(i, 0, -hl + 2 + i, "gold", 1.0);
      vox.put(-i, 0, 1 + i, "gold", 1.0);
      vox.put(i, 0, 1 + i, "gold", 1.0);
    }
    const mesh = buildVoxelMesh(vox, {
      scale: 0.25,
      castShadow: false,
      receiveShadow: true,
      depthLayer: 2,
    });
    mesh.position.set(obs.x, obs.y + 0.03, obs.z);
    mesh.rotation.y = obs.yaw || 0;
    return { mesh, obs };
  }

  function buildJumpPadNode(obs) {
    const grp = new THREE.Group();
    grp.position.set(obs.x, obs.y + 0.04, obs.z);
    grp.rotation.y = obs.yaw || 0;

    const hw = Math.max(3, Math.round((obs.width || 3.4) * 0.5 / 0.25));
    const hl = Math.max(3, Math.round((obs.length || 3.4) * 0.5 / 0.25));

    // Dark base collar + neon coil spring pillar
    const baseVox = new Vox(520);
    baseVox.box(-hw, 0, -hl, hw, 1, hl, "charcoal");
    baseVox.box(-3, 1, -3, 3, 2, 3, "gold", 0.55);
    const baseMesh = buildVoxelMesh(baseVox, {
      scale: 0.25,
      castShadow: false,
      receiveShadow: true,
    });
    grp.add(baseMesh);

    // Bouncing bright magenta & gold top launch plate
    const plateVox = new Vox(521);
    plateVox.box(-hw + 1, 0, -hl + 1, hw - 1, 1, hl - 1, "#ff4fd8", 0.85);
    plateVox.box(-hw + 2, 1, -hl + 2, hw - 2, 2, hl - 2, "gold", 0.9);
    // Upward/Forward chevron arrows
    for (let i = 0; i < 3; i++) {
      plateVox.put(-i, 1, -2 + i, "white", 1.1);
      plateVox.put(i, 1, -2 + i, "white", 1.1);
    }
    const padPlate = buildVoxelMesh(plateVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: false,
      depthLayer: 2,
    });
    padPlate.position.set(0, 0.35, 0);
    grp.add(padPlate);

    return { grp, padPlate, obs, popTimer: 0 };
  }

  function buildStarCollectible(c) {
    const vox = new Vox(606);
    // Crisp chunky voxel star
    vox.box(-1, -2, -1, 2, 3, 2, "gold", 0.45);
    vox.box(-2, -1, -1, 3, 2, 2, "gold", 0.45);
    vox.put(0, 3, 0, "amber", 0.6);
    vox.put(0, -3, 0, "amber", 0.6);
    vox.put(-3, 0, 0, "amber", 0.6);
    vox.put(3, 0, 0, "amber", 0.6);
    const mesh = buildVoxelMesh(vox, {
      scale: 0.19,
      castShadow: !isSoftwareGl,
      receiveShadow: false,
    });
    mesh.position.set(c.x, c.y, c.z);
    return { mesh, data: c, collected: false };
  }

  function buildTntCrateNode(crate) {
    const grp = new THREE.Group();
    grp.position.set(crate.x, crate.y, crate.z);
    grp.rotation.y = crate.yaw || 0;

    // Larger red/cream Crash-inspired TNT crate for easy reading & side+top trigger
    const scaleFactor = (crate.size || 1.75) / 1.4;
    const vox = new Vox(666);
    vox.box(-3, 0, -3, 3, 5, 3, "#c62828");
    vox.box(-3, 2, -3, 3, 3, 3, "cream");
    vox.box(-2, 5, -2, 2, 5, 2, "amber", 0.45);
    vox.box(-1, 5, -1, 1, 6, 1, "charcoal");
    const bodyMesh = buildVoxelMesh(vox, {
      scale: 0.22 * scaleFactor,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(bodyMesh);

    const tntTex = createBannerTexture("TNT", "10s", "#991b1b", "#ffd54f");
    tntTex.userData.ownedByCourse = true;
    const tntSignMat = createOwnedMaterial({
      map: tntTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: tntTex,
      emissiveIntensity: 0.28,
      roughness: 0.45,
    });
    const signZ = 0.68 * scaleFactor;
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(1.18 * scaleFactor, 0.56 * scaleFactor), tntSignMat);
    frontSign.position.set(0, 0.56 * scaleFactor, signZ);
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(1.18 * scaleFactor, 0.56 * scaleFactor), tntSignMat);
    backSign.position.set(0, 0.56 * scaleFactor, -signZ);
    backSign.rotation.y = Math.PI;
    grp.add(frontSign, backSign);

    const sparkMat = createOwnedMaterial({
      color: new THREE.Color("#ffd54f"),
      emissive: new THREE.Color("#ff6f00"),
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });
    const sparkMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), sparkMat);
    sparkMesh.position.set(0, 1.42 * scaleFactor, 0);
    grp.add(sparkMesh);

    return {
      grp,
      bodyMesh,
      sparkMesh,
      crate,
      state: "ready", // "ready" | "active" | "defused" | "cooldown"
      cooldownUntil: 0,
    };
  }

  function buildVocabOrbNode(orb) {
    const grp = new THREE.Group();
    grp.position.set(orb.x, orb.y, orb.z);

    const coreVox = new Vox(678);
    coreVox.box(-2, -2, -2, 2, 2, 2, "screenCyan", 0.9);
    coreVox.box(-1, -3, -1, 1, 3, 1, "gold", 0.55);
    const coreMesh = buildVoxelMesh(coreVox, {
      scale: 0.14,
      castShadow: false,
      receiveShadow: false,
    });
    grp.add(coreMesh);

    const ringGeo = new THREE.TorusGeometry(0.54, 0.055, 8, 20);
    const ringMat = createOwnedMaterial({
      color: new THREE.Color("#f4c44e"),
      emissive: new THREE.Color("#f4c44e"),
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.35;
    grp.add(ringMesh);

    return {
      grp,
      coreMesh,
      ringMesh,
      data: orb,
      collected: false,
    };
  }

  function buildQuestionGateNode(gate, theme, totalGates = 10) {
    const grp = new THREE.Group();
    grp.position.set(gate.x, gate.y, gate.z);
    grp.rotation.y = gate.yaw || 0;

    const halfW = gate.width * 0.5;
    const pillarOffsetCells = Math.round(halfW / 0.25);

    const frameVox = new Vox(700 + gate.index * 19);
    // Twin pillars
    for (const side of [-1, 1]) {
      const px = side * pillarOffsetCells;
      frameVox.box(px - 2, 0, -2, px + 2, 20, 2, theme.trackTrim);
      frameVox.box(px - 2, 20, -2, px + 2, 23, 2, "gold", 0.35);
    }
    // Overhead crossbar
    frameVox.box(-pillarOffsetCells - 2, 20, -1, pillarOffsetCells + 2, 22, 1, "charcoal");
    const frameMesh = buildVoxelMesh(frameVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(frameMesh);

    // Dynamic Question Signboard
    const signTex = createBannerTexture(
      t("signGateMain", { idx: gate.index + 1, total: totalGates }),
      t("signGateSub"),
      "#18221e",
      theme.accentColor,
    );
    signTex.userData.ownedByCourse = true;
    const signMat = createOwnedMaterial({
      map: signTex,
      roughness: 0.4,
      metalness: 0.05,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: signTex,
      emissiveIntensity: 0.32,
    });
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.85, 0.32), signMat);
    signMesh.position.set(0, 5.65, 0.3);
    grp.add(signMesh);

    // Translucent barrier energy bars (hidden for choice_wall because the colored door panels ARE the barrier!)
    const barrierGroup = new THREE.Group();
    const barMat = createOwnedMaterial({
      color: new THREE.Color("#ff7b3b"),
      emissive: new THREE.Color("#ff4d2e"),
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.78,
      roughness: 0.2,
    });
    const barGeo = new THREE.BoxGeometry(gate.width - 1.2, 0.42, 0.36);
    for (const by of [0.95, 1.95, 2.95]) {
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(0, by, 0);
      barrierGroup.add(bar);
    }
    if (gate.interactionMode === "choice_wall") {
      barrierGroup.visible = false;
    }
    grp.add(barrierGroup);

    return {
      grp,
      gate,
      barrierGroup,
      signMesh,
      signMat,
      unlocked: false,
    };
  }

  function buildChoiceWallNode(wall, theme) {
    const grp = new THREE.Group();
    grp.position.set(wall.x, wall.y, wall.z);
    grp.rotation.y = wall.yaw || 0;

    // Wide high overhead German prompt board above the colored doors
    const signTex = createWideSignTexture(wall.promptDe, t("signChoiceWallSub"), "#141d1a", theme.accentColor);
    signTex.userData.ownedByCourse = true;
    const signMat = createOwnedMaterial({
      map: signTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: signTex,
      emissiveIntensity: 0.38,
      roughness: 0.35,
    });
    const signMesh = new THREE.Mesh(new THREE.BoxGeometry(Math.min(wall.totalWidth, 18.0), 2.5, 0.32), signMat);
    signMesh.position.set(0, wall.height + 3.65, 0.35);
    grp.add(signMesh);

    const panels = [];
    for (const p of wall.panels) {
      const panelTex = createPanelWordTexture(p.optionText, p.colorHex, "#ffffff");
      panelTex.userData.ownedByCourse = true;
      const mat = createOwnedMaterial({
        map: panelTex,
        emissive: new THREE.Color("#000000"),
        roughness: 0.42,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.width - 0.14, wall.height - 0.2, 0.56), mat);
      mesh.position.set(p.localX, (wall.height - 0.2) * 0.5 + 0.06, 0);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      grp.add(mesh);
      panels.push({ mesh, mat, panel: p, baseColor: p.colorHex, flashTimer: 0 });
    }

    return { grp, wall, signMat, panels, shattered: false };
  }

  function buildWordSwitchNode(ws, theme) {
    const grp = new THREE.Group();

    // Overhead prompt sign at the courtyard entrance
    const signTex = createWideSignTexture(ws.promptDe, t("signSentenceBridgeSub"), "#141d1a", "#5ef28c");
    signTex.userData.ownedByCourse = true;
    const signMat = createOwnedMaterial({
      map: signTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: signTex,
      emissiveIntensity: 0.38,
      roughness: 0.35,
    });
    const signPos = new THREE.Group();
    signPos.position.set(ws.courtyardX, ws.courtyardY, ws.courtyardZ);
    signPos.rotation.y = ws.yaw || 0;
    const postMat = createOwnedMaterial({ color: theme.trackTrim, roughness: 0.6 });
    for (const sx of [-7.6, 7.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.2, 0.55), postMat);
      post.position.set(sx, 3.1, -6.2);
      signPos.add(post);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.5, 0.34), signMat);
    board.position.set(0, 5.8, -6.2);
    signPos.add(board);
    grp.add(signPos);

    const plates = [];
    for (const pl of ws.plates) {
      const pGrp = new THREE.Group();
      pGrp.position.set(pl.x, pl.y + 0.04, pl.z);
      pGrp.rotation.y = pl.yaw || 0;

      const baseMat = createOwnedMaterial({ color: "#1e293b", roughness: 0.65 });
      const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(pl.width + 0.32, 0.16, pl.length + 0.32), baseMat);
      pGrp.add(baseMesh);

      const topTex = createPanelWordTexture(pl.word, "#1e3a8a", "#93c5fd");
      topTex.userData.ownedByCourse = true;
      const topMat = createOwnedMaterial({
        map: topTex,
        emissive: new THREE.Color("#1d4ed8"),
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const topMesh = new THREE.Mesh(new THREE.BoxGeometry(pl.width, 0.18, pl.length), topMat);
      topMesh.position.y = 0.08;
      // Rotate top texture face so horizontal word reads upright along player forward (-Z)
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(pl.width - 0.12, pl.length - 0.12), topMat);
      facePlane.rotation.x = -Math.PI / 2;
      facePlane.position.y = 0.18;
      pGrp.add(topMesh, facePlane);

      grp.add(pGrp);
      plates.push({ grp: pGrp, topMat, topMesh, plate: pl, flashTimer: 0, locked: false });
    }

    return { grp, ws, signMat, plates };
  }

  function buildFinishArchNode(course) {
    const f = course.finish;
    const grp = new THREE.Group();
    grp.position.set(f.x, f.y, f.z);
    grp.rotation.y = f.yaw || 0;

    const halfW = Math.round((f.width * 0.5) / 0.25);
    const archVox = new Vox(888);
    for (const side of [-1, 1]) {
      const px = side * halfW;
      archVox.box(px - 2, 0, -2, px + 2, 22, 2, "goldDark");
      archVox.box(px - 2, 22, -2, px + 2, 25, 2, "gold", 0.45);
    }
    archVox.box(-halfW - 2, 22, -2, halfW + 2, 25, 2, "charcoal");
    const archMesh = buildVoxelMesh(archVox, {
      scale: 0.25,
      castShadow: !isSoftwareGl,
      receiveShadow: !isSoftwareGl,
    });
    grp.add(archMesh);

    // Big Crown Voxel Sculpture above Finish Arch
    const crownVox = new Vox(889);
    crownVox.box(-5, 0, -3, 5, 3, 3, "gold", 0.35);
    crownVox.box(-5, 3, -3, -3, 6, -1, "gold", 0.35);
    crownVox.box(-1, 3, -3, 1, 7, -1, "gold", 0.35);
    crownVox.box(3, 3, -3, 5, 6, -1, "gold", 0.35);
    crownVox.put(-4, 6, -2, "cyan", 0.8);
    crownVox.put(0, 7, -2, "crimson", 0.8);
    crownVox.put(4, 6, -2, "cyan", 0.8);
    finishCrownMesh = buildVoxelMesh(crownVox, {
      scale: 0.32,
      castShadow: !isSoftwareGl,
      receiveShadow: false,
    });
    finishCrownMesh.position.set(0, 7.2, 0);
    grp.add(finishCrownMesh);

    const finTex = createBannerTexture(
      t("signFinishLockedMain"),
      t("signFinishProgressSub", { done: 0, total: course.gates.length }),
      "#18221e",
      "#f4c44e",
    );
    finTex.userData.ownedByCourse = true;
    finishArchSignMat = createOwnedMaterial({
      map: finTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: finTex,
      emissiveIntensity: 0.34,
      roughness: 0.35,
    });
    const finSign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.75, 0.32), finishArchSignMat);
    finSign.position.set(0, 5.75, 0.35);
    grp.add(finSign);

    const lockMat = createOwnedMaterial({
      color: new THREE.Color("#ff4e42"),
      emissive: new THREE.Color("#ff382b"),
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.72,
    });
    finishLockBarrier = new THREE.Mesh(new THREE.BoxGeometry(f.width - 1.1, 3.4, 0.35), lockMat);
    finishLockBarrier.position.set(0, 1.85, 0);
    grp.add(finishLockBarrier);

    return grp;
  }

  function buildScenicEnvironment(course) {
    const grp = new THREE.Group();
    const { theme } = course;
    // Floating sky islands and puffy voxel clouds flanking the obstacle course for rich depth
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    });
    cloudMat.userData.ownedByCourse = true;

    const islandVox = new Vox(910);
    islandVox.box(-5, 0, -5, 5, 2, 5, theme.trackAlt);
    islandVox.box(-4, -3, -4, 4, 0, 4, "soil");
    islandVox.box(-2, -5, -2, 2, -3, 2, "soilDark");
    islandVox.cylinderAxis("y", -2, -1, 2, 7, 0.8, "woodDark");
    islandVox.sphere(-2, 8, -1, 2.6, 2.4, 2.6, "leaf");
    islandVox.cylinderAxis("y", 2, 2, 2, 6, 0.7, "woodDark");
    islandVox.sphere(2, 7, 2, 2.1, 2.0, 2.1, "leafLight");
    const islandProto = buildVoxelMesh(islandVox, {
      scale: 0.55,
      castShadow: false,
      receiveShadow: true,
    });

    // Compute course bounding box so floating sky islands & clouds frame every left/right turn!
    let minX = -20;
    let maxX = 20;
    let minZ = -40;
    let maxZ = 10;
    for (const p of course.platforms) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const midX = (minX + maxX) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;
    const spanX = Math.max(40, maxX - minX);
    const spanZ = Math.max(50, maxZ - minZ);

    scenicPropBalloons = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.3;
      const radX = spanX * 0.62 + (i % 3) * 11;
      const radZ = spanZ * 0.62 + ((i + 1) % 3) * 11;
      const x = midX + Math.cos(ang) * radX;
      const z = midZ + Math.sin(ang) * radZ;
      const y = -2.2 + (i % 4) * 1.8;
      const clone = islandProto.clone();
      clone.position.set(x, y, z);
      clone.rotation.y = (i * 1.1) % (Math.PI * 2);
      grp.add(clone);
      scenicPropBalloons.push({ mesh: clone, baseY: y, phase: i * 0.9 });
    }

    // Puffy horizon clouds circling the sky arena
    const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 16; i++) {
      const cg = new THREE.Group();
      const s = 3.2 + (i % 3) * 1.5;
      const m1 = new THREE.Mesh(cloudGeo, cloudMat);
      m1.scale.set(s * 2.1, s * 0.85, s * 1.2);
      const m2 = new THREE.Mesh(cloudGeo, cloudMat);
      m2.scale.set(s * 1.2, s * 1.15, s * 0.95);
      m2.position.set(0, s * 0.38, 0);
      cg.add(m1, m2);
      const ang = (i / 16) * Math.PI * 2;
      cg.position.set(
        midX + Math.cos(ang) * (spanX * 0.72 + (i % 4) * 12),
        16 + (i % 3) * 4.5,
        midZ + Math.sin(ang) * (spanZ * 0.72 + (i % 4) * 12),
      );
      grp.add(cg);
    }

    return grp;
  }

  function buildWallNode(w, theme) {
    const grp = new THREE.Group();
    grp.position.set(w.x, w.y, w.z);
    grp.rotation.y = w.yaw || 0;

    const wallMat = createOwnedMaterial({
      color: w.colorOverride || "#334155",
      roughness: 0.7,
      metalness: 0.14,
    });
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w.width, w.height, w.length),
      wallMat,
    );
    core.position.set(0, w.height * 0.5, 0);
    core.castShadow = !isSoftwareGl;
    core.receiveShadow = !isSoftwareGl;
    grp.add(core);

    const capMat = createOwnedMaterial({
      color: theme.trackTrim,
      roughness: 0.5,
      metalness: 0.18,
    });
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w.width + 0.25, 0.34, w.length + 0.22),
      capMat,
    );
    cap.position.set(0, w.height - 0.15, 0);
    grp.add(cap);

    if (w.wallJump) {
      const gripMat = createOwnedMaterial({
        color: new THREE.Color("#67e8f9"),
        emissive: new THREE.Color("#06b6d4"),
        emissiveIntensity: 0.72,
        roughness: 0.28,
      });
      const stripGeo = new THREE.BoxGeometry(w.width * 0.88, 0.24, 0.14);
      for (let ry = 0.75; ry <= w.height - 0.55; ry += 1.2) {
        for (const faceZ of [-1, 1]) {
          const strip = new THREE.Mesh(stripGeo, gripMat);
          strip.position.set(0, ry, faceZ * (w.length * 0.5 + 0.04));
          grp.add(strip);
        }
      }
    }
    return grp;
  }

  function buildClimbBackdropNode(zone, theme) {
    const grp = new THREE.Group();
    grp.position.set(zone.x, 0, zone.z);
    grp.rotation.y = zone.yaw || 0;

    const wallW = zone.length + 14;
    const wallH = (zone.yTop - zone.yBase) + 12.5;
    const wallY = zone.yBase - 3.8 + wallH * 0.5;
    const backX = -zone.corridorWidth * 0.5 - 1.75;

    const wallMat = createOwnedMaterial({ color: "#1e293b", roughness: 0.82, metalness: 0.08 });
    const trimMat = createOwnedMaterial({ color: theme.trackTrim, roughness: 0.58, metalness: 0.14 });
    const archMat = createOwnedMaterial({ color: "#334155", roughness: 0.7, metalness: 0.1 });
    const arrowMat = createOwnedMaterial({
      color: new THREE.Color("#5ce6db"),
      emissive: new THREE.Color("#22d3ee"),
      emissiveIntensity: 0.68,
      roughness: 0.3,
    });

    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(1.15, wallH, wallW), wallMat);
    backdrop.position.set(backX, wallY, 0);
    backdrop.receiveShadow = !isSoftwareGl;
    grp.add(backdrop);

    // Architectural stone buttresses, alcoves & glowing climb chevrons along the multi-tier 2D tower
    for (let zOff = -wallW * 0.45; zOff <= wallW * 0.45; zOff += 8.2) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.55, wallH + 0.6, 1.45), trimMat);
      pillar.position.set(backX + 0.28, wallY, zOff);
      grp.add(pillar);

      const alcove = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH * 0.55, 4.4), archMat);
      alcove.position.set(backX + 0.48, wallY - 1.2, zOff + 4.1);
      grp.add(alcove);

      for (let yOff = zone.yBase + 2.5; yOff <= zone.yTop + 2.0; yOff += 5.2) {
        const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.15, 0.32), arrowMat);
        lBar.position.set(backX + 0.72, yOff, zOff - 0.34);
        lBar.rotation.x = 0.55;
        const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.15, 0.32), arrowMat);
        rBar.position.set(backX + 0.72, yOff, zOff + 0.34);
        rBar.rotation.x = -0.55;
        grp.add(lBar, rBar);
      }
    }

    // Citadel battlements along top edge
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.0, wallW + 0.8), trimMat);
    cap.position.set(backX + 0.2, zone.yTop + 8.1, 0);
    grp.add(cap);
    for (let zOff = -wallW * 0.46; zOff <= wallW * 0.46; zOff += 5.0) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.4, 2.2), trimMat);
      merlon.position.set(backX + 0.2, zone.yTop + 9.2, zOff);
      grp.add(merlon);
    }

    return grp;
  }

  // ---------------- Level Loading & State Transitions ----------------

  function resetRunnerToPoint(pos) {
    player.x = pos.x;
    player.y = pos.y + 0.08;
    player.z = pos.z;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.yaw = pos.yaw || 0;
    camYaw = player.yaw;
    camOrbitYawOffset = 0;
    player.grounded = true;
    player.groundY = pos.y;
    player.standingPlatformId = null;
    player.jumpsRemaining = 2;
    player.flipTimer = 0;
    player.isSprinting = false;
    player.coyoteTimer = COYOTE_TIME;
    player.jumpBufferTimer = 0;
    player.launchLockTimer = 0;
    player.wallSlideTimer = 0;
    player.wallTouchNormal = null;
    player.boostTimer = 0;
    player.knockTimer = 0;
    player.knockdownTimer = 0;
    player.hitCooldown = 0;
    player.jumpPadCooldown = 0;
    player.squashY = 1;
    player.squashXZ = 1;
    localRig.root.position.set(player.x, player.y, player.z);
    localRig.root.rotation.x = 0;
    localRig.root.scale.set(1, 1, 1);
    localRig.applyPose({ dt: 0.016, t: 0, yaw: player.yaw, speed: 0, anim: "idle" });
  }

  function loadCourseLevel(levelNum) {
    disposeGroupResources(courseGroup);
    movingPlatformMeshes = [];
    crumblingPlatformNodes = [];
    seesawPlatformMeshes = [];
    conveyorPlatformMeshes = [];
    bridgeSegmentNodes = [];
    collapsedPlatformIds = new Set();
    activatedCheckpointIds = new Set();
    spinnerObjects = [];
    pendulumObjects = [];
    pistonObjects = [];
    bumperObjects = [];
    enemyNodes = [];
    defeatedEnemyIds = new Set();
    starObjects = [];
    tntCrateNodes = [];
    vocabOrbNodes = [];
    gateObjects = [];
    choiceWallNodes = [];
    wordSwitchNodes = [];
    boostPadObjects = [];
    jumpPadObjects = [];
    scenicPropBalloons = [];
    finishLockBarrier = null;
    finishCrownMesh = null;
    finishArchSignMat = null;

    currentLevel = Math.max(1, Math.min(6, Math.trunc(levelNum || 1)));
    currentCourse = buildRunnerCourse(currentLevel);

    // Apply level sky, fog & water theme
    const { theme } = currentCourse;
    skyUniforms.uTopColor.value.set(theme.skyTop);
    skyUniforms.uHorizonColor.value.set(theme.skyHorizon);
    scene.fog = new THREE.Fog(theme.fogColor, 68, 250);
    waterMat.color.set(theme.waterColor);

    // Build platforms
    for (const p of currentCourse.platforms) {
      const node = buildPlatformNode(p, theme);
      courseGroup.add(node);
      if (p.kind === "moving") {
        movingPlatformMeshes.push({ mesh: node, platform: p });
      } else if (p.kind === "crumbling" || p.kind === "hex") {
        crumblingPlatformNodes.push({
          mesh: node,
          platform: p,
          state: "solid",
          timer: 0,
          respawnAt: 0,
        });
      }
    }

    // Build wall-jump walls & tower dividers
    for (const wall of currentCourse.walls || []) {
      courseGroup.add(buildWallNode(wall, theme));
    }

    // Build obstacles
    for (const obs of currentCourse.obstacles) {
      if (obs.kind === "spinner") {
        const sp = buildSpinnerNode(obs, theme);
        courseGroup.add(sp.grp);
        spinnerObjects.push(sp);
      } else if (obs.kind === "pendulum") {
        const pd = buildPendulumNode(obs, theme);
        courseGroup.add(pd.grp);
        pendulumObjects.push(pd);
      } else if (obs.kind === "piston") {
        const ps = buildPistonNode(obs, theme);
        courseGroup.add(ps.grp);
        pistonObjects.push(ps);
      } else if (obs.kind === "bumper") {
        const bm = buildBumperNode(obs, theme);
        courseGroup.add(bm.grp);
        bumperObjects.push(bm);
      } else if (obs.kind === "boost") {
        const bp = buildBoostPadNode(obs);
        courseGroup.add(bp.mesh);
        boostPadObjects.push(bp);
      } else if (obs.kind === "jumppad") {
        const jp = buildJumpPadNode(obs);
        courseGroup.add(jp.grp);
        jumpPadObjects.push(jp);
      }
    }

    // Build Crash-style patrolling & charging enemies
    for (const enemy of currentCourse.enemies || []) {
      const en = buildEnemyNode(enemy, theme);
      courseGroup.add(en.grp);
      enemyNodes.push(en);
    }

    // Build collectible stars
    for (const c of currentCourse.collectibles) {
      const st = buildStarCollectible(c);
      courseGroup.add(st.mesh);
      starObjects.push(st);
    }

    // Build 10s countdown TNT math crates
    for (const crate of currentCourse.tntCrates || []) {
      const tc = buildTntCrateNode(crate);
      courseGroup.add(tc.grp);
      tntCrateNodes.push(tc);
    }

    // Build floating German vocab & quick-tip orbs
    for (const orb of currentCourse.vocabOrbs || []) {
      const vo = buildVocabOrbNode(orb);
      courseGroup.add(vo.grp);
      vocabOrbNodes.push(vo);
    }

    // Build question gates (10 per level)
    for (const g of currentCourse.gates) {
      const gn = buildQuestionGateNode(g, theme, currentCourse.gates.length);
      courseGroup.add(gn.grp);
      gateObjects.push(gn);
    }

    // Build in-world destructible Choice Walls
    for (const wall of currentCourse.choiceWalls || []) {
      const cw = buildChoiceWallNode(wall, theme);
      courseGroup.add(cw.grp);
      choiceWallNodes.push(cw);
    }

    // Build in-world Sentence Bridge switches
    for (const ws of currentCourse.wordSwitches || []) {
      const wn = buildWordSwitchNode(ws, theme);
      courseGroup.add(wn.grp);
      wordSwitchNodes.push(wn);
    }

    // Build finish crown arch
    courseGroup.add(buildFinishArchNode(currentCourse));

    // Floating scenic islands & clouds
    courseGroup.add(buildScenicEnvironment(currentCourse));

    // Build 2D vertical climbing citadel backdrops
    for (const cz of currentCourse.climbZones || []) {
      courseGroup.add(buildClimbBackdropNode(cz, theme));
    }

    resetRunProgress();
    callbacks.onCourseLoaded?.(currentCourse);
  }

  function resetRunProgress() {
    courseTime = 0;
    runElapsedSec = 0;
    starsCollected = 0;
    bonusScore = 0;
    answeredTaskIds = new Set();
    bridgeStepsByTask = new Map();
    lockedSwitchPlateIds = new Set();
    choiceWallMissedTasks = new Set();
    wordBridgeMissedTasks = new Set();
    lastSteppedPlateId = null;
    wordBridgeCooldown = 0;
    reportedApproachKey = "";
    collectedStarIds = new Set();
    collapsedPlatformIds = new Set();
    activatedCheckpointIds = new Set();
    defeatedEnemyIds = new Set();
    masteryPendingCount = 0;
    activeGateIndex = null;
    activeClimbZone = null;
    if (reportedClimbZoneId !== null) {
      reportedClimbZoneId = null;
      callbacks.onClimbZoneChange?.(null);
    }
    finishReachedSent = false;
    tntFocusCrateId = null;
    tntBlastFlight = { active: false, timer: 0, crateId: null };
    camYaw = currentCourse.spawn.yaw || 0;
    camOrbitYawOffset = 0;
    camOrbitPitchOffset = 0;
    hitstopTimer = 0;
    shakeTrauma = 0;
    mobileSprintHeld = false;
    player.slapCooldown = 0;
    player.knockdownTimer = 0;
    player.stamina = STAMINA_MAX;
    player.staminaRegenDelay = 0;
    player.staminaOverchargeTimer = 0;

    if (!currentCourse) return;
    checkpointPos = {
      x: currentCourse.spawn.x,
      y: currentCourse.spawn.y,
      z: currentCourse.spawn.z,
      yaw: currentCourse.spawn.yaw || 0,
    };
    resetRunnerToPoint(checkpointPos);

    for (const cp of crumblingPlatformNodes) {
      cp.state = "solid";
      cp.timer = 0;
      cp.respawnAt = 0;
      cp.mesh.visible = true;
      cp.mesh.position.set(
        cp.platform.x,
        cp.platform.kind === "hex" ? cp.platform.y - cp.platform.thickness * 0.5 : cp.platform.y,
        cp.platform.z,
      );
    }
    for (const bseg of bridgeSegmentNodes) {
      bseg.mesh.visible = false;
      bseg.mesh.scale.set(1, 1, 1);
    }
    for (const cw of choiceWallNodes) {
      cw.shattered = false;
      cw.grp.visible = true;
      for (const p of cw.panels) {
        p.mesh.visible = true;
        p.flashTimer = 0;
        p.mat.emissive.set("#000000");
        p.mat.emissiveIntensity = 0;
      }
    }
    for (const wn of wordSwitchNodes) {
      for (const pl of wn.plates) {
        pl.locked = false;
        pl.flashTimer = 0;
        pl.topMesh.position.y = 0.08;
        pl.topMat.emissive.set("#1d4ed8");
        pl.topMat.emissiveIntensity = 0.25;
      }
    }
    for (const en of enemyNodes) {
      en.defeatedUntil = 0;
      en.flyTimer = 0;
      en.grp.visible = true;
      en.grp.rotation.set(0, en.enemy.yaw || 0, 0);
      en.grp.scale.set(1, 1, 1);
    }
    for (const st of starObjects) {
      st.collected = false;
      st.mesh.visible = true;
    }
    for (const tc of tntCrateNodes) {
      tc.state = "ready";
      tc.cooldownUntil = 0;
      tc.grp.visible = true;
      tc.grp.scale.set(1, 1, 1);
      tc.sparkMesh.visible = true;
    }
    for (const vo of vocabOrbNodes) {
      vo.collected = false;
      vo.grp.visible = true;
    }
    for (const gn of gateObjects) {
      gn.unlocked = false;
      gn.barrierGroup.visible = gn.gate.interactionMode !== "choice_wall";
    }
    refreshLocalizedTextures();
    snapCameraBehindPlayer();
    emitProgressUpdate();
  }

  function applyGateSignTexture(gn) {
    if (!currentCourse || !gn) return;
    const totalGates = currentCourse.gates.length;
    const tex = gn.unlocked
      ? createBannerTexture(
          t("signGateOpenMain", { idx: gn.gate.index + 1, total: totalGates }),
          t("signGateOpenSub"),
          "#133b27",
          "#5ef28c",
        )
      : createBannerTexture(
          t("signGateMain", { idx: gn.gate.index + 1, total: totalGates }),
          t("signGateSub"),
          "#18221e",
          currentCourse.theme.accentColor,
        );
    tex.userData.ownedByCourse = true;
    if (gn.signMat.map?.userData?.ownedByCourse) gn.signMat.map.dispose();
    gn.signMat.map = tex;
    gn.signMat.emissiveMap = tex;
    gn.signMat.needsUpdate = true;
  }

  function syncFinishBarrierVisuals() {
    if (!finishLockBarrier || !currentCourse) return;
    const gatesDone = answeredTaskIds.size >= currentCourse.gates.length;
    const unlocked = gatesDone && masteryPendingCount <= 0;
    finishLockBarrier.visible = !unlocked;
    if (finishArchSignMat) {
      const sub = unlocked
        ? t("signFinishOpenSub")
        : gatesDone && masteryPendingCount > 0
          ? t("signFinishMasterySub", { left: masteryPendingCount })
          : t("signFinishProgressSub", { done: answeredTaskIds.size, total: currentCourse.gates.length });
      const tex = createBannerTexture(
        unlocked ? t("signFinishOpenMain") : t("signFinishLockedMain"),
        sub,
        unlocked ? "#133b27" : "#18221e",
        unlocked ? "#5ef28c" : "#f4c44e",
      );
      tex.userData.ownedByCourse = true;
      if (finishArchSignMat.map?.userData?.ownedByCourse) finishArchSignMat.map.dispose();
      finishArchSignMat.map = tex;
      finishArchSignMat.emissiveMap = tex;
      finishArchSignMat.needsUpdate = true;
    }
  }

  function refreshLocalizedTextures() {
    for (const gn of gateObjects) {
      applyGateSignTexture(gn);
    }
    if (currentCourse) {
      for (const cw of choiceWallNodes) {
        const tex = createWideSignTexture(cw.wall.promptDe, t("signChoiceWallSub"), "#141d1a", currentCourse.theme.accentColor);
        tex.userData.ownedByCourse = true;
        if (cw.signMat.map?.userData?.ownedByCourse) cw.signMat.map.dispose();
        cw.signMat.map = tex;
        cw.signMat.emissiveMap = tex;
        cw.signMat.needsUpdate = true;
      }
      for (const wn of wordSwitchNodes) {
        const tex = createWideSignTexture(wn.ws.promptDe, t("signSentenceBridgeSub"), "#141d1a", "#5ef28c");
        tex.userData.ownedByCourse = true;
        if (wn.signMat.map?.userData?.ownedByCourse) wn.signMat.map.dispose();
        wn.signMat.map = tex;
        wn.signMat.emissiveMap = tex;
        wn.signMat.needsUpdate = true;
      }
    }
    syncFinishBarrierVisuals();
  }

  function unlockGate(gateIndex) {
    const gn = gateObjects.find((item) => item.gate.index === gateIndex);
    if (!gn || gn.unlocked) return;
    gn.unlocked = true;
    answeredTaskIds.add(gn.gate.taskId);
    gn.barrierGroup.visible = false;
    const cw = choiceWallNodes.find((item) => item.wall.gateIndex === gateIndex);
    if (cw) {
      cw.shattered = true;
      for (const p of cw.panels) p.mesh.visible = false;
    }
    const wn = wordSwitchNodes.find((item) => item.ws.gateIndex === gateIndex);
    if (wn) {
      bridgeStepsByTask.set(gn.gate.taskId, wn.ws.correctOrder.length);
      for (const bseg of bridgeSegmentNodes) {
        if (bseg.taskId === gn.gate.taskId) bseg.mesh.visible = true;
      }
    }

    // Checkpoint advances safely to this gate plaza!
    checkpointPos = {
      x: gn.gate.x,
      y: gn.gate.y + 0.12,
      z: gn.gate.z,
      yaw: gn.gate.yaw || 0,
    };

    applyGateSignTexture(gn);

    spawnParticleBurst(gn.gate.x, gn.gate.y + 1.8, gn.gate.z, 26, "#ff9f2e", 7.8, 0.72, 1.35);
    soundFX.playGateUnlock();
    activeGateIndex = null;
    syncFinishBarrierVisuals();
    emitProgressUpdate();
  }

  function emitProgressUpdate() {
    if (!currentCourse) return;
    const trackProg = sampleCourseTrackProgress(currentCourse, player.x, player.z);
    callbacks.onHudUpdate?.({
      level: currentCourse.level,
      title: currentCourse.title,
      topicDe: currentCourse.topicDe,
      topicEn: currentCourse.topicEn,
      progressPct: trackProg.progressPct,
      gateMarkers: currentCourse.gates.map((g) => g.progressPct),
      elapsedSec: runElapsedSec,
      starsCollected,
      totalStars: starObjects.length,
      bonusScore,
      answeredCount: answeredTaskIds.size,
      totalGates: currentCourse.gates.length,
      canCrossFinish: answeredTaskIds.size >= currentCourse.gates.length && masteryPendingCount <= 0,
      masteryPendingCount,
      tntDefusedCount: tntCrateNodes.filter((n) => n.state === "defused").length,
      tntCratesCount: tntCrateNodes.length,
      vocabCollectedCount: vocabOrbNodes.filter((n) => n.collected).length,
      vocabOrbsCount: vocabOrbNodes.length,
      autoRun,
      slapEnabled,
      slapCooldownFrac: player.slapCooldown > 0 ? Math.min(1, player.slapCooldown / SLAP_COOLDOWN_SEC) : 0,
      knockdown: player.knockdownTimer > 0,
      stamina: Math.round(player.stamina),
      staminaOvercharge: player.staminaOverchargeTimer > 0,
      sprinting: player.isSprinting,
      jumpsRemaining: player.jumpsRemaining,
    });
  }

  // ---------------- Input Bindings ----------------

  function triggerJumpInput() {
    if (gameState !== "playing") return;
    player.jumpBufferTimer = JUMP_BUFFER_TIME;
    jumpHeld = true;
  }

  function releaseJumpInput() {
    jumpHeld = false;
    if (gameState === "playing" && player.launchLockTimer <= 0 && player.vy > 3.2) {
      player.vy *= 0.52;
    }
  }

  const onKeyDown = (e) => {
    const tag = e.target instanceof Element ? e.target.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (document.querySelector("dialog[open]")) return;

    const code = e.code;
    keys.add(code);

    if (gameState === "playing") {
      if (code === "Space" || code === "KeyK") {
        e.preventDefault();
        if (!e.repeat) triggerJumpInput();
      } else if (code === "KeyR" && !e.repeat) {
        autoRun = !autoRun;
        emitProgressUpdate();
      }
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
    if (e.code === "Space" || e.code === "KeyK") {
      releaseJumpInput();
    }
  };

  const onWindowBlur = () => {
    keys.clear();
    joyX = 0;
    joyY = 0;
    jumpHeld = false;
  };

  const onPointerDown = (e) => {
    if (gameState !== "playing") return;
    if (camPointerId !== null) return;
    camPointerId = e.pointerId;
    draggingCam = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  };

  const onPointerMove = (e) => {
    if (!draggingCam || e.pointerId !== camPointerId || gameState !== "playing") return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    camOrbitYawOffset = wrapAnglePi(camOrbitYawOffset - dx * 0.0058);
    camOrbitPitchOffset = Math.max(-0.25, Math.min(0.45, camOrbitPitchOffset + dy * 0.0038));
  };

  const onPointerUp = (e) => {
    if (e.pointerId === camPointerId || e.pointerId === undefined) {
      draggingCam = false;
      camPointerId = null;
    }
  };

  const onResize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("resize", onResize);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // ---------------- Simulation Tick ----------------

  function stepCourseVisuals(t, dt = 0.016) {
    for (const mp of movingPlatformMeshes) {
      const tr = getPlatformTransformAt(mp.platform, t);
      mp.mesh.position.set(tr.x, tr.y, tr.z);
    }
    for (const ss of seesawPlatformMeshes) {
      ss.mesh.rotation.z = getSeesawAngle(ss.platform, t);
    }
    for (const cv of conveyorPlatformMeshes) {
      const dirSign = (cv.platform.conveyorSpeed || 0) >= 0 ? 1 : -1;
      const spd = Math.abs(cv.platform.conveyorSpeed || 5.0);
      const len = cv.platform.length;
      const count = cv.chevrons.length;
      for (let i = 0; i < count; i++) {
        const phase = ((i / count) + (t * spd * dirSign) / len) % 1;
        const norm = phase < 0 ? phase + 1 : phase;
        cv.chevrons[i].position.z = (0.5 - norm) * (len - 1.6);
      }
    }
    for (const cp of crumblingPlatformNodes) {
      const baseY = cp.platform.kind === "hex" ? cp.platform.y - cp.platform.thickness * 0.5 : cp.platform.y;
      if (cp.state === "shaking") {
        cp.mesh.visible = true;
        cp.mesh.position.set(
          cp.platform.x + Math.sin(t * 58) * 0.09,
          baseY - 0.05,
          cp.platform.z + Math.cos(t * 52) * 0.09,
        );
      } else if (cp.state === "collapsed") {
        cp.mesh.visible = false;
      } else {
        cp.mesh.visible = true;
        cp.mesh.position.set(cp.platform.x, baseY, cp.platform.z);
      }
    }
    for (const cw of choiceWallNodes) {
      for (const p of cw.panels) {
        if (p.flashTimer > 0) {
          p.flashTimer = Math.max(0, p.flashTimer - dt);
          p.mat.emissive.set("#ff1744");
          p.mat.emissiveIntensity = 0.85 * (p.flashTimer / 0.65);
          p.mesh.position.x = p.panel.localX + Math.sin(t * 55) * 0.14;
        } else {
          p.mat.emissive.set("#000000");
          p.mat.emissiveIntensity = 0;
          p.mesh.position.x = p.panel.localX;
        }
      }
    }
    for (const wn of wordSwitchNodes) {
      for (const pl of wn.plates) {
        if (pl.locked) {
          pl.topMat.emissive.set("#22c55e");
          pl.topMat.emissiveIntensity = 0.72;
          pl.topMesh.position.y = 0.02;
        } else if (pl.flashTimer > 0) {
          pl.flashTimer = Math.max(0, pl.flashTimer - dt);
          pl.topMat.emissive.set("#ef4444");
          pl.topMat.emissiveIntensity = 0.9;
        } else {
          pl.topMat.emissive.set("#1d4ed8");
          pl.topMat.emissiveIntensity = 0.28 + Math.sin(t * 3.5) * 0.08;
          pl.topMesh.position.y = 0.08;
        }
      }
    }
    for (const en of enemyNodes) {
      if (en.flyTimer > 0) {
        en.flyTimer = Math.max(0, en.flyTimer - dt);
        en.grp.visible = true;
        en.grp.position.x += en.flyVx * dt;
        en.grp.position.y += en.flyVy * dt;
        en.grp.position.z += en.flyVz * dt;
        en.flyVy -= 26 * dt;
        en.grp.rotation.x += dt * 11;
        en.grp.rotation.z += dt * 13;
        continue;
      }
      if (defeatedEnemyIds.has(en.enemy.id)) {
        if (t >= en.defeatedUntil) {
          defeatedEnemyIds.delete(en.enemy.id);
          en.grp.visible = true;
          en.grp.rotation.set(0, en.enemy.yaw || 0, 0);
          en.grp.scale.set(1, 1, 1);
          spawnParticleBurst(en.enemy.x, en.enemy.y + 0.5, en.enemy.z, 8, "#ffffff", 3.5, 0.35, 0.8);
        } else {
          en.grp.visible = false;
          continue;
        }
      }
      const es = getEnemyStateAt(en.enemy, t);
      en.grp.visible = true;
      en.grp.position.set(es.x, es.y, es.z);
      en.grp.rotation.set(0, es.yaw, 0);
      if (en.enemy.kind === "roller_golem") {
        en.bodyPivot.position.y = 0.9;
        en.bodyPivot.rotation.x -= dt * (es.charging ? 8.8 : 5.4);
        en.bodyPivot.rotation.z = 0;
      } else if (en.enemy.kind === "hopper_slime") {
        const stretch = 1 + Math.min(0.28, (es.y - en.enemy.y) * 0.14);
        en.bodyPivot.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
        en.bodyPivot.position.y = 0;
        en.bodyPivot.rotation.z = Math.sin(t * 7 + en.enemy.phase) * 0.06;
      } else {
        en.bodyPivot.position.y = Math.abs(Math.sin(t * (es.charging ? 14 : 9) + en.enemy.phase)) * 0.14;
        en.bodyPivot.rotation.z = Math.sin(t * 9 + en.enemy.phase) * 0.08;
      }
    }
    for (const sp of spinnerObjects) {
      sp.armPivot.rotation.y = -getSpinnerAngle(sp.obs, t);
    }
    for (const pd of pendulumObjects) {
      const hp = getPendulumHammerPos(pd.obs, t);
      pd.swingPivot.rotation.z = hp.swingAngle;
    }
    for (const ps of pistonObjects) {
      const pState = getPistonStateAt(ps.obs, t);
      ps.headGroup.position.x = pState.headLat;
      const rodLen = Math.max(0.4, Math.abs(pState.headLat - pState.restLat));
      ps.rodMesh.position.x = (pState.restLat + pState.headLat) * 0.5;
      ps.rodMesh.scale.y = rodLen;
    }
    for (const bm of bumperObjects) {
      if (bm.popTimer > 0) {
        bm.popTimer = Math.max(0, bm.popTimer - dt);
        const s = 1 + Math.sin((bm.popTimer / 0.25) * Math.PI) * 0.26;
        bm.grp.scale.set(s, 1 / Math.sqrt(s), s);
      } else {
        bm.grp.scale.set(1, 1, 1);
      }
    }
    for (const jp of jumpPadObjects) {
      if (jp.popTimer > 0) {
        jp.popTimer = Math.max(0, jp.popTimer - dt);
        const bounce = Math.sin((jp.popTimer / 0.32) * Math.PI);
        jp.padPlate.position.y = 0.35 + bounce * 0.72;
        const s = 1 + bounce * 0.22;
        jp.padPlate.scale.set(s, 1 + bounce * 0.35, s);
      } else {
        jp.padPlate.position.y = 0.35 + Math.sin(t * 4.5) * 0.06;
        jp.padPlate.scale.set(1, 1, 1);
      }
    }
    for (const st of starObjects) {
      if (st.collected) continue;
      st.mesh.rotation.y = t * 2.4 + st.data.z * 0.2;
      st.mesh.position.y = st.data.y + Math.sin(t * 3.1 + st.data.z * 0.3) * 0.14;
    }
    for (const tc of tntCrateNodes) {
      if (tc.state === "cooldown") {
        tc.grp.visible = false;
        continue;
      }
      tc.grp.visible = true;
      if (tc.state === "ready") {
        const pulse = 1 + Math.sin(t * 7.0 + tc.crate.x) * 0.04;
        tc.grp.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
        tc.sparkMesh.visible = true;
        tc.sparkMesh.rotation.y = t * 6.5;
        tc.sparkMesh.scale.setScalar(0.85 + Math.abs(Math.sin(t * 14)) * 0.55);
      } else if (tc.state === "active") {
        const shakeP = 1.06 + Math.sin(t * 28) * 0.06;
        tc.grp.scale.set(shakeP, 1.98 - shakeP, shakeP);
        tc.sparkMesh.visible = true;
        tc.sparkMesh.rotation.y = t * 14;
        tc.sparkMesh.scale.setScalar(1.4 + Math.abs(Math.sin(t * 24)) * 0.45);
        if (Math.random() < 0.35) {
          spawnParticleBurst(tc.crate.x, tc.crate.y + tc.crate.height + 0.15, tc.crate.z, 1, "#ff9f2e", 3.2, 0.28, 0.85);
        }
      }
    }
    for (const vo of vocabOrbNodes) {
      if (vo.collected) continue;
      vo.grp.visible = true;
      vo.grp.position.y = vo.data.y + Math.sin(t * 2.8 + vo.data.x) * 0.22;
      vo.coreMesh.rotation.y = t * 2.1;
      vo.ringMesh.rotation.z = t * 2.9;
    }
    if (finishCrownMesh) {
      finishCrownMesh.rotation.y = t * 1.4;
      finishCrownMesh.position.y = 7.2 + Math.sin(t * 2.2) * 0.18;
    }
    for (const b of scenicPropBalloons) {
      b.mesh.position.y = b.baseY + Math.sin(t * 0.8 + b.phase) * 0.45;
    }
  }

  function stepParticles(dt) {
    let anyChanged = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        pDummy.scale.setScalar(0);
        pDummy.updateMatrix();
        particleInst.setMatrixAt(i, pDummy.matrix);
        continue;
      }
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = 1 - p.age / p.life;
      pDummy.position.set(p.x, p.y, p.z);
      pDummy.rotation.set(p.age * 7, p.age * 5, 0);
      pDummy.scale.setScalar(p.scale * frac);
      pDummy.updateMatrix();
      particleInst.setMatrixAt(i, pDummy.matrix);
    }
    if (anyChanged) {
      particleInst.instanceMatrix.needsUpdate = true;
    }
  }

  let hudBroadcastAccum = 0;

  function stepGameplay(dt, nowMs) {
    if (!currentCourse) return;

    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      return;
    }

    courseTime += dt;
    runElapsedSec += dt;

    // 1.4-second visible TNT Explosion Flight before returning to checkpoint
    if (tntBlastFlight.active) {
      tntBlastFlight.timer -= dt;
      player.vy += GRAVITY * dt;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.z += player.vz * dt;
      player.knockdownTimer = Math.max(player.knockdownTimer, tntBlastFlight.timer);
      player.knockTimer = player.knockdownTimer;
      if (Math.random() < 0.7) {
        spawnParticleBurst(player.x, player.y + 0.5, player.z, 2, Math.random() < 0.5 ? "#ff5a1f" : "#ffd54f", 3.4, 0.45, 1.0);
      }
      localRig.root.position.set(player.x, player.y, player.z);
      localRig.root.rotation.x += dt * 9.5;
      localRig.applyPose({ dt, t: courseTime, yaw: player.yaw, speed: Math.hypot(player.vx, player.vz), anim: "tumble", jumpY: 2 });
      if (tntBlastFlight.timer <= 0) {
        tntBlastFlight.active = false;
        localRig.root.rotation.set(0, 0, 0);
        resetRunnerToPoint(checkpointPos);
        snapCameraBehindPlayer();
        callbacks.onCheckpointRespawn?.();
        emitProgressUpdate();
      }
      return;
    }

    // Check if runner entered/exited a 2D Side-View Vertical Climb Zone (Dead Cells style!)
    const prevClimbZone = activeClimbZone;
    activeClimbZone = getActiveClimbZone(currentCourse, player.x, player.y, player.z);
    const nextClimbId = activeClimbZone ? activeClimbZone.id : null;
    if (nextClimbId !== reportedClimbZoneId) {
      reportedClimbZoneId = nextClimbId;
      callbacks.onClimbZoneChange?.(activeClimbZone);
      if (!prevClimbZone && activeClimbZone) {
        camOrbitYawOffset = 0;
        camOrbitPitchOffset = 0;
      }
    }

    // Track nearest course heading OR smoothly pivot sideways (+PI/2) for 2D climb sections
    const trackProg = sampleCourseTrackProgress(currentCourse, player.x, player.z);
    if (activeClimbZone) {
      const sideCamYaw = wrapAnglePi(activeClimbZone.yaw + Math.PI * 0.5);
      camYaw = lerpYawAngle(camYaw, sideCamYaw, 1 - Math.exp(-dt * 7.8));
      camOrbitYawOffset = THREE.MathUtils.damp(camOrbitYawOffset, 0, 7.5, dt);
      camOrbitPitchOffset = THREE.MathUtils.damp(camOrbitPitchOffset, 0, 7.5, dt);
    } else if (player.grounded || Math.hypot(player.vx, player.vz) > 1.5) {
      camYaw = lerpYawAngle(camYaw, trackProg.nearestYaw, 1 - Math.exp(-dt * 3.4));
    }

    // Q / E keyboard camera rotation + gentle center damping while running
    const turningCamLeft = !activeClimbZone && keys.has("KeyQ");
    const turningCamRight = !activeClimbZone && keys.has("KeyE");
    if (turningCamLeft) camOrbitYawOffset = wrapAnglePi(camOrbitYawOffset + 2.2 * dt);
    if (turningCamRight) camOrbitYawOffset = wrapAnglePi(camOrbitYawOffset - 2.2 * dt);
    if (!draggingCam && !turningCamLeft && !turningCamRight && (Math.abs(player.vx) > 1 || Math.abs(player.vz) > 1)) {
      camOrbitYawOffset = THREE.MathUtils.damp(camOrbitYawOffset, 0, 1.35, dt);
      camOrbitPitchOffset = THREE.MathUtils.damp(camOrbitPitchOffset, 0, 1.4, dt);
    }
    const effCamYaw = camYaw + camOrbitYawOffset;

    if (player.boostTimer > 0) {
      player.boostTimer = Math.max(0, player.boostTimer - dt);
      if (Math.random() < 0.45) {
        spawnParticleBurst(player.x, player.y + 0.25, player.z, 1, "#5ce6db", 2.4, 0.3, 0.85);
      }
    }
    if (player.staminaOverchargeTimer > 0) {
      player.staminaOverchargeTimer = Math.max(0, player.staminaOverchargeTimer - dt);
    }
    if (player.flipTimer > 0) player.flipTimer = Math.max(0, player.flipTimer - dt);
    if (player.launchLockTimer > 0) player.launchLockTimer = Math.max(0, player.launchLockTimer - dt);
    if (player.wallSlideTimer > 0) {
      player.wallSlideTimer = Math.max(0, player.wallSlideTimer - dt);
      if (player.wallSlideTimer <= 0) player.wallTouchNormal = null;
    }
    if (player.knockTimer > 0) player.knockTimer = Math.max(0, player.knockTimer - dt);
    if (player.knockdownTimer > 0) player.knockdownTimer = Math.max(0, player.knockdownTimer - dt);
    if (player.hitCooldown > 0) player.hitCooldown = Math.max(0, player.hitCooldown - dt);
    if (player.jumpPadCooldown > 0) player.jumpPadCooldown = Math.max(0, player.jumpPadCooldown - dt);
    if (player.slapCooldown > 0) player.slapCooldown = Math.max(0, player.slapCooldown - dt);
    if (player.waveTimer > 0) player.waveTimer = Math.max(0, player.waveTimer - dt);
    if (wordBridgeCooldown > 0) wordBridgeCooldown = Math.max(0, wordBridgeCooldown - dt);

    // Update crumbling & hex platform countdowns & respawns
    for (const cp of crumblingPlatformNodes) {
      if (cp.state === "shaking") {
        cp.timer -= dt;
        if (cp.timer <= 0) {
          cp.state = "collapsed";
          cp.respawnAt = courseTime + (cp.platform.respawnDelay || 2.35);
          collapsedPlatformIds.add(cp.platform.id);
          spawnParticleBurst(cp.platform.x, cp.platform.y - 0.1, cp.platform.z, 10, "#e5a922", 4.5, 0.42, 0.9);
        }
      } else if (cp.state === "collapsed" && courseTime >= cp.respawnAt) {
        cp.state = "solid";
        collapsedPlatformIds.delete(cp.platform.id);
      }
    }

    const isKnockedDown = player.knockdownTimer > 0;

    // Input direction in XZ relative to camera heading (2D Climb Mode maps A/D left-right cleanly!)
    let moveRight = joyX;
    let moveFwd = activeClimbZone ? 0 : joyY;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveRight -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveRight += 1;
    if (!activeClimbZone) {
      if (keys.has("KeyW") || keys.has("ArrowUp")) moveFwd += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) moveFwd -= 1;
    }

    if (autoRun && !activeClimbZone && moveFwd >= 0 && !isKnockedDown) {
      moveFwd = Math.max(moveFwd, 1);
    }
    if (isKnockedDown) {
      moveRight = 0;
      moveFwd = 0;
    }

    const mag = Math.hypot(moveRight, moveFwd);
    if (mag > 1) {
      moveRight /= mag;
      moveFwd /= mag;
    }

    // Shift / Mobile Sprint + Stamina Meter
    const wantSprint = (keys.has("ShiftLeft") || keys.has("ShiftRight") || mobileSprintHeld) && !isKnockedDown;
    const hasMoveInput = mag > 0.12;
    const canSprint = wantSprint && hasMoveInput && (player.stamina > 0.4 || player.staminaOverchargeTimer > 0);
    player.isSprinting = canSprint;

    if (canSprint) {
      if (player.staminaOverchargeTimer <= 0) {
        player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SEC * dt);
        player.staminaRegenDelay = STAMINA_REGEN_DELAY;
      }
      if (player.grounded && Math.random() < 0.35) {
        spawnParticleBurst(player.x, player.y + 0.12, player.z, 1, "#f4c44e", 2.2, 0.25, 0.7);
      }
    } else {
      if (player.staminaRegenDelay > 0) {
        player.staminaRegenDelay = Math.max(0, player.staminaRegenDelay - dt);
      } else if (player.stamina < STAMINA_MAX) {
        player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN_PER_SEC * dt);
      }
    }

    const fwdX = -Math.sin(effCamYaw);
    const fwdZ = -Math.cos(effCamYaw);
    const rightX = Math.cos(effCamYaw);
    const rightZ = -Math.sin(effCamYaw);

    let wishX = rightX * moveRight + fwdX * moveFwd;
    let wishZ = rightZ * moveRight + fwdZ * moveFwd;
    if (activeClimbZone) {
      const zFwd = forwardVec(activeClimbZone.yaw);
      wishX = zFwd.fx * moveRight;
      wishZ = zFwd.fz * moveRight;
    }
    const topSpeed =
      player.boostTimer > 0
        ? BOOST_RUN_SPEED
        : canSprint
          ? SPRINT_RUN_SPEED
          : BASE_RUN_SPEED;

    // Sample surface beneath player BEFORE integrating XZ + Y for ice traction, conveyor belts & seesaw drift
    const surfNow = sampleCourseSurfaceAt(
      currentCourse,
      player.x,
      player.y,
      player.z,
      PLAYER_RADIUS,
      courseTime,
      collapsedPlatformIds,
      bridgeStepsByTask,
    );

    const isIceGrounded = Boolean(player.grounded && surfNow && surfNow.friction < 0.5);
    const accel = isKnockedDown
      ? 0.95
      : player.knockTimer > 0
        ? 1.75
        : isIceGrounded
          ? 2.4
          : player.grounded
            ? 26
            : 14.5;
    const targetVx = wishX * topSpeed;
    const targetVz = wishZ * topSpeed;
    player.vx = THREE.MathUtils.damp(player.vx, targetVx, accel, dt);
    player.vz = THREE.MathUtils.damp(player.vz, targetVz, accel, dt);

    // Jump buffering + coyote time + mid-air Double Jump!
    if (player.grounded) {
      player.coyoteTimer = COYOTE_TIME;
      player.jumpsRemaining = 2;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }
    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }
    if (!isKnockedDown && player.jumpBufferTimer > 0) {
      if (player.coyoteTimer > 0) {
        player.vy = JUMP_VELOCITY;
        player.grounded = false;
        player.standingPlatformId = null;
        player.coyoteTimer = 0;
        player.jumpsRemaining = 1;
        player.jumpBufferTimer = 0;
        player.squashY = 1.24;
        player.squashXZ = 0.84;
        spawnParticleBurst(player.x, player.y + 0.05, player.z, 6, "#ffffff", 3.2, 0.36, 0.75);
        soundFX.playJump();
      } else if (player.wallSlideTimer > 0 && player.wallTouchNormal) {
        const wn = player.wallTouchNormal;
        player.vy = 14.8;
        player.vx = wn.nx * 11.4;
        player.vz = wn.nz * 11.4;
        player.grounded = false;
        player.standingPlatformId = null;
        player.jumpsRemaining = 1;
        player.jumpBufferTimer = 0;
        player.launchLockTimer = 0.22;
        player.wallSlideTimer = 0;
        player.wallTouchNormal = null;
        player.flipTimer = 0.34;
        player.squashY = 1.3;
        player.squashXZ = 0.8;
        spawnParticleBurst(player.x, player.y + 0.65, player.z, 14, "#5ce6db", 5.8, 0.42, 0.95);
        soundFX.playDoubleJump();
      } else if (player.jumpsRemaining > 0) {
        player.vy = DOUBLE_JUMP_VELOCITY;
        player.grounded = false;
        player.standingPlatformId = null;
        player.jumpsRemaining = 0;
        player.jumpBufferTimer = 0;
        player.flipTimer = 0.42;
        player.squashY = 1.28;
        player.squashXZ = 0.82;
        spawnParticleBurst(player.x, player.y + 0.1, player.z, 12, "#5ce6db", 4.8, 0.4, 0.9);
        soundFX.playDoubleJump();
      }
    }

    // Gravity
    player.vy += GRAVITY * dt;
    if (player.vy < -28) player.vy = -28;

    const prevPlayerY = player.y;
    const carryVx = player.grounded && surfNow ? surfNow.carryVx : 0;
    const carryVz = player.grounded && surfNow ? surfNow.carryVz : 0;
    const carryVy = player.grounded && surfNow ? (surfNow.carryVy || 0) : 0;

    player.x += (player.vx + carryVx) * dt;
    player.z += (player.vz + carryVz) * dt;
    player.y += (player.vy + carryVy) * dt;

    // Keep runner softly aligned to center climbing plane during 2D side-view ascent
    if (activeClimbZone && !isKnockedDown) {
      const cLoc = worldToLocalXZ(player.x, player.z, activeClimbZone.x, activeClimbZone.z, activeClimbZone.yaw);
      const maxLat = activeClimbZone.corridorWidth * 0.42;
      const dampedLx = Math.max(-maxLat, Math.min(maxLat, THREE.MathUtils.damp(cLoc.lx, 0, 4.5, dt)));
      const aligned = localToWorldXZ(dampedLx, cLoc.lz, activeClimbZone.x, activeClimbZone.z, activeClimbZone.yaw);
      player.x = aligned.wx;
      player.z = aligned.wz;
    }

    // Solid Wall Collision + Dead-Cells / Celeste Wall-Slide
    for (let pass = 0; pass < 2; pass++) {
      const wHit = evaluateWallCollisions(
        currentCourse,
        player.x,
        player.y,
        player.z,
        PLAYER_RADIUS,
        PLAYER_HEIGHT,
      );
      if (!wHit) break;
      player.x = wHit.resolvedX;
      player.z = wHit.resolvedZ;
      const vIn = player.vx * wHit.nx + player.vz * wHit.nz;
      if (vIn < 0) {
        player.vx -= wHit.nx * vIn;
        player.vz -= wHit.nz * vIn;
      }
      if (!player.grounded && wHit.canWallJump && !isKnockedDown && player.vy < 4.5) {
        player.wallTouchNormal = { nx: wHit.nx, nz: wHit.nz };
        player.wallSlideTimer = 0.16;
        if (player.vy < -4.6) {
          player.vy = -4.6;
        }
        if (Math.random() < 0.35) {
          spawnParticleBurst(player.x - wHit.nx * 0.25, player.y + 0.7, player.z - wHit.nz * 0.25, 1, "#5ce6db", 2.0, 0.24, 0.7);
        }
      }
    }

    // In-World Choice Wall Collisions (SAMR Modification M: break right door or bounce back!)
    const wallHit = evaluateChoiceWallCollisions(
      currentCourse,
      player.x,
      player.y,
      player.z,
      PLAYER_RADIUS,
      answeredTaskIds,
    );
    if (wallHit) {
      if (wallHit.isCorrect) {
        const firstAttempt = !choiceWallMissedTasks.has(wallHit.wall.taskId);
        unlockGate(wallHit.wall.gateIndex);
        bonusScore += 150;
        player.boostTimer = Math.max(player.boostTimer, 1.35);
        shakeTrauma = Math.max(shakeTrauma, 0.35);
        spawnParticleBurst(wallHit.wall.x, wallHit.wall.y + 1.8, wallHit.wall.z, 28, "#5ef28c", 8.5, 0.72, 1.25);
        soundFX.playWallShatter();
        callbacks.onInWorldGateResult?.({
          mode: "choice_wall",
          gateIndex: wallHit.wall.gateIndex,
          taskId: wallHit.wall.taskId,
          correct: true,
          firstAttempt,
          chosen: wallHit.panel.optionText,
          wall: wallHit.wall,
        });
      } else if (player.hitCooldown <= 0) {
        const firstAttempt = !choiceWallMissedTasks.has(wallHit.wall.taskId);
        choiceWallMissedTasks.add(wallHit.wall.taskId);
        player.vx = wallHit.knockVx;
        player.vy = wallHit.knockVy;
        player.vz = wallHit.knockVz;
        player.grounded = false;
        player.knockTimer = 0.48;
        player.hitCooldown = 0.5;
        shakeTrauma = 0.75;
        const cwNode = choiceWallNodes.find((c) => c.wall.id === wallHit.wall.id);
        const pNode = cwNode?.panels.find((pn) => pn.panel.id === wallHit.panel.id);
        if (pNode) pNode.flashTimer = 0.65;
        spawnParticleBurst(player.x, player.y + 1.0, player.z, 18, "#ef4444", 7.0, 0.55, 1.1);
        soundFX.playBrickBounce();
        callbacks.onInWorldGateResult?.({
          mode: "choice_wall",
          gateIndex: wallHit.wall.gateIndex,
          taskId: wallHit.wall.taskId,
          correct: false,
          firstAttempt,
          chosen: wallHit.panel.optionText,
          wall: wallHit.wall,
        });
      }
    }

    // Enforce rotated Question Gates as solid checkpoints & Finish Arch barrier
    const gateCheck = evaluateCourseGates(currentCourse, player.z, player.x, answeredTaskIds, player.y);

    if (gateCheck.blockingGate) {
      const bg = gateCheck.blockingGate;
      const gLoc = worldToLocalXZ(player.x, player.z, bg.x, bg.z, bg.yaw);
      if (
        bg.interactionMode !== "choice_wall" &&
        Math.abs(gLoc.lx) <= bg.width * 0.65 &&
        Math.abs(player.y - bg.y) <= 4.0 &&
        gLoc.lz < 0.85 &&
        gLoc.lz > -3.5
      ) {
        const clamped = localToWorldXZ(gLoc.lx, 0.85, bg.x, bg.z, bg.yaw);
        player.x = clamped.wx;
        player.z = clamped.wz;
        const gFx = -Math.sin(bg.yaw || 0);
        const gFz = -Math.cos(bg.yaw || 0);
        const vFwd = player.vx * gFx + player.vz * gFz;
        if (vFwd > 0) {
          player.vx -= gFx * vFwd;
          player.vz -= gFz * vFwd;
        }
      }
    }

    // Trigger question dialog when entering modal gate trigger zone!
    if (gateCheck.triggeredGate && activeGateIndex !== gateCheck.triggeredGate.index) {
      activeGateIndex = gateCheck.triggeredGate.index;
      const tg = gateCheck.triggeredGate;
      const gFx = -Math.sin(tg.yaw || 0);
      const gFz = -Math.cos(tg.yaw || 0);
      checkpointPos = {
        x: tg.x - gFx * 1.4,
        y: tg.y + 0.12,
        z: tg.z - gFz * 1.4,
        yaw: tg.yaw || 0,
      };
      player.vx = 0;
      player.vz = 0;
      soundFX.playGateTrigger();
      callbacks.onReachQuestionGate?.(tg, currentCourse);
      return;
    }

    // Block crossing Finish line until ALL gates are answered!
    if (!gateCheck.canCrossFinish) {
      const f = currentCourse.finish;
      const fLoc = worldToLocalXZ(player.x, player.z, f.x, f.z, f.yaw);
      if (
        Math.abs(fLoc.lx) <= f.width * 0.65 &&
        Math.abs(player.y - f.y) <= 4.5 &&
        fLoc.lz < 1.1 &&
        fLoc.lz > -4.0
      ) {
        const clamped = localToWorldXZ(fLoc.lx, 1.1, f.x, f.z, f.yaw);
        player.x = clamped.wx;
        player.z = clamped.wz;
        const fFx = -Math.sin(f.yaw || 0);
        const fFz = -Math.cos(f.yaw || 0);
        const vFwd = player.vx * fFx + player.vz * fFz;
        if (vFwd > 0) {
          player.vx -= fFx * vFwd;
          player.vz -= fFz * vFwd;
        }
      }
    }

    // Land & surface tracking (clean top-down landing so stacked 2D ledges allow jumping up from underneath, plus Y-elevator tracking!)
    const surfAfter = sampleCourseSurfaceAt(
      currentCourse,
      player.x,
      player.y,
      player.z,
      PLAYER_RADIUS,
      courseTime,
      collapsedPlatformIds,
      bridgeStepsByTask,
    );
    const wasGrounded = player.grounded;
    const isElevatorPlat = Boolean(
      surfAfter &&
      surfAfter.platform.kind === "moving" &&
      surfAfter.platform.moveAxis === "y",
    );
    const isElevatorCatch = Boolean(
      isElevatorPlat &&
      surfAfter &&
      (player.standingPlatformId === surfAfter.platform.id ||
        (player.vy <= 1.5 && prevPlayerY >= surfAfter.surfaceY - 0.55)),
    );
    const topDownTolerance =
      surfAfter && (surfAfter.platform.kind === "ramp" || surfAfter.platform.kind === "seesaw")
        ? 0.65
        : 0.42;
    const crossedTopDown = Boolean(
      surfAfter &&
      player.vy <= 0 &&
      prevPlayerY >= surfAfter.surfaceY - topDownTolerance &&
      player.y <= surfAfter.surfaceY + 0.36,
    );
    if (surfAfter && (crossedTopDown || isElevatorCatch)) {
      if (!wasGrounded && player.vy < -5.5) {
        player.squashY = 0.78;
        player.squashXZ = 1.18;
        spawnParticleBurst(player.x, surfAfter.surfaceY + 0.05, player.z, 7, "#f2eadb", 3.4, 0.35, 0.8);
        soundFX.playLand();
      }
      player.y = surfAfter.surfaceY;
      player.vy = 0;
      player.grounded = true;
      player.standingPlatformId = surfAfter.platform.id;
      player.jumpsRemaining = 2;
      player.wallSlideTimer = 0;
      player.wallTouchNormal = null;
      player.groundY = surfAfter.surfaceY;

      // Activate standalone checkpoint pads (e.g. Mid-Climb Checkpoint inside 2D vertical tower!)
      if (
        surfAfter.platform.midClimbCheckpoint &&
        !activatedCheckpointIds.has(surfAfter.platform.id)
      ) {
        activatedCheckpointIds.add(surfAfter.platform.id);
        checkpointPos = {
          x: surfAfter.platform.x,
          y: surfAfter.surfaceY + 0.14,
          z: surfAfter.platform.z,
          yaw: surfAfter.platform.yaw || player.yaw,
        };
        spawnParticleBurst(surfAfter.platform.x, surfAfter.surfaceY + 1.1, surfAfter.platform.z, 22, "#22d3ee", 7.2, 0.62, 1.15);
        soundFX.playGateUnlock();
        callbacks.onMidCheckpoint?.(surfAfter.platform);
      }

      // Trigger crumbling / hex tile countdown if stepped onto solid crumbling or hex platform
      if (surfAfter.platform.kind === "crumbling" || surfAfter.platform.kind === "hex") {
        const cp = crumblingPlatformNodes.find((c) => c.platform.id === surfAfter.platform.id);
        if (cp && cp.state === "solid") {
          cp.state = "shaking";
          cp.timer = cp.platform.collapseDelay || 0.6;
          soundFX.playCrumble();
        }
      }
    } else {
      player.grounded = false;
      player.standingPlatformId = null;
      player.groundY = surfAfter ? surfAfter.surfaceY : -99;
    }

    // In-World Sentence Bridge Floor Switch Evaluation
    for (const ws of currentCourse.wordSwitches || []) {
      if (
        !answeredTaskIds.has(ws.taskId) &&
        Math.hypot(player.x - ws.courtyardX, player.z - ws.courtyardZ) <= 9.5 &&
        Math.abs(player.y - ws.courtyardY) <= 2.5
      ) {
        const { fx, fz } = forwardVec(ws.yaw);
        checkpointPos = {
          x: ws.courtyardX - fx * 4.5,
          y: ws.courtyardY + 0.12,
          z: ws.courtyardZ - fz * 4.5,
          yaw: ws.yaw || 0,
        };
      }
    }

    const stepHit =
      player.grounded && wordBridgeCooldown <= 0
        ? evaluateWordSwitchStep(currentCourse, player.x, player.y, player.z, PLAYER_RADIUS, bridgeStepsByTask)
        : null;
    if (!stepHit) {
      if (!player.grounded || !evaluateWordSwitchStep(currentCourse, player.x, player.y, player.z, PLAYER_RADIUS, bridgeStepsByTask)) {
        lastSteppedPlateId = null;
      }
    } else if (stepHit.plate.id !== lastSteppedPlateId && !lockedSwitchPlateIds.has(stepHit.plate.id)) {
      lastSteppedPlateId = stepHit.plate.id;
      const wn = wordSwitchNodes.find((item) => item.ws.id === stepHit.wordSwitch.id);
      const pNode = wn?.plates.find((item) => item.plate.id === stepHit.plate.id);
      if (stepHit.matched) {
        const nextStep = stepHit.stepIndex + 1;
        bridgeStepsByTask.set(stepHit.wordSwitch.taskId, nextStep);
        lockedSwitchPlateIds.add(stepHit.plate.id);
        if (pNode) pNode.locked = true;
        for (const bseg of bridgeSegmentNodes) {
          if (bseg.taskId === stepHit.wordSwitch.taskId && bseg.stepIndex < nextStep) {
            if (!bseg.mesh.visible) {
              bseg.mesh.visible = true;
              spawnParticleBurst(bseg.platform.x, bseg.platform.y + 0.6, bseg.platform.z, 12, "#5ef28c", 5.5, 0.5, 1.0);
            }
          }
        }
        spawnParticleBurst(stepHit.plate.x, stepHit.plate.y + 0.5, stepHit.plate.z, 12, "#5ef28c", 5.2, 0.45, 0.95);
        soundFX.playSwitchStep(stepHit.stepIndex);
        if (stepHit.completed) {
          const firstAttempt = !wordBridgeMissedTasks.has(stepHit.wordSwitch.taskId);
          unlockGate(stepHit.wordSwitch.gateIndex);
          bonusScore += 200;
          soundFX.playBridgeComplete();
          callbacks.onInWorldGateResult?.({
            mode: "word_bridge",
            gateIndex: stepHit.wordSwitch.gateIndex,
            taskId: stepHit.wordSwitch.taskId,
            correct: true,
            firstAttempt,
            chosen: stepHit.wordSwitch.correctOrder.join(" "),
            wordSwitch: stepHit.wordSwitch,
          });
        } else {
          callbacks.onInWorldSwitchProgress?.({
            gateIndex: stepHit.wordSwitch.gateIndex,
            taskId: stepHit.wordSwitch.taskId,
            done: nextStep,
            total: stepHit.wordSwitch.correctOrder.length,
            word: stepHit.plate.word,
            wordSwitch: stepHit.wordSwitch,
          });
        }
      } else {
        const firstAttempt = !wordBridgeMissedTasks.has(stepHit.wordSwitch.taskId);
        wordBridgeMissedTasks.add(stepHit.wordSwitch.taskId);
        wordBridgeCooldown = 0.6;
        bridgeStepsByTask.set(stepHit.wordSwitch.taskId, 0);
        if (wn) {
          for (const pl of wn.plates) {
            pl.locked = false;
            lockedSwitchPlateIds.delete(pl.plate.id);
          }
        }
        for (const bseg of bridgeSegmentNodes) {
          if (bseg.taskId === stepHit.wordSwitch.taskId) bseg.mesh.visible = false;
        }
        if (pNode) pNode.flashTimer = 0.75;
        player.vy = 6.2;
        player.grounded = false;
        spawnParticleBurst(stepHit.plate.x, stepHit.plate.y + 0.5, stepHit.plate.z, 14, "#ef4444", 5.8, 0.5, 1.0);
        soundFX.playWrong();
        callbacks.onInWorldGateResult?.({
          mode: "word_bridge",
          gateIndex: stepHit.wordSwitch.gateIndex,
          taskId: stepHit.wordSwitch.taskId,
          correct: false,
          firstAttempt,
          chosen: stepHit.plate.word,
          wordSwitch: stepHit.wordSwitch,
        });
      }
    }

    // Track proximity to Choice Walls or Sentence Bridges for HUD banner
    let nextApproach = null;
    for (const cw of choiceWallNodes) {
      if (answeredTaskIds.has(cw.wall.taskId)) continue;
      if (Math.hypot(player.x - cw.wall.x, player.z - cw.wall.z) <= 23) {
        nextApproach = {
          mode: "choice_wall",
          gateIndex: cw.wall.gateIndex,
          taskId: cw.wall.taskId,
          promptDe: cw.wall.promptDe,
          hintDe: cw.wall.hintDe,
        };
        break;
      }
    }
    if (!nextApproach) {
      for (const wn of wordSwitchNodes) {
        if (answeredTaskIds.has(wn.ws.taskId)) continue;
        if (Math.hypot(player.x - wn.ws.courtyardX, player.z - wn.ws.courtyardZ) <= 19) {
          nextApproach = {
            mode: "word_bridge",
            gateIndex: wn.ws.gateIndex,
            taskId: wn.ws.taskId,
            promptDe: wn.ws.promptDe,
            hintDe: wn.ws.hintDe,
            done: bridgeStepsByTask.get(wn.ws.taskId) || 0,
            total: wn.ws.correctOrder.length,
          };
          break;
        }
      }
    }
    const nextKey = nextApproach
      ? `${nextApproach.mode}:${nextApproach.taskId}:${nextApproach.done ?? ""}`
      : "";
    if (nextKey !== reportedApproachKey) {
      reportedApproachKey = nextKey;
      callbacks.onApproachInWorldGate?.(nextApproach);
    }

    // Footstep sound while running on track
    const horizSpeed = Math.hypot(player.vx, player.vz);
    if (!isKnockedDown && player.grounded && horizSpeed > 3.2) {
      soundFX.playFootstep(nowMs);
    }

    // Obstacle collisions (spinners, pendulums, bumpers, boost pads, jump pads)
    const hit = evaluateObstacleCollisions(
      currentCourse,
      player.x,
      player.y,
      player.z,
      PLAYER_RADIUS,
      PLAYER_HEIGHT,
      courseTime,
    );
    if (hit) {
      if (hit.kind === "jumppad" && player.jumpPadCooldown <= 0) {
        player.vy = hit.knockVy;
        player.vx = hit.knockVx;
        player.vz = hit.knockVz;
        player.grounded = false;
        player.standingPlatformId = null;
        player.coyoteTimer = 0;
        player.jumpsRemaining = 1; // still keep 1 mid-air double jump after launch!
        player.jumpPadCooldown = 0.35;
        player.launchLockTimer = 0.28;
        player.knockTimer = 0.22;
        player.squashY = 1.34;
        player.squashXZ = 0.78;
        shakeTrauma = Math.max(shakeTrauma, 0.28);
        const jp = jumpPadObjects.find((j) => j.obs.id === hit.obstacleId);
        if (jp) jp.popTimer = 0.32;
        spawnParticleBurst(player.x, player.y + 0.2, player.z, 18, "#ff4fd8", 7.4, 0.55, 1.1);
        soundFX.playJumpPad();
      } else if (hit.kind === "boost") {
        if (player.boostTimer < 0.7) {
          soundFX.playBoost();
          spawnParticleBurst(player.x, player.y + 0.2, player.z, 12, "#5ce6db", 6.2, 0.45, 1.0);
        }
        player.boostTimer = 1.15;
        const proj = player.vx * hit.knockVx + player.vz * hit.knockVz;
        if (proj < BOOST_RUN_SPEED) {
          player.vx += hit.knockVx * (BOOST_RUN_SPEED - proj);
          player.vz += hit.knockVz * (BOOST_RUN_SPEED - proj);
        }
      } else if (hit.isHazard && player.hitCooldown <= 0) {
        player.vx = hit.knockVx;
        player.vy = hit.knockVy;
        player.vz = hit.knockVz;
        player.grounded = false;
        player.knockTimer = 0.72;
        player.hitCooldown = 0.45;
        hitstopTimer = 0.042;
        shakeTrauma = 0.88;
        player.squashY = 0.72;
        player.squashXZ = 1.24;
        spawnParticleBurst(player.x, player.y + 0.7, player.z, 18, "#ff5a1f", 8.0, 0.52, 1.15);
        if (hit.kind === "bumper") {
          const bm = bumperObjects.find((b) => b.obs.id === hit.obstacleId);
          if (bm) bm.popTimer = 0.25;
          soundFX.playBumper();
        } else {
          soundFX.playHit();
        }
      }
    }

    // Crash-style Enemy collisions (stomp bounce on head vs side knockback)
    const enemyHit = evaluateEnemyCollisions(
      currentCourse,
      player.x,
      player.y,
      player.z,
      player.vy,
      PLAYER_RADIUS,
      PLAYER_HEIGHT,
      courseTime,
      defeatedEnemyIds,
    );
    if (enemyHit) {
      const en = enemyNodes.find((n) => n.enemy.id === enemyHit.enemyId);
      if (enemyHit.interaction === "stomp") {
        defeatedEnemyIds.add(enemyHit.enemyId);
        if (en) {
          en.defeatedUntil = courseTime + 6.5;
          en.flyTimer = 0;
        }
        player.vy = enemyHit.bounceVy;
        player.grounded = false;
        player.jumpsRemaining = 1; // restore double jump on enemy bounce!
        player.flipTimer = 0.36;
        player.squashY = 1.3;
        player.squashXZ = 0.8;
        bonusScore += 150;
        shakeTrauma = Math.max(shakeTrauma, 0.25);
        spawnParticleBurst(player.x, player.y + 0.2, player.z, 18, "#f4c44e", 6.8, 0.5, 1.05);
        soundFX.playEnemyStomp();
      } else if (player.hitCooldown <= 0) {
        player.vx = enemyHit.knockVx;
        player.vy = enemyHit.knockVy;
        player.vz = enemyHit.knockVz;
        player.grounded = false;
        player.knockTimer = 0.78;
        player.hitCooldown = 0.55;
        hitstopTimer = 0.045;
        shakeTrauma = 0.92;
        player.squashY = 0.72;
        player.squashXZ = 1.24;
        spawnParticleBurst(player.x, player.y + 0.6, player.z, 18, "#ff4fd8", 7.8, 0.52, 1.15);
        soundFX.playHit();
      }
    }

    // Star pickups
    for (const st of starObjects) {
      if (st.collected) continue;
      const d = Math.hypot(player.x - st.data.x, player.y + 0.75 - st.data.y, player.z - st.data.z);
      if (d <= 1.35) {
        st.collected = true;
        st.mesh.visible = false;
        collectedStarIds.add(st.data.id);
        starsCollected += 1;
        bonusScore += 100;
        spawnParticleBurst(st.data.x, st.data.y, st.data.z, 12, "#f4c44e", 5.8, 0.5, 0.95);
        soundFX.playStar();
        emitProgressUpdate();
      }
    }

    // German Vocab & Quick-Tip Orb pickups
    for (const vo of vocabOrbNodes) {
      if (vo.collected) continue;
      const d = Math.hypot(player.x - vo.data.x, player.y + 0.75 - vo.data.y, player.z - vo.data.z);
      if (d <= 1.45) {
        vo.collected = true;
        vo.grp.visible = false;
        bonusScore += 120;
        spawnParticleBurst(vo.data.x, vo.data.y, vo.data.z, 16, "#5ce6db", 6.5, 0.55, 1.05);
        spawnParticleBurst(vo.data.x, vo.data.y + 0.3, vo.data.z, 10, "#f4c44e", 5.5, 0.5, 0.9);
        soundFX.playVocabOrb();
        emitProgressUpdate();
        callbacks.onCollectVocabOrb?.(vo.data);
      }
    }

    // 10s Countdown TNT Math Crates (triggered from ANY side OR landing on top!)
    for (const tc of tntCrateNodes) {
      if (tc.state === "cooldown") {
        if (courseTime >= tc.cooldownUntil) {
          tc.state = "ready";
          tc.grp.visible = true;
          tc.grp.scale.set(1, 1, 1);
          tc.sparkMesh.visible = true;
        }
        continue;
      }
      if (tc.state !== "ready") continue;
      const dx = Math.abs(player.x - tc.crate.x);
      const dz = Math.abs(player.z - tc.crate.z);
      const reachXZ = tc.crate.size * 0.5 + PLAYER_RADIUS + 0.14;
      if (
        dx <= reachXZ &&
        dz <= reachXZ &&
        player.y <= tc.crate.y + tc.crate.height + 0.95 &&
        player.y + PLAYER_HEIGHT >= tc.crate.y - 0.15
      ) {
        tc.state = "active";
        tntFocusCrateId = tc.crate.id;
        // If runner jumped onto the top, stand neatly on crate; if touched from side, stay right next to crate so both stay clearly visible!
        if (player.y >= tc.crate.y + tc.crate.height * 0.6) {
          player.x = tc.crate.x;
          player.z = tc.crate.z;
          player.y = tc.crate.y + tc.crate.height;
        }
        player.vx = 0;
        player.vy = 0;
        player.vz = 0;
        player.grounded = true;
        player.jumpsRemaining = 2;
        soundFX.playTntStart();
        spawnParticleBurst(tc.crate.x, tc.crate.y + tc.crate.height + 0.15, tc.crate.z, 16, "#ff9f2e", 6.5, 0.5, 1.05);
        callbacks.onReachTntCrate?.(tc.crate);
        return;
      }
    }

    // Void fall -> respawn cleanly at last checkpoint!
    if (player.y < currentCourse.voidY) {
      soundFX.playFall();
      shakeTrauma = 0.5;
      resetRunnerToPoint(checkpointPos);
      snapCameraBehindPlayer();
      callbacks.onCheckpointRespawn?.();
    }

    // Check Finish Crown Crossing
    if (!finishReachedSent && gateCheck.reachedFinish) {
      finishReachedSent = true;
      player.vx = 0;
      player.vz = 0;
      player.waveTimer = 3.0;
      spawnParticleBurst(currentCourse.finish.x, currentCourse.finish.y + 2.2, currentCourse.finish.z, 34, "#f4c44e", 9.0, 1.0, 1.35);
      spawnParticleBurst(currentCourse.finish.x, currentCourse.finish.y + 2.4, currentCourse.finish.z, 24, "#5ef28c", 8.5, 0.95, 1.25);
      callbacks.onReachFinish?.({
        level: currentCourse.level,
        elapsedSec: runElapsedSec,
        starsCollected,
        totalStars: starObjects.length,
        bonusScore,
      });
    }

    // Character Facing & Procedural Rig Pose (including crisp somersault on Double Jump)
    if (!isKnockedDown && horizSpeed > 0.35) {
      const goalYaw = Math.atan2(-player.vx, -player.vz);
      player.yaw = lerpYawAngle(player.yaw, goalYaw, 1 - Math.exp(-dt * 14));
    }

    player.squashY = THREE.MathUtils.damp(player.squashY, 1, 14, dt);
    player.squashXZ = THREE.MathUtils.damp(player.squashXZ, 1, 14, dt);

    localRig.root.position.set(player.x, player.y, player.z);
    localRig.root.scale.set(player.squashXZ, player.squashY, player.squashXZ);
    if (player.flipTimer > 0) {
      const flipFrac = 1 - player.flipTimer / 0.42;
      localRig.root.rotation.x = flipFrac * Math.PI * 2;
    } else {
      localRig.root.rotation.x = 0;
    }

    const anim = isKnockedDown
      ? "tumble"
      : !player.grounded
        ? "jump"
        : horizSpeed > 6.2
          ? "run"
          : horizSpeed > 0.5
            ? "walk"
            : "idle";
    localRig.applyPose({
      dt,
      t: courseTime,
      yaw: player.yaw,
      speed: horizSpeed,
      anim,
      jumpY: player.grounded ? 0 : Math.max(0.1, player.y - player.groundY),
      waveTimer: player.waveTimer,
    });

    hudBroadcastAccum += dt;
    if (hudBroadcastAccum >= 0.08) {
      hudBroadcastAccum = 0;
      emitProgressUpdate();
    }
  }

  function getChaseCamMetrics() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 0.85;
    return {
      dist: isPortrait ? 10.6 : 8.4,
      baseHeight: isPortrait ? 5.15 : 4.35,
      fov: isPortrait ? 64 : 58,
    };
  }

  function snapCameraBehindPlayer() {
    const m = getChaseCamMetrics();
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isPortrait = aspect < 0.85;
    const climbZone = currentCourse ? getActiveClimbZone(currentCourse, player.x, player.y, player.z) : null;
    if (climbZone) {
      camYaw = wrapAnglePi(climbZone.yaw + Math.PI * 0.5);
      camOrbitYawOffset = 0;
      camOrbitPitchOffset = 0;
    }
    const dist = climbZone ? (isPortrait ? 25.0 : 21.5) : m.dist;
    const height = climbZone ? 3.1 : m.baseHeight + camOrbitPitchOffset * 4.0;
    const effYaw = camYaw + camOrbitYawOffset;
    camPos.set(
      player.x + Math.sin(effYaw) * dist,
      player.y + height,
      player.z + Math.cos(effYaw) * dist,
    );
    if (climbZone) {
      const zFwd = forwardVec(climbZone.yaw);
      camLook.set(
        player.x + zFwd.fx * 2.4,
        player.y + 1.85,
        player.z + zFwd.fz * 2.4,
      );
    } else {
      camLook.set(
        player.x - Math.sin(effYaw) * 4.6,
        player.y + 1.45,
        player.z - Math.cos(effYaw) * 4.6,
      );
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function updateChaseCamera(dt, nowSec) {
    if (gameState === "title") {
      // Frame the runner + opening obstacle gauntlet on the sunlit right side beside the title card
      const isWide = window.innerWidth >= 980;
      const orbitA = Math.sin(nowSec * 0.28) * 0.22;
      const lateralLookShift = isWide ? -4.2 : 0;
      camTargetPos.set(
        player.x + (isWide ? 4.8 : 0) + Math.sin(orbitA) * 2.1,
        player.y + 4.6,
        player.z + 9.2,
      );
      camTargetLook.set(player.x + lateralLookShift, player.y + 1.4, player.z - 14);
      camPos.lerp(camTargetPos, 1 - Math.exp(-dt * 4));
      camLook.lerp(camTargetLook, 1 - Math.exp(-dt * 4));
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      if (Math.abs(camera.fov - 56) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, 56, 6, dt);
        camera.updateProjectionMatrix();
      }
      localRig.root.position.set(player.x, player.y, player.z);
      localRig.applyPose({ dt, t: nowSec, yaw: 0, speed: 0, anim: "idle", waveTimer: Math.sin(nowSec * 0.6) > 0.7 ? 0.5 : 0 });
    } else {
      const m = getChaseCamMetrics();
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const isPortrait = aspect < 0.85;
      const in2dClimb = Boolean(activeClimbZone);
      const dist = in2dClimb ? (isPortrait ? 25.0 : 21.5) : m.dist;
      const height = in2dClimb ? 3.1 : m.baseHeight + camOrbitPitchOffset * 4.0;
      const effYaw = camYaw + camOrbitYawOffset;
      camTargetPos.set(
        player.x + Math.sin(effYaw) * dist,
        player.y + height,
        player.z + Math.cos(effYaw) * dist,
      );
      if (in2dClimb) {
        const zFwd = forwardVec(activeClimbZone.yaw);
        camTargetLook.set(
          player.x + zFwd.fx * 2.4,
          player.y + 1.85,
          player.z + zFwd.fz * 2.4,
        );
      } else {
        camTargetLook.set(
          player.x - Math.sin(effYaw) * 4.6,
          player.y + 1.45,
          player.z - Math.cos(effYaw) * 4.6,
        );
      }

      camPos.x = THREE.MathUtils.damp(camPos.x, camTargetPos.x, in2dClimb ? 7.5 : 10.5, dt);
      camPos.y = THREE.MathUtils.damp(camPos.y, camTargetPos.y, 7.5, dt);
      camPos.z = THREE.MathUtils.damp(camPos.z, camTargetPos.z, in2dClimb ? 7.5 : 10.5, dt);

      camLook.x = THREE.MathUtils.damp(camLook.x, camTargetLook.x, in2dClimb ? 8.5 : 12, dt);
      camLook.y = THREE.MathUtils.damp(camLook.y, camTargetLook.y, 9, dt);
      camLook.z = THREE.MathUtils.damp(camLook.z, camTargetLook.z, in2dClimb ? 8.5 : 12, dt);

      shakeTrauma = Math.max(0, shakeTrauma - dt * 2.2);
      const shakeMag = shakeTrauma * shakeTrauma * 0.42;
      camera.position.set(
        camPos.x + (Math.random() - 0.5) * shakeMag,
        camPos.y + (Math.random() - 0.5) * shakeMag,
        camPos.z,
      );
      camera.lookAt(camLook);

      const baseFov = in2dClimb ? (isPortrait ? 52 : 45) : m.fov;
      const desiredFov =
        player.boostTimer > 0
          ? baseFov + 9
          : player.isSprinting
            ? baseFov + 5
            : baseFov;
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7, dt);
        camera.updateProjectionMatrix();
      }
    }

    // Keep water plane and sky dome centered under runner across wide winding tracks
    waterMesh.position.set(player.x, -10.8, player.z);
    skyDome.position.set(player.x, 0, player.z);

    // Contact shadow follows player vertically
    const hasFloor = player.groundY > -20;
    contactShadow.visible = hasFloor;
    if (hasFloor) {
      const hAbove = Math.max(0, player.y - player.groundY);
      const scale = Math.max(0.35, 1.0 - hAbove * 0.14);
      contactShadow.position.set(player.x, player.groundY + 0.03, player.z);
      contactShadow.scale.setScalar(scale);
      shadowMat.opacity = Math.max(0.12, 0.72 - hAbove * 0.12);
    }

    // Tight directional shadow frustum tracks the runner
    sunLight.position.set(player.x + 22, player.y + 38, player.z + 18);
    sunLight.target.position.set(player.x, player.y, player.z - 6);
    sunLight.target.updateMatrixWorld();
  }

  // ---------------- Software-GL Paced Render Loop ----------------

  let disposed = false;
  let lastFrameMs = performance.now();
  let syncTimer = null;

  function scheduleNextFrame(cb) {
    if (disposed) return;
    if (!isSoftwareGl) {
      requestAnimationFrame(cb);
      return;
    }
    const gl = renderer.getContext();
    if (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const pollFence = () => {
        if (disposed) return;
        const status = gl.clientWaitSync(fence, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          gl.deleteSync(fence);
          requestAnimationFrame(cb);
        } else {
          syncTimer = setTimeout(pollFence, 10);
        }
      };
      syncTimer = setTimeout(pollFence, 8);
    } else {
      syncTimer = setTimeout(() => {
        if (!disposed) requestAnimationFrame(cb);
      }, 32);
    }
  }

  function frame(nowMs) {
    if (disposed) return;
    const rawDt = (nowMs - lastFrameMs) / 1000;
    lastFrameMs = nowMs;
    const simDt = Math.min(0.24, Math.max(0.001, rawDt));
    const visDt = Math.min(0.08, simDt);
    const nowSec = nowMs * 0.001;

    if (gameState === "title") {
      courseTime += visDt;
      stepCourseVisuals(courseTime, visDt);
    } else if (gameState === "playing") {
      const subSteps = Math.max(1, Math.ceil(simDt / 0.025));
      const subDt = simDt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        stepGameplay(subDt, nowMs);
        if (gameState !== "playing") break;
      }
      stepCourseVisuals(courseTime, visDt);
    } else if (gameState === "math" && tntFocusCrateId) {
      // Keep live TNT crate sparks & 3D scene animating in background while top-right defusal card is open!
      courseTime += visDt;
      stepCourseVisuals(courseTime, visDt);
    } else {
      // Paused / Question / Stamina Math / Gameover: freeze gameplay physics
      if (finishCrownMesh) finishCrownMesh.rotation.y += visDt * 0.8;
    }

    stepParticles(visDt);
    remoteMgr.step(visDt, nowSec, {
      localRoomId: null,
      localLevel: currentLevel,
      interiorOrigin: { x: 0, y: 0, z: 0 },
    });
    updateChaseCamera(visDt, nowSec);

    renderer.render(scene, camera);
    scheduleNextFrame(frame);
  }

  loadCourseLevel(1);
  scheduleNextFrame(frame);

  return {
    loadLevel(levelNum) {
      loadCourseLevel(levelNum);
    },
    restartRun() {
      resetRunProgress();
    },
    setGameState(nextState) {
      const prev = gameState;
      gameState = nextState;
      if (nextState === "playing" && (prev === "title" || prev === "gameover")) {
        snapCameraBehindPlayer();
      }
      if (nextState !== "playing") {
        keys.clear();
        jumpHeld = false;
      }
    },
    getGameState: () => gameState,
    getCurrentCourse: () => currentCourse,
    unlockGate,
    refreshLocalizedTextures,
    setMasteryPendingCount(count) {
      masteryPendingCount = Math.max(0, Math.trunc(Number(count) || 0));
      syncFinishBarrierVisuals();
      emitProgressUpdate();
    },
    resetFinishTrigger() {
      finishReachedSent = false;
    },
    triggerComboSurge(durationSec = 2.5) {
      player.boostTimer = Math.max(player.boostTimer, Number(durationSec) || 2.5);
      player.stamina = Math.min(STAMINA_MAX, player.stamina + 20);
      spawnParticleBurst(player.x, player.y + 0.9, player.z, 16, "#5ef28c", 6.8, 0.52, 1.05);
      emitProgressUpdate();
    },
    defuseTntCrate(crateId) {
      tntFocusCrateId = null;
      const tc = tntCrateNodes.find((item) => item.crate.id === crateId);
      if (tc) {
        tc.state = "defused";
        tc.grp.visible = true;
        tc.grp.scale.set(0.94, 0.42, 0.94);
        tc.sparkMesh.visible = false;
      }
      bonusScore += 200;
      player.stamina = Math.min(STAMINA_MAX, player.stamina + 35);
      player.staminaRegenDelay = 0;
      player.staminaOverchargeTimer = Math.max(player.staminaOverchargeTimer, 3.0);
      player.vy = 11.8;
      player.grounded = false;
      player.jumpsRemaining = 2;
      spawnParticleBurst(player.x, player.y + 0.8, player.z, 22, "#5ef28c", 7.2, 0.6, 1.15);
      soundFX.playStaminaRefill();
      emitProgressUpdate();
    },
    triggerTntBlastLaunch(crateId, durationSec = 1.4) {
      tntFocusCrateId = null;
      const tc = tntCrateNodes.find((item) => item.crate.id === crateId);
      let blastDx = Math.sin(player.yaw || 0);
      let blastDz = Math.cos(player.yaw || 0);
      if (tc) {
        tc.state = "cooldown";
        tc.cooldownUntil = courseTime + 5.5;
        tc.grp.visible = false;
        const dx = player.x - tc.crate.x;
        const dz = player.z - tc.crate.z;
        const len = Math.hypot(dx, dz);
        if (len > 0.15) {
          blastDx = dx / len;
          blastDz = dz / len;
        }
        spawnParticleBurst(tc.crate.x, tc.crate.y + 1.1, tc.crate.z, 40, "#ff4d2e", 11.5, 0.95, 1.65);
        spawnParticleBurst(tc.crate.x, tc.crate.y + 1.3, tc.crate.z, 26, "#ffd54f", 9.8, 0.85, 1.4);
      }
      player.vx = blastDx * 13.5;
      player.vz = blastDz * 13.5;
      player.vy = 18.2;
      player.grounded = false;
      player.standingPlatformId = null;
      player.launchLockTimer = Math.max(0.45, durationSec);
      player.knockdownTimer = durationSec;
      player.knockTimer = durationSec;
      tntBlastFlight = { active: true, timer: durationSec, crateId };
      shakeTrauma = 1.0;
      soundFX.playExplosion();
      emitProgressUpdate();
    },
    detonateTntCrate(crateId) {
      this.triggerTntBlastLaunch(crateId, 1.4);
    },
    triggerJump: triggerJumpInput,
    releaseJump: releaseJumpInput,
    setMobileSprint(active) {
      mobileSprintHeld = Boolean(active);
    },
    refillStaminaFromMath(boostSec = 6) {
      player.stamina = STAMINA_MAX;
      player.staminaRegenDelay = 0;
      player.staminaOverchargeTimer = Math.max(player.staminaOverchargeTimer, Number(boostSec) || 6);
      spawnParticleBurst(player.x, player.y + 0.9, player.z, 18, "#f4c44e", 6.2, 0.55, 1.0);
      soundFX.playStaminaRefill();
      emitProgressUpdate();
    },
    setJoystickInput(x, y) {
      joyX = Math.max(-1, Math.min(1, Number(x) || 0));
      joyY = Math.max(-1, Math.min(1, Number(y) || 0));
    },
    setAutoRun(enabled) {
      autoRun = Boolean(enabled);
      emitProgressUpdate();
    },
    isAutoRun: () => autoRun,
    setSlapEnabled(enabled) {
      slapEnabled = Boolean(enabled);
      emitProgressUpdate();
    },
    isSlapEnabled: () => slapEnabled,
    triggerLocalSlap() {
      if (gameState !== "playing") return { ok: false, reason: "not_playing" };
      if (player.knockdownTimer > 0) return { ok: false, reason: "knocked_down" };
      if (player.slapCooldown > 0) return { ok: false, reason: "cooldown" };

      player.slapCooldown = SLAP_COOLDOWN_SEC;
      player.waveTimer = 0.42;
      const aimYaw = Math.hypot(player.vx, player.vz) > 0.5 ? player.yaw : (camYaw + camOrbitYawOffset);
      player.yaw = aimYaw;
      const dirX = -Math.sin(aimYaw);
      const dirZ = -Math.cos(aimYaw);

      // First check patrolling/charging Crash-style enemies within slap reach (always works!)
      let hitEnemy = null;
      let bestDist = Infinity;
      for (const en of enemyNodes) {
        if (defeatedEnemyIds.has(en.enemy.id)) continue;
        const es = getEnemyStateAt(en.enemy, courseTime);
        if (Math.abs(es.y - player.y) > 2.4) continue;
        const dx = es.x - player.x;
        const dz = es.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 4.2) continue;
        const dot = dist > 0.05 ? (dx / dist) * dirX + (dz / dist) * dirZ : 1;
        if (dot < -0.25 && dist > 1.5) continue;
        if (dist < bestDist) {
          bestDist = dist;
          hitEnemy = { en, es, dx, dz, dist };
        }
      }

      if (hitEnemy) {
        const { en, es, dx, dz, dist } = hitEnemy;
        defeatedEnemyIds.add(en.enemy.id);
        en.defeatedUntil = courseTime + 6.5;
        en.flyTimer = 0.95;
        const fx = dist > 0.05 ? dx / dist : dirX;
        const fz = dist > 0.05 ? dz / dist : dirZ;
        en.flyVx = fx * 22;
        en.flyVy = 11.5;
        en.flyVz = fz * 22;
        bonusScore += 150;
        shakeTrauma = Math.max(shakeTrauma, 0.35);
        spawnParticleBurst(es.x, es.y + 0.8, es.z, 20, "#ff9f2e", 8.2, 0.58, 1.2);
        soundFX.playEnemySlap();
        emitProgressUpdate();
        callbacks.onSlapImpact?.({ hitEnemy: true, kind: en.enemy.kind });
        return {
          ok: true,
          hitEnemy: true,
          payload: slapEnabled
            ? { x: player.x, y: player.y, z: player.z, yaw: aimYaw, dirX, dirZ, level: currentLevel }
            : null,
        };
      }

      if (!slapEnabled) {
        spawnParticleBurst(player.x + dirX * 0.9, player.y + 1.0, player.z + dirZ * 0.9, 5, "#ffffff", 3.2, 0.25, 0.7);
        soundFX.playSlap(false);
        emitProgressUpdate();
        return { ok: true, hitEnemy: false, pvpDisabled: true, payload: null };
      }

      spawnParticleBurst(player.x + dirX * 0.9, player.y + 1.0, player.z + dirZ * 0.9, 6, "#ffffff", 3.6, 0.28, 0.75);
      soundFX.playSlap(false);
      emitProgressUpdate();
      return {
        ok: true,
        hitEnemy: false,
        payload: {
          x: player.x,
          y: player.y,
          z: player.z,
          yaw: aimYaw,
          dirX,
          dirZ,
          level: currentLevel,
        },
      };
    },
    applyNetworkSlap(msg, selfId) {
      if (!msg || typeof msg !== "object") return;
      remoteMgr.triggerPeerSlap(msg);
      if (Number.isFinite(msg.ax) && Number.isFinite(msg.az)) {
        spawnParticleBurst(
          msg.ax + (Number(msg.kx) || 0) * 0.9,
          (Number(msg.ay) || 0) + 1.0,
          msg.az + (Number(msg.kz) || 0) * 0.9,
          msg.targetId ? 16 : 6,
          msg.targetId ? "#ff4fd8" : "#ffffff",
          7.0,
          0.46,
          1.05,
        );
      }
      if (selfId && msg.attackerId === selfId) {
        if (msg.targetId) {
          shakeTrauma = Math.max(shakeTrauma, 0.35);
          soundFX.playSlap(true);
          callbacks.onSlapImpact?.({ hit: true, targetName: msg.targetName || "Runner" });
        }
        return;
      }
      if (selfId && msg.targetId === selfId) {
        player.vx = (Number(msg.kx) || 0) * 24.5;
        player.vz = (Number(msg.kz) || 0) * 24.5;
        player.vy = Number(msg.ky) || 10.6;
        player.grounded = false;
        player.knockdownTimer = Math.max(0.65, Number(msg.stunSec) || 1.48);
        player.knockTimer = player.knockdownTimer;
        hitstopTimer = 0.05;
        shakeTrauma = 0.95;
        player.squashY = 0.68;
        player.squashXZ = 1.32;
        spawnParticleBurst(player.x, player.y + 0.9, player.z, 24, "#ff4fd8", 8.8, 0.6, 1.25);
        soundFX.playSlap(true);
        emitProgressUpdate();
        callbacks.onSlapImpact?.({ victim: true, attackerName: msg.attackerName || "Runner" });
      }
    },
    setLocalAppearance(nextApp) {
      localAppearance = sanitizeAppearance(nextApp);
      localRig.setAppearance(localAppearance);
    },
    getLocalAppearance: () => ({ ...localAppearance }),
    triggerLocalWave() {
      player.waveTimer = 2.0;
    },
    getLocalMultiplayerPose() {
      const spd = Math.hypot(player.vx, player.vz);
      const anim =
        player.knockdownTimer > 0
          ? "tumble"
          : !player.grounded
            ? "jump"
            : spd > 6.2
              ? "run"
              : spd > 0.5
                ? "walk"
                : "idle";
      return {
        mode: "walk",
        x: player.x,
        y: player.y,
        z: player.z,
        yaw: player.yaw,
        pitch: 0,
        vx: player.vx,
        vz: player.vz,
        anim,
        ride: null,
        seat: 0,
        room: null,
        level: currentLevel,
      };
    },
    syncMultiplayerWelcome(players) {
      remoteMgr.clear();
      if (Array.isArray(players)) {
        for (const p of players) {
          remoteMgr.upsertPeer(p);
        }
      }
    },
    upsertRemotePlayer(playerData) {
      remoteMgr.upsertPeer(playerData);
    },
    updateRemotePlayerPose(poseMsg) {
      remoteMgr.updatePeerPose(poseMsg);
    },
    updateRemotePlayerProfile(profileMsg) {
      remoteMgr.updatePeerProfile(profileMsg);
    },
    triggerRemotePlayerEmote(emoteMsg) {
      remoteMgr.triggerPeerEmote(emoteMsg);
    },
    removeRemotePlayer(id) {
      remoteMgr.removePeer(id);
    },
    getSnapshot() {
      return {
        gameState,
        level: currentLevel,
        x: Number(player.x.toFixed(2)),
        y: Number(player.y.toFixed(2)),
        z: Number(player.z.toFixed(2)),
        yaw: Number(player.yaw.toFixed(2)),
        camYaw: Number((camYaw + camOrbitYawOffset).toFixed(2)),
        grounded: player.grounded,
        jumpsRemaining: player.jumpsRemaining,
        sprinting: player.isSprinting,
        stamina: Math.round(player.stamina),
        overchargeSec: Number(player.staminaOverchargeTimer.toFixed(2)),
        knockdown: player.knockdownTimer > 0,
        slapEnabled,
        slapCooldown: Number(player.slapCooldown.toFixed(2)),
        answeredGates: answeredTaskIds.size,
        totalGates: currentCourse?.gates?.length || 10,
        enemiesCount: currentCourse?.enemies?.length || 0,
        tntCratesCount: tntCrateNodes.length,
        tntDefusedCount: tntCrateNodes.filter((n) => n.state === "defused").length,
        vocabOrbsCount: vocabOrbNodes.length,
        vocabCollectedCount: vocabOrbNodes.filter((n) => n.collected).length,
        inClimbZone: Boolean(activeClimbZone),
        masteryPendingCount,
        starsCollected,
        bonusScore,
        elapsedSec: Number(runElapsedSec.toFixed(2)),
        autoRun,
      };
    },
    // Helper for deterministic test verification or quick warp
    warpNearGate(gateIndex) {
      const gn = gateObjects.find((g) => g.gate.index === gateIndex);
      if (!gn) return false;
      const yaw = gn.gate.yaw || 0;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      player.x = gn.gate.x - fx * 3.4;
      player.y = gn.gate.y + 0.05;
      player.z = gn.gate.z - fz * 3.4;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.yaw = yaw;
      camYaw = yaw;
      camOrbitYawOffset = 0;
      player.grounded = true;
      localRig.root.position.set(player.x, player.y, player.z);
      snapCameraBehindPlayer();
      return true;
    },
    warpNearTntCrate(crateIndex = 0) {
      const tc = tntCrateNodes[crateIndex];
      if (!tc) return false;
      const yaw = tc.crate.yaw || 0;
      player.x = tc.crate.x;
      player.y = tc.crate.y + tc.crate.height + 0.85;
      player.z = tc.crate.z;
      player.vx = 0;
      player.vy = -1.2;
      player.vz = 0;
      player.yaw = yaw;
      camYaw = yaw;
      camOrbitYawOffset = 0;
      player.grounded = false;
      localRig.root.position.set(player.x, player.y, player.z);
      snapCameraBehindPlayer();
      return true;
    },
    warpNearFinish() {
      if (!currentCourse) return false;
      const f = currentCourse.finish;
      const yaw = f.yaw || 0;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      player.x = f.x - fx * 5.2;
      player.y = f.y + 0.05;
      player.z = f.z - fz * 5.2;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.yaw = yaw;
      camYaw = yaw;
      camOrbitYawOffset = 0;
      player.grounded = true;
      localRig.root.position.set(player.x, player.y, player.z);
      snapCameraBehindPlayer();
      return true;
    },
    dispose() {
      disposed = true;
      if (syncTimer) clearTimeout(syncTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      disposeGroupResources(courseGroup);
      remoteMgr.dispose();
      localRig.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}

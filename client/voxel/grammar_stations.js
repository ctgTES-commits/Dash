import * as THREE from "three";
import { buildVoxelMesh } from "./vox.js";
import { INTERACTIVE_HIT_LAYER } from "./interactive_games.js";

function makeRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function buildStationVoxelKiosk(accentColor) {
  const vox = [];
  const stone = "#d9dcd8";
  const stoneDark = "#b6beb8";
  const timber = "#8b5d3b";
  const timberDark = "#664228";
  const cream = "#f7f3e6";

  // Stepped circular stone terrace (y = 0..1)
  for (let x = -5; x <= 5; x++) {
    for (let z = -5; z <= 5; z++) {
      const r2 = x * x + z * z;
      if (r2 <= 26) {
        vox.push([x, 0, z, r2 >= 18 ? stoneDark : stone, 0]);
      }
      if (r2 <= 12) {
        vox.push([x, 1, z, r2 >= 8 ? timberDark : timber, 0]);
      }
    }
  }

  // Twin arch pillars
  for (let y = 2; y <= 14; y++) {
    for (const sx of [-3, -2, 2, 3]) {
      vox.push([sx, y, -1, Math.abs(sx) === 3 ? timberDark : timber, 0]);
      vox.push([sx, y, 0, Math.abs(sx) === 3 ? timberDark : timber, 0]);
    }
  }

  // Arch lintel & pediment with accent band
  for (let x = -4; x <= 4; x++) {
    for (let z = -1; z <= 1; z++) {
      vox.push([x, 15, z, timberDark, 0]);
      if (Math.abs(x) <= 3) {
        vox.push([x, 16, z, accentColor, 0.32]);
      }
      if (Math.abs(x) <= 2 && z === 0) {
        vox.push([x, 17, 0, cream, 0.15]);
      }
    }
  }

  // Front reading lectern / book stand
  for (let x = -1; x <= 1; x++) {
    for (let y = 2; y <= 5; y++) {
      vox.push([x, y, 2, timber, 0]);
    }
    vox.push([x, 6, 2, cream, 0.2]);
  }
  vox.push([0, 6, 3, accentColor, 0.3]);

  return vox;
}

function buildFloatingEmblemVox(accentColor) {
  const vox = [];
  // Diamond crystal with warm gold/cream core
  for (let y = -3; y <= 3; y++) {
    const rad = Math.max(0, 3 - Math.abs(y));
    for (let x = -rad; x <= rad; x++) {
      for (let z = -rad; z <= rad; z++) {
        if (Math.abs(x) + Math.abs(z) <= rad) {
          const isCore = Math.abs(x) + Math.abs(z) + Math.abs(y) <= 1;
          vox.push([x, y + 3, z, isCore ? "#fff7d6" : accentColor, 0.65]);
        }
      }
    }
  }
  return vox;
}

function createPlaqueCanvas(station, state) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  function redraw({ status, stars }) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const isDone = status === "completed";
    const isNext = status === "next";
    const isLocked = status === "locked";

    const accent = isDone
      ? "#d49a1a"
      : isLocked
        ? "#6b736f"
        : station.accentColor || "#2c7a4b";

    // Shadowed wooden/ivory board
    makeRoundedRectPath(ctx, 10, 10, 492, 204, 28);
    ctx.fillStyle = isLocked ? "#edf0ee" : "#fcfaf3";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Header band
    makeRoundedRectPath(ctx, 24, 24, 464, 58, 16);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 26px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const statusTag = isDone
      ? `LEVEL ${station.level}  •  DONE`
      : isNext
        ? `LEVEL ${station.level}  •  START`
        : isLocked
          ? `LEVEL ${station.level}  •  LOCKED`
          : `LEVEL ${station.level}  •  OPEN`;
    ctx.fillText(statusTag, 44, 54);

    if (isDone && stars > 0) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#fff4bf";
      ctx.fillText("★".repeat(Math.min(3, stars)) + "☆".repeat(Math.max(0, 3 - stars)), 468, 54);
    }

    // Station German Title
    ctx.textAlign = "left";
    ctx.fillStyle = isLocked ? "#5a635e" : "#162019";
    ctx.font = "800 38px -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif";
    ctx.fillText(station.title, 34, 122);

    // Grammar Topic Subtitle
    ctx.fillStyle = isLocked ? "#747d78" : "#445249";
    ctx.font = "600 22px -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";
    const topicText = station.topicDe || station.topicEn || "";
    ctx.fillText(topicText.slice(0, 38), 34, 168);

    texture.needsUpdate = true;
  }

  redraw(state);
  return { texture, redraw };
}

export function createGrammarStationsSystem({
  scene,
  getGroundHeight,
  resolveSpot,
} = {}) {
  const group = new THREE.Group();
  group.name = "german-grammar-stations";
  if (scene) {
    scene.add(group);
  }

  const hitGeo = new THREE.CylinderGeometry(1.75, 1.85, 4.6, 12);
  const ringGeo = new THREE.RingGeometry(1.72, 2.08, 36);
  ringGeo.rotateX(-Math.PI / 2);

  const entities = new Map();
  let lastProgressState = {
    unlockedLevel: 1,
    completedStationIds: [],
    stationStars: {},
  };

  function resolveStationStatus(station, state) {
    const completedSet = new Set(state.completedStationIds || []);
    const isCompleted = completedSet.has(station.id);
    const unlockedLevel = Number(state.unlockedLevel) || 1;
    const isLocked = station.level > unlockedLevel;
    const isNext = !isCompleted && station.level === unlockedLevel;
    const stars = Number(state.stationStars?.[station.id] || 0);
    return {
      status: isCompleted ? "completed" : isLocked ? "locked" : isNext ? "next" : "open",
      stars,
      isCompleted,
      isLocked,
      isNext,
    };
  }

  function clearStations() {
    for (const ent of entities.values()) {
      group.remove(ent.root);
      ent.plaqueTexture?.dispose?.();
      ent.plaqueMat?.dispose?.();
      ent.plaqueGeo?.dispose?.();
      ent.ringMat?.dispose?.();
      ent.hitMat?.dispose?.();
      ent.kioskMesh?.geometry?.dispose?.();
      ent.emblemMesh?.geometry?.dispose?.();
    }
    entities.clear();
  }

  function setStations(stationsList = [], progressState = lastProgressState) {
    lastProgressState = {
      unlockedLevel: Number(progressState?.unlockedLevel) || 1,
      completedStationIds: Array.isArray(progressState?.completedStationIds)
        ? [...progressState.completedStationIds]
        : [],
      stationStars: { ...(progressState?.stationStars || {}) },
    };

    clearStations();

    for (const st of stationsList) {
      if (!st || !st.id) continue;
      const resolved = typeof resolveSpot === "function" ? resolveSpot(st.x, st.z, 2.2) : [st.x, st.z];
      const wx = Number(resolved[0]) || st.x;
      const wz = Number(resolved[1]) || st.z;
      const wy = typeof getGroundHeight === "function" ? getGroundHeight(wx, wz) : 0;

      const root = new THREE.Group();
      root.position.set(wx, wy, wz);

      // Face outward toward town center (0, 0) so signage is naturally legible from plazas
      const faceYaw = Math.atan2(-wx, -wz);
      root.rotation.y = faceYaw;

      const kioskMesh = buildVoxelMesh(buildStationVoxelKiosk(st.accentColor || "#2c7a4b"), {
        scale: 0.24,
        castShadow: true,
        receiveShadow: true,
      });
      root.add(kioskMesh);

      const emblemMesh = buildVoxelMesh(buildFloatingEmblemVox(st.accentColor || "#2c7a4b"), {
        scale: 0.16,
        castShadow: false,
      });
      emblemMesh.position.set(0, 4.6, 0);
      root.add(emblemMesh);

      const statusInfo = resolveStationStatus(st, lastProgressState);
      const { texture: plaqueTexture, redraw } = createPlaqueCanvas(st, statusInfo);
      const plaqueGeo = new THREE.PlaneGeometry(3.2, 1.4);
      const plaqueMat = new THREE.MeshBasicMaterial({
        map: plaqueTexture,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      plaqueMesh.position.set(0, 3.05, 0.28);
      root.add(plaqueMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: st.accentColor || "#2c7a4b",
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(0, 0.08, 0);
      ringMesh.visible = false;
      root.add(ringMesh);

      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(0, 2.3, 0);
      hitMesh.layers.set(INTERACTIVE_HIT_LAYER);
      hitMesh.userData.grammarStationId = st.id;
      hitMesh.userData.stationLevel = st.level;
      root.add(hitMesh);

      group.add(root);
      entities.set(st.id, {
        id: st.id,
        station: { ...st, x: wx, z: wz },
        x: wx,
        y: wy,
        z: wz,
        radius: 1.75,
        root,
        kioskMesh,
        emblemMesh,
        plaqueMesh,
        plaqueGeo,
        plaqueMat,
        plaqueTexture,
        redrawPlaque: redraw,
        ringMesh,
        ringMat,
        hitMesh,
        hitMat,
        status: statusInfo.status,
        stars: statusInfo.stars,
      });
    }
    applyProgressVisuals();
  }

  function applyProgressVisuals() {
    for (const ent of entities.values()) {
      const info = resolveStationStatus(ent.station, lastProgressState);
      ent.status = info.status;
      ent.stars = info.stars;
      ent.redrawPlaque(info);

      if (info.isNext) {
        ent.ringMat.color.set(ent.station.accentColor || "#2c7a4b");
        ent.ringMesh.visible = true;
        ent.emblemMesh.visible = true;
      } else if (info.isCompleted) {
        ent.ringMat.color.set("#f2b729");
        ent.ringMesh.visible = true;
        ent.emblemMesh.visible = true;
      } else {
        ent.ringMesh.visible = false;
        ent.emblemMesh.visible = false;
      }
    }
  }

  function updateProgress(progressState) {
    lastProgressState = {
      unlockedLevel: Number(progressState?.unlockedLevel) || 1,
      completedStationIds: Array.isArray(progressState?.completedStationIds)
        ? [...progressState.completedStationIds]
        : [],
      stationStars: { ...(progressState?.stationStars || {}) },
    };
    applyProgressVisuals();
  }

  function getHitMeshes() {
    const out = [];
    for (const ent of entities.values()) {
      out.push(ent.hitMesh);
    }
    return out;
  }

  function getEntity(stationId) {
    return entities.get(stationId) || null;
  }

  function getAllEntities() {
    return Array.from(entities.values());
  }

  function findNearbyStation(wx, wz, maxDist = 5.4) {
    let best = null;
    let bestDist = maxDist;
    for (const ent of entities.values()) {
      const d = Math.hypot(wx - ent.x, wz - ent.z);
      if (d <= bestDist) {
        bestDist = d;
        best = ent;
      }
    }
    return best;
  }

  function step(t = 0) {
    let idx = 0;
    for (const ent of entities.values()) {
      idx++;
      if (ent.emblemMesh.visible) {
        ent.emblemMesh.rotation.y = t * 1.45 + idx * 0.7;
        ent.emblemMesh.position.y = 4.55 + Math.sin(t * 2.4 + idx) * 0.16;
      }
      if (ent.ringMesh.visible) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.1 + idx);
        if (ent.status === "next") {
          const sc = 1 + pulse * 0.09;
          ent.ringMesh.scale.set(sc, 1, sc);
          ent.ringMat.opacity = 0.45 + pulse * 0.35;
        } else {
          ent.ringMesh.scale.set(1, 1, 1);
          ent.ringMat.opacity = 0.28;
        }
      }
    }
  }

  function dispose() {
    clearStations();
    hitGeo.dispose();
    ringGeo.dispose();
    if (scene) {
      scene.remove(group);
    }
  }

  return {
    group,
    setStations,
    updateProgress,
    getHitMeshes,
    getEntity,
    getAllEntities,
    findNearbyStation,
    step,
    dispose,
  };
}

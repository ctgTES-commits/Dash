import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRunnerCourse,
  evaluateCourseGates,
  evaluateObstacleCollisions,
  getPlatformTransformAt,
  sampleCourseSurfaceAt,
  sampleCourseTrackProgress,
} from "./runner_course";
import { ClassroomHub } from "./classroom_hub";

test("all 6 winding courses build turns, ramps, jump pads, and stay within multiplayer bounds", () => {
  for (let lvl = 1; lvl <= 6; lvl++) {
    const course = buildRunnerCourse(lvl);
    assert.equal(course.level, lvl);
    assert.equal(course.gates.length, 4, `Level ${lvl} must have 4 question gates`);
    assert.ok(course.platforms.length >= 12, `Level ${lvl} should have multi-segment course`);
    assert.ok(course.obstacles.length >= 6, `Level ${lvl} should have obstacles`);

    // Must feature turns (yaw != 0), ramps, and jump pads
    assert.ok(
      course.platforms.some((p) => Math.abs(p.yaw || 0) > 0.2),
      `Level ${lvl} must include left/right turns`,
    );
    assert.ok(
      course.platforms.some((p) => p.kind === "ramp"),
      `Level ${lvl} must include sloped ramps`,
    );
    assert.ok(
      course.obstacles.some((o) => o.kind === "jumppad"),
      `Level ${lvl} must include jump pads`,
    );

    // Every platform, gate, and finish stays inside [-220, 220] multiplayer sync bounds
    for (const p of course.platforms) {
      assert.ok(Math.abs(p.x) <= 220 && Math.abs(p.z) <= 220, `Level ${lvl} platform ${p.id} out of bounds: (${p.x}, ${p.z})`);
    }

    // Spawn must sit solidly on a wide starting platform
    const spawnSurface = sampleCourseSurfaceAt(
      course,
      course.spawn.x,
      course.spawn.y,
      course.spawn.z,
      0.4,
      0,
    );
    assert.ok(spawnSurface, `Level ${lvl} spawn must be on solid ground`);
    assert.ok(spawnSurface.platform.width >= 4, `Level ${lvl} spawn platform must be wide`);

    // Every question gate and the finish podium must rest on solid platforms, and have ordered progressPct
    let prevPct = 0;
    for (const gate of course.gates) {
      const surf = sampleCourseSurfaceAt(course, gate.x, gate.y, gate.z, 0.4, 0);
      assert.ok(surf, `Level ${lvl} gate ${gate.index} must rest on platform`);
      assert.ok(gate.progressPct > prevPct && gate.progressPct < 1, `Level ${lvl} gate ${gate.index} progressPct valid`);
      prevPct = gate.progressPct;
    }
    const finSurf = sampleCourseSurfaceAt(
      course,
      course.finish.x,
      course.finish.y,
      course.finish.z,
      0.4,
      0,
    );
    assert.ok(finSurf, `Level ${lvl} finish podium must rest on platform`);
  }
});

test("lateral moving bridges oscillate perpendicular to rotated track heading and carry surface velocity", () => {
  const course = buildRunnerCourse(1);
  const mov = course.platforms.find((p) => p.kind === "moving");
  assert.ok(mov, "Course should include moving platforms");
  assert.equal(mov.moveAxis, "lateral");

  const t0 = getPlatformTransformAt(mov, 0);
  const t1 = getPlatformTransformAt(mov, 0.6);
  const distMoved = Math.hypot(t1.x - t0.x, t1.z - t0.z);
  assert.ok(distMoved > 0.05, "Lateral bridge should oscillate");
  assert.ok(Math.hypot(t1.x - mov.x, t1.z - mov.z) <= (mov.moveAmp || 0) + 1e-6);

  const surf = sampleCourseSurfaceAt(course, t1.x, t1.y, t1.z, 0.38, 0.6);
  assert.ok(surf);
  assert.equal(surf.platform.id, mov.id);
  assert.equal(surf.carryVx, t1.vx);
  assert.equal(surf.carryVz, t1.vz);
});

test("rotated ramps interpolate elevation smoothly along heading and polyline progress tracks turns", () => {
  const course = buildRunnerCourse(1);
  const ramp = course.platforms.find((p) => p.kind === "ramp" && Math.abs(p.yaw || 0) > 0.5);
  assert.ok(ramp, "Level 1 should have a turned ramp");

  const yaw = ramp.yaw || 0;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const entrySurf = sampleCourseSurfaceAt(
    course,
    ramp.x - fx * (ramp.length * 0.4),
    (ramp.yStart ?? 0) + 0.2,
    ramp.z - fz * (ramp.length * 0.4),
    0.35,
    0,
  );
  const exitSurf = sampleCourseSurfaceAt(
    course,
    ramp.x + fx * (ramp.length * 0.4),
    (ramp.yEnd ?? 0) + 0.2,
    ramp.z + fz * (ramp.length * 0.4),
    0.35,
    0,
  );
  assert.ok(entrySurf && exitSurf);
  assert.ok(exitSurf.surfaceY > entrySurf.surfaceY + 0.5, "Ramp exit must be higher than entry");

  const startProg = sampleCourseTrackProgress(course, course.spawn.x, course.spawn.z);
  const endProg = sampleCourseTrackProgress(course, course.finish.x, course.finish.z);
  assert.ok(startProg.progressPct <= 0.08);
  assert.ok(endProg.progressPct >= 0.92);
});

test("cannot finish level until all 4 rotated question gates are answered", () => {
  const course = buildRunnerCourse(1);
  const answered = new Set<string>();

  // Gate 0 is on a turned East-facing leg in Level 1
  const gate0 = course.gates[0];
  const checkAtGate0 = evaluateCourseGates(course, gate0.z, gate0.x, answered, gate0.y);
  assert.equal(checkAtGate0.triggeredGate?.index, 0);
  assert.equal(checkAtGate0.canCrossFinish, false);

  // Even at finish coordinates, finish is locked if only 3/4 answered
  answered.add(course.gates[0].taskId);
  answered.add(course.gates[1].taskId);
  answered.add(course.gates[2].taskId);
  const partialCheck = evaluateCourseGates(
    course,
    course.finish.z,
    course.finish.x,
    answered,
    course.finish.y,
  );
  assert.equal(partialCheck.canCrossFinish, false);
  assert.equal(partialCheck.reachedFinish, false);

  // Answering all 4 unlocks finish arch
  answered.add(course.gates[3].taskId);
  const completeCheck = evaluateCourseGates(
    course,
    course.finish.z,
    course.finish.x,
    answered,
    course.finish.y,
  );
  assert.equal(completeCheck.canCrossFinish, true);
  assert.equal(completeCheck.reachedFinish, true);
});

test("obstacle collision detects jump pads, boost pads, and hazard knockback", () => {
  const course = buildRunnerCourse(1);

  const jpad = course.obstacles.find((o) => o.kind === "jumppad");
  assert.ok(jpad, "Level 1 must have a jump pad");
  const jpadHit = evaluateObstacleCollisions(course, jpad.x, jpad.y, jpad.z, 0.4, 1.6, 0);
  assert.equal(jpadHit?.kind, "jumppad");
  assert.equal(jpadHit?.isHazard, false);
  assert.ok(jpadHit && jpadHit.knockVy >= 15, "Jump pad launches upward");

  const boost = course.obstacles.find((o) => o.kind === "boost");
  assert.ok(boost);
  const boostHit = evaluateObstacleCollisions(course, boost.x, boost.y, boost.z, 0.38, 1.8, 0);
  assert.equal(boostHit?.kind, "boost");
  assert.equal(boostHit?.isHazard, false);

  const spinner = course.obstacles.find((o) => o.kind === "spinner");
  assert.ok(spinner);
  const spinHit = evaluateObstacleCollisions(course, spinner.x, spinner.y, spinner.z, 0.38, 1.8, 0);
  assert.equal(spinHit?.kind, "spinner");
  assert.equal(spinHit?.isHazard, true);
  assert.ok(spinHit && spinHit.knockVy > 0);
});

test("ClassroomHub host can toggle slapEnabled setting with valid hostToken", () => {
  const events: Array<{ code: string; payload: unknown }> = [];
  const hub = new ClassroomHub({
    onRoomEvent: (code, payload) => events.push({ code, payload }),
  });

  const created = hub.createRoom("Klasse Test", { slapEnabled: false });
  assert.equal(created.room.slapEnabled, false);
  assert.equal(hub.isSlapEnabled(created.room.code), false);

  // Unauthorized hostToken must fail with 403
  const badUpdate = hub.updateRoomSettings(created.room.code, "wrong-token", { slapEnabled: true });
  assert.equal(badUpdate.ok, false);
  if (!badUpdate.ok) assert.equal(badUpdate.status, 403);
  assert.equal(hub.isSlapEnabled(created.room.code), false);

  // Valid hostToken updates setting and broadcasts mp_room_settings
  const goodUpdate = hub.updateRoomSettings(created.room.code, created.hostToken, { slapEnabled: true });
  assert.equal(goodUpdate.ok, true);
  if (goodUpdate.ok) assert.equal(goodUpdate.room.slapEnabled, true);
  assert.equal(hub.isSlapEnabled(created.room.code), true);
  assert.ok(
    events.some(
      (ev) =>
        ev.code === created.room.code &&
        (ev.payload as { type?: string; slapEnabled?: boolean })?.type === "mp_room_settings" &&
        (ev.payload as { slapEnabled?: boolean })?.slapEnabled === true,
    ),
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRunnerCourse,
  evaluateCourseGates,
  evaluateEnemyCollisions,
  evaluateObstacleCollisions,
  getEnemyStateAt,
  getPlatformTransformAt,
  sampleCourseSurfaceAt,
  sampleCourseTrackProgress,
} from "./runner_course";
import { ClassroomHub } from "./classroom_hub";
import { checkMathQuizAnswer, generateMathQuizQuestion } from "./math_quiz";
import { encodeQrMatrix, renderQrSvg } from "./qr_svg";
import {
  GERMAN_GRAMMAR_STATIONS,
  VOCAB_ORBS_BY_LEVEL,
  evaluateTaskAnswer,
  getPublicStations,
} from "./german_curriculum";

test("all 6 winding courses build 10 gates, turns, ramps, jump pads, crumbling stones, and Crash-style enemies", () => {
  assert.equal(GERMAN_GRAMMAR_STATIONS.length, 6);

  for (let lvl = 1; lvl <= 6; lvl++) {
    const station = GERMAN_GRAMMAR_STATIONS.find((s) => s.level === lvl);
    assert.ok(station && station.tasks.length >= 10, `Curriculum level ${lvl} must have >= 10 tasks`);

    const course = buildRunnerCourse(lvl);
    assert.equal(course.level, lvl);
    assert.equal(course.gates.length, 10, `Level ${lvl} must have 10 question gates`);
    assert.ok(course.platforms.length >= 24, `Level ${lvl} should have multi-segment 10-gate course`);
    assert.ok(course.obstacles.length >= 8, `Level ${lvl} should have >= 8 obstacles`);
    assert.ok(course.enemies.length >= 5, `Level ${lvl} must include >= 5 patrolling/charging enemies`);

    // Must feature turns (yaw != 0), ramps, jump pads, and crumbling platforms
    assert.ok(
      course.platforms.some((p) => Math.abs(p.yaw || 0) > 0.2),
      `Level ${lvl} must include left/right turns`,
    );
    assert.ok(
      course.platforms.some((p) => p.kind === "ramp"),
      `Level ${lvl} must include sloped ramps`,
    );
    assert.ok(
      course.platforms.some((p) => p.kind === "crumbling"),
      `Level ${lvl} must include crumbling stepping platforms`,
    );
    assert.ok(
      course.obstacles.some((o) => o.kind === "jumppad"),
      `Level ${lvl} must include jump pads`,
    );

    // Every platform, gate, and finish stays inside [-220, 220] multiplayer sync bounds
    for (const p of course.platforms) {
      assert.ok(
        Math.abs(p.x) <= 220 && Math.abs(p.z) <= 220,
        `Level ${lvl} platform ${p.id} out of bounds: (${p.x}, ${p.z})`,
      );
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
      assert.ok(
        gate.progressPct > prevPct && gate.progressPct < 1,
        `Level ${lvl} gate ${gate.index} progressPct valid`,
      );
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

    // Level must include 10s countdown TNT crates and Vocab & Tip orbs resting on solid platforms
    assert.ok(course.tntCrates.length >= 2, `Level ${lvl} must include >= 2 TNT crates`);
    for (const crate of course.tntCrates) {
      assert.equal(crate.countdownSec, 10, `TNT crate ${crate.id} must have 10s countdown`);
      const crateSurf = sampleCourseSurfaceAt(course, crate.x, crate.y, crate.z, 0.35, 0);
      assert.ok(crateSurf, `Level ${lvl} TNT crate ${crate.id} must rest on solid platform`);
    }

    assert.ok(course.vocabOrbs.length >= 3, `Level ${lvl} must include >= 3 vocab & tip orbs`);
    for (const orb of course.vocabOrbs) {
      assert.ok(orb.termDe.length > 0 && orb.tipDe.length > 0 && orb.tipEn.length > 0);
      const orbSurf = sampleCourseSurfaceAt(course, orb.x, orb.y - 1.2, orb.z, 0.35, 0);
      assert.ok(orbSurf, `Level ${lvl} vocab orb ${orb.id} must hover over a solid platform`);
    }
  }
});

test("crumbling platforms vanish when marked collapsed in collapsedPlatformIds", () => {
  const course = buildRunnerCourse(1);
  const crumb = course.platforms.find((p) => p.kind === "crumbling");
  assert.ok(crumb, "Level 1 must include crumbling stepping stones");

  const solidHit = sampleCourseSurfaceAt(course, crumb.x, crumb.y + 0.1, crumb.z, 0.4, 0);
  assert.ok(solidHit, "Crumbling stone supports player initially");

  const collapsed = new Set<string>([crumb.id]);
  const missingHit = sampleCourseSurfaceAt(course, crumb.x, crumb.y + 0.1, crumb.z, 0.4, 0, collapsed);
  assert.equal(missingHit, null, "Collapsed crumbling stone must not support player");
});

test("Crash-style patrolling enemies bounce when stomped from above and knock back on side impact", () => {
  const course = buildRunnerCourse(1);
  const enemy = course.enemies[0];
  assert.ok(enemy, "Course must have enemies");

  const es0 = getEnemyStateAt(enemy, 0);
  const es1 = getEnemyStateAt(enemy, 0.75);
  assert.ok(Math.hypot(es1.x - es0.x, es1.z - es0.z) > 0.05, "Enemy must patrol along its track");

  // Stomping downward from slightly above bounces upward
  const stompHit = evaluateEnemyCollisions(
    course,
    es0.x,
    es0.y + 0.85,
    es0.z,
    -5.0,
    0.38,
    1.7,
    0,
  );
  assert.equal(stompHit?.enemyId, enemy.id);
  assert.equal(stompHit?.interaction, "stomp");
  assert.ok(stompHit && stompHit.bounceVy >= 12);

  // Side collision knocks runner away
  const sideHit = evaluateEnemyCollisions(
    course,
    es0.x + 0.35,
    es0.y + 0.1,
    es0.z,
    0,
    0.38,
    1.7,
    0,
  );
  assert.equal(sideHit?.enemyId, enemy.id);
  assert.equal(sideHit?.interaction, "hit");
  assert.ok(sideHit && sideHit.knockVy > 5);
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

test("cannot finish level until all 10 rotated question gates are answered", () => {
  const course = buildRunnerCourse(1);
  const answered = new Set<string>();

  const gate0 = course.gates[0];
  const checkAtGate0 = evaluateCourseGates(course, gate0.z, gate0.x, answered, gate0.y);
  assert.equal(checkAtGate0.triggeredGate?.index, 0);
  assert.equal(checkAtGate0.canCrossFinish, false);

  // Even at finish coordinates, finish is locked if only 9/10 answered
  for (let i = 0; i < 9; i++) {
    answered.add(course.gates[i].taskId);
  }
  const partialCheck = evaluateCourseGates(
    course,
    course.finish.z,
    course.finish.x,
    answered,
    course.finish.y,
  );
  assert.equal(partialCheck.canCrossFinish, false);
  assert.equal(partialCheck.reachedFinish, false);

  // Answering all 10 unlocks finish arch
  answered.add(course.gates[9].taskId);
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

  const badUpdate = hub.updateRoomSettings(created.room.code, "wrong-token", { slapEnabled: true });
  assert.equal(badUpdate.ok, false);
  if (!badUpdate.ok) assert.equal(badUpdate.status, 403);
  assert.equal(hub.isSlapEnabled(created.room.code), false);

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

test("Math quiz generator produces 4 distinct options, German hintDe, and verifiable correct answer", () => {
  for (let lvl = 1; lvl <= 6; lvl++) {
    const q = generateMathQuizQuestion(lvl);
    assert.ok(q.prompt.includes("= ?"));
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correctAnswer));
    assert.ok(q.hint.length > 3 && q.hintDe.length > 3, `Level ${lvl} math question must include DE & EN hints`);
    assert.equal(checkMathQuizAnswer(q, q.correctAnswer), true);
    const wrong = q.options.find((opt) => opt !== q.correctAnswer)!;
    assert.equal(checkMathQuizAnswer(q, wrong), false);
  }
});

test("Public grammar stations and answer checks expose German hints and explanations for all 60 tasks", () => {
  const pub = getPublicStations();
  assert.equal(pub.length, 6);
  for (const st of pub) {
    assert.ok((VOCAB_ORBS_BY_LEVEL[st.level] || []).length >= 3);
    assert.equal(st.tasks.length, 10);
    for (const task of st.tasks) {
      assert.ok(task.promptHintDe.length > 4, `Missing German hint on ${task.id}`);
      const evalRes = evaluateTaskAnswer(st.id, task.id, "__wrong__");
      assert.equal(evalRes.ok, true);
      if (evalRes.ok) {
        assert.ok(evalRes.explanationDe.length > 6, `Missing German explanation on ${task.id}`);
      }
    }
  }
});

test("QR SVG encoder generates valid finder squares and SVG markup for iPad join URLs", () => {
  const sampleUrl = "https://ais-pre-example-classroom-host.run.app/?join=K7M4P2";
  const mat = encodeQrMatrix(sampleUrl);
  assert.ok(mat.size >= 21);
  // Top-left finder corner (0,0)..(6,6) outer ring dark
  assert.equal(mat.modules[0], 1);
  assert.equal(mat.modules[6], 1);
  assert.equal(mat.modules[3 * mat.size + 3], 1); // center dark module of finder

  const svg = renderQrSvg(sampleUrl, { sizePx: 140 });
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('viewBox="0 0 '));
  assert.ok(svg.includes("<path d=\"M"));
});


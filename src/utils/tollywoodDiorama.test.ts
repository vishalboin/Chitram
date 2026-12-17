import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAAHUBALI_LOOP_SEC,
  DIORAMA_SCENES,
  EEGA_LOOP_SEC,
  MAYABAZAR_LOOP_SEC,
  SCENE_CYCLE_DURATION_SEC,
  computeDioramaPlacement,
  evaluateBaahubaliLoop,
  evaluateEegaLoop,
  evaluateMayabazarLoop,
  isoToScreen,
  resolveActiveDioramaScene,
} from './tollywoodDiorama';

test('isoToScreen projects 3D coordinates onto deterministic 2:1 isometric axes', () => {
  const origin = isoToScreen(0, 0, 0, 20);
  assert.deepEqual(origin, { x: 0, y: 0 });

  const stepX = isoToScreen(1, 0, 0, 20);
  assert.deepEqual(stepX, { x: 20, y: 10 });

  const stepY = isoToScreen(0, 1, 0, 20);
  assert.deepEqual(stepY, { x: -20, y: 10 });

  const stepZ = isoToScreen(0, 0, 1, 20);
  assert.deepEqual(stepZ, { x: 0, y: -20 });
});

test('computeDioramaPlacement nests diorama cleanly in wide left wing and hides on narrow screens', () => {
  const desktop = computeDioramaPlacement(1440, 900);
  assert.equal(desktop.visible, true);
  assert.ok(desktop.wingWidth >= 300);
  assert.ok(desktop.originX > 60 && desktop.originX < desktop.wingWidth);
  assert.ok(desktop.scale >= 0.9 && desktop.scale <= 1.12);

  const narrow = computeDioramaPlacement(820, 900);
  assert.equal(narrow.visible, false);

  const short = computeDioramaPlacement(1440, 440);
  assert.equal(short.visible, false);
});

test('resolveActiveDioramaScene cycles smoothly through Mayabazar, Eega, and Baahubali', () => {
  assert.deepEqual(DIORAMA_SCENES, ['mayabazar', 'eega', 'baahubali']);

  const first = resolveActiveDioramaScene(2.0);
  assert.equal(first.sceneId, 'mayabazar');
  assert.equal(first.transitionAlpha, 1);

  const second = resolveActiveDioramaScene(SCENE_CYCLE_DURATION_SEC + 2.5);
  assert.equal(second.sceneId, 'eega');
  assert.equal(second.transitionAlpha, 1);

  const third = resolveActiveDioramaScene(SCENE_CYCLE_DURATION_SEC * 2 + 2.5);
  assert.equal(third.sceneId, 'baahubali');
  assert.equal(third.transitionAlpha, 1);

  const fadeOut = resolveActiveDioramaScene(SCENE_CYCLE_DURATION_SEC - 0.15);
  assert.ok(fadeOut.transitionAlpha < 0.5 && fadeOut.transitionAlpha > 0);

  const forced = resolveActiveDioramaScene(1.0, 'eega');
  assert.equal(forced.sceneId, 'eega');
  assert.equal(forced.transitionAlpha, 1);
});

test('evaluateMayabazarLoop runs seamless multi-beat cycle from platter lift through swallow to settle', () => {
  const s0 = evaluateMayabazarLoop(0);
  const sEnd = evaluateMayabazarLoop(MAYABAZAR_LOOP_SEC);
  assert.equal(s0.beat, 'awakening');
  assert.equal(sEnd.beat, 'awakening');
  assert.equal(s0.treats.length, 3);

  const orbit = evaluateMayabazarLoop(MAYABAZAR_LOOP_SEC * 0.45);
  assert.equal(orbit.beat, 'orbit');
  assert.ok(orbit.mouthOpen > 0.7);
  assert.ok(orbit.treats.some((t) => t.vz > 1.0 && t.alpha > 0.5));

  const gulp = evaluateMayabazarLoop(MAYABAZAR_LOOP_SEC * 0.82);
  assert.equal(gulp.beat, 'gulp');
  assert.equal(gulp.happyEyes, true);

  const settle = evaluateMayabazarLoop(MAYABAZAR_LOOP_SEC * 0.99);
  assert.equal(settle.beat, 'settle');
  for (const t of settle.treats) {
    assert.ok(t.alpha > 0.8);
    assert.ok(t.scale > 0.9);
  }
});

test('evaluateEegaLoop smoothly patrols, nudges the golden needle, perches in triumph, and settles', () => {
  const patrol = evaluateEegaLoop(EEGA_LOOP_SEC * 0.12);
  assert.equal(patrol.beat, 'patrol');
  assert.ok(patrol.flyZ > 1.2);
  assert.equal(patrol.needleLiftZ, 0);

  const nudge = evaluateEegaLoop(EEGA_LOOP_SEC * 0.5);
  assert.equal(nudge.beat, 'nudge');
  assert.ok(nudge.needleLiftZ > 0.05);

  const triumph = evaluateEegaLoop(EEGA_LOOP_SEC * 0.68);
  assert.equal(triumph.beat, 'triumph');
  assert.equal(triumph.triumphSparkle, true);
  assert.ok(triumph.needleGlint > 0.5);

  const settle = evaluateEegaLoop(EEGA_LOOP_SEC * 0.99);
  assert.equal(settle.beat, 'settle');
  assert.ok(settle.needleLiftZ < 0.05);
});

test('evaluateBaahubaliLoop smoothly lifts and consecrates the basalt Lingam before resting it down', () => {
  const approach = evaluateBaahubaliLoop(BAAHUBALI_LOOP_SEC * 0.1);
  assert.equal(approach.beat, 'approach');
  assert.ok(approach.lingamZ < 0.3);

  const hoist = evaluateBaahubaliLoop(BAAHUBALI_LOOP_SEC * 0.42);
  assert.equal(hoist.beat, 'hoist');
  assert.ok(hoist.lingamZ > 0.8);
  assert.ok(hoist.armRaise > 0.5);

  const consecrate = evaluateBaahubaliLoop(BAAHUBALI_LOOP_SEC * 0.7);
  assert.equal(consecrate.beat, 'consecrate');
  assert.ok(consecrate.lingamZ > 1.45);
  assert.ok(consecrate.sacredGlow > 0.7);

  const settle = evaluateBaahubaliLoop(BAAHUBALI_LOOP_SEC * 0.99);
  assert.equal(settle.beat, 'settle');
  assert.ok(settle.lingamZ < 0.3);
});

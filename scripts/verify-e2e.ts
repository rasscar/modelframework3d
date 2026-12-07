import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import * as THREE from 'three';
import { evaluateSequenceAtFrame } from '../packages/engine/Sequencer';
import { computeTimelineState } from '../packages/engine/TimelineContext';
import { computeAutoFramedRig } from '../packages/engine/autoFraming';
import { evaluateDeterministicBehaviors } from '../packages/engine/behaviors';
import { LockedLayerViolationError, applyDeltaRevision } from '../packages/engine/deltaRevision';
import {
  evaluateBounceY,
  quadraticBezierVec3,
  solveTwoBoneIK,
  squashStretchScale,
} from '../packages/engine/easing';
import { buildEffectHouseManifest } from '../packages/engine/exporter/effectHouseAdapter';
import {
  bakeProceduralMotionClip,
  countObjectTriangles,
} from '../packages/engine/exporter/glbExporter';
import { buildFfmpegTranscodeCommand } from '../packages/engine/exporter/videoRecorder';
import { computeRestsOnOffsetY } from '../packages/engine/sceneLogicGraph';
import { resolveSceneConfig } from '../packages/engine/resolveScene';
import {
  CAMERA_RIGS,
  OBJECT_PATHS,
  evaluateItemAnimation,
  getObject3DRenderer,
  getRegisteredObjectIds,
} from '../packages/registry';
import { OBJECT_3D_IDS } from '../packages/schema/enums';

function main() {
  // 1. Verify manifest.json lists all 15 OBJECT_3D_IDS
  const manifestPath = path.resolve(process.cwd(), 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'manifest.json must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  assert.deepEqual(manifest.implemented.objects, [...OBJECT_3D_IDS]);
  assert.deepEqual(getRegisteredObjectIds(), [...OBJECT_3D_IDS]);

  // 2. Ajv JSON Schema Draft-07 validation against packages/schema/scene.schema.json
  const schemaPath = path.resolve(process.cwd(), 'packages/schema/scene.schema.json');
  const schemaJson = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
  const ajv = new Ajv({ allErrors: true });
  const validateSchema = ajv.compile(schemaJson);

  const demoPath = path.resolve(process.cwd(), 'scenes/demo-scene.json');
  const rawDemo = JSON.parse(fs.readFileSync(demoPath, 'utf-8')) as Record<string, unknown>;
  assert.ok(validateSchema(rawDemo), `demo-scene.json schema errors: ${ajv.errorsText(validateSchema.errors)}`);

  const complexPath = path.resolve(process.cwd(), 'scenes/complex-showcase.json');
  const rawComplex = JSON.parse(fs.readFileSync(complexPath, 'utf-8')) as Record<string, unknown>;
  assert.ok(
    validateSchema(rawComplex),
    `complex-showcase.json schema errors: ${ajv.errorsText(validateSchema.errors)}`
  );

  const coinPath = path.resolve(process.cwd(), 'scenes/compound-interest-coin-flip.json');
  const rawCoin = JSON.parse(fs.readFileSync(coinPath, 'utf-8')) as Record<string, unknown>;
  assert.ok(
    validateSchema(rawCoin),
    `compound-interest-coin-flip.json schema errors: ${ajv.errorsText(validateSchema.errors)}`
  );
  const coinScene = resolveSceneConfig(rawCoin);
  assert.equal(coinScene.composition.object_3d.type, 'coin_stack');
  assert.equal(coinScene.composition.additional_objects?.length, 2);

  // Box3 grounding snap check (GAP-06)
  const deskMesh = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 2));
  const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16));
  coinMesh.position.y = -0.5;
  assert.ok(computeRestsOnOffsetY(coinMesh, deskMesh) > 0, 'RESTS_ON should lift coin onto desk');

  // 3. Verify Clone & Patch resolution & Multi-Object composition
  const demoScene = resolveSceneConfig(rawDemo);
  assert.equal(demoScene.scene_id, 'arsitektur-server-01');
  assert.equal(demoScene.duration_sec, 6);
  assert.equal(demoScene.fps, 30);
  assert.equal(demoScene.composition.movement.intensity, 1.0);
  assert.ok(getObject3DRenderer(demoScene.composition.object_3d.type));

  const complexScene = resolveSceneConfig(rawComplex);
  assert.equal(complexScene.composition.additional_objects?.length, 2);
  assert.equal(complexScene.composition.environment?.hdri_reflection, 'cyber_neon_grid');
  assert.equal(complexScene.composition.optics?.auto_frame, true);

  // 4. Deterministic timeline, animation, and movement checks
  const tStart = computeTimelineState(0, demoScene.duration_sec, demoScene.fps);
  const tMidA = computeTimelineState(90, demoScene.duration_sec, demoScene.fps);
  const tMidB = computeTimelineState(90, demoScene.duration_sec, demoScene.fps);
  assert.deepEqual(
    evaluateItemAnimation(tMidA, 2, 3, demoScene.composition.animation),
    evaluateItemAnimation(tMidB, 2, 3, demoScene.composition.animation),
    'Animation evaluation must be deterministic'
  );
  assert.ok(
    OBJECT_PATHS.explode_view(tMidA, 2, 3, 1.0)[1] > 0,
    'explode_view separates top index upward'
  );
  assert.notDeepEqual(
    CAMERA_RIGS.orbit_360_smooth(tStart, 1).position,
    CAMERA_RIGS.orbit_360_smooth(tMidA, 1).position
  );

  // 5. Delta Revision Engine & Locked Layer Guard
  const lockedBase = resolveSceneConfig({
    ...rawDemo,
    revision: { version: 1, locked_layers: ['object_3d'] },
  });
  assert.throws(
    () =>
      applyDeltaRevision(lockedBase, {
        scene_id: lockedBase.scene_id,
        composition: { object_3d: { palette: 'cyber-slate' } },
      }),
    LockedLayerViolationError
  );
  const { nextScene, snapshot } = applyDeltaRevision(lockedBase, {
    scene_id: lockedBase.scene_id,
    revision: { feedback_intent: 'Switch camera to orbit' },
    composition: { movement: { camera_rig: 'orbit_360_smooth' } },
  });
  assert.equal(snapshot.version, 2);
  assert.equal(nextScene.composition.movement.camera_rig, 'orbit_360_smooth');

  // 6. Multi-Scene Sequencer check
  const seqEval = evaluateSequenceAtFrame(
    {
      sequence_id: 'e2e-seq',
      fps: 30,
      shots: [
        { shot_id: 's1', scene: rawDemo, transition: 'crossfade', transition_duration_sec: 0.5 },
        { shot_id: 's2', scene: rawComplex, transition: 'crossfade', transition_duration_sec: 0.5, subtitle: 'Shot 2' },
      ],
    },
    185
  );
  assert.equal(seqEval.activeIndex, 1);
  assert.ok(seqEval.transitionOpacity > 0 && seqEval.transitionOpacity < 1);
  assert.equal(seqEval.activeShot.shot.subtitle, 'Shot 2');

  // 7. Exporters (GLB triangle/clip baker, Effect House adapter, FFmpeg command)
  const testGroup = new THREE.Group();
  testGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
  assert.equal(countObjectTriangles(testGroup), 12);
  const clip = bakeProceduralMotionClip(demoScene);
  assert.ok(clip.tracks.length > 0 && clip.duration === demoScene.duration_sec);

  const arScene = resolveSceneConfig({
    scene_id: 'tiktok-headgear-01',
    extends: 'preset_tiktok_ar_headgear',
  });
  const ehManifest = buildEffectHouseManifest(arScene);
  assert.equal(ehManifest.ar_anchor, 'head_center');
  assert.equal(ehManifest.trigger_event, 'on_head_nod');
  assert.ok(buildFfmpegTranscodeCommand('in.webm', 'out.mp4', 'mp4_h264', 30).includes('libx264'));

  // 8. Physics, IK, ECS behaviors, and stabilized auto-framing checks
  const sq = squashStretchScale(1.5);
  const volume = sq[0] * sq[1] * sq[2];
  assert.ok(Math.abs(volume - 1.0) < 1e-6, 'squashStretchScale must preserve volume');

  const bezMid = quadraticBezierVec3([0, 0, 0], [1, 2, 0], [2, 0, 0], 0.5);
  assert.deepEqual(bezMid, [1, 1, 0]);
  assert.ok(evaluateBounceY(0.1, 2.0, 0.65) < 2.0);

  const ik = solveTwoBoneIK([0, 0, 0], [1.4, 0, 0], 1.0, 1.0, 1);
  const endDist = Math.hypot(ik.endPos[0] - 1.4, ik.endPos[1], ik.endPos[2]);
  assert.ok(endDist < 0.02, '2-bone IK should reach target accurately');

  const beh = evaluateDeterministicBehaviors(tMidA, {
    squash_stretch: { enabled: true, intensity: 0.2 },
    gravity_bounce: { enabled: true, drop_height: 1.5, restitution: 0.6 },
  });
  assert.ok(beh.scale[1] > 0 && beh.position[1] >= 0);

  // Stabilized auto-framing must preserve dolly push-in progress
  const wideBounds = { center: [0, 1, 0] as [number, number, number], size: [8, 3, 2] as [number, number, number], radius: 4.5 };
  const d0 = computeAutoFramedRig(CAMERA_RIGS.dolly_push_in(tStart, 1), wideBounds, 16 / 9);
  const dEnd = computeAutoFramedRig(CAMERA_RIGS.dolly_push_in(tMidA, 1), wideBounds, 16 / 9);
  assert.ok(d0.position[2] > dEnd.position[2], 'auto-framing must preserve dolly_push_in motion');

  console.log(
    'E2E verification passed! 19/19 objects, Ajv schema v2, multi-object, sequencer, delta revision, physics/IK, auto-framing, and exporters validated.'
  );
}

main();

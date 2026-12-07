import React, { useEffect, useMemo, useRef } from 'react';
import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAMERA_RIGS,
  getObject3DRenderer,
} from '../registry';
import {
  ObjectLayerConfig,
  OpticsConfig,
  SceneConfig,
  ScenePatchConfig,
} from '../schema/types';
import { TimelineState, computeTimelineState } from './TimelineContext';
import { BoundingMetrics, computeAutoFramedRig, computeGroupBounds } from './autoFraming';
import { BehaviorWrapper } from './behaviors';
import { easeInOutCubic, focalLengthToVerticalFovDeg, lerp } from './easing';
import { OfflineHdriEnvironment, OpticalPostProcessing } from './StudioEffects';
import {
  LIGHTING_RIGS,
  MOOD_PRESETS,
  getPalette,
} from './palettes';
import { resolveSceneConfig } from './resolveScene';
import { SpatialRelation, applySceneLogicGraph } from './sceneLogicGraph';

export interface SceneExportHandle {
  scene: THREE.Scene;
  objectsGroup: THREE.Group | null;
  gl: THREE.WebGLRenderer;
}

export interface SceneAssemblerProps {
  /** Raw scene JSON (full SceneConfig or Clone & Patch ScenePatchConfig). */
  scene: SceneConfig | ScenePatchConfig | Record<string, unknown>;
  /** Deterministic frame index (0 .. duration_sec * fps). */
  frame?: number;
  /** Optional free OrbitControls mode for visual inspection in preview. */
  allowOrbitControls?: boolean;
  /** Optional callback exposing live Three.js handles for GLB/video export. */
  onSceneReady?: (handle: SceneExportHandle) => void;
  /** Optional canvas container className. */
  className?: string;
  /** Optional inline style for canvas wrapper. */
  style?: React.CSSProperties;
}

interface DeterministicCameraProps {
  sceneId: string;
  timeline: TimelineState;
  cameraRigId: SceneConfig['composition']['movement']['camera_rig'];
  intensity: number;
  optics?: OpticsConfig;
  objectsGroupRef: React.RefObject<THREE.Group>;
  disabled: boolean;
}

const DeterministicCameraRig: React.FC<DeterministicCameraProps> = ({
  sceneId,
  timeline,
  cameraRigId,
  intensity,
  optics,
  objectsGroupRef,
  disabled,
}) => {
  const { camera, size } = useThree();
  const rigFn = CAMERA_RIGS[cameraRigId] ?? CAMERA_RIGS.static_hero;
  const baseRig = rigFn(timeline, intensity);
  const autoFrame = optics?.auto_frame ?? true;
  const peakBoundsRef = useRef<BoundingMetrics | null>(null);

  useEffect(() => {
    peakBoundsRef.current = null;
  }, [sceneId]);

  const applyCamera = () => {
    if (disabled) return;
    const aspect = size.height > 0 ? size.width / size.height : 16 / 9;

    if (autoFrame) {
      const liveBounds = computeGroupBounds(objectsGroupRef.current);
      if (liveBounds) {
        const prev = peakBoundsRef.current;
        peakBoundsRef.current = prev
          ? {
              center: liveBounds.center,
              size: [
                Math.max(prev.size[0], liveBounds.size[0]),
                Math.max(prev.size[1], liveBounds.size[1]),
                Math.max(prev.size[2], liveBounds.size[2]),
              ],
              radius: Math.max(prev.radius, liveBounds.radius),
            }
          : liveBounds;
      }
    }

    const rigState = autoFrame
      ? computeAutoFramedRig(baseRig, peakBoundsRef.current, aspect)
      : baseRig;

    // Optional target tracking by layer ID
    let lookAtTarget = rigState.lookAt;
    if (optics?.focus_target_id && objectsGroupRef.current) {
      const targetObj = objectsGroupRef.current.getObjectByName(optics.focus_target_id);
      if (targetObj) {
        const targetBounds = computeGroupBounds(targetObj);
        if (targetBounds) lookAtTarget = targetBounds.center;
      }
    }

    // Optical focal length (with optional zoom interpolation)
    const startFocal = optics?.focal_length_mm;
    const endFocal = optics?.focal_length_end_mm;
    const activeFocal =
      typeof startFocal === 'number'
        ? typeof endFocal === 'number'
          ? lerp(startFocal, endFocal, easeInOutCubic(timeline.progress))
          : startFocal
        : undefined;
    const fov =
      typeof activeFocal === 'number'
        ? focalLengthToVerticalFovDeg(activeFocal, 24)
        : rigState.fovDeg;

    camera.position.set(...rigState.position);
    camera.lookAt(...lookAtTarget);
    if (optics?.roll_deg) {
      camera.rotateZ((optics.roll_deg * Math.PI) / 180);
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  };

  useEffect(() => {
    applyCamera();
  });

  useFrame(() => {
    applyCamera();
  });

  return null;
};

const DebugGizmos: React.FC<{
  enabled: boolean;
  objectsGroupRef: React.RefObject<THREE.Group>;
  cameraRigId: SceneConfig['composition']['movement']['camera_rig'];
  intensity: number;
  durationSec: number;
  fps: number;
}> = ({ enabled, objectsGroupRef, cameraRigId, intensity, durationSec, fps }) => {
  const { scene } = useThree();
  const helperRef = useRef<THREE.Box3Helper | null>(null);

  const trajectoryPoints = useMemo<[number, number, number][]>(() => {
    if (!enabled) return [];
    const rigFn = CAMERA_RIGS[cameraRigId] ?? CAMERA_RIGS.static_hero;
    const steps = 24;
    const totalFrames = Math.max(1, Math.round(durationSec * fps));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = computeTimelineState((i / steps) * totalFrames, durationSec, fps);
      return rigFn(t, intensity).position;
    });
  }, [enabled, cameraRigId, intensity, durationSec, fps]);

  useFrame(() => {
    if (!enabled) return;
    if (helperRef.current) {
      scene.remove(helperRef.current);
      helperRef.current.dispose();
      helperRef.current = null;
    }
    if (objectsGroupRef.current) {
      const box = new THREE.Box3().setFromObject(objectsGroupRef.current);
      if (!box.isEmpty()) {
        const helper = new THREE.Box3Helper(box, new THREE.Color('#38bdf8'));
        scene.add(helper);
        helperRef.current = helper;
      }
    }
  });

  useEffect(() => {
    return () => {
      if (helperRef.current) {
        scene.remove(helperRef.current);
        helperRef.current.dispose();
        helperRef.current = null;
      }
    };
  }, [enabled, scene]);

  if (!enabled) return null;

  return (
    <>
      <gridHelper args={[16, 16, '#38bdf8', '#1e293b']} position={[0, -0.34, 0]} />
      <axesHelper args={[2.5]} />
      {trajectoryPoints.length >= 2 ? (
        <Line points={trajectoryPoints} color="#f59e0b" lineWidth={1.5} dashed />
      ) : null}
    </>
  );
};

const SceneHandleBridge: React.FC<{
  objectsGroupRef: React.RefObject<THREE.Group>;
  onSceneReady?: (handle: SceneExportHandle) => void;
}> = ({ objectsGroupRef, onSceneReady }) => {
  const { scene, gl } = useThree();

  useEffect(() => {
    if (onSceneReady) {
      onSceneReady({
        scene,
        objectsGroup: objectsGroupRef.current,
        gl,
      });
    }
  }, [onSceneReady, scene, gl, objectsGroupRef]);

  return null;
};

const StudioLightingAndBackdrop: React.FC<{
  scene: SceneConfig;
}> = ({ scene }) => {
  const env = scene.composition.environment;
  const moodId =
    scene.target_platform === 'transparent_overlay_webm'
      ? 'transparent_void'
      : env?.mood_preset ?? 'dark_luxury_emerald';
  const mood = MOOD_PRESETS[moodId] ?? MOOD_PRESETS.dark_luxury_emerald;
  const rigId = env?.lighting_rig ?? 'three_point_dramatic';
  const lights = LIGHTING_RIGS[rigId] ?? LIGHTING_RIGS.three_point_dramatic;
  const hdriId = env?.hdri_reflection ?? 'studio_softbox_01';

  const fogEnabled = env?.fog?.enabled ?? false;
  const fogColor = env?.fog?.color ?? mood.fogColor;
  const fogDensity = env?.fog?.density ?? 0.03;

  return (
    <>
      {mood.background ? <color attach="background" args={[mood.background]} /> : null}
      {fogEnabled ? <fogExp2 attach="fog" args={[fogColor, fogDensity]} /> : null}

      <OfflineHdriEnvironment preset={hdriId} />
      <ambientLight color={mood.ambientColor} intensity={mood.ambientIntensity} />

      {lights.map((light, idx) => {
        if (light.kind === 'directional') {
          return (
            <directionalLight
              key={`dir-${idx}`}
              position={light.position}
              intensity={light.intensity}
              color={light.color}
              castShadow={light.castShadow}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
            />
          );
        }
        if (light.kind === 'spot') {
          return (
            <spotLight
              key={`spot-${idx}`}
              position={light.position}
              intensity={light.intensity}
              color={light.color}
              angle={0.55}
              penumbra={0.5}
              castShadow={light.castShadow}
            />
          );
        }
        return (
          <pointLight
            key={`point-${idx}`}
            position={light.position}
            intensity={light.intensity}
            color={light.color}
          />
        );
      })}

      {/* Ground shadow receiver (omitted on transparent overlay) */}
      {mood.background ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color={mood.floorColor} roughness={0.85} metalness={0.1} />
        </mesh>
      ) : null}
    </>
  );
};

const SpatialGroundingSolver: React.FC<{
  objectsGroupRef: React.RefObject<THREE.Group>;
  layers: ObjectLayerConfig[];
}> = ({ objectsGroupRef, layers }) => {
  const relations = useMemo<SpatialRelation[]>(() => {
    const out: SpatialRelation[] = [];
    for (const layer of layers) {
      if (layer.rests_on) {
        out.push({
          subjectId: layer.id ?? layer.type,
          relation: 'RESTS_ON',
          targetId: layer.rests_on,
          clearance: 0.005,
        });
      }
    }
    return out;
  }, [layers]);

  useFrame(() => {
    if (relations.length === 0 || !objectsGroupRef.current) return;
    for (const layer of layers) {
      if (!layer.rests_on) continue;
      const obj = objectsGroupRef.current.getObjectByName(layer.id ?? layer.type);
      if (obj) {
        obj.position.y = layer.position_offset?.[1] ?? 0;
        obj.updateMatrixWorld(true);
      }
    }
    applySceneLogicGraph(objectsGroupRef.current, relations);
  });

  return null;
};

const ObjectLayerRenderer: React.FC<{
  layer: ObjectLayerConfig;
  baseComposition: SceneConfig['composition'];
  timeline: TimelineState;
  wireframeDebug: boolean;
}> = ({ layer, baseComposition, timeline, wireframeDebug }) => {
  const Renderer = getObject3DRenderer(layer.type);
  const startSec = layer.time_window?.start_sec ?? 0;
  const endSec = layer.time_window?.end_sec;

  if (timeline.timeSec < startSec) return null;
  if (endSec !== undefined && timeline.timeSec > endSec) return null;

  const windowDur = Math.max(
    0.1,
    (endSec ?? timeline.durationSec) - startSec
  );
  const localFrame = Math.max(0, Math.round((timeline.timeSec - startSec) * timeline.fps));
  const layerTimeline =
    startSec > 0 || endSec !== undefined
      ? computeTimelineState(localFrame, windowDur, timeline.fps)
      : timeline;

  const palette = getPalette(layer.palette ?? baseComposition.object_3d.palette);
  const materialPbr = layer.material_pbr ??
    baseComposition.object_3d.material_pbr ?? {
      metalness: 0.3,
      roughness: 0.4,
      emissive_intensity: 0.0,
    };

  const layerComposition: SceneConfig['composition'] = {
    ...baseComposition,
    object_3d: layer,
    animation: layer.animation
      ? { ...baseComposition.animation, ...layer.animation }
      : baseComposition.animation,
  };

  if (!Renderer) return null;

  return (
    <group
      name={layer.id ?? layer.type}
      position={layer.position_offset ?? [0, 0, 0]}
      scale={layer.scale ?? 1}
    >
      <BehaviorWrapper timeline={layerTimeline} behaviors={layer.behaviors}>
        <Renderer
          timeline={layerTimeline}
          composition={layerComposition}
          palette={palette}
          materialPbr={materialPbr}
          wireframeDebug={wireframeDebug}
        />
      </BehaviorWrapper>
    </group>
  );
};

export const SceneAssembler: React.FC<SceneAssemblerProps> = ({
  scene: rawScene,
  frame = 0,
  allowOrbitControls = false,
  onSceneReady,
  className,
  style,
}) => {
  const resolved = useMemo(() => resolveSceneConfig(rawScene), [rawScene]);
  const objectsGroupRef = useRef<THREE.Group>(null);

  const timeline = useMemo(
    () => computeTimelineState(frame, resolved.duration_sec, resolved.fps),
    [frame, resolved.duration_sec, resolved.fps]
  );

  const wireframeDebug = resolved.render_mode === 'debug_wireframe_bounds';
  const isTransparent =
    resolved.target_platform === 'transparent_overlay_webm' ||
    resolved.composition.environment?.mood_preset === 'transparent_void';

  const optics = resolved.composition.optics;
  const postProcessingEnabled =
    !isTransparent &&
    (resolved.render_mode === 'production_capture_bake' ||
      Boolean(optics?.dof_enabled) ||
      (optics?.bloom_intensity ?? 0) > 0.3);

  const objectLayers: ObjectLayerConfig[] = useMemo(() => {
    const extras = resolved.composition.additional_objects ?? [];
    return [resolved.composition.object_3d, ...extras];
  }, [resolved.composition.object_3d, resolved.composition.additional_objects]);

  return (
    <div
      className={className}
      style={{ width: '100%', height: '100%', position: 'relative', ...style }}
    >
      <Canvas
        shadows={resolved.render_mode !== 'preview_draft_proxy'}
        dpr={resolved.render_mode === 'preview_draft_proxy' ? 1 : [1, 2]}
        gl={{
          antialias: resolved.render_mode !== 'preview_draft_proxy',
          alpha: isTransparent,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        camera={{ position: [0, 2.2, 7.2], fov: 32, near: 0.1, far: 120 }}
      >
        <SceneHandleBridge objectsGroupRef={objectsGroupRef} onSceneReady={onSceneReady} />

        <DeterministicCameraRig
          sceneId={resolved.scene_id}
          timeline={timeline}
          cameraRigId={resolved.composition.movement.camera_rig}
          intensity={resolved.composition.movement.intensity}
          optics={optics}
          objectsGroupRef={objectsGroupRef}
          disabled={allowOrbitControls}
        />

        {allowOrbitControls ? <OrbitControls makeDefault /> : null}

        <StudioLightingAndBackdrop scene={resolved} />

        <group ref={objectsGroupRef} name="assembled_objects_root">
          {objectLayers.map((layer, idx) => (
            <ObjectLayerRenderer
              key={layer.id ?? `${layer.type}-${idx}`}
              layer={layer}
              baseComposition={resolved.composition}
              timeline={timeline}
              wireframeDebug={wireframeDebug}
            />
          ))}
        </group>

        <SpatialGroundingSolver
          objectsGroupRef={objectsGroupRef}
          layers={objectLayers}
        />

        <DebugGizmos
          enabled={wireframeDebug}
          objectsGroupRef={objectsGroupRef}
          cameraRigId={resolved.composition.movement.camera_rig}
          intensity={resolved.composition.movement.intensity}
          durationSec={resolved.duration_sec}
          fps={resolved.fps}
        />

        <OpticalPostProcessing
          optics={optics}
          enabled={postProcessingEnabled}
          focusDistance={7.2}
        />
      </Canvas>
    </div>
  );
};

export default SceneAssembler;

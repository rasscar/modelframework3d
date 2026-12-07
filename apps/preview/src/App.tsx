import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SceneAssembler, SceneExportHandle } from '../../../packages/engine/SceneAssembler';
import { Sequencer, evaluateSequenceAtFrame } from '../../../packages/engine/Sequencer';
import { computeTimelineState } from '../../../packages/engine/TimelineContext';
import { exportObjectToGlb } from '../../../packages/engine/exporter/glbExporter';
import {
  recordCanvasSequenceWebM,
  triggerBrowserDownload,
} from '../../../packages/engine/exporter/videoRecorder';
import { resolveSceneConfig } from '../../../packages/engine/resolveScene';
import { RenderModeId } from '../../../packages/schema/enums';
import complexShowcase from '../../../scenes/complex-showcase.json';
import compoundInterest from '../../../scenes/compound-interest-coin-flip.json';
import demoScene from '../../../scenes/demo-scene.json';

const SAMPLE_SCENES: Record<string, Record<string, unknown>> = {
  'demo-scene (Layered Stack)': demoScene,
  'Compound Interest (Coin Flip)': compoundInterest,
  'complex-showcase (Multi-Object Globe)': complexShowcase,
  'Bar Chart 3D (Grow Extrude)': {
    scene_id: 'preview-bar-chart',
    extends: 'preset_bar_chart_default',
    duration_sec: 5,
    composition: {
      object_3d: {
        type: 'bar_chart_3d',
        palette: 'emerald-gold',
        data: {
          items: [
            { label: 'Q1', value: 42 },
            { label: 'Q2', value: 68 },
            { label: 'Q3', value: 94 },
            { label: 'Q4', value: 120 },
          ],
        },
      },
    },
  },
  'Network Graph (Node Edge)': {
    scene_id: 'preview-network-graph',
    extends: 'preset_network_graph_default',
    composition: {
      object_3d: {
        type: 'node_edge_graph',
        palette: 'cyber-slate',
        data: {
          nodes: ['Gateway', 'Auth', 'Billing', 'Engine', 'VectorDB'],
          edges: [
            ['Gateway', 'Auth'],
            ['Gateway', 'Billing'],
            ['Gateway', 'Engine'],
            ['Engine', 'VectorDB'],
          ],
        },
      },
    },
  },
  'Extruded 3D Text': {
    scene_id: 'preview-typography',
    extends: 'preset_typography_hero',
    composition: {
      object_3d: {
        type: 'extruded_3d_text',
        palette: 'sunset-coral',
        data: { text: 'MOTION 3D' },
      },
      animation: { entrance: 'scale_pop_elastic', idle: 'gentle_float' },
      movement: { camera_rig: 'dolly_push_in', intensity: 0.7 },
    },
  },
  'Pie Donut Ring': {
    scene_id: 'preview-donut',
    duration_sec: 5,
    fps: 30,
    composition: {
      object_3d: {
        type: 'pie_donut_ring',
        palette: 'emerald-gold',
        data: {
          items: [
            { label: 'Product', value: 50 },
            { label: 'Growth', value: 30 },
            { label: 'R&D', value: 20 },
          ],
        },
      },
      animation: { entrance: 'slice_unfold', idle: 'gentle_float', exit: 'none', stagger_delay_sec: 0.15 },
      movement: { camera_rig: 'orbit_360_smooth', object_path: 'none', intensity: 0.3 },
    },
  },
  'Floating Glass Cards': {
    scene_id: 'preview-glass-cards',
    duration_sec: 5,
    fps: 30,
    composition: {
      object_3d: { type: 'floating_glass_cards', palette: 'cyber-slate' },
      animation: { entrance: 'stagger_cascade', idle: 'gentle_float', exit: 'none', stagger_delay_sec: 0.15 },
      movement: { camera_rig: 'pan_lateral_track', object_path: 'none', intensity: 0.5 },
    },
  },
};

const SAMPLE_SEQUENCE = {
  sequence_id: 'showcase-reel-01',
  fps: 30,
  shots: [
    {
      shot_id: 'shot-1',
      scene: SAMPLE_SCENES['Extruded 3D Text'],
      transition: 'crossfade',
      transition_duration_sec: 0.5,
      subtitle: 'Composable 3D Motion Engine — Schema Driven',
    },
    {
      shot_id: 'shot-2',
      scene: compoundInterest,
      transition: 'crossfade',
      transition_duration_sec: 0.5,
      subtitle: 'Shot 2: Koin Ajaib — Compound Interest (Rp500 -> Rp50.000)',
    },
    {
      shot_id: 'shot-3',
      scene: complexShowcase,
      transition: 'crossfade',
      transition_duration_sec: 0.5,
      subtitle: 'Shot 3: Multi-Object Global Network',
    },
  ],
};

export default function App() {
  const sampleKeys = Object.keys(SAMPLE_SCENES);
  const [selectedKey, setSelectedKey] = useState<string>(sampleKeys[0]);
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(SAMPLE_SCENES[sampleKeys[0]], null, 2)
  );
  const [sequenceMode, setSequenceMode] = useState<boolean>(false);
  const [renderMode, setRenderMode] = useState<RenderModeId>('preview_viewport_scrub');
  const [allowOrbit, setAllowOrbit] = useState<boolean>(false);
  const [frame, setFrame] = useState<number>(45);
  const [playing, setPlaying] = useState<boolean>(false);
  const [loop, setLoop] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>('Ready');

  const exportHandleRef = useRef<SceneExportHandle | null>(null);

  const parsedSceneResult = useMemo(() => {
    try {
      const raw = JSON.parse(jsonText);
      const patched = { ...raw, render_mode: renderMode };
      const resolved = resolveSceneConfig(patched);
      return { ok: true as const, scene: resolved };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }, [jsonText, renderMode]);

  const sequenceEval = useMemo(() => {
    if (!sequenceMode) return null;
    return evaluateSequenceAtFrame(SAMPLE_SEQUENCE, frame);
  }, [sequenceMode, frame]);

  const fps = sequenceMode
    ? SAMPLE_SEQUENCE.fps
    : parsedSceneResult.ok
      ? parsedSceneResult.scene.fps
      : 30;
  const totalFrames = sequenceMode
    ? (sequenceEval?.totalFrames ?? 180)
    : parsedSceneResult.ok
      ? Math.max(1, Math.round(parsedSceneResult.scene.duration_sec * parsedSceneResult.scene.fps))
      : 150;

  const timeline = useMemo(
    () => computeTimelineState(frame, totalFrames / fps, fps),
    [frame, totalFrames, fps]
  );

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTime = performance.now();
    const frameDurationMs = 1000 / fps;

    const tick = (now: number) => {
      if (now - lastTime >= frameDurationMs) {
        lastTime = now;
        setFrame((prev) => {
          if (prev >= totalFrames) {
            if (loop) return 0;
            setPlaying(false);
            return totalFrames;
          }
          return prev + 1;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, fps, totalFrames, loop]);

  const handleSelectSample = (key: string) => {
    setSelectedKey(key);
    setJsonText(JSON.stringify(SAMPLE_SCENES[key], null, 2));
    setFrame(0);
  };

  const handleExportGlb = async () => {
    const handle = exportHandleRef.current;
    if (!handle?.objectsGroup || !parsedSceneResult.ok) {
      setStatusMessage('GLB export unavailable (wait for scene mount)');
      return;
    }
    try {
      setStatusMessage('Exporting .GLB...');
      const report = await exportObjectToGlb(handle.objectsGroup, parsedSceneResult.scene);
      const blob = new Blob([report.buffer], { type: 'model/gltf-binary' });
      triggerBrowserDownload(blob, `${parsedSceneResult.scene.scene_id}.glb`);
      setStatusMessage(
        `Exported ${parsedSceneResult.scene.scene_id}.glb (${report.triangleCount} tris, budget ${report.maxPolygonBudget})`
      );
    } catch (err) {
      setStatusMessage(`GLB export failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleRecordWebM = async () => {
    const handle = exportHandleRef.current;
    if (!handle?.gl?.domElement || !parsedSceneResult.ok) {
      setStatusMessage('WebM capture unavailable');
      return;
    }
    try {
      setPlaying(false);
      setStatusMessage('Recording WebM...');
      const res = await recordCanvasSequenceWebM(
        handle.gl.domElement,
        totalFrames,
        fps,
        (f) => setFrame(f),
        (ratio) => setStatusMessage(`Recording WebM: ${Math.round(ratio * 100)}%`)
      );
      triggerBrowserDownload(res.blob, `${parsedSceneResult.scene.scene_id}.webm`);
      setStatusMessage(`Recorded ${res.frameCount} frames (${res.durationSec.toFixed(1)}s WebM)`);
    } catch (err) {
      setStatusMessage(`Record failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#020617' }}>
      {/* Top Toolbar */}
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
          padding: '10px 16px',
          borderBottom: '1px solid #1e293b',
          background: '#0f172a',
        }}
      >
        <strong style={{ fontSize: 15, color: '#38bdf8', marginRight: 8 }}>
          FWAnimation Studio
        </strong>

        <button
          onClick={() => {
            setSequenceMode((s) => !s);
            setFrame(0);
          }}
          style={btnStyle(sequenceMode ? '#6366f1' : '#1e293b')}
        >
          {sequenceMode ? 'Mode: Multi-Scene Sequence' : 'Mode: Single Scene'}
        </button>

        {!sequenceMode ? (
          <select
            value={selectedKey}
            onChange={(e) => handleSelectSample(e.target.value)}
            style={selectStyle}
          >
            {sampleKeys.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        ) : null}

        <select
          value={renderMode}
          onChange={(e) => setRenderMode(e.target.value as RenderModeId)}
          style={selectStyle}
        >
          <option value="preview_viewport_scrub">preview_viewport_scrub</option>
          <option value="preview_draft_proxy">preview_draft_proxy (Fast)</option>
          <option value="debug_wireframe_bounds">debug_wireframe_bounds (Gizmos)</option>
          <option value="production_capture_bake">production_capture_bake (PostFX)</option>
        </select>

        <button
          onClick={() => setAllowOrbit((v) => !v)}
          style={btnStyle(allowOrbit ? '#0ea5e9' : '#1e293b')}
        >
          {allowOrbit ? 'Camera: Free Orbit' : 'Camera: Deterministic Rig'}
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          {!sequenceMode ? (
            <>
              <button onClick={handleExportGlb} style={btnStyle('#059669')}>
                Export .GLB
              </button>
              <button onClick={handleRecordWebM} style={btnStyle('#d97706')}>
                Record WebM
              </button>
            </>
          ) : null}
        </div>
      </header>

      {/* Main Split Workspace */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* 3D Viewport */}
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          {sequenceMode ? (
            <Sequencer sequence={SAMPLE_SEQUENCE} frame={frame} />
          ) : parsedSceneResult.ok ? (
            <SceneAssembler
              scene={parsedSceneResult.scene}
              frame={frame}
              allowOrbitControls={allowOrbit}
              onSceneReady={(handle) => {
                exportHandleRef.current = handle;
              }}
            />
          ) : (
            <div style={{ padding: 24, color: '#fca5a5' }}>
              Invalid Scene JSON: {parsedSceneResult.error}
            </div>
          )}

          {/* Deterministic HUD Overlay */}
          <div
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              padding: '6px 12px',
              borderRadius: 8,
              background: 'rgba(2, 6, 23, 0.78)',
              border: '1px solid #334155',
              fontSize: 12,
              pointerEvents: 'none',
            }}
          >
            Frame {timeline.frame} / {totalFrames} • t = {timeline.timeSec.toFixed(2)}s • progress{' '}
            {(timeline.progress * 100).toFixed(0)}% • {statusMessage}
          </div>
        </div>

        {/* JSON Inspector Sidebar */}
        {!sequenceMode ? (
          <aside
            style={{
              width: 360,
              borderLeft: '1px solid #1e293b',
              background: '#0b1120',
              display: 'flex',
              flexDirection: 'column',
              padding: 12,
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Scene JSON (Live Patch)</span>
              <span
                style={{
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: parsedSceneResult.ok ? '#064e3b' : '#7f1d1d',
                  color: parsedSceneResult.ok ? '#6ee7b7' : '#fecaca',
                }}
              >
                {parsedSceneResult.ok ? 'Zod Valid' : 'Invalid'}
              </span>
            </div>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
              style={{
                flex: 1,
                width: '100%',
                background: '#020617',
                color: '#e2e8f0',
                border: '1px solid #1e293b',
                borderRadius: 6,
                padding: 10,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: 12,
                resize: 'none',
              }}
            />
          </aside>
        ) : null}
      </div>

      {/* Timeline Scrubber Footer */}
      <footer
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 16px',
          borderTop: '1px solid #1e293b',
          background: '#0f172a',
        }}
      >
        <button onClick={() => setPlaying((p) => !p)} style={btnStyle('#2563eb')}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            setFrame(0);
          }}
          style={btnStyle('#1e293b')}
        >
          Reset
        </button>

        <input
          aria-label="Timeline Scrubber"
          type="range"
          min={0}
          max={totalFrames}
          value={Math.min(frame, totalFrames)}
          onChange={(e) => {
            setPlaying(false);
            setFrame(Number(e.target.value));
          }}
          style={{ flex: 1 }}
        />

        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => setLoop(e.target.checked)}
          />
          Loop
        </label>
      </footer>
    </div>
  );
}

function btnStyle(bg: string): React.CSSProperties {
  return {
    background: bg,
    color: '#f8fafc',
    border: '1px solid rgba(148, 163, 184, 0.25)',
    borderRadius: 6,
    padding: '6px 12px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  };
}

const selectStyle: React.CSSProperties = {
  background: '#1e293b',
  color: '#f8fafc',
  border: '1px solid #334155',
  borderRadius: 6,
  padding: '6px 10px',
  fontSize: 12,
};

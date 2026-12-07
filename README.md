# Composable 3D Motion Engine

Framework motion graphic 3D berbasis skema deklaratif (*Schema-Driven*) menggunakan **React Three Fiber**, **Three.js**, dan **Zod** dengan timeline deterministik (`0.0`–`1.0`).

## Fitur Utama

- **Arsitektur 4 Lapisan Terpisah:**
  - `environment`: `mood_preset`, `lighting_rig`, `hdri_reflection` (offline `<Lightformer>`), dan `fog`.
  - `object_3d` (+ `additional_objects` untuk komposisi multi-objek): 19 komponen 3D siap pakai (`bar_chart_3d`, `coin_stack`, `desk_wood`, `speech_bubble_3d`, `gltf_model`, dll.) + `material_pbr`, `ar_anchor`, `rests_on` (*Box3 grounding*), `time_window`, dan `behaviors` ECS (`billboard`, `squash_stretch`, `gravity_bounce`, `arc_path`, `follow_through`).
  - `animation`: `entrance`, `idle`, `emphasis`, `exit`, `trigger_event`, `stagger_delay_sec`, serta override animasi per-objek.
  - `movement`: `camera_rig` (7 mode), `object_path` (6 lintasan), *Auto-Framing* kamera stabil, zoom optik (`focal_length_end_mm`), *Dutch roll* (`roll_deg`), dan *target tracking* (`focus_target_id`).
- **Protokol Clone & Patch (`extends`):** Mewarisi preset dasar lalu menimpa hanya properti yang diubah.
- **Multi-Scene Sequencer:** Merangkai beberapa shot dengan transisi `cut`/`crossfade` dan overlay `subtitle`.
- **Delta Revision Guard:** Mengunci lapisan tertentu (`revision.locked_layers`) agar tidak berubah saat revisi bertahap.
- **Web Preview Studio:** Antarmuka Vite + React dengan *Timeline Scrubber*, *Live JSON Editor*, *Free Orbit*, gizmo `debug_wireframe_bounds`, serta export **.GLB** dan **WebM**.

---

## Struktur Proyek

```text
├── apps/preview/          # Web Preview Studio (Vite + React)
├── packages/
│   ├── engine/            # SceneAssembler, Sequencer, TimelineContext, behaviors, autoFraming, StudioEffects, sceneLogicGraph, deltaRevision, exporter/
│   ├── registry/          # 19 objects, animations, movements, presets
│   └── schema/            # enums.ts, types.ts (Zod), scene.schema.json (Draft-07)
├── scenes/                # Contoh konfigurasi scene JSON
├── scripts/               # build-manifest.ts & verify-e2e.ts
└── manifest.json          # Katalog enum & komponen terimplementasi
```

---

## Instalasi & Menjalankan

Pastikan **Node.js 20+** sudah terpasang.

```bash
npm install
```

### Perintah Utama

| Perintah | Fungsi |
| :--- | :--- |
| `npm run preview` | Menjalankan Web Preview Studio di `http://localhost:5173` |
| `npm run preview:build` | Build produksi Web Preview Studio ke `dist-preview/` |
| `npm run build:manifest` | Menghasilkan `manifest.json` dari `packages/schema/enums.ts` & registry |
| `npm run typecheck` | Menjalankan `tsc --noEmit` |
| `npm run verify:e2e` | Validasi Ajv JSON Schema, 15/15 objek, sequencer, delta revision, dan exporter |

---

## Contoh Konfigurasi Scene (Clone & Patch)

```json
{
  "scene_id": "arsitektur-server-01",
  "extends": "preset_layered_stack_default",
  "duration_sec": 6,
  "composition": {
    "object_3d": {
      "type": "layered_stack",
      "palette": "emerald-gold",
      "data": {
        "layers": ["Frontend UI", "API Gateway", "PostgreSQL DB"]
      }
    },
    "animation": {
      "entrance": "stagger_cascade",
      "idle": "gentle_float",
      "emphasis": {
        "type": "focus_elevate",
        "target_index": 2
      }
    },
    "movement": {
      "camera_rig": "crane_top_to_eye",
      "object_path": "explode_view"
    }
  }
}
```

Lihat contoh multi-objek lengkap di `scenes/complex-showcase.json`.

---

## Export Produksi

1. **Export `.GLB`:** Tersedia di tombol **Export .GLB** pada Preview Studio (menggunakan `GLTFExporter`, *procedural animation clip baker*, dan pengecekan `max_polygon_budget`).
2. **Rekam Video `WebM`:** Tersedia di tombol **Record WebM** pada Preview Studio. Untuk konversi ke MP4 H.264 atau ProRes 4444 alpha, gunakan `buildFfmpegTranscodeCommand` dari `packages/engine/exporter/videoRecorder.ts`.
3. **TikTok Effect House:** Gunakan `buildEffectHouseManifest` di `packages/engine/exporter/effectHouseAdapter.ts` dengan preset `preset_tiktok_ar_headgear` atau `preset_tiktok_world_object`.

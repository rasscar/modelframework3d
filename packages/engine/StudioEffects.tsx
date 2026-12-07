import React, { useEffect, useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HdriReflectionId } from '../schema/enums';
import { OpticsConfig } from '../schema/types';

export const OfflineHdriEnvironment: React.FC<{ preset: HdriReflectionId }> = ({ preset }) => {
  if (preset === 'none') return null;

  if (preset === 'cyber_neon_grid') {
    return (
      <Environment resolution={128} frames={1}>
        <Lightformer form="ring" intensity={2.4} color="#38bdf8" scale={6} position={[0, 5, -4]} />
        <Lightformer form="rect" intensity={1.8} color="#f43f5e" scale={[8, 2, 1]} position={[-6, 2, 2]} />
        <Lightformer form="rect" intensity={1.6} color="#10b981" scale={[8, 2, 1]} position={[6, 2, 2]} />
      </Environment>
    );
  }

  if (preset === 'outdoor_daylight') {
    return (
      <Environment resolution={128} frames={1}>
        <Lightformer form="circle" intensity={2.8} color="#fff7ed" scale={8} position={[5, 8, 4]} />
        <Lightformer form="rect" intensity={1.1} color="#bae6fd" scale={[16, 6, 1]} position={[0, 6, -6]} />
        <Lightformer form="rect" intensity={0.6} color="#d9f99d" scale={[16, 16, 1]} position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      </Environment>
    );
  }

  // studio_softbox_01
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={2.2} color="#ffffff" scale={[8, 4, 1]} position={[0, 6, 3]} />
      <Lightformer form="rect" intensity={1.4} color="#e0f2fe" scale={[5, 5, 1]} position={[-6, 3, 2]} />
      <Lightformer form="rect" intensity={1.2} color="#fef3c7" scale={[5, 5, 1]} position={[6, 3, -2]} />
    </Environment>
  );
};

const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    offset: { value: 1.0 },
    darkness: { value: 0.35 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - vec2(0.5)) * vec2(offset);
      float vig = clamp(1.0 - dot(uv, uv) * darkness, 0.0, 1.0);
      gl_FragColor = vec4(texel.rgb * vig, texel.a);
    }
  `,
};

export interface OpticalPostProcessingProps {
  optics?: OpticsConfig;
  enabled: boolean;
  focusDistance?: number;
}

export const OpticalPostProcessing: React.FC<OpticalPostProcessingProps> = ({
  optics,
  enabled,
  focusDistance = 7.2,
}) => {
  const { gl, scene, camera, size } = useThree();

  const { composer, bokehPass } = useMemo(() => {
    if (!enabled) return { composer: null, bokehPass: null as BokehPass | null };

    const comp = new EffectComposer(gl);
    comp.setSize(size.width, size.height);
    comp.addPass(new RenderPass(scene, camera));

    const bloomIntensity = optics?.bloom_intensity ?? 0.25;
    if (bloomIntensity > 0) {
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(size.width, size.height),
        bloomIntensity,
        0.45,
        0.78
      );
      comp.addPass(bloom);
    }

    let bokeh: BokehPass | null = null;
    if (optics?.dof_enabled) {
      const fNum = optics.f_number ?? 4.0;
      const aperture = Math.min(0.0005, 0.0008 / Math.max(1.2, fNum));
      bokeh = new BokehPass(scene, camera, {
        focus: focusDistance,
        aperture,
        maxblur: 0.012,
      });
      comp.addPass(bokeh);
    }

    const vignette = optics?.vignette_intensity ?? 0.2;
    if (vignette > 0) {
      const vigPass = new ShaderPass(VignetteShader);
      vigPass.uniforms.darkness.value = vignette * 1.4;
      comp.addPass(vigPass);
    }

    comp.addPass(new OutputPass());
    return { composer: comp, bokehPass: bokeh };
  }, [
    enabled,
    gl,
    scene,
    camera,
    size.width,
    size.height,
    optics?.bloom_intensity,
    optics?.dof_enabled,
    optics?.f_number,
    optics?.vignette_intensity,
    focusDistance,
  ]);

  useEffect(() => {
    return () => {
      composer?.dispose();
    };
  }, [composer]);

  useFrame(() => {
    if (bokehPass) {
      const dist = Math.max(1.0, camera.position.distanceTo(new THREE.Vector3(0, 0.8, 0)));
      (bokehPass.uniforms as Record<string, THREE.IUniform>)['focus'].value = dist;
    }
    if (composer) {
      composer.render();
    }
  }, 1);

  return null;
};

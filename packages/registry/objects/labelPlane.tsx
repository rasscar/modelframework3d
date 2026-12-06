import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export interface LabelPlaneProps {
  text: string;
  subtitle?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  width?: number;
  height?: number;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  opacity?: number;
  transparentGlass?: boolean;
}

/**
 * Renders crisp offline 3D text labels using an offscreen CanvasTexture.
 * Safely returns null in non-DOM Node environments.
 */
export const LabelPlane: React.FC<LabelPlaneProps> = ({
  text,
  subtitle,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 1.2,
  height = 0.36,
  bgColor = 'rgba(15, 23, 42, 0.85)',
  textColor = '#f8fafc',
  borderColor = 'rgba(56, 189, 248, 0.65)',
  opacity = 1,
  transparentGlass = false,
}) => {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.max(128, Math.round(512 * (height / width)));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const w = canvas.width;
    const h = canvas.height;
    const r = Math.min(28, h * 0.2);

    ctx.clearRect(0, 0, w, h);

    // Rounded background pill
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(w - r, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, r);
    ctx.lineTo(w - 4, h - r);
    ctx.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
    ctx.lineTo(r, h - 4);
    ctx.quadraticCurveTo(4, h - 4, 4, h - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();

    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (subtitle) {
      ctx.font = 'bold 42px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(text.slice(0, 22), w / 2, h * 0.38, w - 36);
      ctx.font = '500 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.globalAlpha = 0.82;
      ctx.fillText(subtitle.slice(0, 30), w / 2, h * 0.72, w - 36);
    } else {
      ctx.font = 'bold 48px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(text.slice(0, 22), w / 2, h / 2, w - 36);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [text, subtitle, width, height, bgColor, textColor, borderColor]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={transparentGlass ? opacity * 0.9 : opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

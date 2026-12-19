import React, { useEffect, useMemo, useRef } from 'react';
import { normalizeAvatarConfig } from '../engine/characterDNA';
import { getLoadedBadgeImage, type ClubBrandInfo } from '../engine/characterTextures';
import {
  renderEditorialPortrait2D,
  type PortraitCameraFocus,
  type PortraitMood,
  type PortraitScenePreset,
} from '../engine/portrait2DRenderer';
import type { AvatarConfig, Club } from '../engine/types';

export type AvatarAnimationMode = 'idle' | 'talk' | 'listen' | 'wave';
export type AvatarCameraFocus = PortraitCameraFocus;
export type Scene3DPreset = PortraitScenePreset;

export interface Avatar3DProps {
  config: AvatarConfig;
  clubBrand?: ClubBrandInfo;
  mood?: PortraitMood;
  animation?: AvatarAnimationMode;
  cameraFocus?: AvatarCameraFocus;
  scenePreset?: Scene3DPreset;
  facingAngle?: number;
  interactive?: boolean;
  showControls?: boolean;
  use3D?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export function clubToBrandInfo(club?: Club | null): ClubBrandInfo {
  if (!club) {
    return {
      name: 'Gestão FC',
      shortName: 'GFC',
      primaryColor: '#10B981',
      secondaryColor: '#F8FAFC',
      badgeStyle: 'shield',
    };
  }
  return {
    name: club.name,
    shortName: club.shortName,
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    badgeStyle: club.badgeStyle,
    customBadgeUrl: club.customBadgeUrl,
  };
}

/**
 * Retrato 2D Editorial Modular (CharacterDNA + Anti-Clone) — 0ms de carregamento, 100% nítido em qualquer celular ou PC!
 */
export const Avatar3D: React.FC<Avatar3DProps> = ({
  config,
  clubBrand,
  mood = 'neutro',
  cameraFocus = 'bust',
  scenePreset = 'studio',
  width = 180,
  height = 200,
  className = '',
}) => {
  const dna = useMemo(() => normalizeAvatarConfig(config), [config]);
  const brand = useMemo<ClubBrandInfo>(
    () =>
      clubBrand ?? {
        shortName: 'GFC',
        primaryColor: dna.accentColor || '#10B981',
        secondaryColor: '#F8FAFC',
        badgeStyle: 'shield',
      },
    [clubBrand?.name,clubBrand?.shortName,clubBrand?.primaryColor,clubBrand?.secondaryColor,clubBrand?.badgeStyle,clubBrand?.customBadgeUrl,dna.accentColor]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    const paint = () => {
      if (!alive) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderEditorialPortrait2D({
        ctx,
        width,
        height,
        dna,
        brand,
        mood,
        cameraFocus,
        scenePreset,
      });
    };
    paint();
    if (brand.customBadgeUrl) {
      getLoadedBadgeImage(brand.customBadgeUrl, paint);
    }
    return () => { alive = false; };
  }, [dna, brand, mood, cameraFocus, scenePreset, width, height]);

  return (
    <div
      style={{ width, height }}
      className={`rounded-xl border border-slate-700/90 relative overflow-hidden shrink-0 select-none bg-[#090D16] ${className}`}
    >
      <canvas ref={canvasRef} style={{ width, height }} className="block" />
    </div>
  );
};

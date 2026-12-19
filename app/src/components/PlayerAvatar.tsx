import { playerLook } from '../engine/playerLook';
import React from 'react';
import type { FaceRegion, Player } from '../engine/types';

interface PlayerAvatarProps {
  player: Pick<Player, 'name' | 'region' | 'faceSeed' | 'customPhotoUrl' | 'isNewgen'>;
  jerseyColor?: string;
  size?: number;
  facepackEnabled?: boolean;
  className?: string;
}

export const REGION_LABELS: Record<FaceRegion, string> = {
  brasil: 'Brasil',
  cone_sul: 'Cone Sul / LatAm',
  europa_ocidental: 'Europa Ocidental',
  leste_europeu: 'Leste Europeu',
  africa: 'África',
  asia: 'Ásia',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  jerseyColor = '#10B981',
  size = 40,
  facepackEnabled = true,
  className = '',
}) => {
  if (player.customPhotoUrl) {
    return (
      <img
        loading="lazy" decoding="async"
        src={player.customPhotoUrl}
        alt={player.name}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border border-slate-700 shrink-0 ${className}`}
      />
    );
  }

  if (!facepackEnabled) {
    const initials = player.name
      .split(' ')
      .map((s) => s[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
    return (
      <div
        style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
        className={`rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center shrink-0 ${className}`}
      >
        {initials}
      </div>
    );
  }

  const { skin, hair, hairStyle, hasBeard, bg } = playerLook(player);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`rounded-full border border-slate-700/80 shrink-0 ${className}`}
      aria-label={player.name}
    >
      <rect width="64" height="64" fill={bg} />
      {/* Luz de fundo sutil */}
      <circle cx="32" cy="24" r="24" fill="rgba(255,255,255,0.06)" />
      {/* Camisa do clube */}
      <path d="M10 64 C12 50 21 46 32 46 C43 46 52 50 54 64 Z" fill={jerseyColor} />
      <path d="M26 46 L32 53 L38 46 Z" fill="rgba(255,255,255,0.22)" />
      {/* Pescoço */}
      <rect x="27" y="38" width="10" height="10" rx="4" fill={skin} />
      {/* Rosto */}
      <ellipse cx="32" cy="28" rx="12.5" ry="14.5" fill={skin} />
      {/* Orelhas */}
      <circle cx="19.5" cy="29" r="2.6" fill={skin} />
      <circle cx="44.5" cy="29" r="2.6" fill={skin} />
      {/* Cabelo variado */}
      {hairStyle === 0 && (
        <path d="M19 26 C19 14 25 11 32 11 C39 11 45 14 45 26 C42 19 37 17 32 17 C27 17 22 19 19 26 Z" fill={hair} />
      )}
      {hairStyle === 1 && (
        <path d="M19 25 C18 12 27 9 33 10 C42 11 46 16 45 25 C43 18 39 15 32 15 C25 15 21 18 19 25 Z" fill={hair} />
      )}
      {hairStyle === 2 && (
        <path d="M19.5 23 C20 13 26 11 32 11 C38 11 44 13 44.5 23 C41 18 23 18 19.5 23 Z" fill={hair} />
      )}
      {hairStyle === 3 && (
        <ellipse cx="32" cy="15.5" rx="13" ry="6.5" fill={hair} />
      )}
      {/* Olhos e sobrancelhas */}
      <path d="M24 25 Q27 23.5 30 25" stroke={hair} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M34 25 Q37 23.5 40 25" stroke={hair} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="27" cy="28" r="1.4" fill="#0F172A" />
      <circle cx="37" cy="28" r="1.4" fill="#0F172A" />
      {/* Nariz e boca */}
      <path d="M32 28 L31 33 L33 33" stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M28.5 36.5 Q32 38.2 35.5 36.5" stroke="rgba(120,40,40,0.55)" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {/* Barba opcional em veteranos */}
      {hasBeard && (
        <path
          d="M21 31 C22 41 27 43 32 43 C37 43 42 41 43 31 C40 37 36 39 32 39 C28 39 24 37 21 31 Z"
          fill={hair}
          opacity="0.42"
        />
      )}
    </svg>
  );
};

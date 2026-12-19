import { showBadge } from '../engine/badgeLinks';
import React from 'react';
import type { Club } from '../engine/types';

interface ClubBadgeProps {
  club: Pick<Club, 'shortName' | 'primaryColor' | 'secondaryColor' | 'badgeStyle' | 'customBadgeUrl'>;
  size?: number;
  className?: string;
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({ club, size = 32, className = '' }) => {
  const [failed, setFailed] = React.useState<string>();
  if (showBadge(club.customBadgeUrl) && failed !== club.customBadgeUrl) {
    return (
      <img
        src={club.customBadgeUrl}
        referrerPolicy="no-referrer"
        onError={() => setFailed(club.customBadgeUrl)}
        alt={club.shortName}
        style={{ width: size, height: size }}
        className={`object-contain shrink-0 ${className}`}
      />
    );
  }

  const clipId = `clip-${club.shortName}-${club.primaryColor.replace('#', '')}-${size}`;
  const isCircle = club.badgeStyle === 'circle';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label={club.shortName}
    >
      <defs>
        <clipPath id={clipId}>
          {isCircle ? (
            <circle cx="24" cy="24" r="20" />
          ) : (
            <path d="M8 6 H40 V24 C40 35 31 42 24 45 C17 42 8 35 8 24 Z" />
          )}
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="48" height="48" fill={club.primaryColor} />
        {club.badgeStyle === 'stripes' && (
          <>
            <rect x="14" y="0" width="6" height="48" fill={club.secondaryColor} opacity="0.88" />
            <rect x="28" y="0" width="6" height="48" fill={club.secondaryColor} opacity="0.88" />
          </>
        )}
        {club.badgeStyle === 'diagonal' && (
          <polygon points="0,38 38,0 48,0 48,10 10,48 0,48" fill={club.secondaryColor} opacity="0.9" />
        )}
        {club.badgeStyle === 'chevron' && (
          <polygon points="0,18 24,32 48,18 48,27 24,41 0,27" fill={club.secondaryColor} opacity="0.9" />
        )}
        {club.badgeStyle === 'circle' && (
          <circle cx="24" cy="24" r="14" fill="none" stroke={club.secondaryColor} strokeWidth="2.5" opacity="0.8" />
        )}
        <rect x="0" y="16" width="48" height="15" fill="rgba(9,13,22,0.58)" />
      </g>

      {isCircle ? (
        <circle cx="24" cy="24" r="20" fill="none" stroke="#E2E8F0" strokeWidth="2" opacity="0.7" />
      ) : (
        <path
          d="M8 6 H40 V24 C40 35 31 42 24 45 C17 42 8 35 8 24 Z"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2"
          opacity="0.7"
        />
      )}

      <text
        x="24"
        y="27.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontWeight="800"
        fontSize="11.5"
        letterSpacing="0.5"
      >
        {club.shortName.slice(0, 3)}
      </text>
    </svg>
  );
};

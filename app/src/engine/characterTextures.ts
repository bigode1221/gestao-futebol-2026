import { showBadge } from './badgeLinks';
import type { Club } from './types';

export interface ClubBrandInfo {
  name?: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  badgeStyle: Club['badgeStyle'];
  customBadgeUrl?: string;
}

type BadgeEntry = {
  img: HTMLImageElement;
  status: 'loading' | 'ready' | 'error';
  listeners: Set<() => void>;
};
const badgeImageCache = new Map<string, BadgeEntry>();

export function getLoadedBadgeImage(url?: string, onReady?: () => void): HTMLImageElement | null {
  if (!url || !showBadge(url) || typeof Image === 'undefined') return null;
  let entry = badgeImageCache.get(url);
  if (!entry) {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    if (!url.startsWith('data:')) img.crossOrigin = 'anonymous';
    entry = { img, status: 'loading', listeners: new Set() };
    const current = entry;
    img.onload = () => {
      current.status = img.naturalWidth > 0 ? 'ready' : 'error';
      for (const cb of current.listeners) cb();
      current.listeners.clear();
    };
    img.onerror = () => {
      current.status = 'error';
      current.listeners.clear();
    };
    badgeImageCache.set(url, entry);
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      entry.status = 'ready';
    }
  }
  if (entry.status === 'ready') return entry.img;
  if (entry.status === 'loading' && onReady) entry.listeners.add(onReady);
  return null;
}

export function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  boxSize: number
) {
  const nw = img.naturalWidth || boxSize;
  const nh = img.naturalHeight || boxSize;
  const scale = Math.min(boxSize / nw, boxSize / nh);
  const w = nw * scale;
  const h = nh * scale;
  ctx.drawImage(img, cx - w * 0.5, cy - h * 0.5, w, h);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function blendHexColors(hexA: string, hexB: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Desenha o escudo oficial do clube em qualquer Canvas 2D (usado na Polo, Agasalho, Corta-Vento e Broche do Terno!).
 */
export function drawClubCrestOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  brand: ClubBrandInfo
) {
  const customImg = getLoadedBadgeImage(brand.customBadgeUrl);
  if (customImg) {
    ctx.save();
    drawContainedImage(ctx, customImg, cx, cy, size * 1.08);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  const r = size * 0.5;

  ctx.beginPath();
  if (brand.badgeStyle === 'circle') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.88, -r * 0.65);
    ctx.lineTo(r * 0.82, r * 0.18);
    ctx.quadraticCurveTo(r * 0.62, r * 0.82, 0, r);
    ctx.quadraticCurveTo(-r * 0.62, r * 0.82, -r * 0.82, r * 0.18);
    ctx.lineTo(-r * 0.88, -r * 0.65);
    ctx.closePath();
  }

  ctx.save();
  ctx.clip();
  ctx.fillStyle = brand.primaryColor;
  ctx.fillRect(-r, -r, size, size);

  ctx.fillStyle = brand.secondaryColor;
  if (brand.badgeStyle === 'stripes') {
    ctx.fillRect(-r * 0.55, -r, r * 0.34, size);
    ctx.fillRect(r * 0.21, -r, r * 0.34, size);
  } else if (brand.badgeStyle === 'diagonal') {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.3);
    ctx.lineTo(r, r * 0.5);
    ctx.lineTo(r, r * 0.9);
    ctx.lineTo(-r, r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (brand.badgeStyle === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.1);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(r, -r * 0.1);
    ctx.lineTo(r, r * 0.2);
    ctx.lineTo(0, r * 0.72);
    ctx.lineTo(-r, r * 0.2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(-r, -r * 0.22, size, r * 0.44);
  }
  ctx.restore();

  // Borda metálica dourada/branca
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.strokeStyle = '#F8FAFC';
  ctx.stroke();

  // Sigla do clube no centro do escudo
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.font = `900 ${Math.round(size * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const code = (brand.shortName || 'FC').slice(0, 3).toUpperCase();
  ctx.strokeText(code, 0, 1);
  ctx.fillText(code, 0, 1);
  ctx.restore();
}

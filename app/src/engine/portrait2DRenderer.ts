import {
  EYE_COLORS,
  SHIRT_COLORS,
  SUIT_PALETTES,
  type NormalizedCharacterDNA,
} from './characterDNA';
import { blendHexColors, drawClubCrestOnCanvas, type ClubBrandInfo } from './characterTextures';

export type PortraitCameraFocus = 'face' | 'bust' | 'full';
export type PortraitScenePreset = 'studio' | 'boardroom' | 'press' | 'ultras';
export type PortraitMood = 'neutro' | 'feliz' | 'serio' | 'tenso';

export interface RenderPortraitOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  mood: PortraitMood;
  cameraFocus: PortraitCameraFocus;
  scenePreset: PortraitScenePreset;
}

interface FaceMetrics {
  cx: number;
  headY: number;
  R: number;
  isFemale: boolean;
  topY: number;
  templeW: number;
  cheekW: number;
  cheekY: number;
  jawW: number;
  jawY: number;
  chinW: number;
  chinY: number;
  neckW: number;
  collarY: number;
  eyeY: number;
  eyeSep: number;
  noseBotY: number;
  mouthY: number;
}

function computeFaceMetrics(
  w: number,
  h: number,
  dna: NormalizedCharacterDNA,
  cameraFocus: PortraitCameraFocus
): FaceMetrics {
  const isFemale = dna.gender === 'female';
  const cx = w * 0.5;
  const R = Math.min(w, h) * (cameraFocus === 'face' ? 0.268 : 0.218);
  const headY = h * (cameraFocus === 'face' ? 0.49 : 0.415);

  // Proporção humana natural (~1 : 1.38): nem redondo demais, nem quadrado demais!
  const topY = headY - R * 1.02;
  const templeW = R * (isFemale ? 0.70 : 0.74);
  const cheekW = R * ((isFemale ? 0.74 : 0.78) + dna.faceMorphs.cheekbones * 0.045);
  const cheekY = headY + R * 0.10;
  const jawW = R * ((isFemale ? 0.57 : 0.66) + dna.faceMorphs.jawWidth * 0.075);
  const jawY = headY + R * (isFemale ? 0.60 : 0.65);
  const chinW = R * (isFemale ? 0.21 : 0.28);
  const chinY = headY + R * (1.12 + dna.faceMorphs.chinHeight * 0.075);
  const neckW = R * (isFemale ? 0.30 : 0.38);
  const collarY = headY + R * 1.36;
  const eyeY = headY - R * 0.04;
  const eyeSep = R * 0.32;
  const noseBotY = headY + R * (0.31 + dna.faceMorphs.noseLength * 0.045);
  const mouthY = headY + R * 0.63;

  return {
    cx,
    headY,
    R,
    isFemale,
    topY,
    templeW,
    cheekW,
    cheekY,
    jawW,
    jawY,
    chinW,
    chinY,
    neckW,
    collarY,
    eyeY,
    eyeSep,
    noseBotY,
    mouthY,
  };
}

function makeRng(seed: number) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shade(hex: string, amount: number): string {
  return amount < 0
    ? blendHexColors(hex, '#090D16', Math.min(1, -amount))
    : blendHexColors(hex, '#FFFFFF', Math.min(1, amount));
}

/**
 * Silhueta orgânica natural da cabeça humana (curvas Bézier contínuas — zero quinas poligonais e zero bola redonda!)
 */
function traceHeadPath(ctx: CanvasRenderingContext2D, m: FaceMetrics) {
  const { cx, topY, headY, R, templeW, cheekW, cheekY, jawW, jawY, chinW, chinY } = m;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  // Crânio direito -> têmpora -> maçã do rosto
  ctx.bezierCurveTo(cx + templeW * 0.66, topY, cx + templeW * 1.03, headY - R * 0.68, cx + templeW * 1.01, headY - R * 0.24);
  ctx.bezierCurveTo(cx + cheekW * 1.02, headY - R * 0.04, cx + cheekW * 1.01, cheekY + R * 0.22, cx + jawW * 1.01, jawY);
  // Mandíbula convergindo organicamente ao queixo
  ctx.bezierCurveTo(cx + jawW * 0.92, jawY + R * 0.22, cx + chinW * 1.45, chinY - R * 0.05, cx, chinY);
  // Lado esquerdo espelhado
  ctx.bezierCurveTo(cx - chinW * 1.45, chinY - R * 0.05, cx - jawW * 0.92, jawY + R * 0.22, cx - jawW * 1.01, jawY);
  ctx.bezierCurveTo(cx - cheekW * 1.01, cheekY + R * 0.22, cx - cheekW * 1.02, headY - R * 0.04, cx - templeW * 1.01, headY - R * 0.24);
  ctx.bezierCurveTo(cx - templeW * 1.03, headY - R * 0.68, cx - templeW * 0.66, topY, cx, topY);
  ctx.closePath();
}

/**
 * Helper de coroa capilar cúbica: SEMPRE arqueia suavemente acima de topY (ZERO fresta careca no topo e ZERO cantos quadrados!).
 */
function traceSmoothCrownTop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  leftX: number,
  leftY: number,
  rightX: number,
  rightY: number,
  peakY: number,
  shoulderLift = 0.72
) {
  const spanL = cx - leftX;
  const spanR = rightX - cx;
  ctx.bezierCurveTo(
    leftX - spanL * 0.08,
    leftY * (1 - shoulderLift) + peakY * shoulderLift,
    cx - spanL * 0.56,
    peakY,
    cx,
    peakY
  );
  ctx.bezierCurveTo(
    cx + spanR * 0.56,
    peakY,
    rightX + spanR * 0.08,
    rightY * (1 - shoulderLift) + peakY * shoulderLift,
    rightX,
    rightY
  );
}

/**
 * 1. CENÁRIOS 2D (Estúdio / Sala da Presidência / Sala de Imprensa / Organizada)
 */
function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  brand: ClubBrandInfo,
  mood: PortraitMood,
  scenePreset: PortraitScenePreset
) {
  const baseBg = ctx.createRadialGradient(cx, h * 0.34, 8, cx, h * 0.48, Math.max(w, h) * 0.92);
  if (scenePreset === 'ultras' || mood === 'tenso') {
    baseBg.addColorStop(0, '#4C1118');
    baseBg.addColorStop(0.55, '#190C14');
    baseBg.addColorStop(1, '#09070D');
  } else if (scenePreset === 'boardroom') {
    baseBg.addColorStop(0, '#1E293B');
    baseBg.addColorStop(0.6, '#0F172A');
    baseBg.addColorStop(1, '#070B13');
  } else if (scenePreset === 'press') {
    baseBg.addColorStop(0, '#152238');
    baseBg.addColorStop(0.6, '#0C1424');
    baseBg.addColorStop(1, '#060A12');
  } else {
    baseBg.addColorStop(0, `${brand.primaryColor}45`);
    baseBg.addColorStop(0.58, '#0E1729');
    baseBg.addColorStop(1, '#070B14');
  }
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, w, h);

  if (scenePreset === 'studio') {
    ctx.save();
    ctx.globalAlpha = 0.11;
    ctx.fillStyle = brand.primaryColor;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, 0);
    ctx.lineTo(w * 0.32, 0);
    ctx.lineTo(w * 0.10, h);
    ctx.lineTo(-w * 0.12, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(w * 0.74, 0);
    ctx.lineTo(w * 0.96, 0);
    ctx.lineTo(w * 1.12, h);
    ctx.lineTo(w * 0.88, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (scenePreset === 'boardroom') {
    ctx.save();
    const wx = w * 0.1;
    const wy = h * 0.07;
    const ww = w * 0.8;
    const wh = h * 0.5;
    const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    sky.addColorStop(0, '#091124');
    sky.addColorStop(0.75, '#0F233A');
    sky.addColorStop(1, '#0D3B2E');
    ctx.fillStyle = sky;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath();
    ctx.moveTo(cx, wy);
    ctx.lineTo(cx, wy + wh);
    ctx.stroke();
    for (const fx of [wx + ww * 0.22, wx + ww * 0.78]) {
      const glow = ctx.createRadialGradient(fx, wy + wh * 0.25, 1, fx, wy + wh * 0.25, ww * 0.18);
      glow.addColorStop(0, 'rgba(224,242,254,0.75)');
      glow.addColorStop(0.4, 'rgba(125,211,252,0.22)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(fx - 4, wy + wh * 0.22, 8, 3);
    }
    ctx.restore();
  } else if (scenePreset === 'press') {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.62);
    ctx.fillStyle = brand.primaryColor;
    ctx.fillRect(w * 0.06, h * 0.06, w * 0.88, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.font = `900 ${Math.max(10, Math.round(w * 0.08))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const tag = (brand.shortName || 'FC').toUpperCase();
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillText(tag, w * (0.22 + col * 0.28), h * (0.2 + row * 0.18));
      }
    }
    ctx.restore();
  } else if (scenePreset === 'ultras') {
    ctx.save();
    for (const [fx, fy, col] of [
      [w * 0.16, h * 0.2, 'rgba(239,68,68,0.52)'],
      [w * 0.84, h * 0.26, 'rgba(245,158,11,0.42)'],
    ] as const) {
      const fl = ctx.createRadialGradient(fx, fy, 2, fx, fy, w * 0.45);
      fl.addColorStop(0, col);
      fl.addColorStop(1, 'transparent');
      ctx.fillStyle = fl;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }
}

/**
 * Helper orgânico de Dreadlock / Trança (curva fluida com torções suaves e anéis dourados opcionais)
 */
function drawSingleDreadLoc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx1: number,
  cy1: number,
  x1: number,
  y1: number,
  thick: number,
  hairBase: string,
  hairDark: string,
  hairLight: string,
  hasGoldCuff: boolean
) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(hairDark, -0.25);
  ctx.lineWidth = thick + 1.6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx1, cy1, x1, y1);
  ctx.stroke();

  ctx.strokeStyle = hairBase;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx1, cy1, x1, y1);
  ctx.stroke();

  const steps = 7;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx1 + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy1 + t * t * y1;
    const tx = 2 * mt * (cx1 - x0) + 2 * t * (x1 - cx1);
    const ty = 2 * mt * (cy1 - y0) + 2 * t * (y1 - cy1);
    const len = Math.hypot(tx, ty) || 1;
    const nx = (-ty / len) * (thick * 0.45);
    const ny = (tx / len) * (thick * 0.45);

    ctx.strokeStyle = i % 2 === 0 ? hairLight : hairDark;
    ctx.globalAlpha = i % 2 === 0 ? 0.34 : 0.62;
    ctx.lineWidth = Math.max(1, thick * 0.24);
    ctx.beginPath();
    ctx.moveTo(px - nx, py - ny - thick * 0.16);
    ctx.lineTo(px + nx, py + ny + thick * 0.16);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (hasGoldCuff) {
    const t = 0.78;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx1 + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy1 + t * t * y1;
    ctx.fillStyle = '#EAB308';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(px - thick * 0.54, py - thick * 0.26, thick * 1.08, thick * 0.52, 1.5);
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * 2. CABELO DE FUNDO (camada atrás da cabeça/orelhas/ombros — curvas orgânicas!)
 */
function drawBackHair(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA,
  hairBase: string,
  hairDark: string,
  hairLight: string
) {
  const { cx, headY, R, topY, cheekW, chinY } = m;
  const st = dna.hairStyle3D;
  ctx.save();

  if (st === 'afro') {
    // Afro natural com borda fofa orgânica (curvas suaves onduladas, sem serrilhado reto!)
    const drawCloud = (scale: number, yShift: number, fill: string) => {
      const pts = 20;
      const coords: Array<[number, number]> = [];
      for (let i = 0; i < pts; i++) {
        const ang = (i / pts) * Math.PI * 2;
        const bump = 1 + 0.065 * Math.sin(i * 4.0) + 0.045 * Math.cos(i * 7.0);
        const rx = R * 1.24 * scale * bump;
        const ry = R * 1.18 * scale * bump;
        coords.push([cx + Math.cos(ang) * rx, headY + yShift + Math.sin(ang) * ry]);
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const p0 = coords[i];
        const p1 = coords[(i + 1) % pts];
        const midX = (p0[0] + p1[0]) * 0.5;
        const midY = (p0[1] + p1[1]) * 0.5;
        if (i === 0) ctx.moveTo(midX, midY);
        else ctx.quadraticCurveTo(p0[0], p0[1], midX, midY);
      }
      const p0 = coords[0];
      const p1 = coords[1];
      ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
      ctx.closePath();
      ctx.fill();
    };
    drawCloud(1.02, -R * 0.24, hairDark);
    drawCloud(0.93, -R * 0.27, hairBase);
    // Textura sutil de cachos fechados no contorno do afro (evita silhueta preta chapada)
    const afroRng = makeRng(dna.dnaSeed + 31);
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.09;
    ctx.lineWidth = Math.max(1.1, R * 0.04);
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const ang = Math.PI * 0.90 + (i / 15) * Math.PI * 1.2;
      const dist = R * (0.84 + afroRng() * 0.18);
      const px = cx + Math.cos(ang) * dist;
      const py = headY - R * 0.26 + Math.sin(ang) * dist * 0.90;
      ctx.beginPath();
      ctx.arc(px, py, R * 0.072, afroRng() * 3, afroRng() * 3 + Math.PI * 0.72);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (st === 'trancas') {
    const backLocs: Array<[number, number, number, number, boolean]> = [
      [-0.78, -0.45, -1.04, 1.38, false],
      [-0.64, -0.50, -0.88, 1.56, true],
      [-0.50, -0.45, -0.70, 1.66, false],
      [-0.36, -0.40, -0.52, 1.58, false],
      [0.36, -0.40, 0.52, 1.58, false],
      [0.50, -0.45, 0.70, 1.66, false],
      [0.64, -0.50, 0.88, 1.56, true],
      [0.78, -0.45, 1.04, 1.38, false],
    ];
    for (const [sx, sy, ex, ey, cuff] of backLocs) {
      drawSingleDreadLoc(
        ctx,
        cx + sx * R,
        headY + sy * R,
        cx + (sx + ex) * 0.52 * R,
        headY + (sy + ey) * 0.45 * R,
        cx + ex * R,
        headY + ey * R,
        Math.max(4.4, R * 0.135),
        hairDark,
        shade(hairDark, -0.25),
        hairBase,
        cuff
      );
    }
  } else if (st === 'medio_ondulado') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.12, headY - R * 0.35);
    ctx.bezierCurveTo(cx - cheekW * 1.32, headY + R * 0.22, cx - cheekW * 1.12, headY + R * 0.82, cx - cheekW * 0.84, chinY + R * 0.04);
    ctx.lineTo(cx + cheekW * 0.84, chinY + R * 0.04);
    ctx.bezierCurveTo(cx + cheekW * 1.12, headY + R * 0.82, cx + cheekW * 1.32, headY + R * 0.22, cx + cheekW * 1.12, headY - R * 0.35);
    ctx.closePath();
    ctx.fill();
  } else if (st === 'chanel') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.10, headY - R * 0.45);
    ctx.bezierCurveTo(cx - cheekW * 1.30, headY + R * 0.30, cx - cheekW * 1.24, headY + R * 0.88, cx - cheekW * 0.82, chinY - R * 0.02);
    ctx.lineTo(cx + cheekW * 0.82, chinY - R * 0.02);
    ctx.bezierCurveTo(cx + cheekW * 1.24, headY + R * 0.88, cx + cheekW * 1.30, headY + R * 0.30, cx + cheekW * 1.10, headY - R * 0.45);
    ctx.closePath();
    ctx.fill();
  } else if (st === 'longo_liso') {
    const grad = ctx.createLinearGradient(cx, topY, cx, headY + R * 2.4);
    grad.addColorStop(0, hairBase);
    grad.addColorStop(0.55, hairDark);
    grad.addColorStop(1, shade(hairDark, -0.22));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.10, headY - R * 0.45);
    ctx.bezierCurveTo(cx - cheekW * 1.26, headY + R * 0.48, cx - cheekW * 1.30, headY + R * 1.5, cx - cheekW * 1.18, headY + R * 2.45);
    ctx.lineTo(cx + cheekW * 1.18, headY + R * 2.45);
    ctx.bezierCurveTo(cx + cheekW * 1.30, headY + R * 1.5, cx + cheekW * 1.26, headY + R * 0.48, cx + cheekW * 1.10, headY - R * 0.45);
    ctx.closePath();
    ctx.fill();
    // Brilho sedoso vertical nos fios longos lisos
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.20;
    ctx.lineWidth = Math.max(1.5, R * 0.055);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * cheekW * 1.05, headY + R * 0.35);
      ctx.quadraticCurveTo(cx + s * cheekW * 1.16, headY + R * 1.15, cx + s * cheekW * 1.10, headY + R * 1.95);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (st === 'longo_ondulado') {
    // Ondas S bem marcantes e fluidas nas laterais (diferenciação clara do longo_liso!)
    const grad = ctx.createLinearGradient(cx, topY, cx, headY + R * 2.4);
    grad.addColorStop(0, hairBase);
    grad.addColorStop(0.55, hairDark);
    grad.addColorStop(1, shade(hairDark, -0.20));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.12, headY - R * 0.45);
    ctx.bezierCurveTo(cx - cheekW * 1.56, headY + R * 0.06, cx - cheekW * 1.04, headY + R * 0.56, cx - cheekW * 1.52, headY + R * 1.04);
    ctx.bezierCurveTo(cx - cheekW * 1.08, headY + R * 1.50, cx - cheekW * 1.56, headY + R * 1.96, cx - cheekW * 1.24, headY + R * 2.45);
    ctx.lineTo(cx + cheekW * 1.24, headY + R * 2.45);
    ctx.bezierCurveTo(cx + cheekW * 1.56, headY + R * 1.96, cx + cheekW * 1.08, headY + R * 1.50, cx + cheekW * 1.52, headY + R * 1.04);
    ctx.bezierCurveTo(cx + cheekW * 1.04, headY + R * 0.56, cx + cheekW * 1.56, headY + R * 0.06, cx + cheekW * 1.12, headY - R * 0.45);
    ctx.closePath();
    ctx.fill();
    // Fitas de brilho em onda S
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = Math.max(1.6, R * 0.06);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * cheekW * 1.16, headY + R * 0.12);
      ctx.bezierCurveTo(cx + s * cheekW * 1.44, headY + R * 0.48, cx + s * cheekW * 1.04, headY + R * 0.92, cx + s * cheekW * 1.38, headY + R * 1.36);
      ctx.quadraticCurveTo(cx + s * cheekW * 1.14, headY + R * 1.78, cx + s * cheekW * 1.32, headY + R * 2.12);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (st === 'rabo_cavalo') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.34, topY + R * 0.14);
    ctx.bezierCurveTo(cx + R * 1.18, topY + R * 0.04, cx + R * 1.38, headY + R * 0.15, cx + R * 1.12, headY + R * 1.52);
    ctx.bezierCurveTo(cx + R * 0.88, headY + R * 1.18, cx + R * 0.85, headY + R * 0.22, cx + R * 0.54, headY - R * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = Math.max(1.5, R * 0.065);
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.65, headY - R * 0.62);
    ctx.quadraticCurveTo(cx + R * 1.12, headY - R * 0.12, cx + R * 1.06, headY + R * 0.95);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (st === 'coque') {
    // Coque moderno esculpido, cheio e encaixado perfeitamente na coroa (zero vão!)
    const bunBaseY = topY - R * 0.05;
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.ellipse(cx, bunBaseY - R * 0.18, R * 0.40, R * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.ellipse(cx - R * 0.03, bunBaseY - R * 0.21, R * 0.34, R * 0.22, -0.06, 0, Math.PI * 2);
    ctx.fill();
    // Fios enrolados sutis no coque
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = Math.max(1.4, R * 0.05);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - R * 0.02, bunBaseY - R * 0.15, R * 0.22, Math.PI * 1.12, Math.PI * 1.82);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Elástico de cabelo com leve brilho
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(2.2, R * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.30, bunBaseY - R * 0.02);
    ctx.quadraticCurveTo(cx, bunBaseY + R * 0.05, cx + R * 0.30, bunBaseY - R * 0.02);
    ctx.stroke();
  } else if (st === 'preso_executivo') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.ellipse(cx + s * cheekW * 0.94, headY + R * 0.44, R * 0.18, R * 0.26, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Single palette for the portrait and animated cutscene limbs. */
export function getEditorialWardrobeColors(dna: NormalizedCharacterDNA, brand: ClubBrandInfo) {
  const pal = SUIT_PALETTES.find((p) => p.id === dna.suitPalette) ?? SUIT_PALETTES[2];
  const isClub = pal.id === 'clube';
  const sporty = ['polo_clube', 'agasalho_clube', 'corta_vento'].includes(dna.outfitStyle3D);
  return {
    main: isClub ? brand.primaryColor : pal.main,
    trim: isClub ? brand.secondaryColor : sporty ? brand.primaryColor : pal.trim,
    shirt: SHIRT_COLORS.find((s) => s.id === dna.shirtColor)?.hex ?? '#F4F7FB',
    sporty,
  };
}

/**
 * 3. TODOS OS 6 TRAJES SOB MEDIDA (ombros naturais de alfaiataria + escudo do clube!)
 */
function drawOutfit(
  ctx: CanvasRenderingContext2D,
  h: number,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA,
  brand: ClubBrandInfo,
  shoulderFactor = 1,
  tailoredActor = false,
) {
  const { cx, R, isFemale, neckW, collarY } = m;
  const wardrobe = getEditorialWardrobeColors(dna, brand);
  const mainCol = wardrobe.main;
  const mainDark = shade(mainCol, -0.32);
  const mainLight = shade(mainCol, 0.16);
  const trimCol = wardrobe.trim;
  const shirtHex = wardrobe.shirt;
  const shirtDark = shade(shirtHex, -0.14);
  const tieHex = brand.primaryColor;
  const tieDark = shade(tieHex, -0.35);

  const shoulderScale = (isFemale ? 0.88 : 1.04) + dna.faceMorphs.shoulderBuild * 0.12;
  const shW = R * 1.98 * shoulderScale * shoulderFactor;
  const shCornerX = shW * 0.86;
  const shCornerY = collarY + R * 0.26;

  ctx.save();

  if (dna.outfitStyle3D === 'corta_vento') {
    ctx.fillStyle = mainDark;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.82, collarY + R * 0.08);
    ctx.quadraticCurveTo(cx - R * 0.72, collarY - R * 0.28, cx, collarY - R * 0.26);
    ctx.quadraticCurveTo(cx + R * 0.72, collarY - R * 0.28, cx + R * 0.82, collarY + R * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  const bodyGrad = ctx.createLinearGradient(cx - shW, collarY, cx + shW, h);
  bodyGrad.addColorStop(0, mainLight);
  bodyGrad.addColorStop(0.45, mainCol);
  bodyGrad.addColorStop(1, mainDark);

  const drawTorsoPath = () => {
    const waist = tailoredActor ? shW * 0.77 : shW;
    ctx.beginPath();
    if (tailoredActor) {
      ctx.moveTo(cx - waist, h - 7);
      ctx.quadraticCurveTo(cx - shCornerX * 0.88, shCornerY + R * 0.20, cx - shCornerX, shCornerY + R * 0.04);
      ctx.quadraticCurveTo(cx - shCornerX * 0.84, collarY + R * 0.04, cx - neckW * 1.22, collarY - R * 0.04);
      ctx.lineTo(cx + neckW * 1.22, collarY - R * 0.04);
      ctx.quadraticCurveTo(cx + shCornerX * 0.84, collarY + R * 0.04, cx + shCornerX, shCornerY + R * 0.04);
      ctx.quadraticCurveTo(cx + shCornerX * 0.88, shCornerY + R * 0.20, cx + waist, h - 7);
      ctx.quadraticCurveTo(cx, h + 1, cx - waist, h - 7);
    } else {
      ctx.moveTo(cx - waist, h + 6);
      ctx.quadraticCurveTo(cx - shCornerX * 1.05, shCornerY + R * 0.24, cx - shCornerX, shCornerY + R * 0.06);
      ctx.quadraticCurveTo(cx - shCornerX * 0.86, collarY + R * 0.06, cx - neckW * 1.24, collarY - R * 0.05);
      ctx.lineTo(cx + neckW * 1.24, collarY - R * 0.05);
      ctx.quadraticCurveTo(cx + shCornerX * 0.86, collarY + R * 0.06, cx + shCornerX, shCornerY + R * 0.06);
      ctx.quadraticCurveTo(cx + shCornerX * 1.05, shCornerY + R * 0.24, cx + waist, h + 6);
    }
    ctx.closePath();
  };
  const strokeActorOutline = () => {
    if (!tailoredActor) return;
    drawTorsoPath();
    ctx.strokeStyle = mainDark;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  if (dna.outfitStyle3D === 'social_colete') {
    const shGrad = ctx.createLinearGradient(cx - shW, collarY, cx + shW, h);
    shGrad.addColorStop(0, shade(shirtHex, 0.06));
    shGrad.addColorStop(0.55, shirtHex);
    shGrad.addColorStop(1, shirtDark);
    drawTorsoPath();
    ctx.fillStyle = shGrad;
    ctx.fill();

    // Costuras sutis de manga da camisa social
    ctx.strokeStyle = shirtDark;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(1.1, R * 0.032);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * shW * 0.72, collarY + R * 0.28);
      ctx.quadraticCurveTo(cx + s * shW * 0.76, collarY + R * 0.85, cx + s * shW * 0.74, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    const vestW = tailoredActor ? shW * 0.60 : shW * 0.65;
    const vestV = tailoredActor ? R * 0.72 : R * 0.92;
    const vestBot = tailoredActor ? h - 5 : h + 6;
    ctx.moveTo(cx - vestW, vestBot);
    ctx.quadraticCurveTo(cx - vestW * 0.92, collarY + R * 0.34, cx - neckW * 1.24, collarY - R * 0.03);
    ctx.lineTo(cx - neckW * 0.92, collarY);
    ctx.lineTo(cx, collarY + vestV);
    ctx.lineTo(cx + neckW * 0.92, collarY);
    ctx.lineTo(cx + neckW * 1.24, collarY - R * 0.03);
    ctx.quadraticCurveTo(cx + vestW * 0.92, collarY + R * 0.34, cx + vestW, vestBot);
    if (tailoredActor) {
      ctx.quadraticCurveTo(cx, h + 1, cx - vestW, vestBot);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = mainDark;
    ctx.lineWidth = Math.max(1.2, R * 0.038);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, collarY + vestV);
    ctx.lineTo(cx, tailoredActor ? h - 2 : h);
    ctx.stroke();
    for (let bi = 0; bi < (tailoredActor ? 2 : 3); bi++) {
      const by = collarY + vestV + R * (0.20 + bi * 0.28);
      if (by > h - 6) break;
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(cx, by, Math.max(1.8, R * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }

    drawSilkTie(ctx, cx, collarY, R, tieHex, tieDark, tailoredActor ? 0.66 : 1);
    drawDressShirtCollar(ctx, cx, collarY, neckW, R, shirtHex, shirtDark, false);
    drawClubCrestOnCanvas(ctx, cx + R * (tailoredActor ? 0.44 : 0.60), collarY + R * (tailoredActor ? 0.56 : 0.66), R * (tailoredActor ? 0.27 : 0.34), brand);
    strokeActorOutline();
  } else if (dna.outfitStyle3D === 'terno_italiano' || dna.outfitStyle3D === 'terno_aberto') {
    const isOpen = dna.outfitStyle3D === 'terno_aberto';
    drawTorsoPath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    drawTorsoPath();
    ctx.clip();
    ctx.strokeStyle = mainDark;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = Math.max(1.2, R * 0.035);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * shW * 0.64, collarY + R * 0.16);
      ctx.lineTo(cx + s * shW * 0.62, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const vDepth = tailoredActor ? (isOpen ? R * 0.90 : R * 0.84) : (isOpen ? R * 1.32 : R * 1.18);
    ctx.fillStyle = shirtHex;
    ctx.beginPath();
    ctx.moveTo(cx - neckW * 1.08, collarY - R * 0.03);
    ctx.lineTo(cx, collarY + vDepth);
    ctx.lineTo(cx + neckW * 1.08, collarY - R * 0.03);
    ctx.closePath();
    ctx.fill();

    if (isOpen) {
      ctx.fillStyle = shade(dna.skinColor, -0.07);
      ctx.beginPath();
      ctx.moveTo(cx - neckW * 0.56, collarY - R * 0.03);
      ctx.lineTo(cx, collarY + R * (tailoredActor ? 0.40 : 0.56));
      ctx.lineTo(cx + neckW * 0.56, collarY - R * 0.03);
      ctx.closePath();
      ctx.fill();
      drawDressShirtCollar(ctx, cx, collarY, neckW, R, shirtHex, shirtDark, true);
    } else {
      drawSilkTie(ctx, cx, collarY, R, tieHex, tieDark, tailoredActor ? 0.66 : 1);
      drawDressShirtCollar(ctx, cx, collarY, neckW, R, shirtHex, shirtDark, false);
    }

    for (const s of [-1, 1]) {
      ctx.fillStyle = shade(mainCol, 0.07);
      ctx.strokeStyle = mainDark;
      ctx.lineWidth = Math.max(1, R * 0.032);
      ctx.beginPath();
      ctx.moveTo(cx + s * neckW * 1.06, collarY - R * 0.04);
      ctx.lineTo(cx + s * (neckW * (tailoredActor ? 1.54 : 1.72)), collarY + R * (tailoredActor ? 0.28 : 0.34));
      ctx.lineTo(cx + s * (neckW * (tailoredActor ? 1.28 : 1.44)), collarY + R * (tailoredActor ? 0.36 : 0.44));
      ctx.lineTo(cx + s * (neckW * (tailoredActor ? 1.44 : 1.62)), collarY + R * (tailoredActor ? 0.45 : 0.56));
      ctx.lineTo(cx, collarY + vDepth + R * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (tailoredActor && !isOpen) {
      for (let bi = 0; bi < 2; bi++) {
        const by = collarY + vDepth + R * (0.18 + bi * 0.24);
        if (by > h - 8) break;
        ctx.fillStyle = mainDark;
        ctx.beginPath();
        ctx.arc(cx + 3, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isOpen) {
      const pkX = tailoredActor ? R * 0.46 : R * 0.64;
      const pkY = tailoredActor ? collarY + R * 0.84 : collarY + R * 0.96;
      const pkW = tailoredActor ? R * 0.24 : R * 0.32;
      ctx.fillStyle = brand.primaryColor;
      ctx.beginPath();
      ctx.moveTo(cx + pkX, pkY);
      ctx.lineTo(cx + pkX + pkW * 0.5, pkY - R * 0.11);
      ctx.lineTo(cx + pkX + pkW, pkY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = mainDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + pkX - 3, pkY + 1);
      ctx.lineTo(cx + pkX + pkW + 3, pkY + 1);
      ctx.stroke();
    }
    drawClubCrestOnCanvas(ctx, cx + R * (tailoredActor ? 0.49 : 0.68), collarY + R * (tailoredActor ? 0.50 : 0.56), R * (tailoredActor ? 0.28 : 0.32), brand);
    ctx.restore();
    strokeActorOutline();
  } else if (dna.outfitStyle3D === 'polo_clube') {
    drawTorsoPath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    drawTorsoPath();
    ctx.clip();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = Math.max(3, R * 0.14);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * shW * 0.72, collarY + R * 0.65);
      ctx.lineTo(cx + s * shW * 1.05, collarY + R * 0.95);
      ctx.stroke();
    }
    ctx.restore();

    const plW = R * (tailoredActor ? 0.18 : 0.22);
    const plH = R * (tailoredActor ? 0.56 : 0.78);
    ctx.fillStyle = shade(mainCol, -0.14);
    ctx.fillRect(cx - plW * 0.5, collarY + R * 0.06, plW, plH);
    ctx.strokeStyle = mainDark;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - plW * 0.5, collarY + R * 0.06, plW, plH);
    for (const by of [collarY + R * (tailoredActor ? 0.24 : 0.32), collarY + R * (tailoredActor ? 0.46 : 0.62)]) {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, by, Math.max(1.6, R * 0.044), 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of [-1, 1]) {
      ctx.fillStyle = trimCol;
      ctx.strokeStyle = shade(trimCol, -0.35);
      ctx.lineWidth = Math.max(1, R * 0.032);
      ctx.beginPath();
      ctx.moveTo(cx + s * neckW * 1.22, collarY - R * 0.06);
      ctx.lineTo(cx + s * neckW * (tailoredActor ? 1.52 : 1.62), collarY + R * (tailoredActor ? 0.22 : 0.28));
      ctx.lineTo(cx + s * (plW * 0.5), collarY + R * (tailoredActor ? 0.25 : 0.32));
      ctx.lineTo(cx + s * (plW * 0.45), collarY + R * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawClubCrestOnCanvas(ctx, cx + R * (tailoredActor ? 0.49 : 0.86), collarY + R * (tailoredActor ? 0.58 : 0.72), R * (tailoredActor ? 0.30 : 0.50), brand);
    strokeActorOutline();
  } else if (dna.outfitStyle3D === 'agasalho_clube') {
    drawTorsoPath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    drawTorsoPath();
    ctx.clip();
    for (const s of [-1, 1]) {
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = Math.max(2.5, R * 0.11);
      for (const dy of [0, R * 0.18]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * neckW * 1.2, collarY + dy);
        ctx.quadraticCurveTo(cx + s * shCornerX * 0.9, shCornerY + dy, cx + s * shW, collarY + R * 0.62 + dy);
        ctx.stroke();
      }
      ctx.fillStyle = mainDark;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(cx + s * shW * 0.62, collarY + R * 0.55);
      ctx.lineTo(cx + s * shW, collarY + R * 0.85);
      ctx.lineTo(cx + s * shW, h + 4);
      ctx.lineTo(cx + s * shW * 0.56, h + 4);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    ctx.fillStyle = trimCol;
    ctx.beginPath();
    ctx.moveTo(cx - neckW * 1.30, collarY + R * 0.12);
    ctx.lineTo(cx - neckW * 1.20, collarY - R * 0.24);
    ctx.quadraticCurveTo(cx, collarY - R * 0.16, cx + neckW * 1.20, collarY - R * 0.24);
    ctx.lineTo(cx + neckW * 1.30, collarY + R * 0.12);
    ctx.quadraticCurveTo(cx, collarY + R * 0.24, cx - neckW * 1.30, collarY + R * 0.12);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(2, R * 0.062);
    ctx.beginPath();
    ctx.moveTo(cx, collarY - R * 0.08);
    ctx.lineTo(cx, tailoredActor ? h - 2 : h);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(cx - R * 0.055, collarY + R * 0.08, R * 0.11, R * 0.16);

    drawClubCrestOnCanvas(ctx, cx + R * (tailoredActor ? 0.49 : 0.86), collarY + R * (tailoredActor ? 0.58 : 0.72), R * (tailoredActor ? 0.30 : 0.50), brand);
    strokeActorOutline();
  } else {
    drawTorsoPath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    drawTorsoPath();
    ctx.clip();
    ctx.fillStyle = trimCol;
    ctx.globalAlpha = 0.30;
    ctx.beginPath();
    ctx.moveTo(cx - shW, collarY + R * 0.72);
    ctx.lineTo(cx, collarY + R * 0.34);
    ctx.lineTo(cx + shW, collarY + R * 0.72);
    ctx.lineTo(cx + shW, collarY + R * 1.06);
    ctx.lineTo(cx, collarY + R * 0.68);
    ctx.lineTo(cx - shW, collarY + R * 1.06);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.fillStyle = mainDark;
    ctx.beginPath();
    ctx.moveTo(cx - neckW * 1.36, collarY + R * 0.16);
    ctx.lineTo(cx - neckW * 1.24, collarY - R * 0.26);
    ctx.quadraticCurveTo(cx, collarY - R * 0.16, cx + neckW * 1.24, collarY - R * 0.26);
    ctx.lineTo(cx + neckW * 1.36, collarY + R * 0.16);
    ctx.quadraticCurveTo(cx, collarY + R * 0.30, cx - neckW * 1.36, collarY + R * 0.16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shade(mainCol, -0.2);
    ctx.fillRect(cx - R * 0.07, collarY + R * 0.14, R * 0.14, (tailoredActor ? h - 2 : h) - collarY - R * 0.14);
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = Math.max(1.5, R * 0.044);
      ctx.beginPath();
      ctx.moveTo(cx + s * R * 0.22, collarY + R * 0.10);
      ctx.lineTo(cx + s * R * 0.20, collarY + R * (tailoredActor ? 0.72 : 0.90));
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx + s * R * 0.20 - 2, collarY + R * (tailoredActor ? 0.70 : 0.88), 4, Math.max(4, R * 0.12));
    }

    drawClubCrestOnCanvas(ctx, cx + R * (tailoredActor ? 0.49 : 0.86), collarY + R * (tailoredActor ? 0.58 : 0.72), R * (tailoredActor ? 0.30 : 0.50), brand);
    strokeActorOutline();
  }

  ctx.restore();
}

function drawDressShirtCollar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  collarY: number,
  neckW: number,
  R: number,
  shirtHex: string,
  shirtDark: string,
  openFront: boolean
) {
  for (const s of [-1, 1]) {
    ctx.fillStyle = shirtHex;
    ctx.strokeStyle = shirtDark;
    ctx.lineWidth = Math.max(1, R * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx + s * neckW * 1.1, collarY - R * 0.14);
    ctx.lineTo(cx + s * neckW * 1.24, collarY + R * 0.28);
    ctx.lineTo(cx + s * (openFront ? neckW * 0.48 : R * 0.10), collarY + (openFront ? R * 0.26 : R * 0.16));
    ctx.lineTo(cx + s * (openFront ? neckW * 0.52 : R * 0.08), collarY - R * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawSilkTie(
  ctx: CanvasRenderingContext2D,
  cx: number,
  collarY: number,
  R: number,
  tieHex: string,
  tieDark: string,
  lengthScale = 1,
) {
  const tieGrad = ctx.createLinearGradient(cx - R * 0.2, collarY, cx + R * 0.2, collarY + R * 1.2 * lengthScale);
  tieGrad.addColorStop(0, shade(tieHex, 0.16));
  tieGrad.addColorStop(0.5, tieHex);
  tieGrad.addColorStop(1, tieDark);

  const wScale = lengthScale < 1 ? 0.84 : 1;
  ctx.fillStyle = tieGrad;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.10 * wScale, collarY + R * 0.22);
  ctx.lineTo(cx + R * 0.10 * wScale, collarY + R * 0.22);
  ctx.lineTo(cx + R * 0.16 * wScale, collarY + R * 1.12 * lengthScale);
  ctx.lineTo(cx, collarY + R * 1.32 * lengthScale);
  ctx.lineTo(cx - R * 0.16 * wScale, collarY + R * 1.12 * lengthScale);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = tieDark;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.16 * wScale, collarY + R * 0.02);
  ctx.lineTo(cx + R * 0.16 * wScale, collarY + R * 0.02);
  ctx.lineTo(cx + R * 0.11 * wScale, collarY + R * 0.24);
  ctx.lineTo(cx - R * 0.11 * wScale, collarY + R * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tieHex;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.13 * wScale, collarY + R * 0.03);
  ctx.lineTo(cx + R * 0.13 * wScale, collarY + R * 0.03);
  ctx.lineTo(cx + R * 0.09 * wScale, collarY + R * 0.22);
  ctx.lineTo(cx - R * 0.09 * wScale, collarY + R * 0.22);
  ctx.closePath();
  ctx.fill();
}

/**
 * 4. ROSTO NATURAL ORGÂNICO (sombreamento suave de pele — sem triângulos marcados e sem risco vermelho na bochecha!)
 */
function drawHeadAndFace(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA,
  mood: PortraitMood,
  hairHex: string,
  motion?: { blink?: boolean; gaze?: number; isActor?: boolean; mouthOpen?: 0 | 1 | 2 },
) {
  const { cx, headY, R, isFemale, cheekW, chinY, neckW, collarY, eyeY, eyeSep, noseBotY, mouthY } = m;
  const skin = dna.skinColor;
  const skinDark = shade(skin, -0.18);
  const skinDeep = shade(skin, -0.34);
  const skinLight = shade(skin, 0.12);

  ctx.save();

  // Pescoço anatômico com sombra suave sob o queixo (compacto e embutido na gola nas cutscenes!)
  const actorNeck = !!motion?.isActor;
  const neckGrad = ctx.createLinearGradient(cx - neckW, chinY - R * 0.2, cx + neckW, collarY + R * 0.12);
  neckGrad.addColorStop(0, skin);
  neckGrad.addColorStop(0.6, skinDark);
  neckGrad.addColorStop(1, skinDeep);
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  if (actorNeck) {
    ctx.moveTo(cx - neckW * 0.94, headY + R * 0.84);
    ctx.lineTo(cx + neckW * 0.94, headY + R * 0.84);
    ctx.lineTo(cx + neckW * 0.90, collarY + R * 0.01);
    ctx.quadraticCurveTo(cx, collarY + R * 0.06, cx - neckW * 0.90, collarY + R * 0.01);
  } else {
    ctx.moveTo(cx - neckW, headY + R * 0.80);
    ctx.lineTo(cx + neckW, headY + R * 0.80);
    ctx.lineTo(cx + neckW * 1.24, collarY + R * 0.18);
    ctx.quadraticCurveTo(cx, collarY + R * 0.30, cx - neckW * 1.24, collarY + R * 0.18);
  }
  ctx.closePath();
  ctx.fill();

  // Sombra suave da mandíbula no pescoço
  ctx.fillStyle = skinDeep;
  ctx.globalAlpha = actorNeck ? 0.38 : 0.45;
  ctx.beginPath();
  ctx.ellipse(cx, headY + R * (actorNeck ? 1.03 : 1.06), neckW * (actorNeck ? 0.88 : 1.02), R * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Orelhas suaves e bem proporcionadas
  for (const s of [-1, 1]) {
    const ex = cx + s * cheekW * 1.01;
    const ey = headY + R * 0.08;
    ctx.fillStyle = s === 1 ? skinDark : skin;
    ctx.beginPath();
    ctx.ellipse(ex, ey, R * 0.13, R * 0.23, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinDeep;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1.1, R * 0.034);
    ctx.beginPath();
    ctx.arc(ex - s * R * 0.02, ey, R * 0.075, s > 0 ? -1.1 : Math.PI - 1.1, s > 0 ? 1.2 : Math.PI + 1.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Cabeça com gradiente tridimensional suave (luz natural da esquerda para a direita!)
  const faceGrad = ctx.createRadialGradient(
    cx - R * 0.24,
    headY - R * 0.22,
    R * 0.08,
    cx + R * 0.14,
    headY + R * 0.12,
    R * 1.35
  );
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.56, skin);
  faceGrad.addColorStop(1, skinDark);
  traceHeadPath(ctx, m);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Sombreamento sutil interno (clipado ao rosto!)
  ctx.save();
  traceHeadPath(ctx, m);
  ctx.clip();

  // Sombra suave modeladora na lateral direita do rosto (sem manchas triangulares!)
  const sideShadow = ctx.createLinearGradient(cx + R * 0.25, headY, cx + cheekW * 1.06, headY);
  sideShadow.addColorStop(0, 'rgba(0,0,0,0)');
  sideShadow.addColorStop(1, 'rgba(15, 10, 8, 0.18)');
  ctx.fillStyle = sideShadow;
  ctx.fillRect(cx, headY - R * 1.2, R * 1.2, R * 2.5);

  // Rubor quente sutil nas maçãs
  for (const s of [-1, 1]) {
    const blush = ctx.createRadialGradient(
      cx + s * R * 0.38,
      headY + R * 0.24,
      1,
      cx + s * R * 0.38,
      headY + R * 0.24,
      R * 0.28
    );
    blush.addColorStop(0, isFemale ? 'rgba(217, 95, 118, 0.18)' : 'rgba(195, 92, 78, 0.09)');
    blush.addColorStop(1, 'transparent');
    ctx.fillStyle = blush;
    ctx.fillRect(cx - R, headY - R, R * 2, R * 2.2);
  }

  // Brilho de estúdio suave no topo se for careca / calvo laterais
  if (dna.hairStyle3D === 'careca' || dna.hairStyle3D === 'calvo_laterais') {
    const gleam = ctx.createRadialGradient(cx - R * 0.16, headY - R * 0.72, 1, cx - R * 0.16, headY - R * 0.72, R * 0.42);
    gleam.addColorStop(0, 'rgba(255,255,255,0.20)');
    gleam.addColorStop(1, 'transparent');
    ctx.fillStyle = gleam;
    ctx.fillRect(cx - R, headY - R * 1.2, R * 2, R);
  }

  // RUGAS POR IDADE (38 -> 70 anos)
  if (dna.age >= 38) {
    const ageT = Math.min(1, (dna.age - 38) / 32);
    ctx.strokeStyle = skinDeep;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, R * 0.028);
    ctx.globalAlpha = 0.14 + ageT * 0.24;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * R * 0.19, headY + R * 0.28);
      ctx.quadraticCurveTo(cx + s * R * 0.31, headY + R * 0.46, cx + s * R * 0.26, headY + R * 0.67);
      ctx.stroke();
    }
    if (dna.age >= 45) {
      ctx.globalAlpha = 0.12 + ageT * 0.22;
      for (let i = 0; i < 2; i++) {
        const fy = headY - R * (0.46 + i * 0.11);
        ctx.beginPath();
        ctx.moveTo(cx - R * 0.26, fy);
        ctx.quadraticCurveTo(cx, fy - R * 0.03, cx + R * 0.26, fy);
        ctx.stroke();
      }
      for (const s of [-1, 1]) {
        const ox = cx + s * (eyeSep + R * 0.18);
        ctx.beginPath();
        ctx.moveTo(ox, eyeY);
        ctx.lineTo(ox + s * R * 0.075, eyeY - R * 0.025);
        ctx.moveTo(ox, eyeY + R * 0.03);
        ctx.lineTo(ox + s * R * 0.075, eyeY + R * 0.055);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Contorno fino e suave do rosto
  traceHeadPath(ctx, m);
  ctx.strokeStyle = skinDeep;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = Math.max(1, R * 0.022);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // OLHOS ANATÔMICOS — 6 FORMATOS DISTINTOS (firme/masculino reto sem delineador, focado, profundo, natural, amendoado, aberto)
  const eyePal = EYE_COLORS.find((e) => e.id === dna.eyeColor) ?? EYE_COLORS[0];
  const eyeSt = dna.eyeStyle ?? (isFemale ? 'amendoado' : 'firme');
  const browSt = dna.eyebrowStyle ?? (isFemale ? 'arqueada' : 'reta');

  const eyeW =
    R *
    (eyeSt === 'fechado'
      ? 0.156
      : eyeSt === 'amendoado'
      ? 0.156
      : eyeSt === 'grande'
      ? 0.154
      : eyeSt === 'profundo'
      ? 0.148
      : 0.150);

  const eyeH =
    R *
    (eyeSt === 'fechado'
      ? 0.049
      : eyeSt === 'profundo'
      ? 0.059
      : eyeSt === 'firme'
      ? 0.063
      : eyeSt === 'padrao'
      ? 0.072
      : eyeSt === 'amendoado'
      ? 0.076
      : 0.088);

  const eyeTilt = dna.faceMorphs.eyeTilt * 0.14;

  for (const s of [-1, 1]) {
    const ex = cx + s * eyeSep;

    // Sombra orbital anatômica sob a arcada (mais marcada em 'profundo' e estilos masculinos firmes)
    const socketAlpha = eyeSt === 'profundo' ? 0.38 : eyeSt === 'fechado' || eyeSt === 'firme' ? 0.26 : 0.18;
    const socketGrad = ctx.createRadialGradient(
      ex - s * R * 0.02,
      eyeY - R * 0.03,
      R * 0.02,
      ex,
      eyeY - R * 0.01,
      eyeW * 1.38
    );
    socketGrad.addColorStop(0, eyeSt === 'profundo' ? skinDeep : skinDark);
    socketGrad.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = socketAlpha;
    ctx.fillStyle = socketGrad;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY - R * 0.02, eyeW * 1.35, Math.max(eyeH * 1.65, R * 0.11), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(ex, eyeY);
    ctx.rotate(s * -eyeTilt);
    if (motion?.blink) ctx.scale(1, 0.09);

    // Coordenadas locais espelhadas corretamente: canto interno = -s*eyeW (perto do nariz), canto externo = +s*eyeW (têmpora)
    const inX = -s * eyeW;
    const outX = s * eyeW;
    const inY = eyeSt === 'amendoado' ? eyeH * 0.22 : eyeSt === 'firme' || eyeSt === 'profundo' ? eyeH * 0.16 : eyeH * 0.08;
    const outY = eyeSt === 'amendoado' ? -eyeH * 0.22 : eyeSt === 'firme' || eyeSt === 'fechado' ? eyeH * 0.02 : eyeH * 0.04;
    const isFlatTop = eyeSt === 'firme' || eyeSt === 'fechado' || eyeSt === 'profundo';

    const traceEyeOpening = () => {
      ctx.beginPath();
      ctx.moveTo(inX, inY);
      if (isFlatTop) {
        // Pálpebra superior mais reta/firme (olhar masculino confiante, sem arco arredondado feminino!)
        const topLift = eyeSt === 'fechado' ? -eyeH * 0.82 : -eyeH * 0.94;
        ctx.bezierCurveTo(inX * 0.45, topLift, outX * 0.55, topLift - eyeH * 0.06, outX, outY);
      } else {
        const topArch = eyeSt === 'grande' ? -eyeH * 1.24 : eyeSt === 'amendoado' ? -eyeH * 1.18 : -eyeH * 1.12;
        ctx.quadraticCurveTo(outX * 0.08, topArch, outX, outY);
      }
      const botDrop = eyeSt === 'grande' ? eyeH * 1.18 : eyeSt === 'fechado' ? eyeH * 0.88 : eyeH * 1.04;
      ctx.quadraticCurveTo(0, botDrop, inX, inY);
      ctx.closePath();
    };

    // Esclera suave (branco levemente natural, não fluorescente)
    traceEyeOpening();
    ctx.fillStyle = '#F3F6FA';
    ctx.fill();

    // Íris anatômica de tamanho constante (pálpebra reta cobre naturalmente o topo da íris no olhar masculino!)
    ctx.save();
    traceEyeOpening();
    ctx.clip();
    const irisR = R * (eyeSt === 'grande' ? 0.074 : 0.066);
    const irisY = eyeSt === 'firme' || eyeSt === 'fechado' || eyeSt === 'profundo' ? R * 0.008 : 0;
    const irisX = Math.max(-1, Math.min(1, motion?.gaze ?? 0)) * R * 0.035;
    const irisGrad = ctx.createRadialGradient(irisX, irisY, irisR * 0.2, irisX, irisY, irisR);
    irisGrad.addColorStop(0, eyePal.inner);
    irisGrad.addColorStop(0.75, eyePal.outer);
    irisGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#05070B';
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Sombra realista projetada pela pálpebra superior sobre o topo do olho e da íris
    const lidShade = ctx.createLinearGradient(0, -eyeH * 1.1, 0, eyeH * 0.25);
    lidShade.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    lidShade.addColorStop(0.65, 'rgba(15, 23, 42, 0.08)');
    lidShade.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = lidShade;
    ctx.fillRect(-eyeW * 1.2, -eyeH * 1.3, eyeW * 2.4, eyeH * 1.6);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(irisX - irisR * 0.28, irisY - irisR * 0.22, irisR * 0.20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Linha da pálpebra superior: fina e limpa no masculino (sem cara de delineador!), cílio sutil só no feminino!
    const lashColor = isFemale ? '#141212' : '#241D1A';
    const lashWidth = isFemale
      ? Math.max(1.4, R * (eyeSt === 'amendoado' ? 0.056 : 0.048))
      : Math.max(1.05, R * (eyeSt === 'fechado' || eyeSt === 'profundo' ? 0.032 : 0.028));
    ctx.strokeStyle = lashColor;
    ctx.lineWidth = lashWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(inX * 0.98, inY);
    if (isFlatTop) {
      const topLift = eyeSt === 'fechado' ? -eyeH * 0.84 : -eyeH * 0.96;
      ctx.bezierCurveTo(inX * 0.45, topLift, outX * 0.55, topLift - eyeH * 0.06, outX * (isFemale ? 1.06 : 1.0), outY - (isFemale ? eyeH * 0.08 : 0));
    } else {
      const topArch = eyeSt === 'grande' ? -eyeH * 1.26 : eyeSt === 'amendoado' ? -eyeH * 1.20 : -eyeH * 1.14;
      ctx.quadraticCurveTo(outX * 0.08, topArch, outX * (isFemale ? 1.08 : 1.0), outY - (isFemale ? eyeH * 0.14 : 0));
    }
    ctx.stroke();

    // Contorno sutil da pálpebra inferior (ancora o olho masculino no rosto)
    ctx.strokeStyle = skinDeep;
    ctx.globalAlpha = eyeSt === 'profundo' ? 0.46 : 0.30;
    ctx.lineWidth = Math.max(0.75, R * 0.019);
    ctx.beginPath();
    ctx.moveTo(inX * 0.72, inY + eyeH * 0.26);
    ctx.quadraticCurveTo(0, (eyeSt === 'grande' ? eyeH * 1.24 : eyeH * 1.12), outX * 0.82, outY + eyeH * 0.24);
    ctx.stroke();

    // Vinco da pálpebra superior (mais horizontal/firme nos olhos masculinos)
    ctx.strokeStyle = skinDeep;
    ctx.globalAlpha = eyeSt === 'profundo' ? 0.52 : 0.38;
    ctx.lineWidth = Math.max(0.8, R * 0.020);
    ctx.beginPath();
    if (isFlatTop) {
      ctx.moveTo(inX * 0.82, -eyeH * 1.12);
      ctx.quadraticCurveTo(0, -eyeH * 1.46, outX * 0.86, -eyeH * 1.08);
    } else {
      ctx.moveTo(inX * 0.76, -eyeH * 0.88);
      ctx.quadraticCurveTo(0, -eyeH * 1.70, outX * 0.78, -eyeH * 0.90);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // SOBRANCELHAS — 6 ESTILOS DISTINTOS (reta, grossa, franzida, natural, arqueada, fina)
    const heavyFactor = 1 + Math.max(-0.30, dna.faceMorphs.browHeavy * 0.36);
    const moodLift = mood === 'feliz' ? -R * 0.018 : 0;
    const moodAngry = mood === 'tenso' ? R * 0.058 : mood === 'serio' ? R * 0.026 : 0;

    let browBaseY = eyeY - R * 0.168;
    let innerOffY = R * 0.008;
    let midOffY = -R * 0.014;
    let outerOffY = R * 0.008;
    let innerThick = R * 0.080;
    let midThick = R * 0.072;
    let innerSpan = 0.98;
    let midSpan = 0.34;
    let outerSpan = 1.32;

    if (browSt === 'reta') {
      browBaseY = eyeY - R * 0.160;
      innerOffY = R * 0.006;
      midOffY = -R * 0.010;
      outerOffY = R * 0.006;
      innerThick = R * 0.084;
      midThick = R * 0.078;
      innerSpan = 1.02;
      outerSpan = 1.34;
    } else if (browSt === 'grossa') {
      browBaseY = eyeY - R * 0.158;
      innerOffY = R * 0.004;
      midOffY = -R * 0.018;
      outerOffY = R * 0.012;
      innerThick = R * 0.112;
      midThick = R * 0.102;
      innerSpan = 1.06;
      outerSpan = 1.40;
    } else if (browSt === 'franzida') {
      browBaseY = eyeY - R * 0.160;
      innerOffY = R * 0.036;
      midOffY = -R * 0.012;
      outerOffY = -R * 0.024;
      innerThick = R * 0.088;
      midThick = R * 0.076;
      innerSpan = 1.04;
      outerSpan = 1.36;
    } else if (browSt === 'natural') {
      browBaseY = eyeY - R * 0.178;
      innerOffY = R * 0.008;
      midOffY = -R * 0.036;
      outerOffY = R * 0.018;
      innerThick = R * 0.072;
      midThick = R * 0.064;
      innerSpan = 0.96;
      outerSpan = 1.30;
    } else if (browSt === 'arqueada') {
      browBaseY = eyeY - R * 0.180;
      innerOffY = R * 0.014;
      midOffY = -R * 0.056;
      outerOffY = R * 0.020;
      innerThick = R * 0.056;
      midThick = R * 0.048;
      innerSpan = 0.92;
      midSpan = 0.44;
      outerSpan = 1.32;
    } else if (browSt === 'fina') {
      browBaseY = eyeY - R * 0.184;
      innerOffY = R * 0.006;
      midOffY = -R * 0.026;
      outerOffY = R * 0.012;
      innerThick = R * 0.042;
      midThick = R * 0.036;
      innerSpan = 0.94;
      outerSpan = 1.28;
    }

    const iT = innerThick * heavyFactor;
    const mT = midThick * heavyFactor;
    const bY = browBaseY + moodLift;
    const bInnerX = ex - s * eyeW * innerSpan;
    const bMidX = ex + s * eyeW * midSpan;
    const bOuterX = ex + s * eyeW * outerSpan;
    const bInnerY = bY + innerOffY + moodAngry;
    const bMidY = bY + midOffY + moodAngry * 0.18;
    const bOuterY = bY + outerOffY;

    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.moveTo(bInnerX, bInnerY - iT * 0.50);
    ctx.quadraticCurveTo(bMidX, bMidY - mT * 0.54, bOuterX, bOuterY);
    ctx.quadraticCurveTo(bMidX, bMidY + mT * 0.46, bInnerX, bInnerY + iT * 0.48);
    ctx.quadraticCurveTo(bInnerX - s * R * 0.014, bInnerY, bInnerX, bInnerY - iT * 0.50);
    ctx.closePath();
    ctx.fill();

    // Sombra/densidade sutil na base da sobrancelha (extra volume em 'grossa' / 'reta' / 'franzida')
    if (browSt === 'grossa' || browSt === 'reta' || browSt === 'franzida') {
      ctx.strokeStyle = shade(hairHex, -0.35);
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = Math.max(0.9, R * 0.022);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bInnerX + s * R * 0.01, bInnerY + iT * 0.24);
      ctx.quadraticCurveTo(bMidX, bMidY + mT * 0.24, bOuterX - s * R * 0.03, bOuterY + R * 0.006);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // NARIZ SUAVE E NATURAL
  const noseW = R * (0.125 + dna.faceMorphs.noseWidth * 0.04);
  ctx.fillStyle = skinDark;
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.moveTo(cx + R * 0.02, eyeY);
  ctx.quadraticCurveTo(cx + noseW * 0.62, (eyeY + noseBotY) * 0.56, cx + noseW * 1.02, noseBotY - R * 0.01);
  ctx.quadraticCurveTo(cx, noseBotY + R * 0.085, cx - noseW * 0.90, noseBotY);
  ctx.quadraticCurveTo(cx + R * 0.01, noseBotY - R * 0.04, cx + R * 0.02, eyeY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skinLight;
  ctx.globalAlpha = 0.50;
  ctx.lineWidth = Math.max(1.1, R * 0.038);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.015, eyeY + R * 0.02);
  ctx.lineTo(cx - R * 0.015, noseBotY - R * 0.05);
  ctx.stroke();

  ctx.strokeStyle = skinDeep;
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = Math.max(1.0, R * 0.03);
  ctx.beginPath();
  ctx.moveTo(cx - noseW, noseBotY - R * 0.01);
  ctx.quadraticCurveTo(cx - noseW * 0.40, noseBotY + R * 0.045, cx, noseBotY + R * 0.028);
  ctx.quadraticCurveTo(cx + noseW * 0.40, noseBotY + R * 0.045, cx + noseW, noseBotY - R * 0.01);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // BOCA E LÁBIOS ESCULPIDOS
  const mouthW = R * (isFemale ? 0.255 : 0.275);
  const lipH = R * ((isFemale ? 0.082 : 0.064) + dna.faceMorphs.lipFullness * 0.028);
  const lipColor = isFemale ? blendHexColors(skin, '#B9485D', 0.48) : blendHexColors(skin, '#9E4C43', 0.34);

  if (motion?.mouthOpen) {
    const height = R * (motion.mouthOpen === 2 ? 0.105 : 0.055);
    ctx.fillStyle = '#4d2226';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + height * .38, mouthW * .86, height, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e4d6';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY - height * .05, mouthW * .7, height * .28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'feliz') {
    // Lábio superior natural acompanhando o sorriso
    ctx.fillStyle = shade(lipColor, -0.08);
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.98, mouthY - R * 0.025);
    ctx.quadraticCurveTo(cx - mouthW * 0.34, mouthY - lipH * 0.58, cx, mouthY - lipH * 0.18);
    ctx.quadraticCurveTo(cx + mouthW * 0.34, mouthY - lipH * 0.58, cx + mouthW * 0.98, mouthY - R * 0.025);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.04, cx - mouthW * 0.98, mouthY - R * 0.025);
    ctx.closePath();
    ctx.fill();

    // Sorriso suave com dentes discretos
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.90, mouthY - R * 0.015);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.135, cx + mouthW * 0.90, mouthY - R * 0.015);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.025, cx - mouthW * 0.90, mouthY - R * 0.015);
    ctx.closePath();
    ctx.fill();

    // Lábio inferior esculpido
    ctx.fillStyle = lipColor;
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.78, mouthY + R * 0.03);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.13, cx + mouthW * 0.78, mouthY + R * 0.03);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.13 + lipH * 0.90, cx - mouthW * 0.78, mouthY + R * 0.03);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = shade(lipColor, -0.35);
    ctx.lineWidth = Math.max(1.2, R * 0.034);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.98, mouthY - R * 0.025);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.13, cx + mouthW * 0.98, mouthY - R * 0.025);
    ctx.stroke();
  } else {
    const curve = mood === 'tenso' ? -R * 0.07 : mood === 'serio' ? -R * 0.018 : R * 0.022;
    ctx.fillStyle = shade(lipColor, -0.1);
    ctx.beginPath();
    ctx.moveTo(cx - mouthW, mouthY);
    ctx.quadraticCurveTo(cx - mouthW * 0.35, mouthY - lipH * 0.85, cx, mouthY - lipH * 0.34);
    ctx.quadraticCurveTo(cx + mouthW * 0.35, mouthY - lipH * 0.85, cx + mouthW, mouthY);
    ctx.quadraticCurveTo(cx, mouthY + curve, cx - mouthW, mouthY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = lipColor;
    ctx.beginPath();
    ctx.moveTo(cx - mouthW * 0.86, mouthY + R * 0.01);
    ctx.quadraticCurveTo(cx, mouthY + curve + lipH * 1.2, cx + mouthW * 0.86, mouthY + R * 0.01);
    ctx.quadraticCurveTo(cx, mouthY + curve, cx - mouthW * 0.86, mouthY + R * 0.01);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = shade(lipColor, -0.45);
    ctx.lineWidth = Math.max(1.1, R * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - mouthW, mouthY);
    ctx.quadraticCurveTo(cx, mouthY + curve, cx + mouthW, mouthY);
    ctx.stroke();
  }

  ctx.fillStyle = skinDeep;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.ellipse(cx, mouthY + R * 0.18, R * 0.12, R * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();
}

/**
 * 5. TODOS OS 10 ESTILOS DE BARBA & BIGODE (clipados e curvados organicamente ao maxilar!)
 */
function drawBeard(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA,
  hairBase: string,
  hairDark: string
) {
  if (dna.gender !== 'male' || dna.beardStyle3D === 'sem') return;

  const { cx, headY, R, cheekW, cheekY, jawW, jawY, chinW, chinY, noseBotY, mouthY } = m;
  const st = dna.beardStyle3D;
  const isGreyBeard = st === 'grisalha_cheia';
  const col = isGreyBeard ? blendHexColors(hairBase, '#CBD5E1', 0.44) : hairBase;
  const colDark = isGreyBeard ? shade(col, -0.34) : hairDark;
  const colLight = isGreyBeard ? blendHexColors(hairBase, '#F1F5F9', 0.78) : shade(hairBase, 0.25);

  const drawMustacheShape = (thickness: number, widthFactor: number, droop: number, fillCol: string) => {
    const mTopY = noseBotY + R * 0.065;
    const mMidY = mouthY - R * 0.075;
    const hw = R * 0.30 * widthFactor;
    const traceMustache = () => {
      ctx.beginPath();
      ctx.moveTo(cx, mTopY + R * 0.015);
      ctx.bezierCurveTo(cx + hw * 0.42, mTopY - R * 0.02, cx + hw * 0.82, mTopY + R * 0.06, cx + hw * 1.12, mMidY + droop);
      ctx.quadraticCurveTo(cx + hw * 0.70, mMidY + thickness + droop * 0.45, cx + hw * 0.15, mMidY + thickness * 0.35);
      ctx.quadraticCurveTo(cx, mMidY + thickness * 0.1, cx - hw * 0.15, mMidY + thickness * 0.35);
      ctx.quadraticCurveTo(cx - hw * 0.70, mMidY + thickness + droop * 0.45, cx - hw * 1.12, mMidY + droop);
      ctx.bezierCurveTo(cx - hw * 0.82, mTopY + R * 0.06, cx - hw * 0.42, mTopY - R * 0.02, cx, mTopY + R * 0.015);
      ctx.closePath();
    };

    traceMustache();
    ctx.fillStyle = fillCol;
    ctx.fill();

    // Fios de textura ESTRITAMENTE clipados dentro do bigode (zero riscos na pele acima do bigode!)
    ctx.save();
    traceMustache();
    ctx.clip();
    ctx.strokeStyle = colDark;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = Math.max(0.8, R * 0.022);
    for (const s of [-1, 1]) {
      for (let i = 1; i <= 4; i++) {
        const px = cx + s * hw * (i * 0.21);
        ctx.beginPath();
        ctx.moveTo(px, mTopY + R * 0.02);
        ctx.lineTo(px + s * R * 0.035, mMidY + thickness * 0.75);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  ctx.save();

  if (st === 'por_fazer') {
    ctx.save();
    traceHeadPath(ctx, m);
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.04, cheekY + R * 0.08);
    ctx.quadraticCurveTo(cx - R * 0.46, mouthY - R * 0.14, cx - R * 0.24, mouthY - R * 0.18);
    ctx.lineTo(cx + R * 0.24, mouthY - R * 0.18);
    ctx.quadraticCurveTo(cx + R * 0.46, mouthY - R * 0.14, cx + cheekW * 1.04, cheekY + R * 0.08);
    ctx.lineTo(cx + jawW * 1.08, jawY + R * 0.10);
    ctx.lineTo(cx, chinY + R * 0.10);
    ctx.lineTo(cx - jawW * 1.08, jawY + R * 0.10);
    ctx.closePath();
    // Degradê suave de entrada na bochecha (sem linha reta dura!)
    const stubGrad = ctx.createLinearGradient(cx, cheekY + R * 0.04, cx, chinY);
    stubGrad.addColorStop(0, `${colDark}00`);
    stubGrad.addColorStop(0.28, `${colDark}24`);
    stubGrad.addColorStop(1, `${colDark}30`);
    ctx.fillStyle = stubGrad;
    ctx.fill();
    ctx.clip();

    const rng = makeRng(dna.dnaSeed + 505);
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.26;
    for (let i = 0; i < 190; i++) {
      const px = cx + (rng() - 0.5) * cheekW * 2.0;
      const py = cheekY + R * 0.10 + rng() * (chinY - cheekY);
      if (Math.abs(px - cx) < R * 0.27 && Math.abs(py - mouthY) < R * 0.11) continue;
      ctx.fillRect(px, py, Math.max(0.9, R * 0.020), Math.max(1.1, R * 0.023));
    }
    ctx.restore();
  } else if (st === 'bigode') {
    drawMustacheShape(R * 0.115, 1.18, R * 0.055, col);
  } else if (st === 'costeleta') {
    // Costeletas estilizadas e naturais acompanhando a maçã do rosto até o meio da mandíbula
    ctx.save();
    traceHeadPath(ctx, m);
    ctx.clip();
    for (const s of [-1, 1]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx + s * cheekW * 1.06, headY - R * 0.26);
      ctx.lineTo(cx + s * cheekW * 0.87, headY - R * 0.22);
      ctx.quadraticCurveTo(cx + s * cheekW * 0.85, cheekY + R * 0.14, cx + s * jawW * 0.84, jawY - R * 0.12);
      ctx.quadraticCurveTo(cx + s * jawW * 0.94, jawY - R * 0.04, cx + s * cheekW * 1.06, jawY - R * 0.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (st === 'cavanhaque') {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.30, mouthY - R * 0.10);
    ctx.quadraticCurveTo(cx - R * 0.38, mouthY + R * 0.22, cx - chinW * 1.10, chinY - R * 0.04);
    ctx.quadraticCurveTo(cx, chinY + R * 0.12, cx + chinW * 1.10, chinY - R * 0.04);
    ctx.quadraticCurveTo(cx + R * 0.38, mouthY + R * 0.22, cx + R * 0.30, mouthY - R * 0.10);
    ctx.lineTo(cx + R * 0.23, mouthY - R * 0.01);
    ctx.quadraticCurveTo(cx + R * 0.26, mouthY + R * 0.16, cx + R * 0.18, mouthY + R * 0.19);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.15, cx - R * 0.18, mouthY + R * 0.19);
    ctx.quadraticCurveTo(cx - R * 0.26, mouthY + R * 0.16, cx - R * 0.23, mouthY - R * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + R * 0.17, R * 0.07, R * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMustacheShape(R * 0.10, 1.04, R * 0.065, col);
  } else if (st === 'cavanhaque_aberto') {
    drawMustacheShape(R * 0.09, 0.98, R * 0.025, col);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.24, mouthY + R * 0.26);
    ctx.quadraticCurveTo(cx, mouthY + R * 0.30, cx + R * 0.24, mouthY + R * 0.26);
    ctx.quadraticCurveTo(cx + chinW * 1.12, chinY - R * 0.02, cx + chinW * 0.72, chinY + R * 0.04);
    ctx.quadraticCurveTo(cx, chinY + R * 0.12, cx - chinW * 0.72, chinY + R * 0.04);
    ctx.quadraticCurveTo(cx - chinW * 1.12, chinY - R * 0.02, cx - R * 0.24, mouthY + R * 0.26);
    ctx.closePath();
    ctx.fill();
    // Mosquinha discreta encaixada sob o lábio inferior
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + R * 0.145, R * 0.072, R * 0.036, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const isShort = st === 'curta';
    const isLong = st === 'lenhador';
    const drop = isShort ? R * 0.055 : isLong ? R * 0.52 : R * 0.21;
    const widen = isShort ? 1.028 : isLong ? 1.10 : 1.06;

    const beardGrad = ctx.createLinearGradient(cx, mouthY - R * 0.2, cx, chinY + drop);
    beardGrad.addColorStop(0, col);
    beardGrad.addColorStop(0.65, colDark);
    beardGrad.addColorStop(1, shade(colDark, -0.18));

    // Silhueta externa acompanha 100% o contorno anatômico do maxilar + queixo arredondado (ZERO pele do maxilar vazando e ZERO base reta quadrada!)
    const traceFullBeard = () => {
      ctx.beginPath();
      // Raiz da costeleta rente à frente da orelha (sem pontinha saltando por cima da orelha!)
      ctx.moveTo(cx - cheekW * 1.005, headY - R * 0.14);
      // Linha interna superior das bochechas até a boca
      ctx.quadraticCurveTo(cx - cheekW * 0.84, cheekY + R * 0.16, cx - R * 0.36, mouthY - R * 0.06);
      ctx.lineTo(cx - R * 0.25, mouthY - R * 0.06);
      ctx.quadraticCurveTo(cx - R * 0.30, mouthY + R * 0.14, cx - R * 0.16, mouthY + R * 0.17);
      ctx.quadraticCurveTo(cx, mouthY + R * 0.14, cx + R * 0.16, mouthY + R * 0.17);
      ctx.quadraticCurveTo(cx + R * 0.30, mouthY + R * 0.14, cx + R * 0.25, mouthY - R * 0.06);
      ctx.lineTo(cx + R * 0.36, mouthY - R * 0.06);
      ctx.quadraticCurveTo(cx + cheekW * 0.84, cheekY + R * 0.16, cx + cheekW * 1.005, headY - R * 0.14);
      // Segmento 1 (Lado direito): desce rente à bochecha e expande suavemente no maxilar (jawY)
      ctx.bezierCurveTo(
        cx + cheekW * (1.015 + (widen - 1) * 0.55),
        cheekY + R * 0.22,
        cx + jawW * (1.045 * widen),
        jawY - R * 0.04,
        cx + jawW * (1.03 * widen),
        jawY + drop * 0.20
      );
      // Segmento 2 (Lado direito): Ângulo do maxilar -> Queixo arredondado contínuo (espelha traceHeadPath!)
      ctx.bezierCurveTo(
        cx + jawW * (0.95 * widen),
        jawY + R * 0.24 + drop * 0.50,
        cx + chinW * (isLong ? 1.72 : 1.54) * widen,
        chinY + drop * 0.90,
        cx,
        chinY + drop
      );
      // Segmento 3 (Lado esquerdo): Queixo arredondado contínuo -> Ângulo do maxilar
      ctx.bezierCurveTo(
        cx - chinW * (isLong ? 1.72 : 1.54) * widen,
        chinY + drop * 0.90,
        cx - jawW * (0.95 * widen),
        jawY + R * 0.24 + drop * 0.50,
        cx - jawW * (1.03 * widen),
        jawY + drop * 0.20
      );
      // Segmento 4 (Lado esquerdo): Ângulo do maxilar -> Maçã rente à orelha
      ctx.bezierCurveTo(
        cx - jawW * (1.045 * widen),
        jawY - R * 0.04,
        cx - cheekW * (1.015 + (widen - 1) * 0.55),
        cheekY + R * 0.22,
        cx - cheekW * 1.005,
        headY - R * 0.14
      );
      ctx.closePath();
    };

    traceFullBeard();
    ctx.fillStyle = beardGrad;
    ctx.fill();

    // Pequena ponte sob o lábio inferior para unir bigode e queixo naturalmente
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, mouthY + R * 0.165, R * 0.072, R * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    // Textura orgânica de fios ESTRITAMENTE clipada dentro da barba
    ctx.save();
    traceFullBeard();
    ctx.clip();
    const bRng = makeRng(dna.dnaSeed + 888);
    ctx.lineCap = 'round';
    if (isGreyBeard) {
      for (let i = 0; i < 36; i++) {
        const frac = (bRng() - 0.5) * 1.65;
        const sx = cx + frac * jawW * 0.82;
        const sy = mouthY + R * 0.18 + Math.abs(frac) * R * 0.08 + bRng() * R * 0.16;
        const len = R * (0.12 + bRng() * 0.18);
        const maxEy = chinY + drop * (1 - Math.abs(frac) * 0.35) - R * 0.04;
        const ey = Math.min(maxEy, sy + len);
        if (ey > sy + 2) {
          ctx.strokeStyle = i % 3 === 0 ? colLight : colDark;
          ctx.globalAlpha = i % 3 === 0 ? 0.42 : 0.24;
          ctx.lineWidth = Math.max(0.8, R * 0.022);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx - frac * R * 0.04, (sy + ey) * 0.5, sx - frac * R * 0.07, ey);
          ctx.stroke();
        }
      }
    } else {
      ctx.strokeStyle = colLight;
      ctx.globalAlpha = 0.15;
      ctx.lineWidth = Math.max(0.9, R * 0.024);
      const strokes = isLong ? 11 : 7;
      for (let i = 0; i < strokes; i++) {
        const frac = -0.60 + (i / (strokes - 1)) * 1.20;
        const sx = cx + frac * jawW * 0.88;
        const sy = mouthY + R * 0.22 + Math.abs(frac) * R * 0.06;
        const ey = chinY + drop * (1 - Math.abs(frac) * 0.45) - R * 0.04;
        if (ey > sy + 3) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx - frac * R * 0.05, (sy + ey) * 0.5, sx - frac * R * 0.09, ey);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Bigode conectado suavemente às laterais da barba (zero vão nas pontas!)
    drawMustacheShape(isShort ? R * 0.095 : R * 0.115, isLong ? 1.18 : 1.14, R * 0.085, col);
  }

  ctx.restore();
}

/**
 * Helper: Degradê lateral (skin-fade) ESTRITAMENTE clipado dentro da cabeça (ZERO retângulos soltos na testa!)
 */
function drawClippedTempleFade(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  hairBase: string,
  fadeTopY: number,
  fadeBottomY: number,
  inwardFrac = 0.83
) {
  const { cx, templeW, cheekW } = m;
  ctx.save();
  traceHeadPath(ctx, m);
  ctx.clip();

  const fGrad = ctx.createLinearGradient(0, fadeTopY, 0, fadeBottomY);
  fGrad.addColorStop(0, hairBase);
  fGrad.addColorStop(0.55, `${hairBase}AA`);
  fGrad.addColorStop(1, `${hairBase}00`);
  ctx.fillStyle = fGrad;

  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * templeW * 1.12, fadeTopY);
    ctx.lineTo(cx + s * templeW * inwardFrac, fadeTopY);
    ctx.quadraticCurveTo(
      cx + s * cheekW * (inwardFrac + 0.04),
      (fadeTopY + fadeBottomY) * 0.5,
      cx + s * cheekW * (inwardFrac + 0.09),
      fadeBottomY
    );
    ctx.lineTo(cx + s * cheekW * 1.15, fadeBottomY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 6. TODOS OS 20 CORTES DE CABELO — 100% ORGÂNICOS, ZERO VÃOS CARECAS, ZERO RETÂNGULOS SOLTOS, ZERO CANTOS CAIXOTE!
 */
function drawFrontHair(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA,
  hairBase: string,
  hairDark: string,
  hairLight: string
) {
  const { cx, headY, R, topY, templeW, cheekW, jawY, chinY } = m;
  const st = dna.hairStyle3D;
  if (st === 'careca') return;

  ctx.save();

  const crownGrad = ctx.createLinearGradient(cx - R, topY - R * 0.35, cx + R, headY - R * 0.18);
  crownGrad.addColorStop(0, hairLight);
  crownGrad.addColorStop(0.45, hairBase);
  crownGrad.addColorStop(1, hairDark);

  const drawSoftShine = (yPos: number, spanFrac: number) => {
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = Math.max(1.8, R * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - templeW * spanFrac, yPos);
    ctx.quadraticCurveTo(cx - templeW * 0.08, yPos - R * 0.10, cx + templeW * (spanFrac * 0.65), yPos - R * 0.02);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  if (st === 'raspado') {
    // Raspado militar: clipado exatamente ao crânio com linha frontal suave!
    ctx.save();
    traceHeadPath(ctx, m);
    ctx.clip();
    ctx.fillStyle = hairBase;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 1.15, headY - R * 0.14);
    ctx.lineTo(cx - templeW * 1.15, topY - R * 0.10);
    ctx.lineTo(cx + templeW * 1.15, topY - R * 0.10);
    ctx.lineTo(cx + templeW * 1.15, headY - R * 0.14);
    ctx.quadraticCurveTo(cx + templeW * 0.92, headY - R * 0.48, cx + templeW * 0.74, headY - R * 0.52);
    ctx.quadraticCurveTo(cx, headY - R * 0.58, cx - templeW * 0.74, headY - R * 0.52);
    ctx.quadraticCurveTo(cx - templeW * 0.92, headY - R * 0.48, cx - templeW * 1.15, headY - R * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (st === 'calvo_laterais') {
    // Calvo clássico com laterais orgânicas e ponta superior arredondada suave
    for (const s of [-1, 1]) {
      ctx.fillStyle = hairBase;
      ctx.beginPath();
      ctx.moveTo(cx + s * cheekW * 0.99, headY - R * 0.14);
      ctx.bezierCurveTo(cx + s * cheekW * 1.12, headY - R * 0.32, cx + s * templeW * 1.10, headY - R * 0.58, cx + s * templeW * 0.94, headY - R * 0.68);
      ctx.quadraticCurveTo(cx + s * templeW * 0.86, headY - R * 0.66, cx + s * templeW * 0.88, headY - R * 0.44);
      ctx.quadraticCurveTo(cx + s * cheekW * 0.92, headY - R * 0.24, cx + s * cheekW * 0.95, headY - R * 0.15);
      ctx.closePath();
      ctx.fill();
    }
  } else if (st === 'calvo_entradas') {
    // Entradas discretas em M suaves (curvas naturais, zero quinas!)
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.01, headY - R * 0.16);
    traceSmoothCrownTop(ctx, cx, cx - cheekW * 1.01, headY - R * 0.16, cx + cheekW * 1.01, headY - R * 0.16, topY - R * 0.12, 0.78);
    ctx.quadraticCurveTo(cx + templeW * 0.92, headY - R * 0.44, cx + templeW * 0.76, headY - R * 0.66);
    ctx.quadraticCurveTo(cx + templeW * 0.56, headY - R * 0.84, cx + templeW * 0.32, headY - R * 0.70);
    ctx.quadraticCurveTo(cx, headY - R * 0.56, cx - templeW * 0.32, headY - R * 0.70);
    ctx.quadraticCurveTo(cx - templeW * 0.56, headY - R * 0.84, cx - templeW * 0.76, headY - R * 0.66);
    ctx.quadraticCurveTo(cx - templeW * 0.92, headY - R * 0.44, cx - cheekW * 1.01, headY - R * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (st === 'degrade_baixo') {
    // Degradê baixo: fade perfeitamente clipado ao contorno da cabeça + topo natural curvado!
    drawClippedTempleFade(ctx, m, hairBase, headY - R * 0.56, headY - R * 0.14, 0.86);
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 1.03, headY - R * 0.48);
    traceSmoothCrownTop(ctx, cx, cx - templeW * 1.03, headY - R * 0.48, cx + templeW * 1.03, headY - R * 0.48, topY - R * 0.18, 0.80);
    ctx.quadraticCurveTo(cx + templeW * 0.78, headY - R * 0.65, cx, headY - R * 0.63);
    ctx.quadraticCurveTo(cx - templeW * 0.78, headY - R * 0.65, cx - templeW * 1.03, headY - R * 0.48);
    ctx.closePath();
    ctx.fill();
    drawSoftShine(topY + R * 0.04, 0.62);
  } else if (st === 'degrade_alto') {
    // Degradê alto: fade alto suave nas têmporas + topo mais cheio e estilizado (sem quinas de tijolo!)
    drawClippedTempleFade(ctx, m, hairBase, headY - R * 0.68, headY - R * 0.38, 0.88);
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 0.94, headY - R * 0.64);
    traceSmoothCrownTop(ctx, cx, cx - templeW * 0.94, headY - R * 0.64, cx + templeW * 0.94, headY - R * 0.64, topY - R * 0.30, 0.84);
    ctx.quadraticCurveTo(cx + templeW * 0.66, headY - R * 0.64, cx, headY - R * 0.60);
    ctx.quadraticCurveTo(cx - templeW * 0.66, headY - R * 0.64, cx - templeW * 0.94, headY - R * 0.64);
    ctx.closePath();
    ctx.fill();
    drawSoftShine(topY - R * 0.08, 0.56);
  } else if (st === 'topete') {
    // Topete clássico fluido: fade suave lateral + onda pompadour orgânica varrida para a direita!
    drawClippedTempleFade(ctx, m, hairDark, headY - R * 0.58, headY - R * 0.14, 0.86);
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 1.02, headY - R * 0.48);
    ctx.bezierCurveTo(
      cx - templeW * 1.08,
      headY - R * 1.02,
      cx - templeW * 0.46,
      topY - R * 0.44,
      cx + templeW * 0.22,
      topY - R * 0.38
    );
    ctx.bezierCurveTo(
      cx + templeW * 0.86,
      topY - R * 0.30,
      cx + templeW * 1.12,
      headY - R * 0.86,
      cx + templeW * 1.02,
      headY - R * 0.46
    );
    ctx.quadraticCurveTo(cx + templeW * 0.52, headY - R * 0.76, cx - templeW * 0.18, headY - R * 0.62);
    ctx.quadraticCurveTo(cx - templeW * 0.74, headY - R * 0.52, cx - templeW * 1.02, headY - R * 0.48);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.32;
    ctx.lineWidth = Math.max(1.5, R * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 0.66, headY - R * 0.82);
    ctx.quadraticCurveTo(cx - templeW * 0.04, topY - R * 0.22, cx + templeW * 0.72, headY - R * 0.96);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (st === 'social_lateral') {
    // Social lateral: coroa natural curva + risca fina e discreta à esquerda + franja executiva macia!
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.01, headY - R * 0.16);
    traceSmoothCrownTop(ctx, cx, cx - cheekW * 1.01, headY - R * 0.16, cx + cheekW * 1.01, headY - R * 0.16, topY - R * 0.20, 0.80);
    ctx.quadraticCurveTo(cx + templeW * 0.90, headY - R * 0.52, cx + templeW * 0.26, headY - R * 0.48);
    ctx.quadraticCurveTo(cx - templeW * 0.22, headY - R * 0.52, cx - templeW * 0.54, headY - R * 0.72);
    ctx.quadraticCurveTo(cx - templeW * 0.86, headY - R * 0.54, cx - cheekW * 1.01, headY - R * 0.16);
    ctx.closePath();
    ctx.fill();
    // Risca fina e natural (nunca faixa grossa tipo giz!)
    ctx.strokeStyle = blendHexColors(dna.skinColor, hairDark, 0.25);
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = Math.max(0.9, R * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 0.54, headY - R * 0.72);
    ctx.quadraticCurveTo(cx - templeW * 0.48, headY - R * 0.88, cx - templeW * 0.39, topY + R * 0.05);
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawSoftShine(topY + R * 0.04, 0.64);
  } else if (st === 'slickback') {
    // Penteado para trás: volume elegante polido para trás cobrindo 100% do topo!
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.01, headY - R * 0.16);
    traceSmoothCrownTop(ctx, cx, cx - cheekW * 1.01, headY - R * 0.16, cx + cheekW * 1.01, headY - R * 0.16, topY - R * 0.27, 0.84);
    ctx.quadraticCurveTo(cx + templeW * 0.88, headY - R * 0.54, cx + templeW * 0.54, headY - R * 0.68);
    ctx.quadraticCurveTo(cx, headY - R * 0.78, cx - templeW * 0.54, headY - R * 0.68);
    ctx.quadraticCurveTo(cx - templeW * 0.88, headY - R * 0.54, cx - cheekW * 1.01, headY - R * 0.16);
    ctx.closePath();
    ctx.fill();

    // Brilho sutil penteado para trás (sem listras marcadas no cabelo loiro!)
    ctx.strokeStyle = hairDark;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = Math.max(1.0, R * 0.028);
    ctx.lineCap = 'round';
    for (const dx of [-0.46, -0.16, 0.16, 0.46]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * templeW, headY - R * 0.70);
      ctx.quadraticCurveTo(cx + dx * templeW * 1.06, headY - R * 0.96, cx + dx * templeW * 0.80, topY - R * 0.08);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawSoftShine(topY - R * 0.04, 0.68);
  } else if (st === 'curto_moderno') {
    // Curto texturizado: mechas assimétricas suaves estilo crop moderno (sem zigue-zague simétrico!)
    drawClippedTempleFade(ctx, m, hairDark, headY - R * 0.54, headY - R * 0.14, 0.86);
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 1.04, headY - R * 0.44);
    traceSmoothCrownTop(ctx, cx, cx - templeW * 1.04, headY - R * 0.44, cx + templeW * 1.04, headY - R * 0.44, topY - R * 0.25, 0.82);
    ctx.quadraticCurveTo(cx + templeW * 0.84, headY - R * 0.46, cx + templeW * 0.64, headY - R * 0.47);
    ctx.quadraticCurveTo(cx + templeW * 0.44, headY - R * 0.56, cx + templeW * 0.22, headY - R * 0.45);
    ctx.quadraticCurveTo(cx + templeW * 0.04, headY - R * 0.54, cx - templeW * 0.16, headY - R * 0.43);
    ctx.quadraticCurveTo(cx - templeW * 0.42, headY - R * 0.55, cx - templeW * 0.66, headY - R * 0.46);
    ctx.quadraticCurveTo(cx - templeW * 0.88, headY - R * 0.52, cx - templeW * 1.04, headY - R * 0.44);
    ctx.closePath();
    ctx.fill();
    drawSoftShine(topY - R * 0.02, 0.60);
  } else if (st === 'cacheado') {
    // Cacheado curto: fade clipado suave + volume 100% construído em tufos/cachos preenchidos orgânicos (sem bloco reto e sem rabiscos!)
    drawClippedTempleFade(ctx, m, hairDark, headY - R * 0.56, headY - R * 0.15, 0.86);

    // 1. Camada de profundidade (sombra dos cachos cobrindo toda a coroa)
    const puffSpecs: Array<[number, number, number, number]> = [
      // [xFrac, yOffR, rxR, ryR]
      [-0.86, -0.62, 0.22, 0.20],
      [-0.64, -0.78, 0.25, 0.23],
      [-0.36, -0.92, 0.28, 0.25],
      [0.0, -0.98, 0.30, 0.26],
      [0.36, -0.92, 0.28, 0.25],
      [0.64, -0.78, 0.25, 0.23],
      [0.86, -0.62, 0.22, 0.20],
      // Fileira frontal de cachos macios caindo na testa
      [-0.74, -0.54, 0.20, 0.17],
      [-0.46, -0.58, 0.22, 0.19],
      [-0.16, -0.61, 0.23, 0.19],
      [0.16, -0.60, 0.23, 0.19],
      [0.48, -0.57, 0.21, 0.18],
      [0.74, -0.54, 0.19, 0.17],
      // Coroa central cheia
      [-0.50, -0.76, 0.24, 0.22],
      [-0.20, -0.82, 0.26, 0.23],
      [0.20, -0.82, 0.26, 0.23],
      [0.50, -0.76, 0.24, 0.22],
    ];

    ctx.fillStyle = hairDark;
    for (const [xf, yf, rx, ry] of puffSpecs) {
      ctx.beginPath();
      ctx.ellipse(cx + xf * templeW, headY + yf * R, rx * R * 1.08, ry * R * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Camada principal de cachos macios com leve deslocamento de luz
    ctx.fillStyle = hairBase;
    for (const [xf, yf, rx, ry] of puffSpecs) {
      ctx.beginPath();
      ctx.ellipse(cx + xf * templeW - R * 0.015, headY + yf * R - R * 0.025, rx * R * 0.90, ry * R * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Brilho suave de cacho definido em alguns tufos superiores
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.30;
    ctx.lineWidth = Math.max(1.3, R * 0.044);
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const [xf, yf, rx] = puffSpecs[i];
      ctx.beginPath();
      ctx.arc(cx + xf * templeW - R * 0.02, headY + yf * R - R * 0.02, rx * R * 0.56, Math.PI * 1.1, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (st === 'afro') {
    // Recorte frontal do afro cobrindo 100% da coroa superior (zero vão!)
    ctx.fillStyle = hairBase;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 1.10, headY - R * 0.48);
    traceSmoothCrownTop(ctx, cx, cx - templeW * 1.10, headY - R * 0.48, cx + templeW * 1.10, headY - R * 0.48, topY - R * 0.32, 0.85);
    ctx.quadraticCurveTo(cx + templeW * 0.55, headY - R * 0.72, cx, headY - R * 0.74);
    ctx.quadraticCurveTo(cx - templeW * 0.55, headY - R * 0.72, cx - templeW * 1.10, headY - R * 0.48);
    ctx.closePath();
    ctx.fill();
    drawSoftShine(topY - R * 0.08, 0.78);
  } else if (st === 'trancas') {
    // Coroa natural de raízes de tranças/dreads (sem barra horizontal dura na testa!)
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(cx - templeW * 0.98, headY - R * 0.42);
    traceSmoothCrownTop(ctx, cx, cx - templeW * 0.98, headY - R * 0.42, cx + templeW * 0.98, headY - R * 0.42, topY - R * 0.14, 0.80);
    ctx.quadraticCurveTo(cx + templeW * 0.50, headY - R * 0.74, cx, headY - R * 0.78);
    ctx.quadraticCurveTo(cx - templeW * 0.50, headY - R * 0.74, cx - templeW * 0.98, headY - R * 0.42);
    ctx.closePath();
    ctx.fill();

    const frontLocs: Array<[number, number, number, number, number, number, boolean]> = [
      [-0.56, -0.78, -0.96, -0.18, -0.88, 0.88, false],
      [-0.44, -0.92, -0.98, 0.05, -0.96, 1.18, true],
      [-0.28, -1.00, -0.86, -0.34, -0.78, 0.46, false],
      [-0.10, -1.03, -0.66, -0.66, -0.66, -0.10, false],
      [0.10, -1.03, 0.66, -0.64, 0.66, -0.08, false],
      [0.28, -1.00, 0.86, -0.32, 0.78, 0.50, false],
      [0.44, -0.92, 0.98, 0.08, 0.96, 1.22, true],
      [0.56, -0.78, 0.96, -0.15, 0.88, 0.92, false],
    ];
    for (const [sx, sy, mx, my, ex, ey, cuff] of frontLocs) {
      drawSingleDreadLoc(
        ctx,
        cx + sx * R,
        headY + sy * R,
        cx + mx * R,
        headY + my * R,
        cx + ex * R,
        headY + ey * R,
        Math.max(4.2, R * 0.132),
        hairBase,
        hairDark,
        hairLight,
        cuff
      );
    }
  } else if (st === 'coque' || st === 'rabo_cavalo' || st === 'preso_executivo') {
    // CORRIGIDO 100%: coroa cúbica lisa cobrindo TODO o crânio até topY - 0.14*R (ZERO vão careca embaixo do coque!)
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * 1.01, headY - R * 0.14);
    traceSmoothCrownTop(ctx, cx, cx - cheekW * 1.01, headY - R * 0.14, cx + cheekW * 1.01, headY - R * 0.14, topY - R * 0.14, 0.82);
    ctx.quadraticCurveTo(cx + templeW * 0.90, headY - R * 0.48, cx + templeW * 0.56, headY - R * 0.66);
    ctx.quadraticCurveTo(cx, headY - R * 0.76, cx - templeW * 0.56, headY - R * 0.66);
    ctx.quadraticCurveTo(cx - templeW * 0.90, headY - R * 0.48, cx - cheekW * 1.01, headY - R * 0.14);
    ctx.closePath();
    ctx.fill();

    // Fios puxados suavemente em direção ao topo/coque
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = Math.max(1.1, R * 0.032);
    for (const dx of [-0.48, -0.18, 0.18, 0.48]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * templeW, headY - R * 0.66);
      ctx.quadraticCurveTo(cx + dx * templeW * 0.55, headY - R * 0.92, cx + dx * templeW * 0.22, topY - R * 0.08);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (st === 'preso_executivo') {
      for (const s of [-1, 1]) {
        ctx.strokeStyle = hairBase;
        ctx.lineWidth = Math.max(2, R * 0.08);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + s * templeW * 0.86, headY - R * 0.44);
        ctx.quadraticCurveTo(cx + s * cheekW * 1.04, headY + R * 0.04, cx + s * cheekW * 0.86, headY + R * 0.44);
        ctx.stroke();
      }
    }
    drawSoftShine(topY + R * 0.06, 0.62);
  } else {
    // MEDIO ONDULADO / CHANEL / LONGO LISO / LONGO ONDULADO — coroa cúbica macia + cortinas orgânicas sem frestas!
    const isChanel = st === 'chanel';
    const isLongWavy = st === 'longo_ondulado';
    const isMidWavy = st === 'medio_ondulado';
    const sideDrop = isMidWavy ? jawY + R * 0.10 : isChanel ? chinY + R * 0.02 : chinY + R * 0.56;
    const crownSpan = isMidWavy ? 1.06 : isChanel ? 1.16 : 1.10;
    const crownTension = isMidWavy ? 0.72 : 0.78;

    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(cx - cheekW * crownSpan, headY - R * 0.22);
    traceSmoothCrownTop(ctx, cx, cx - cheekW * crownSpan, headY - R * 0.22, cx + cheekW * crownSpan, headY - R * 0.22, topY - R * 0.20, crownTension);
    if (isLongWavy) {
      ctx.bezierCurveTo(cx + cheekW * 1.38, headY + R * 0.16, cx + cheekW * 1.02, headY + R * 0.62, cx + cheekW * 1.34, headY + R * 1.08);
      ctx.quadraticCurveTo(cx + cheekW * 1.10, headY + R * 1.42, cx + cheekW * 1.16, sideDrop);
    } else {
      ctx.bezierCurveTo(
        cx + cheekW * (isMidWavy ? 1.24 : isChanel ? 1.22 : 1.18),
        headY + (sideDrop - headY) * 0.44,
        cx + cheekW * (isChanel ? 1.14 : 1.22),
        headY + (sideDrop - headY) * 0.82,
        cx + cheekW * (isChanel ? 0.78 : 1.04),
        sideDrop
      );
    }
    ctx.quadraticCurveTo(cx + cheekW * 0.90, headY + R * 0.28, cx + templeW * 0.92, headY - R * 0.46);
    if (isChanel) {
      ctx.quadraticCurveTo(cx + templeW * 0.18, headY - R * 0.46, cx - templeW * 0.48, headY - R * 0.76);
      ctx.quadraticCurveTo(cx - templeW * 0.76, headY - R * 0.62, cx - templeW * 0.92, headY - R * 0.44);
    } else {
      ctx.quadraticCurveTo(cx + templeW * 0.34, headY - R * 0.60, cx, headY - R * 0.80);
      ctx.quadraticCurveTo(cx - templeW * 0.34, headY - R * 0.60, cx - templeW * 0.92, headY - R * 0.46);
    }
    ctx.quadraticCurveTo(cx - cheekW * 0.90, headY + R * 0.28, cx - cheekW * (isChanel ? 0.78 : isLongWavy ? 1.16 : 1.04), sideDrop);
    if (isLongWavy) {
      ctx.quadraticCurveTo(cx - cheekW * 1.10, headY + R * 1.42, cx - cheekW * 1.34, headY + R * 1.08);
      ctx.bezierCurveTo(cx - cheekW * 1.02, headY + R * 0.62, cx - cheekW * 1.38, headY + R * 0.16, cx - cheekW * crownSpan, headY - R * 0.22);
    } else {
      ctx.bezierCurveTo(
        cx - cheekW * (isChanel ? 1.14 : 1.22),
        headY + (sideDrop - headY) * 0.82,
        cx - cheekW * (isMidWavy ? 1.24 : isChanel ? 1.22 : 1.18),
        headY + (sideDrop - headY) * 0.44,
        cx - cheekW * crownSpan,
        headY - R * 0.22
      );
    }
    ctx.closePath();
    ctx.fill();

    drawSoftShine(topY + R * 0.04, 0.72);
  }

  ctx.restore();
}

/**
 * 7. TODOS OS 8 ÓCULOS DE PRECISÃO
 */
function drawGlasses(
  ctx: CanvasRenderingContext2D,
  m: FaceMetrics,
  dna: NormalizedCharacterDNA
) {
  const st = dna.glassesStyle3D;
  if (st === 'sem') return;

  const { cx, R, cheekW, eyeY, eyeSep } = m;
  ctx.save();

  const frameColor =
    st === 'metal_prata'
      ? '#CBD5E1'
      : st === 'metal_dourado' || st === 'aviador'
      ? '#C6A044'
      : st === 'tartaruga'
      ? '#5B2A10'
      : st === 'esportivo'
      ? '#0F172A'
      : st === 'redondo'
      ? '#272320'
      : '#090D16';

  const frameWidth =
    st === 'metal_prata' || st === 'metal_dourado' || st === 'aviador'
      ? Math.max(1.25, R * 0.036)
      : st === 'redondo'
      ? Math.max(1.85, R * 0.056)
      : Math.max(2.4, R * 0.074);

  const lensFill =
    st === 'esportivo'
      ? 'rgba(10, 26, 54, 0.86)'
      : st === 'aviador'
      ? 'rgba(16, 44, 34, 0.74)'
      : 'rgba(224, 242, 254, 0.14)';

  // Gradiente marmorizado realista para armação tartaruga (zero tracejado pontilhado!)
  const tortGrad = ctx.createLinearGradient(cx - R * 0.6, eyeY - R * 0.2, cx + R * 0.6, eyeY + R * 0.2);
  tortGrad.addColorStop(0, '#3D1B0B');
  tortGrad.addColorStop(0.22, '#9A4F19');
  tortGrad.addColorStop(0.42, '#4A210D');
  tortGrad.addColorStop(0.65, '#B86924');
  tortGrad.addColorStop(0.84, '#3F1C0B');
  tortGrad.addColorStop(1, '#8D4615');

  const goldGrad = ctx.createLinearGradient(cx - R * 0.55, eyeY - R * 0.22, cx + R * 0.55, eyeY + R * 0.22);
  goldGrad.addColorStop(0, '#A57E28');
  goldGrad.addColorStop(0.35, '#E7CC7B');
  goldGrad.addColorStop(0.70, '#B99234');
  goldGrad.addColorStop(1, '#8C681E');

  const strokeStyleFrame =
    st === 'tartaruga' ? tortGrad : st === 'metal_dourado' || st === 'aviador' ? goldGrad : frameColor;

  ctx.strokeStyle = strokeStyleFrame;
  ctx.lineWidth = Math.max(1.3, frameWidth * 0.85);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * (eyeSep + R * 0.21), eyeY - R * 0.03);
    ctx.lineTo(cx + s * cheekW * 1.03, eyeY - R * 0.01);
    ctx.stroke();
  }

  for (const s of [-1, 1]) {
    const gx = cx + s * eyeSep;
    const gy = eyeY;

    const traceLensPath = () => {
      ctx.beginPath();
      if (st === 'redondo') {
        ctx.arc(gx, gy + R * 0.01, R * 0.21, 0, Math.PI * 2);
      } else if (st === 'aviador') {
        const lw = R * 0.245;
        const lh = R * 0.23;
        ctx.moveTo(gx - s * lw * 0.88, gy - lh * 0.62);
        ctx.quadraticCurveTo(gx + s * lw * 0.08, gy - lh * 0.72, gx + s * lw * 0.96, gy - lh * 0.50);
        ctx.bezierCurveTo(gx + s * lw * 1.12, gy + lh * 0.42, gx + s * lw * 0.58, gy + lh * 1.18, gx + s * lw * 0.05, gy + lh * 1.06);
        ctx.bezierCurveTo(gx - s * lw * 0.70, gy + lh * 0.94, gx - s * lw * 0.98, gy + lh * 0.12, gx - s * lw * 0.88, gy - lh * 0.62);
        ctx.closePath();
      } else if (st === 'esportivo') {
        const lw = R * 0.255;
        const lh = R * 0.15;
        ctx.moveTo(gx - s * lw * 0.85, gy - lh * 0.85);
        ctx.quadraticCurveTo(gx + s * lw * 0.15, gy - lh * 1.0, gx + s * lw * 1.02, gy - lh * 0.55);
        ctx.lineTo(gx + s * lw * 0.90, gy + lh * 0.62);
        ctx.quadraticCurveTo(gx, gy + lh * 1.00, gx - s * lw * 0.82, gy + lh * 0.45);
        ctx.closePath();
      } else {
        const lw = R * 0.23;
        const lh = R * 0.158;
        ctx.roundRect(gx - lw, gy - lh, lw * 2, lh * 2, R * 0.065);
      }
    };

    traceLensPath();
    ctx.fillStyle = lensFill;
    ctx.fill();

    ctx.save();
    traceLensPath();
    ctx.clip();
    ctx.fillStyle = st === 'esportivo' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(gx - R * 0.16, gy - R * 0.24);
    ctx.lineTo(gx - R * 0.04, gy - R * 0.24);
    ctx.lineTo(gx - R * 0.20, gy + R * 0.24);
    ctx.lineTo(gx - R * 0.32, gy + R * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    traceLensPath();
    ctx.strokeStyle = strokeStyleFrame;
    ctx.lineWidth = frameWidth;
    ctx.stroke();

    if (st === 'executivo_preto') {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(gx + s * R * 0.19 - 1, gy - R * 0.10, 2.5, 2.5);
    }
  }

  ctx.strokeStyle = strokeStyleFrame;
  ctx.lineWidth = Math.max(1.3, frameWidth * 0.85);
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.10, eyeY - R * 0.04);
  ctx.quadraticCurveTo(cx, eyeY - R * 0.09, cx + R * 0.10, eyeY - R * 0.04);
  ctx.stroke();

  if (st === 'aviador') {
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = Math.max(1.15, R * 0.032);
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.38, eyeY - R * 0.155);
    ctx.lineTo(cx + R * 0.38, eyeY - R * 0.155);
    ctx.stroke();
  } else if (st === 'esportivo') {
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = Math.max(1.3, R * 0.036);
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.11, eyeY - R * 0.105);
    ctx.lineTo(cx + R * 0.11, eyeY - R * 0.105);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * 8. PROPS DE PRIMEIRO PLANO (Bancada & 3 Microfones dos Portais / Mesa Executiva)
 */
function drawForegroundProps(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  brand: ClubBrandInfo,
  scenePreset: PortraitScenePreset
) {
  if (scenePreset === 'press' && w >= 120) {
    ctx.save();
    const deskY = h * 0.885;
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(0, deskY, w, h - deskY);
    ctx.fillStyle = brand.primaryColor;
    ctx.fillRect(0, deskY, w, 3);

    // Microfones posicionados sem nunca tampar o escudo do clube no peito!
    const mics: Array<[number, string, string]> = [
      [-0.31, '#10B981', 'GB'],
      [-0.03, '#EF4444', 'LT'],
      [0.34, '#38BDF8', 'PD'],
    ];
    for (const [ox, col, lbl] of mics) {
      const mx = cx + ox * w;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(mx, deskY + 2);
      ctx.lineTo(mx, deskY - h * 0.068);
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(mx, deskY - h * 0.098, 4.8, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(mx - 8, deskY - h * 0.072, 16, 10, 2.5);
      ctx.fill();
      ctx.fillStyle = '#090D16';
      ctx.font = '900 6.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, mx, deskY - h * 0.072 + 5.2);
    }
    ctx.restore();
  } else if (scenePreset === 'boardroom' && w >= 120) {
    ctx.save();
    const deskGrad = ctx.createLinearGradient(0, h * 0.91, 0, h);
    deskGrad.addColorStop(0, '#452617');
    deskGrad.addColorStop(1, '#231109');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, h * 0.92, w, h * 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h * 0.92, w, 1.5);
    ctx.restore();
  }
}

/**
 * RENDERIZADOR EDITORIAL 2D v3 — Curvas orgânicas contínuas, 100% dos 20 cabelos sem vãos/blocos,
 * sombreamento suave de pele, degradê clipado real, 10 barbas, 8 óculos e 6 trajes!
 */
export function renderEditorialPortrait2D(opts: RenderPortraitOptions) {
  const { ctx, width: w, height: h, dna, brand, mood, cameraFocus, scenePreset } = opts;
  const m = computeFaceMetrics(w, h, dna, cameraFocus);

  const hairBase = blendHexColors(dna.hairColor, '#CBD5E1', dna.greyHairPct / 100);
  const hairDark = shade(hairBase, -0.35);
  const hairLight = shade(hairBase, 0.26);

  drawBackdrop(ctx, w, h, m.cx, brand, mood, scenePreset);
  drawBackHair(ctx, m, dna, hairBase, hairDark, hairLight);
  drawOutfit(ctx, h, m, dna, brand);
  drawHeadAndFace(ctx, m, dna, mood, hairBase);
  drawBeard(ctx, m, dna, hairBase, hairDark);
  drawFrontHair(ctx, m, dna, hairBase, hairDark, hairLight);
  drawGlasses(ctx, m, dna);
  drawForegroundProps(ctx, w, h, m.cx, brand, scenePreset);
}

/** Transparent parts of the SAME portrait used by Avatar3D. Coordinates are local
 * to the animated rig (face at y=-12, feet near y=265). No background or props. */
export function editorialActorShoulder(dna: NormalizedCharacterDNA) {
  const isFemale = dna.gender === 'female';
  const shoulderScale = (isFemale ? 0.88 : 1.04) + dna.faceMorphs.shoulderBuild * 0.12;
  const width = 62 * 1.98 * shoulderScale * 0.54;
  return { width, x: width * 0.75, y: 82 };
}
export type EditorialActorPart = 'backHair' | 'outfit' | 'face';
export interface EditorialActorPartOptions {
  ctx: CanvasRenderingContext2D;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  part: EditorialActorPart;
  mood: PortraitMood;
  hem: number;
  blink?: boolean;
  gaze?: number;
  mouthOpen?: 0 | 1 | 2;
}
export function renderEditorialActorPart({ ctx, dna, brand, part, mood, hem, blink, gaze, mouthOpen }: EditorialActorPartOptions) {
  const diameter = 62 / 0.218;
  const m = computeFaceMetrics(diameter, diameter, dna, 'bust');
  // Cutscene actor proportions: shorter & slimmer neck integrated tightly into a tailored collar.
  const actorM: FaceMetrics = {
    ...m,
    neckW: m.neckW * 0.72,
    collarY: m.headY + m.R * 1.19,
  };
  const hairBase = blendHexColors(dna.hairColor, '#CBD5E1', dna.greyHairPct / 100);
  const hairDark = shade(hairBase, -0.35), hairLight = shade(hairBase, 0.26);
  ctx.save();
  ctx.translate(-m.cx, -m.headY - 12);
  if (part === 'backHair') {
    drawBackHair(ctx, actorM, dna, hairBase, hairDark, hairLight);
  } else if (part === 'outfit') {
    const bottom = m.headY + 12 + hem;
    ctx.beginPath();
    ctx.rect(m.cx - 160, m.headY - 145, 320, bottom - m.headY + 150);
    ctx.clip();
    drawOutfit(ctx, bottom, actorM, dna, brand, 0.54, true);
  } else {
    drawHeadAndFace(ctx, actorM, dna, mood, hairBase, { blink, gaze, mouthOpen, isActor: true });
    drawBeard(ctx, actorM, dna, hairBase, hairDark);
    drawFrontHair(ctx, actorM, dna, hairBase, hairDark, hairLight);
    drawGlasses(ctx, actorM, dna);
  }
  ctx.restore();
}

import type { NormalizedCharacterDNA } from '../characterDNA';
import { blendHexColors, drawClubCrestOnCanvas, type ClubBrandInfo } from '../characterTextures';
import { getEditorialWardrobeColors, type PortraitMood } from '../portrait2DRenderer';

export type SouthParkActorPart = 'backHair' | 'outfit' | 'face';

export interface SouthParkActorPartOptions {
  ctx: CanvasRenderingContext2D;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  part: SouthParkActorPart;
  mood: PortraitMood;
  hem: number;
  blink?: boolean;
  gaze?: number;
  mouthOpen?: 0 | 1 | 2;
}

const INK = '#1d1a18';
const HEAD_Y = -6;
const HEAD_RX = 63;
const HEAD_RY = 60;

function shade(hex: string, amount: number): string {
  return amount < 0
    ? blendHexColors(hex, '#161416', Math.min(1, -amount))
    : blendHexColors(hex, '#ffffff', Math.min(1, amount));
}

function fillStroke(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  stroke = INK,
  lineWidth = 2
) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function southParkActorShoulder(dna: NormalizedCharacterDNA) {
  const isFemale = dna.gender === 'female';
  const build = (isFemale ? 0.92 : 1.0) + dna.faceMorphs.shoulderBuild * 0.08;
  const width = Math.round(58 * build);
  return { width, x: Math.round(width * 0.78), y: 78 };
}

/**
 * Desenha um conjunto de círculos como UMA única silhueta limpa (sem bordas pretas internas!).
 */
function drawUnifiedPuffs(
  ctx: CanvasRenderingContext2D,
  puffs: ReadonlyArray<readonly [number, number, number]>,
  fill: string,
  lineWidth = 2.2
) {
  // Passagem 1: contorno externo unificado
  ctx.fillStyle = INK;
  for (const [px, py, r] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, r + lineWidth, 0, Math.PI * 2);
    ctx.fill();
  }
  // Passagem 2: preenchimento sólido interno sem linhas cruzadas
  ctx.fillStyle = fill;
  for (const [px, py, r] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  dna: NormalizedCharacterDNA,
  hairBase: string,
  hairDark: string
) {
  const st = dna.hairStyle3D;
  const rx = HEAD_RX + dna.faceMorphs.jawWidth * 3.5;
  const ry = HEAD_RY + dna.faceMorphs.chinHeight * 2.5;
  const cy = HEAD_Y;
  const topY = cy - ry;

  ctx.save();
  if (st === 'afro') {
    const puffs: ReadonlyArray<readonly [number, number, number]> = [
      [-58, cy - 18, 25],
      [-50, cy - 46, 28],
      [-26, cy - 66, 31],
      [0, cy - 72, 32],
      [26, cy - 66, 31],
      [50, cy - 46, 28],
      [58, cy - 18, 25],
      [-56, cy + 8, 20],
      [56, cy + 8, 20],
      [0, cy - 34, 48],
    ];
    drawUnifiedPuffs(ctx, puffs, hairBase, 2.3);
  } else if (st === 'coque') {
    // Elástico + coque redondo bem assentado no topo da cabeça
    ctx.beginPath();
    ctx.arc(0, topY - 13, 19, 0, Math.PI * 2);
    fillStroke(ctx, hairDark, INK, 2.2);
    ctx.beginPath();
    ctx.ellipse(0, topY + 2, 14, 4.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#26262a', INK, 1.4);
  } else if (st === 'rabo_cavalo' || st === 'preso_executivo') {
    ctx.beginPath();
    ctx.moveTo(18, cy - 26);
    ctx.bezierCurveTo(rx + 30, cy - 16, rx + 34, cy + 36, rx + 12, cy + 86);
    ctx.quadraticCurveTo(rx - 4, cy + 68, 10, cy + 16);
    ctx.closePath();
    fillStroke(ctx, hairDark, INK, 2.1);
  } else if (st === 'chanel' || st === 'medio_ondulado') {
    const drop = st === 'chanel' ? 54 : 78;
    ctx.beginPath();
    ctx.moveTo(-rx - 8, cy - 20);
    ctx.bezierCurveTo(-rx - 16, cy + drop * 0.35, -rx - 12, cy + drop * 0.82, -rx + 6, cy + drop);
    ctx.quadraticCurveTo(0, cy + drop + 8, rx - 6, cy + drop);
    ctx.bezierCurveTo(rx + 12, cy + drop * 0.82, rx + 16, cy + drop * 0.35, rx + 8, cy - 20);
    ctx.quadraticCurveTo(0, topY - 18, -rx - 8, cy - 20);
    ctx.closePath();
    fillStroke(ctx, hairDark, INK, 2.2);
  } else if (st === 'longo_liso' || st === 'longo_ondulado') {
    ctx.beginPath();
    ctx.moveTo(-rx - 10, cy - 20);
    ctx.bezierCurveTo(-rx - 20, cy + 36, -rx - 16, cy + 92, -rx + 4, cy + 122);
    ctx.quadraticCurveTo(0, cy + 128, rx - 4, cy + 122);
    ctx.bezierCurveTo(rx + 16, cy + 92, rx + 20, cy + 36, rx + 10, cy - 20);
    ctx.quadraticCurveTo(0, topY - 18, -rx - 10, cy - 20);
    ctx.closePath();
    fillStroke(ctx, hairDark, INK, 2.2);
  } else if (st === 'trancas') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const bx = s * (rx - 6 + i * 7) - 4.5;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, cy - 16, 9, 86 - i * 8, 4.5);
        else ctx.rect(bx, cy - 16, 9, 86 - i * 8);
        fillStroke(ctx, i === 0 ? hairBase : hairDark, INK, 1.8);
      }
    }
  }
  ctx.restore();
}

function drawOutfit(
  ctx: CanvasRenderingContext2D,
  dna: NormalizedCharacterDNA,
  brand: ClubBrandInfo,
  hem: number
) {
  const wardrobe = getEditorialWardrobeColors(dna, brand);
  const { width } = southParkActorShoulder(dna);
  const topY = 50;
  const botW = width * 1.06;
  const topW = width * 0.86;
  const outfit = dna.outfitStyle3D;
  const mainCol = wardrobe.main;
  const trimCol = wardrobe.trim;
  const shirtCol = wardrobe.shirt;

  ctx.save();

  // Corpo trapezoidal chapado de cartolina (clássico South Park)
  ctx.beginPath();
  ctx.moveTo(-topW, topY + 6);
  ctx.quadraticCurveTo(0, topY - 4, topW, topY + 6);
  ctx.lineTo(botW, hem);
  ctx.quadraticCurveTo(0, hem + 6, -botW, hem);
  ctx.closePath();
  fillStroke(ctx, outfit === 'social_colete' ? shirtCol : mainCol, INK, 2.3);

  if (outfit === 'terno_italiano' || outfit === 'terno_aberto') {
    // Camisa interna em V
    ctx.beginPath();
    ctx.moveTo(-21, topY + 2);
    ctx.lineTo(21, topY + 2);
    ctx.lineTo(0, topY + 66);
    ctx.closePath();
    fillStroke(ctx, shirtCol, INK, 1.8);

    // Golas da camisa
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, topY + 8);
      ctx.lineTo(s * 20, topY + 2);
      ctx.lineTo(s * 14, topY + 20);
      ctx.closePath();
      fillStroke(ctx, shirtCol, INK, 1.6);
    }

    // Gravata (apenas terno_italiano)
    if (outfit === 'terno_italiano') {
      drawTie(ctx, topY + 6, hem - 18, brand.primaryColor);
    }

    // Lapelas do paletó
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 20, topY + 2);
      ctx.lineTo(s * 34, topY + 26);
      ctx.lineTo(s * 20, topY + 34);
      ctx.lineTo(s * 26, topY + 46);
      ctx.lineTo(0, topY + 70);
      ctx.closePath();
      fillStroke(ctx, shade(mainCol, -0.14), INK, 1.8);
    }

    // Linha de fechamento + botões
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, topY + 70);
    ctx.lineTo(0, hem);
    ctx.stroke();

    for (const by of [topY + 84, topY + 104]) {
      if (by < hem - 8) {
        ctx.beginPath();
        ctx.arc(7, by, 3.2, 0, Math.PI * 2);
        fillStroke(ctx, shade(mainCol, -0.45), INK, 1.3);
      }
    }

    // Broche/escudo discreto no peito
    drawClubCrestOnCanvas(ctx, 27, topY + 42, 18, brand);
  } else if (outfit === 'social_colete') {
    // Colete por cima da camisa social
    ctx.beginPath();
    ctx.moveTo(-topW * 0.88, topY + 8);
    ctx.lineTo(-18, topY + 6);
    ctx.lineTo(0, topY + 52);
    ctx.lineTo(18, topY + 6);
    ctx.lineTo(topW * 0.88, topY + 8);
    ctx.lineTo(botW * 0.96, hem);
    ctx.lineTo(-botW * 0.96, hem);
    ctx.closePath();
    fillStroke(ctx, mainCol, INK, 2);

    drawTie(ctx, topY + 6, hem - 24, trimCol);
    drawClubCrestOnCanvas(ctx, 26, topY + 46, 18, brand);
  } else if (outfit === 'polo_clube') {
    // Gola polo dobrada + carcela
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, topY + 12);
      ctx.lineTo(s * 24, topY + 2);
      ctx.lineTo(s * 18, topY + 22);
      ctx.closePath();
      fillStroke(ctx, trimCol, INK, 1.8);
    }
    ctx.beginPath();
    ctx.roundRect(-6, topY + 12, 12, 34, 3);
    fillStroke(ctx, shade(mainCol, -0.18), INK, 1.5);
    for (const by of [topY + 22, topY + 34]) {
      ctx.beginPath();
      ctx.arc(0, by, 2.2, 0, Math.PI * 2);
      fillStroke(ctx, '#f8fafc', INK, 1.1);
    }
    drawClubCrestOnCanvas(ctx, 25, topY + 48, 22, brand);
  } else {
    // agasalho_clube ou corta_vento
    // Faixas esportivas nos ombros e laterais
    ctx.fillStyle = trimCol;
    ctx.fillRect(-botW * 0.96, topY + 36, botW * 1.92, outfit === 'corta_vento' ? 14 : 9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-botW * 0.96, topY + 36, botW * 1.92, outfit === 'corta_vento' ? 14 : 9);

    // Gola alta esportiva + zíper central
    ctx.beginPath();
    ctx.roundRect(-24, topY - 4, 48, 18, 6);
    fillStroke(ctx, shade(mainCol, -0.2), INK, 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, topY + 14);
    ctx.lineTo(0, hem);
    ctx.stroke();

    drawClubCrestOnCanvas(ctx, 25, topY + 62, 22, brand);
  }

  ctx.restore();
}

function drawTie(ctx: CanvasRenderingContext2D, topY: number, hem: number, tieColor: string) {
  const bottomY = Math.min(hem - 8, topY + 74);
  ctx.beginPath();
  ctx.moveTo(-5, topY + 11);
  ctx.lineTo(5, topY + 11);
  ctx.lineTo(8, bottomY - 12);
  ctx.lineTo(0, bottomY);
  ctx.lineTo(-8, bottomY - 12);
  ctx.closePath();
  fillStroke(ctx, tieColor, INK, 1.6);

  ctx.beginPath();
  ctx.moveTo(-7, topY + 2);
  ctx.lineTo(7, topY + 2);
  ctx.lineTo(5, topY + 13);
  ctx.lineTo(-5, topY + 13);
  ctx.closePath();
  fillStroke(ctx, shade(tieColor, -0.15), INK, 1.5);
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  dna: NormalizedCharacterDNA,
  mood: PortraitMood,
  hairBase: string,
  blink: boolean,
  gaze: number,
  mouthOpen: 0 | 1 | 2
) {
  const skin = dna.skinColor;
  const rx = HEAD_RX + dna.faceMorphs.jawWidth * 3.5;
  const ry = HEAD_RY + dna.faceMorphs.chinHeight * 2.5;
  const cy = HEAD_Y;
  const isFemale = dna.gender === 'female';

  ctx.save();

  // Orelhas discretas de recorte de papel
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * (rx - 1), cy + 5, 9, 12, 0, 0, Math.PI * 2);
    fillStroke(ctx, shade(skin, -0.05), INK, 1.9);
  }

  // Cabeça circular/oval chapada estilo South Park (cor sólida + contorno limpo)
  ctx.beginPath();
  ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2);
  fillStroke(ctx, skin, INK, 2.3);

  // Bochechas sutis (mais visível em personagens femininas ou felizes)
  if (isFemale || mood === 'feliz') {
    ctx.fillStyle = isFemale ? 'rgba(224, 96, 122, 0.24)' : 'rgba(218, 108, 96, 0.16)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 36, cy + 16, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Linhas de adulto estilo South Park (sulcos curtos e limpos)
  if (dna.age >= 42) {
    ctx.strokeStyle = shade(skin, -0.34);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 24, cy + 16);
      ctx.quadraticCurveTo(s * 30, cy + 26, s * 25, cy + 36);
      ctx.stroke();
    }
  }
  if (dna.age >= 54) {
    ctx.strokeStyle = shade(skin, -0.3);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-16, cy - 34);
    ctx.quadraticCurveTo(0, cy - 37, 16, cy - 34);
    ctx.stroke();
  }

  // OLHOS CLÁSSICOS DE SOUTH PARK: 2 grandes ovais brancos inclinados encostando no centro
  const eyeY = cy - 4;
  const eyeSep = 15.2;
  const eyeRx = 15.8;
  const eyeRy = 20.2;

  for (const s of [-1, 1]) {
    const ex = s * eyeSep;
    const tilt = s * 0.22;

    ctx.save();
    ctx.translate(ex, eyeY);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.ellipse(0, 0, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    if(!blink)fillStroke(ctx, '#ffffff', INK, 1.6);

    // Pupila redonda preta sólida (marca registrada do desenho)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeRx - 0.8, eyeRy - 0.8, 0, 0, Math.PI * 2);
    ctx.clip();

    if (!blink) {
      const px = Math.max(-1, Math.min(1, gaze)) * 4.5 - s * 2.2;
      const py = mood === 'tenso' ? 2.5 : mood === 'serio' ? 1.5 : 0;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle='#fff';
      ctx.beginPath();
      ctx.arc(px-1.35,py-1.45,1.24,0,Math.PI*2);
      ctx.fill();
    }

    // Pálpebras chapadas em recorte (expressões)
    if (blink) {
      ctx.fillStyle = skin;
      ctx.fillRect(-eyeRx - 2, -eyeRy - 2, (eyeRx + 2) * 2, (eyeRy + 2) * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-eyeRx, 2);
      ctx.quadraticCurveTo(0, 8, eyeRx, 2);
      ctx.stroke();
    } else if (mood === 'tenso') {
      // Corte inclinado bravo (estilo Cartman / técnico furioso)
      ctx.beginPath();
      ctx.moveTo(-eyeRx - 4, -eyeRy - 4);
      ctx.lineTo(eyeRx + 4, -eyeRy - 4);
      ctx.lineTo(eyeRx + 4, s > 0 ? -9 : -1);
      ctx.lineTo(-eyeRx - 4, s > 0 ? -1 : -9);
      ctx.closePath();
      fillStroke(ctx, skin, INK, 1.9);
    } else if (mood === 'serio' || dna.eyeStyle === 'fechado') {
      ctx.beginPath();
      ctx.rect(-eyeRx - 4, -eyeRy - 4, (eyeRx + 4) * 2, eyeRy * 0.72);
      fillStroke(ctx, skin, INK, 1.7);
    } else if (mood === 'feliz') {
      // Corte suave na parte inferior (olho sorrindo)
      ctx.beginPath();
      ctx.ellipse(0, eyeRy + 4, eyeRx + 2, 10, 0, 0, Math.PI * 2);
      fillStroke(ctx, skin, INK, 1.6);
    }

    ctx.restore();

    // Cílios curtinhos só em personagens femininas
    if (isFemale && !blink) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(s * (eyeRx - 1), -6);
      ctx.lineTo(s * (eyeRx + 5), -10);
      ctx.moveTo(s * (eyeRx - 1), -1);
      ctx.lineTo(s * (eyeRx + 5), -3);
      ctx.stroke();
    }

    ctx.restore();

    // SOBRANCELHAS DE CARTOLINA (espessura e inclinação por DNA + humor)
    const browColor = dna.hairColor === '#E2E8F0' ? '#94a3b8' : hairBase;
    const thick =
      dna.eyebrowStyle === 'grossa'
        ? 6.4
        : dna.eyebrowStyle === 'fina'
        ? 2.8
        : dna.eyebrowStyle === 'arqueada'
        ? 3.8
        : 5.0;
    const innerDrop =
      mood === 'tenso'
        ? 9
        : mood === 'serio' || dna.eyebrowStyle === 'franzida'
        ? 4.5
        : mood === 'feliz'
        ? -4
        : 0;
    const bx1 = s * 5;
    const bx2 = s * 31;
    const by1 = eyeY - 23 + innerDrop;
    const by2 = eyeY - 26 + (mood === 'tenso' ? -3 : mood === 'feliz' ? -2 : 0);

    ctx.strokeStyle = browColor;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx1, by1);
    if (dna.eyebrowStyle === 'arqueada' || mood === 'feliz') {
      ctx.quadraticCurveTo(s * 18, Math.min(by1, by2) - 4, bx2, by2 + 2);
    } else {
      ctx.lineTo(bx2, by2);
    }
    ctx.stroke();
  }

  // BOCA DE RECORTE SOUTH PARK (sem nariz, exatamente como no desenho!)
  const my = cy + 28;
  drawSouthParkMouth(ctx, 0, my, mood, mouthOpen, isFemale);

  ctx.restore();
}

function drawSouthParkMouth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mood: PortraitMood,
  mouthOpen: 0 | 1 | 2,
  isFemale: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  if (mouthOpen === 2) {
    const rx = mood === 'tenso' ? 14 : 12;
    const ry = mood === 'tenso' ? 10 : 8.5;
    ctx.beginPath();
    ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#261416', INK, 2);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 1, rx - 0.8, ry - 0.8, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-rx, -ry + 1, rx * 2, 5.2);
    ctx.fillStyle = '#cf5665';
    ctx.beginPath();
    ctx.ellipse(0, ry - 1, rx * 0.65, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (mouthOpen === 1) {
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#261416', INK, 1.9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -3.2, 14, 3);
  } else if (mood === 'feliz') {
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.quadraticCurveTo(0, 14, -14, -2);
    ctx.closePath();
    fillStroke(ctx, '#ffffff', INK, 2);
  } else if (mood === 'tenso') {
    ctx.beginPath();
    ctx.moveTo(-13, 5);
    ctx.quadraticCurveTo(0, -5, 13, 5);
    ctx.lineTo(11, 10);
    ctx.quadraticCurveTo(0, 3, -11, 10);
    ctx.closePath();
    fillStroke(ctx, '#ffffff', INK, 1.9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(-4, 8);
    ctx.moveTo(4, 2);
    ctx.lineTo(4, 8);
    ctx.stroke();
  } else if (mood === 'serio') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.lineTo(11, 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = isFemale ? '#9f3b4d' : INK;
    ctx.lineWidth = isFemale ? 2.8 : 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(0, 4.5, 9, 1);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBeard(
  ctx: CanvasRenderingContext2D,
  dna: NormalizedCharacterDNA,
  hairBase: string
) {
  if (dna.gender !== 'male' || dna.beardStyle3D === 'sem') return;

  const st = dna.beardStyle3D;
  const rx = HEAD_RX + dna.faceMorphs.jawWidth * 3.5;
  const ry = HEAD_RY + dna.faceMorphs.chinHeight * 2.5;
  const cy = HEAD_Y;
  const my = cy + 28;
  const col = st === 'grisalha_cheia' ? blendHexColors(hairBase, '#cbd5e1', 0.5) : hairBase;

  ctx.save();

  const drawMustache = (w = 18, h = 6) => {
    ctx.beginPath();
    ctx.moveTo(0, my - 9);
    ctx.quadraticCurveTo(w * 0.6, my - 11, w, my - 2);
    ctx.quadraticCurveTo(w * 0.5, my - 2 + h * 0.5, 0, my - 4);
    ctx.quadraticCurveTo(-w * 0.5, my - 2 + h * 0.5, -w, my - 2);
    ctx.quadraticCurveTo(-w * 0.6, my - 11, 0, my - 9);
    ctx.closePath();
    fillStroke(ctx, col, INK, 1.5);
  };

  if (st === 'por_fazer') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shade(col, -0.1);
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(0, cy + 36, rx * 0.92, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (st === 'bigode') {
    drawMustache(22, 8);
  } else if (st === 'costeleta') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(s * (rx - 10) - (s > 0 ? 2 : 8), cy - 8, 10, 34, 4);
      fillStroke(ctx, col, INK, 1.5);
    }
  } else if (st === 'cavanhaque' || st === 'cavanhaque_aberto') {
    drawMustache(18, 6);
    ctx.beginPath();
    ctx.moveTo(-16, my + 8);
    ctx.quadraticCurveTo(0, my + 12, 16, my + 8);
    ctx.quadraticCurveTo(14, cy + ry + 5, 0, cy + ry + 7);
    ctx.quadraticCurveTo(-14, cy + ry + 5, -16, my + 8);
    ctx.closePath();
    fillStroke(ctx, col, INK, 1.7);
    if (st === 'cavanhaque') {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 14, my - 3);
        ctx.lineTo(s * 15, my + 11);
        ctx.strokeStyle = col;
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
    }
  } else {
    const drop = st === 'lenhador' ? 24 : st === 'curta' ? 4 : 12;
    ctx.beginPath();
    ctx.moveTo(-rx + 2, cy + 4);
    ctx.quadraticCurveTo(-rx * 0.72, my - 4, -18, my - 8);
    ctx.lineTo(18, my - 8);
    ctx.quadraticCurveTo(rx * 0.72, my - 4, rx - 2, cy + 4);
    ctx.bezierCurveTo(rx + 2, cy + 38, rx * 0.68, cy + ry + drop, 0, cy + ry + drop);
    ctx.bezierCurveTo(-rx * 0.68, cy + ry + drop, -rx - 2, cy + 38, -rx + 2, cy + 4);
    ctx.closePath();
    fillStroke(ctx, col, INK, 2);

    ctx.beginPath();
    ctx.ellipse(0, my + 1, 15, 8.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = dna.skinColor;
    ctx.fill();
    drawMustache(20, 6);
  }

  ctx.restore();
}

function drawFrontHair(
  ctx: CanvasRenderingContext2D,
  dna: NormalizedCharacterDNA,
  hairBase: string,
  hairLight: string
) {
  const st = dna.hairStyle3D;
  if (st === 'careca') return;

  const rx = HEAD_RX + dna.faceMorphs.jawWidth * 3.5;
  const ry = HEAD_RY + dna.faceMorphs.chinHeight * 2.5;
  const cy = HEAD_Y;
  const topY = cy - ry;
  // Linha segura da testa: sempre limpa acima das sobrancelhas (eyeY - 26 ≈ cy - 30)
  const browClearY = cy - 37;

  ctx.save();

  if (st === 'raspado') {
    // Corte máquina 1/2: acompanha a curvatura exata da cabeça com têmporas suaves
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, cy, rx - 0.5, ry - 0.5, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-rx - 2, cy - 14);
    ctx.lineTo(-rx - 2, topY - 4);
    ctx.lineTo(rx + 2, topY - 4);
    ctx.lineTo(rx + 2, cy - 14);
    ctx.quadraticCurveTo(rx * 0.78, cy - 34, rx * 0.42, browClearY - 3);
    ctx.quadraticCurveTo(0, browClearY - 7, -rx * 0.42, browClearY - 3);
    ctx.quadraticCurveTo(-rx * 0.78, cy - 34, -rx - 2, cy - 14);
    ctx.closePath();
    ctx.fillStyle = hairBase;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (st === 'calvo_laterais') {
    // Cabelo lateral clássico (acima das orelhas, bem encaixado no contorno da cabeça)
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (rx - 3), cy - 2);
      ctx.quadraticCurveTo(s * (rx + 7), cy - 14, s * (rx - 2), cy - 30);
      ctx.quadraticCurveTo(s * (rx - 14), cy - 24, s * (rx - 10), cy - 6);
      ctx.closePath();
      fillStroke(ctx, hairBase, INK, 1.9);
    }
    ctx.restore();
    return;
  }

  if (st === 'calvo_entradas') {
    // Entradas naturais em M suave (sem pontas estranhas)
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 6);
    ctx.bezierCurveTo(-rx - 3, cy - 36, -rx * 0.62, topY - 6, 0, topY - 7);
    ctx.bezierCurveTo(rx * 0.62, topY - 6, rx + 3, cy - 36, rx - 1, cy - 6);
    ctx.quadraticCurveTo(rx * 0.84, cy - 26, rx * 0.54, cy - 42);
    ctx.quadraticCurveTo(rx * 0.34, cy - 48, rx * 0.24, browClearY - 3);
    ctx.quadraticCurveTo(0, browClearY - 7, -rx * 0.24, browClearY - 3);
    ctx.quadraticCurveTo(-rx * 0.34, cy - 48, -rx * 0.54, cy - 42);
    ctx.quadraticCurveTo(-rx * 0.84, cy - 26, -rx + 1, cy - 6);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);
  } else if (st === 'topete') {
    // Topete cheio e bem assentado no contorno da cabeça + laterais limpas
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 8);
    ctx.bezierCurveTo(-rx - 4, cy - 38, -rx * 0.65, topY - 12, -12, topY - 22);
    ctx.bezierCurveTo(20, topY - 28, rx * 0.85, topY - 10, rx + 2, cy - 34);
    ctx.quadraticCurveTo(rx + 2, cy - 20, rx - 1, cy - 8);
    ctx.quadraticCurveTo(rx * 0.82, cy - 30, rx * 0.42, browClearY - 2);
    ctx.quadraticCurveTo(4, browClearY - 8, -rx * 0.52, browClearY);
    ctx.quadraticCurveTo(-rx * 0.82, cy - 28, -rx + 1, cy - 8);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.2);
  } else if (st === 'social_lateral') {
    // Clássico penteado lateral estilo South Park (Randy Marsh)
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 6);
    ctx.bezierCurveTo(-rx - 4, cy - 38, -rx * 0.62, topY - 10, 0, topY - 11);
    ctx.bezierCurveTo(rx * 0.62, topY - 10, rx + 4, cy - 38, rx - 1, cy - 6);
    ctx.quadraticCurveTo(rx * 0.84, cy - 28, rx * 0.56, browClearY);
    ctx.quadraticCurveTo(10, browClearY - 2, -24, browClearY - 7);
    ctx.quadraticCurveTo(-34, cy - 46, -42, browClearY - 2);
    ctx.quadraticCurveTo(-rx * 0.82, cy - 28, -rx + 1, cy - 6);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);

    // Risca lateral discreta dentro do cabelo
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-30, browClearY - 6);
    ctx.quadraticCurveTo(-24, topY + 6, -16, topY - 6);
    ctx.stroke();
  } else if (st === 'curto_moderno') {
    // Corte curto texturizado limpo (franja suave com mechas arredondadas, sem serrilhado)
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 8);
    ctx.bezierCurveTo(-rx - 4, cy - 38, -rx * 0.62, topY - 11, 0, topY - 12);
    ctx.bezierCurveTo(rx * 0.62, topY - 11, rx + 4, cy - 38, rx - 1, cy - 8);
    ctx.quadraticCurveTo(rx * 0.82, cy - 28, rx * 0.52, browClearY);
    ctx.quadraticCurveTo(22, browClearY + 3, 6, browClearY - 4);
    ctx.quadraticCurveTo(-12, browClearY + 3, -30, browClearY - 4);
    ctx.quadraticCurveTo(-rx * 0.78, cy - 26, -rx + 1, cy - 8);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);
  } else if (st === 'cacheado') {
    // Cabelo cacheado em nuvem única (2 passagens = ZERO círculos pretos internos!)
    const puffs: ReadonlyArray<readonly [number, number, number]> = [
      [-55, cy - 24, 15],
      [-44, cy - 44, 18],
      [-24, cy - 58, 20],
      [0, cy - 63, 22],
      [24, cy - 58, 20],
      [44, cy - 44, 18],
      [55, cy - 24, 15],
      [-26, cy - 44, 15],
      [0, cy - 46, 16],
      [26, cy - 44, 15],
    ];
    drawUnifiedPuffs(ctx, puffs, hairBase, 2.1);
  } else if (st === 'afro') {
    // Frente do afro: franja arredondada limpa conectada ao volume traseiro
    ctx.beginPath();
    ctx.moveTo(-rx - 2, cy - 20);
    ctx.bezierCurveTo(-rx - 6, topY - 12, rx + 6, topY - 12, rx + 2, cy - 20);
    ctx.quadraticCurveTo(rx * 0.65, browClearY - 4, 0, browClearY - 6);
    ctx.quadraticCurveTo(-rx * 0.65, browClearY - 4, -rx - 2, cy - 20);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.0);
  } else if (st === 'trancas') {
    // Topo com base limpa de tranças + 2 tranças laterais encaixadas
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - 10);
    ctx.bezierCurveTo(-rx - 4, cy - 40, -rx * 0.6, topY - 10, 0, topY - 11);
    ctx.bezierCurveTo(rx * 0.6, topY - 10, rx + 4, cy - 40, rx - 1, cy - 10);
    ctx.quadraticCurveTo(rx * 0.68, browClearY - 2, 0, browClearY - 5);
    ctx.quadraticCurveTo(-rx * 0.68, browClearY - 2, -rx + 1, cy - 10);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);
    // Riscos sutis das tranças no topo
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.4;
    for (const ox of [-22, -8, 8, 22]) {
      ctx.beginPath();
      ctx.moveTo(ox, browClearY - 4);
      ctx.lineTo(ox * 0.85, topY - 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (st === 'chanel' || st === 'medio_ondulado' || st === 'longo_liso' || st === 'longo_ondulado') {
    // Franja dividida limpa que emoldura o rosto sem cobrir olhos/sobrancelhas
    ctx.beginPath();
    ctx.moveTo(-rx - 4, cy + 4);
    ctx.bezierCurveTo(-rx - 10, cy - 36, -rx * 0.62, topY - 12, 0, topY - 12);
    ctx.bezierCurveTo(rx * 0.62, topY - 12, rx + 10, cy - 36, rx + 4, cy + 4);
    ctx.quadraticCurveTo(rx * 0.88, cy - 26, rx * 0.44, browClearY - 1);
    ctx.quadraticCurveTo(10, browClearY - 8, 0, browClearY - 12);
    ctx.quadraticCurveTo(-10, browClearY - 8, -rx * 0.44, browClearY - 1);
    ctx.quadraticCurveTo(-rx * 0.88, cy - 26, -rx - 4, cy + 4);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);
  } else {
    // degrade_baixo, degrade_alto, slickback, coque, rabo_cavalo, preso_executivo
    const lift = st === 'degrade_alto' || st === 'slickback' ? 14 : 9;
    const sideDrop = st === 'degrade_alto' ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(-rx + 1, cy - sideDrop);
    ctx.bezierCurveTo(-rx - 3, cy - 38, -rx * 0.62, topY - lift, 0, topY - lift);
    ctx.bezierCurveTo(rx * 0.62, topY - lift, rx + 3, cy - 38, rx - 1, cy - sideDrop);
    ctx.quadraticCurveTo(rx * 0.82, cy - 28, rx * 0.5, browClearY - 1);
    ctx.quadraticCurveTo(0, browClearY - 6, -rx * 0.5, browClearY - 1);
    ctx.quadraticCurveTo(-rx * 0.82, cy - 28, -rx + 1, cy - sideDrop);
    ctx.closePath();
    fillStroke(ctx, hairBase, INK, 2.1);
  }

  // Brilho discreto apenas dentro da área do topo do cabelo (nunca em calvo_laterais/raspado)
  if (!['cacheado', 'afro'].includes(st)) {
    ctx.strokeStyle = hairLight;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, topY + 6);
    ctx.quadraticCurveTo(0, topY + 1, 22, topY + 6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGlasses(ctx: CanvasRenderingContext2D, dna: NormalizedCharacterDNA) {
  const st = dna.glassesStyle3D;
  if (st === 'sem') return;

  const eyeY = HEAD_Y - 4;
  const eyeSep = 18;
  const frameCol =
    st === 'metal_prata'
      ? '#cbd5e1'
      : st === 'metal_dourado' || st === 'aviador'
      ? '#d4af37'
      : st === 'tartaruga'
      ? '#6b3410'
      : '#16161a';
  const lw = st === 'metal_prata' || st === 'metal_dourado' ? 2.1 : 3.2;
  const lensFill =
    st === 'esportivo'
      ? 'rgba(15, 23, 42, 0.85)'
      : st === 'aviador'
      ? 'rgba(20, 56, 44, 0.72)'
      : 'rgba(219, 234, 254, 0.22)';

  ctx.save();
  ctx.strokeStyle = frameCol;
  ctx.lineWidth = lw;

  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * (eyeSep + 17), eyeY - 2);
    ctx.lineTo(s * HEAD_RX, eyeY - 4);
    ctx.stroke();
  }

  for (const s of [-1, 1]) {
    const gx = s * eyeSep;
    ctx.beginPath();
    if (st === 'redondo') {
      ctx.arc(gx, eyeY, 17, 0, Math.PI * 2);
    } else if (st === 'aviador') {
      ctx.roundRect(gx - 18, eyeY - 14, 36, 30, [6, 6, 15, 15]);
    } else {
      ctx.roundRect(gx - 18, eyeY - 13, 36, 25, 5);
    }
    ctx.fillStyle = lensFill;
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(-4, eyeY - 2);
  ctx.lineTo(4, eyeY - 2);
  ctx.stroke();

  ctx.restore();
}

export function renderSouthParkActorPart({
  ctx,
  dna,
  brand,
  part,
  mood,
  hem,
  blink = false,
  gaze = 0,
  mouthOpen = 0,
}: SouthParkActorPartOptions) {
  const hairBase = blendHexColors(dna.hairColor, '#cbd5e1', dna.greyHairPct / 100);
  const hairDark = shade(hairBase, -0.32);
  const hairLight = shade(hairBase, 0.24);

  ctx.save();
  if (part === 'backHair') {
    drawBackHair(ctx, dna, hairBase, hairDark);
  } else if (part === 'outfit') {
    drawOutfit(ctx, dna, brand, hem);
  } else {
    drawFace(ctx, dna, mood, hairBase, blink, gaze, mouthOpen);
    drawBeard(ctx, dna, hairBase);
    if (dna.gender === 'male' && ['curta', 'cheia', 'lenhador', 'grisalha_cheia'].includes(dna.beardStyle3D)) {
      drawSouthParkMouth(ctx, 0, HEAD_Y + 28, mood, mouthOpen, false);
    }
    drawFrontHair(ctx, dna, hairBase, hairLight);
    drawGlasses(ctx, dna);
  }
  ctx.restore();
}

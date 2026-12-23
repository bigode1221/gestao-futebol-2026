import type { NormalizedCharacterDNA } from '../characterDNA';
import {southParkActorShoulder} from './southParkRenderer';
import { getEditorialWardrobeColors } from '../portrait2DRenderer';
import { drawActorAppearancePart, moodFromSmile } from './actorAppearance';
import { blendHexColors, type ClubBrandInfo } from '../characterTextures';

export type ActorClip = 'idle' | 'walk' | 'handshake' | 'sit' | 'gesture_open' | 'check_watch';

export interface RigPose {
  kick:number;
  hipOffsetY: number;
  torsoLean: number;
  headNod: number;
  armFrontAngle: number;
  forearmFrontAngle: number;
  armBackAngle: number;
  forearmBackAngle: number;
  legFrontAngle: number;
  kneeFrontAngle: number;
  legBackAngle: number;
  kneeBackAngle: number;
  mouthOpen: number;
  smile: number;
  walkPhase: number;
  sitBlend: number;
  reachBlend: number;
}

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

const rest: RigPose = {
  kick:0,
  hipOffsetY: 0,
  torsoLean: 0,
  headNod: 0,
  armFrontAngle: 0,
  forearmFrontAngle: 0,
  armBackAngle: 0,
  forearmBackAngle: 0,
  legFrontAngle: 0,
  kneeFrontAngle: 0,
  legBackAngle: 0,
  kneeBackAngle: 0,
  mouthOpen: 0,
  smile: 0.35,
  walkPhase: 0,
  sitBlend: 0,
  reachBlend: 0,
};

export const PAPER_WALK_FRAME_SEC = 0.095;
export const PAPER_WALK_CYCLE_SEC = 8 * PAPER_WALK_FRAME_SEC;
const PAPER_WALK = [
  // transfer, lift, passing pose, settle; repeat on the other foot.
  { swing: 0, bob: 0, roll: -0.035 },
  { swing: 0.65, bob: -1.8, roll: -0.052 },
  { swing: 1, bob: -3.3, roll: -0.044 },
  { swing: 0.55, bob: -1.5, roll: -0.017 },
  { swing: 0, bob: 0, roll: 0.035 },
  { swing: -0.65, bob: -1.8, roll: 0.052 },
  { swing: -1, bob: -3.3, roll: 0.044 },
  { swing: -0.55, bob: -1.5, roll: 0.017 },
] as const;
export function evaluatePaperWalk(t: number): RigPose {
  const tick = Math.floor(Math.max(0, Number.isFinite(t) ? t : 0) / PAPER_WALK_FRAME_SEC + 1e-7);
  const i = tick % PAPER_WALK.length,
    f = PAPER_WALK[i];
  // Nonzero phase even on a contact frame, so the walk never falls into idle.
  return {
    ...rest,
    walkPhase: 2 * Math.PI + (i * Math.PI) / 4,
    hipOffsetY: f.bob,
    torsoLean: f.roll,
    headNod: 0,
    armFrontAngle: f.swing * 0.075,
    armBackAngle: -f.swing * 0.075,
    legFrontAngle: f.swing * 0.13,
    legBackAngle: -f.swing * 0.13,
  };
}
export function evaluateClipPose(clip: ActorClip, t: number): RigPose {
  const stepped = Math.floor(t * 10) / 10;
  const breath = Math.sin(stepped * 2.2);
  if (clip === 'walk') return evaluatePaperWalk(t);
  if (clip === 'handshake') {
    return { ...rest, reachBlend: 1, torsoLean: 0.06, headNod: 0.03 * Math.sin(stepped * 4), smile: 0.7 };
  }
  if (clip === 'sit') {
    return { ...rest, sitBlend: 1, headNod: 0.012 * breath, smile: 0.4 };
  }
  if (clip === 'gesture_open') {
    const talkCycle = Math.floor(t * 7.5) % 6;
    const mouthOpen = talkCycle === 1 || talkCycle === 4 ? 1 : talkCycle === 2 ? 0.5 : 0;
    return {
      ...rest,
      sitBlend: 1,
      headNod: 0.035 * Math.sin(stepped * 4.5),
      armFrontAngle: 0.22 + 0.18 * Math.sin(stepped * 4.2),
      mouthOpen,
      smile: 0.5,
    };
  }
  if (clip === 'check_watch') return { ...rest, headNod: 0.1, armFrontAngle: 0.4 };
  return { ...rest, headNod: 0.012 * breath, hipOffsetY: breath * 0.5 };
}

export function blendPoses(a: RigPose, b: RigPose, t: number): RigPose {
  const out = { ...a };
  for (const k of Object.keys(a) as (keyof RigPose)[]) out[k] = mix(a[k], b[k], clamp(t));
  return out;
}

export type Pt = { x: number; y: number };

export function path(c: CanvasRenderingContext2D, d: string, f: string | CanvasGradient, edge?: string, w = 1.6) {
  const p = new Path2D(d);
  c.fillStyle = f;
  c.fill(p);
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke(p);
  }
}

export function line(c: CanvasRenderingContext2D, d: string, col: string, w = 1.6) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke(new Path2D(d));
}

export function oval(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  f: string | CanvasGradient,
  edge?: string,
  w = 1.6,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = f;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke();
  }
}

export function box(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  f: string | CanvasGradient,
  edge?: string,
  lw = 1.6,
) {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
  c.fillStyle = f;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function grad(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  x2: number,
  y2: number,
  stops: [number, string][],
) {
  const g = c.createLinearGradient(x, y, x2, y2);
  for (const [p, col] of stops) g.addColorStop(p, col);
  return g;
}

const shade = (a: string, t = 0.22) => blendHexColors(a, '#1b1a1d', t);

function colors(d: NormalizedCharacterDNA, b: ClubBrandInfo) {
  const wardrobe = getEditorialWardrobeColors(d, b);
  const main = wardrobe.main;
  return { ...wardrobe, outfit: d.outfitStyle3D, dark: shade(main, 0.34), skin: d.skinColor };
}

const tint = (a: string, t = 0.16) => blendHexColors(a, '#fff4d9', t);
export function mitten(c: CanvasRenderingContext2D, p: Pt, skin: string, dir = 1, angle = 0) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(angle);
  c.scale(dir, 1);
  const light = grad(c, 0, -13, 0, 13, [
    [0, tint(skin, 0.3)],
    [0.48, skin],
    [1, shade(skin, 0.4)],
  ]);
  path(
    c,
    'M-13 -8 Q-4 -14 7 -10 Q16 -9 14 -4 Q19 -1 15 3 Q16 7 12 9 Q10 14 1 12 L-11 10Z',
    light,
    shade(skin, 0.24),
    0.9,
  );
  path(c, 'M-10 -5 Q-1 -19 10 -12 Q14 -8 7 -7 L0 -1Z', tint(skin, 0.12));
  line(c, 'M6 -4 L14 -4 M7 2 L15 3 M6 7 L12 9', shade(skin, 0.3), 0.9);
  c.restore();
}

export function joinedHands(c: CanvasRenderingContext2D, p: Pt, leftSkin: string, rightSkin: string, s = 1) {
  c.save();
  c.translate(p.x, p.y);
  c.scale(s, s);
  c.rotate(-0.1);
  path(
    c,
    'M -20 -10 Q -11 -17 -3 -9 L 7 -12 Q 20 -11 21 -1 Q 20 9 10 12 L -9 13 Q -20 10 -20 2 Z',
    leftSkin,
    shade(leftSkin, 0.28),
    1,
  );
  path(
    c,
    'M 20 -10 Q 11 -16 4 -11 L -5 -5 Q -9 -1 -5 4 Q -1 6 5 1 L 8 -2 L 14 6 Q 18 7 21 2 Z',
    rightSkin,
    shade(rightSkin, 0.25),
    1,
  );
  line(c, 'M -11 7 Q -4 10 3 7', shade(leftSkin, 0.2), 1);
  c.restore();
}

/** Two-bone arm with exact world-target contact. The elbow is selected on the
 * outward side, and only explicit out-of-reach props may extend the bones. */
export function armJoint(shoulder: Pt, wrist: Pt, side: 1 | -1, lowerElbow = false): Pt {
  const dx = wrist.x - shoulder.x,
    dy = wrist.y - shoulder.y,
    dist = Math.hypot(dx, dy);
  if (dist < 0.01) return { x: shoulder.x + side * 32, y: shoulder.y + 15 };
  const ux = dx / dist,
    uy = dy / dist;
  const upper = 39 * Math.max(1, dist / 74),
    lower = 37 * Math.max(1, dist / 74);
  const along = Math.max(0, Math.min(upper, (upper * upper - lower * lower + dist * dist) / (2 * dist)));
  const bend = Math.sqrt(Math.max(0, upper * upper - along * along));
  // Use the same outward bend branch throughout a gesture to avoid elbow flips.
  const flip = lowerElbow && -ux * side < 0 ? -1 : 1;
  const nx = uy * side * flip,
    ny = -ux * side * flip;
  return { x: shoulder.x + ux * along + nx * bend, y: shoulder.y + uy * along + ny * bend };
}
function limb(
  c: CanvasRenderingContext2D,
  a: Pt,
  b: Pt,
  ra: number,
  rb: number,
  fill: string,
  edge = shade(fill, 0.25),
) {
  const len = Math.max(0.01, Math.hypot(b.x - a.x, b.y - a.y));
  const nx = -(b.y - a.y) / len;
  const ny = (b.x - a.x) / len;
  path(
    c,
    `M ${a.x + nx * ra} ${a.y + ny * ra} L ${b.x + nx * rb} ${b.y + ny * rb} Q ${b.x + ((b.x - a.x) / len) * rb} ${b.y + ((b.y - a.y) / len) * rb} ${b.x - nx * rb} ${b.y - ny * rb} L ${a.x - nx * ra} ${a.y - ny * ra} Q ${a.x - ((b.x - a.x) / len) * ra} ${a.y - ((b.y - a.y) / len) * ra} ${a.x + nx * ra} ${a.y + ny * ra} Z`,
    grad(c, a.x + nx * ra, a.y + ny * ra, a.x - nx * ra, a.y - ny * ra, [
      [0, shade(fill, 0.36)],
      [0.6, fill],
      [1, tint(fill, 0.16)],
    ]),
    edge,
    0.7,
  );
}

function sleeve(
  c: CanvasRenderingContext2D,
  shoulder: Pt,
  end: Pt,
  col: ReturnType<typeof colors>,
  d: NormalizedCharacterDNA,
  omitHand: boolean,
  dir: 1 | -1,
) {
  const elbow = armJoint(shoulder, end, dir);
  // A foreshortened forearm comes toward the camera as the hand rises.
  const raised = ease((shoulder.y + 76 - end.y) / 42);
  if (raised) {
    const reach = Math.hypot(end.x - shoulder.x, end.y - shoulder.y);
    const bend = Math.sqrt(Math.max(0, 39 ** 2 - (reach / 2) ** 2));
    elbow.x = mix(elbow.x, (shoulder.x + end.x) / 2 + dir * bend * 0.39, raised);
    elbow.y = mix(elbow.y, Math.max(shoulder.y, (shoulder.y + end.y) / 2) + bend * 0.78, raised);
  }
  const l = Math.max(0.01, Math.hypot(end.x - elbow.x, end.y - elbow.y));
  const ux = (end.x - elbow.x) / l;
  const uy = (end.y - elbow.y) / l;
  const wrist = { x: end.x - ux * (omitHand ? 0 : 7), y: end.y - uy * (omitHand ? 0 : 7) };
  const short = col.outfit === 'polo_clube';
  const cloth = col.outfit === 'social_colete' ? col.shirt : col.main;

  if (short) {
    const cuff = { x: mix(shoulder.x, elbow.x, 0.72), y: mix(shoulder.y, elbow.y, 0.72) };
    limb(c, shoulder, cuff, 12.5, 11.2, cloth);
    limb(c, cuff, elbow, 9.2, 8.8, d.skinColor);
    limb(c, elbow, wrist, 8.8, 8.0, d.skinColor);
    limb(c, { x: mix(shoulder.x, cuff.x, 0.85), y: mix(shoulder.y, cuff.y, 0.85) }, cuff, 11.4, 11.2, col.trim);
  } else {
    limb(c, shoulder, elbow, 13, 11.5, cloth);
    oval(c, elbow.x, elbow.y, 10.6, 10.6, cloth);
    limb(c, elbow, wrist, 11.2, 9.6, cloth);
  }

  if (!short && col.sporty) {
    line(c, `M ${shoulder.x} ${shoulder.y} L ${elbow.x} ${elbow.y} L ${wrist.x} ${wrist.y}`, col.trim, 3.2);
  } else if (!short && !omitHand) {
    limb(c, { x: wrist.x - ux * 5, y: wrist.y - uy * 5 }, wrist, 10.2, 9.5, col.shirt);
  }

  if (!omitHand) {
    mitten(c, end, d.skinColor, dir, Math.atan2(uy * dir, ux * dir));
  }
}

export function actorLocalTarget(q: Pt, x: number, y: number, s: number, dir: 1 | -1, lean: number, pivot: number): Pt {
  const co = Math.cos(lean);
  const si = Math.sin(lean);
  const px = (q.x - x) / (s * dir);
  const py = (q.y - y) / s - pivot;
  return { x: co * px + si * py, y: -si * px + co * py + pivot };
}

export interface PaperActorParams {
  ctx: CanvasRenderingContext2D;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  x: number;
  y: number;
  scale: number;
  pose: RigPose;
  timeSec: number;
  lookDir?: 1 | -1;
  handTarget?: Pt;
  omitHand?: boolean;
  gesture?: number;
  backHandTarget?: Pt;
  omitBackHand?: boolean;
  blink?: boolean;
  gaze?: number;
  mouthOpen?: 0 | 1 | 2;
}

export function actorTrouserGeometry(d: NormalizedCharacterDNA, p: RigPose) {
  const sit = clamp(p.sitBlend),
    hem = Math.round(157 - 10 * sit),
    foot = 265 - 40 * sit;
  const waist = southParkActorShoulder(d).width * 0.76;
  const half = waist - 3.1,
    hipY = hem - 13,
    topY = hipY + 3;
  const walking = p.walkPhase !== 0 && sit < 1;
  // The torso bobs, but the supporting shoe remains on the original floor.
  const bodyOffset = walking ? Math.max(-3.3, Math.min(0, p.hipOffsetY)) * (1 - sit) : 0;
  const legs = ([-1, 1] as const).map((side) => {
    const swing = walking ? (side === 1 ? p.legFrontAngle : p.legBackAngle) : 0;
    const kick=side===1?(p.kick??0):0;
    const step = kick*72+Math.max(-3, Math.min(3, Math.sin(swing) * 20)) * (1 - sit);
    const lift = kick*kick*42+(walking ? Math.max(0, Math.sin(p.walkPhase) * side) * 3.5 * (1 - sit) : 0);
    const top = { x: side * half * 0.52, y: topY };
    const ankle = { x: side * (half * 0.53 + sit * 0.5) + step, y: foot - 10 - lift - bodyOffset };
    const knee = { x: mix(top.x, ankle.x, 0.53) + side * 0.65 * sit, y: mix(top.y, ankle.y, 0.53) - 7 * sit };
    const thigh = half * 0.48,
      kneeHalf = half * 0.44,
      ankleHalf = half * 0.41;
    return { side, top, knee, ankle, thigh, kneeHalf, ankleHalf, soleY: foot - lift - bodyOffset };
  });
  return { sit, hem, foot, waist, half, hipY, walking, bodyOffset, legs };
}
function drawPaperTrousers(
  c: CanvasRenderingContext2D,
  col: ReturnType<typeof colors>,
  g: ReturnType<typeof actorTrouserGeometry>,
) {
  // Slightly darker, flat paper layers rather than thick cylindrical limbs.
  const pants = col.dark,
    edge = shade(pants, 0.13),
    shoe = col.sporty ? '#d9d7ce' : '#27282d';
  const { half, hipY, hem } = g;
  for (const leg of g.legs) {
    const { side, top, knee, ankle, thigh, kneeHalf, ankleHalf, soleY } = leg;
    const l = ankle.x - ankleHalf - 1.1 - (side === -1 ? 1 : 0),
      r = ankle.x + ankleHalf + 1.1 + (side === 1 ? 1 : 0);
    // Small rounded shoe, with its upper edge hidden beneath the trouser hem.
    path(
      c,
      `M ${l + 2} ${ankle.y - 3} H ${r - 2} Q ${r + 1} ${soleY - 5} ${r} ${soleY - 2} Q ${r} ${soleY} ${r - 3} ${soleY} H ${l + 3} Q ${l} ${soleY} ${l} ${soleY - 2} Q ${l - 1} ${soleY - 5} ${l + 2} ${ankle.y - 3} Z`,
      shoe,
      shade(shoe, 0.2),
      0.7,
    );
    // One continuous leg contour. A short curve at the knee follows the pose
    // without adding a circular joint that protrudes through the silhouette.
    const fill = side === 1 ? pants : shade(pants, g.walking ? 0.05 : 0.015);
    path(
      c,
      `M ${top.x - thigh} ${top.y} Q ${mix(top.x, knee.x, 0.5) - mix(thigh, kneeHalf, 0.5)} ${mix(top.y, knee.y, 0.5)} ${knee.x - kneeHalf} ${knee.y} Q ${mix(knee.x, ankle.x, 0.5) - mix(kneeHalf, ankleHalf, 0.5)} ${mix(knee.y, ankle.y, 0.5)} ${ankle.x - ankleHalf} ${ankle.y + 1} L ${ankle.x + ankleHalf} ${ankle.y + 1} Q ${mix(knee.x, ankle.x, 0.5) + mix(kneeHalf, ankleHalf, 0.5)} ${mix(knee.y, ankle.y, 0.5)} ${knee.x + kneeHalf} ${knee.y} Q ${mix(top.x, knee.x, 0.5) + mix(thigh, kneeHalf, 0.5)} ${mix(top.y, knee.y, 0.5)} ${top.x + thigh} ${top.y} Z`,
      fill,
      edge,
      0.55,
    );
    // Single subtle crease; no bulky cuff, knee pad or anatomical shading.
    if (!col.sporty) line(c, `M ${knee.x} ${knee.y + 8} L ${ankle.x} ${ankle.y - 5}`, tint(fill, 0.07), 0.75);
  }
  // Pelvis joins both legs from behind the coat. It stays inside the
  // garment's waist even with the existing maximum torso lean of 0.10 rad.
  path(c, `M ${-half} ${hipY - 4} H ${half} L ${half} ${hem + 3} Q 0 ${hem + 7} ${-half} ${hem + 3} Z`, pants);
}
export function drawPaperActor(a: PaperActorParams) {
  const { ctx: c, dna: d, brand: b, x, y, scale: s, pose: p, timeSec: t, lookDir: dir = 1 } = a;
  const col = colors(d, b);
  const trousers = actorTrouserGeometry(d, p);
  const { sit, hem, hipY, walking, bodyOffset } = trousers;
  const actorY = y + bodyOffset * s;
  const supportY = y + trousers.foot * s;

  // Contact shadow
  c.save();
  c.fillStyle = sit > 0.6 ? 'rgba(20,18,16,.14)' : 'rgba(20,18,16,.24)';
  c.beginPath();
  c.ellipse(x + 3 * s, supportY + 1 * s, trousers.waist * 0.85 * s, (sit > 0.6 ? 3 : 6) * s, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.save();
  c.translate(x, actorY);
  c.scale(s * dir, s);

  drawPaperTrousers(c, col, trousers);

  const phase = (Math.abs(d.dnaSeed)%17)*.27;
  const breath = Math.sin(t*2.65+phase);
  const emphasis = a.mouthOpen ? 1 : 0;
  const lean = Math.max(-.16,Math.min(.16,p.torsoLean+(sit?-.015:0)+.021*breath+.022*emphasis));
  const pivot = hipY;
  const target = (q: Pt) => actorLocalTarget(q, x, actorY, s, dir, lean, pivot);

  c.translate(0, pivot);
  c.rotate(lean);
  c.translate(0, -pivot);

  const shoulder = southParkActorShoulder(d);
  const shoulderX = shoulder.x;
  const backEnd = a.backHandTarget
    ? target(a.backHandTarget)
    : {
        x: -shoulderX - 10 + Math.sin(p.armBackAngle) * 18 - breath*4,
        y: hem + 7 - 16 * sit + Math.sin(p.walkPhase) * 2 * (walking ? 1 : 0),
      };

  const cycle=(t+phase*.3)%2.84;
  const blink=a.blink??(cycle>1.37&&cycle<1.54 || (d.dnaSeed%3===0&&cycle>1.7&&cycle<1.82));
  const mood = moodFromSmile(p.smile);
  const glance=(t+phase*.32)%3.4;
  const gaze=dir*(a.gaze??(glance<1.25?4:glance<1.72?-3:glance<2.35?0:4))/5;
  const mouthOpen: 0 | 1 | 2 =
    a.mouthOpen !== undefined ? a.mouthOpen : p.mouthOpen >= 0.75 ? 2 : p.mouthOpen >= 0.3 ? 1 : 0;

  const identityPart = (part: 'backHair' | 'outfit' | 'face') => {
    c.save();
    c.scale(dir, 1);
    if (part !== 'outfit') {
      // Keep the neck anchored to the collar as the head turns.
      c.translate(gaze*2.6,64+2.1*breath+emphasis*1.6);
      c.rotate((p.headNod+.042*breath+.031*Math.sin(t*5.3+phase)+.044*emphasis)*dir);
      c.scale(.97,.97);
      c.translate(0, -62);
    }
    drawActorAppearancePart({ ctx: c, dna: d, brand: b, part, mood, hem, blink, gaze, mouthOpen });
    c.restore();
  };

  identityPart('backHair');
  if (!a.backHandTarget) {
    sleeve(c, { x: -shoulderX, y: shoulder.y }, backEnd, col, d, !!a.omitBackHand, -1);
  }

  identityPart('outfit');
  identityPart('face');

  if (a.backHandTarget) {
    sleeve(c, { x: -shoulderX, y: shoulder.y }, backEnd, col, d, !!a.omitBackHand, -1);
  }

  let end = {
    x: shoulderX + 10 + Math.sin(p.armFrontAngle) * 20 + 5*breath,
    y: hem + 7 - 14 * sit + 4*breath - emphasis*8,
  };
  if (a.gesture !== undefined) {
    end = { x: shoulderX + 12 + 16 * a.gesture, y: hem - 9 - 43 * a.gesture + 6*breath - 6*emphasis };
  }
  if (a.handTarget) end = target(a.handTarget);

  sleeve(c, { x: shoulderX, y: shoulder.y }, end, col, d, !!a.omitHand, 1);
  c.restore();
}

// Exports de compatibilidade mantidos intactos
export function drawCoach25D(a: {
  ctx: CanvasRenderingContext2D;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  x: number;
  footY: number;
  scale: number;
  pose: RigPose;
  timeSec: number;
  lookDir?: 1 | -1;
  handshakeTarget?: Pt;
}) {
  drawPaperActor({
    ...a,
    y: a.footY - 265 * a.scale + 40 * a.scale * a.pose.sitBlend,
    handTarget: a.handshakeTarget,
  });
}

export function drawPresidentOverShoulder25D(a: {
  ctx: CanvasRenderingContext2D;
  dna: NormalizedCharacterDNA;
  brand: ClubBrandInfo;
  x: number;
  y: number;
  scale: number;
  pose: RigPose;
  timeSec: number;
}) {
  drawPaperActor({ ...a, y: a.y - 225 * a.scale, lookDir: -1 });
}

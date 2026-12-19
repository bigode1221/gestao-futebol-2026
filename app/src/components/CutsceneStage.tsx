import { FilmOverlay } from './FilmOverlay';
import { backdrop, closingDoor, rain } from '../engine/cutscene/locations';
import {
  chair,
  table,
  documentOnTable,
  foreground,
  microphone,
  paintProp,
  type PropKind,
} from '../engine/cutscene/props';
import { filmShade, glow, gradient, label, rect, zoom } from '../engine/cutscene/career/art';
import type { VenuePlan } from '../engine/venue/model';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { normalizeAvatarConfig, type NormalizedCharacterDNA } from '../engine/characterDNA';
import { getLoadedBadgeImage, type ClubBrandInfo } from '../engine/characterTextures';
import type { AvatarConfig } from '../engine/types';
import { clearCutsceneActorSprites } from '../engine/cutscene/actorAppearance';
import { playCutsceneSound } from '../engine/cutscene/audio';
import { shotAt, greetingAt, gripAt, type CutsceneStageConfig } from '../engine/cutscene/scenes';
import {
  drawPaperActor,
  joinedHands,
  mitten,
  type PaperActorParams,
  evaluateClipPose,
  clamp,
  ease,
  mix,
  path,
  line,
  oval,
  box,
  type RigPose,
  type ActorClip,
} from '../engine/cutscene/rig';

export interface CutsceneStageProps {
  config: CutsceneStageConfig;
  coachAvatar: AvatarConfig;
  coachName: string;
  presidentAvatar?: AvatarConfig;
  presidentName?: string;
  brand: ClubBrandInfo;
  filmOptions?:import('../engine/moments').FilmOptions;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onDone: () => void;
  conversation?: React.ReactNode;
  pressAction?: import('../engine/types').PressTone | 'rude';
  conversationMood?: 'confident' | 'neutral' | 'pressured';
  venue?: VenuePlan;
}

const INK = '#111928';

type Frame = Parameters<typeof renderCutsceneFrame>[0];
type ActorDNA = NormalizedCharacterDNA;
function pose(t: number, smile = 0.35, nod = 0, sit = false, walk = false): RigPose {
  return {
    ...evaluateClipPose(walk ? 'walk' : sit ? 'sit' : 'idle', t),
    smile,
    headNod: walk ? nod : nod + 0.012 * Math.sin(t * 2.5),
  };
}

function talkFrame(t: number, active: boolean): 0 | 1 | 2 {
  if (!active) return 0;
  const step = Math.floor(t * 7.2) % 7;
  return step === 1 || step === 4 ? 2 : step === 2 || step === 5 ? 1 : 0;
}

function actor(
  c: CanvasRenderingContext2D,
  d: ActorDNA,
  b: ClubBrandInfo,
  x: number,
  y: number,
  s: number,
  t: number,
  smile = 0.35,
  dir: 1 | -1 = 1,
  extra: Partial<PaperActorParams> = {},
) {
  drawPaperActor({
    ctx: c,
    dna: d,
    brand: b,
    x,
    y,
    scale: s,
    timeSec: t,
    lookDir: dir,
    pose: pose(t, smile),
    ...extra,
  });
}

function camera(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.translate(480, 270);
  c.scale(s, s);
  c.translate(-x, -y);
}

function flashAt(f: Frame, reduced: boolean) {
  return reduced||f.softLight
    ? 0
    : Math.max(
        0,
        ...f.config.soundCueAtMs
          .filter((q) => q.sound === 'flash')
          .map((q) => clamp(1 - Math.abs(f.clampedMs - q.at) / 100)),
      );
}

function forePress(c: CanvasRenderingContext2D, f: Frame, reduced: boolean) {
  const flash = flashAt(f, reduced);
  foreground(c, 55, 522, 1, flash);
  foreground(c, 915, 525, -1, flash * 0.75);
}

function handshake(c: CanvasRenderingContext2D, f: Frame, g: ReturnType<typeof gripAt>, mood = 0.65) {
  const { coachDNA: d, presDNA: p, brand: b } = f;
  const t = f.clampedMs / 1000;
  const y = 158,
    s = 1.55,
    x1 = 325,
    x2 = 635;
  const anchor = { x: 480, y: 359 + g.shake };
  if (!p) {
    actor(c, d, b, 480, 155, 1.95, t, mood, 1, { gesture: 0.45 * ease(g.reach), pose: pose(t, mood) });
    return;
  }
  const angle = -0.1,
    scale = 1.38;
  const dx = 18 * scale * Math.cos(angle),
    dy = 18 * scale * Math.sin(angle);
  const ls = { x: anchor.x - dx, y: anchor.y - dy };
  const rs = { x: anchor.x + dx, y: anchor.y + dy };
  const left = { x: mix(x1 + 66 * s, ls.x, g.reach), y: mix(y + 151 * s, ls.y, g.reach) };
  const right = { x: mix(x2 - 66 * s, rs.x, g.reach), y: mix(y + 151 * s, rs.y, g.reach) };
  actor(c, d, b, x1, y, s, t, mood, 1, { handTarget: left, omitHand: g.locked, pose: pose(t, mood, 0.025 * g.reach) });
  actor(c, p, b, x2, y, s, t + 0.67, mood, -1, {
    handTarget: right,
    omitHand: g.locked,
    pose: pose(t + 0.67, mood, -0.025 * g.reach),
  });
  if (g.locked) joinedHands(c, anchor, d.skinColor, p.skinColor, scale);
}

function propSockets(kind: PropKind, x: number, y: number, s: number) {
  const sockets: Record<PropKind, readonly [number, number]> = {
    jersey: [77, -40],
    box: [73, 3],
    trophy: [72, -23],
    scarf: [85, 0],
  };
  const [dx, dy] = sockets[kind];
  return {
    left: { x: x - dx * s, y: y + (kind === 'trophy' ? -9 : dy) * s },
    right: { x: x + dx * s, y: y + dy * s },
  };
}

function pressGlass(c: CanvasRenderingContext2D, x: number, y: number, tilt: number) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  path(c, 'M -21 -23 L -17 20 Q 0 26 17 20 L 21 -23 Z', '#c6eff8cc', INK, 3);
  const rise=16*Math.tan(tilt);
  path(c, 'M-17 '+(-6+rise)+' L-14 15 Q0 20 14 15 L17 '+(-6-rise)+'Z','#50b9e7','#2982ab',1.2);
  c.save();c.translate(0,-6);c.rotate(-tilt);
  oval(c,0,0,17/Math.cos(tilt),3,'#baf3ff');c.restore();
  box(c, -10, -10, 12, 12, 3, '#fff9d7bb', '#fef3c7', 1);
  box(c, 3, -7, 10, 10, 2, '#fff9d799');
  oval(c, 0, -23, 21, 5, '#e0f2fe88', INK, 2);
  line(c, 'M -15 -16 L -13 8', '#fff', 2.5);
  c.restore();
}

function pressFist(c: CanvasRenderingContext2D, x: number, y: number, skin: string, amount: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.11);
  box(c, -8, -17 - 42 * amount, 16, 41 + 42 * amount, 8, skin, INK, 3);
  box(c, -22, -12, 44, 36, 13, skin, INK, 3);
  for (const i of [-20, 7]) box(c, i, -16, 14, 21, 7, skin, INK, 2.5);
  box(c, -26, -2, 26, 14, 7, skin, INK, 2.5);
  c.restore();
}

function heldProp(
  c: CanvasRenderingContext2D,
  f: Frame,
  kind: PropKind,
  x: number,
  y: number,
  s: number,
  px: number,
  py: number,
  ps: number,
  smile: number,
  t: number,
  walk = false,
) {
  const { coachDNA: d, brand: b } = f;
  const p = pose(t, smile, kind === 'box' ? 0.07 : 0, false, walk);
  if (walk) py += p.hipOffsetY * s;
  else {
    const cheer=kind==='trophy'||kind==='scarf';
    const pulse=Math.sin(t*(cheer?5.8:3.4));
    px+=Math.sin(t*2.9)*(cheer?13:5);
    py+=pulse*(cheer?12:4);
    if(cheer)p.mouthOpen=pulse<.2?1:.45;
  }
  const grip = propSockets(kind, px, py, ps);
  actor(c, d, b, x, y, s, t, smile, 1, {
    pose: p,
    backHandTarget: grip.left,
    handTarget: grip.right,
    omitHand: true,
    omitBackHand: true,
  });
  paintProp(c, kind, px, py, ps, b);
  mitten(c, grip.left, d.skinColor, -1, -0.12);
  mitten(c, grip.right, d.skinColor, 1, 0.12);
}

function confetti(c: CanvasRenderingContext2D, b: ClubBrandInfo, seed: number, t: number, front: boolean) {
  if (t <= 0) return;
  let n = seed >>> 0;
  const rand = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  for (let i = 0; i < 156; i++) {
    const x = rand() * 1040 - 40,
      y = rand() * 390 - 220,
      v = 55 + rand() * 95,
      phase = rand() * 7;
    const col = [b.primaryColor, b.secondaryColor, '#facc15', '#ffffff'][i % 4];
    const r = rand();
    if ((i % 3 === 0) !== front) continue;
    const yy = y + t * v;
    if (yy > 550 || yy < 0) continue;
    const xx = x + Math.sin(t * 2 + phase) * 24;
    if (front && xx > 300 && xx < 660 && yy < 420) continue;
    c.save();
    c.translate(xx, yy);
    c.rotate(phase + t * (r - 0.5) * 4);
    rect(c, -5, -2.5, 10, 5, col, 1);
    c.restore();
  }
}

const supporterDNAs = [
  normalizeAvatarConfig({
    gender: 'male',
    age: 36,
    skinColor: '#e2b28b',
    hairColor: '#3e342e',
    hairStyle3D: 'raspado',
    beardStyle3D: 'curta',
    glassesStyle3D: 'sem',
    outfitStyle3D: 'polo_clube',
    suitPalette: 'clube',
    dnaSeed: 4101,
  }),
  normalizeAvatarConfig({
    gender: 'male',
    age: 55,
    skinColor: '#c69977',
    hairColor: '#b7ad96',
    hairStyle3D: 'calvo_entradas',
    beardStyle3D: 'sem',
    glassesStyle3D: 'sem',
    outfitStyle3D: 'polo_clube',
    suitPalette: 'clube',
    dnaSeed: 4102,
  }),
];

function renderEvent(c: CanvasRenderingContext2D, f: Frame, reduced: boolean) {
  const { config: k, coachDNA: d, presDNA: p, brand: b, clampedMs: ms } = f;
  const short = k.isShort;
  const t = reduced ? 0 : (f.dialogueTime ?? ms / 1000);
  const u = clamp(ms / k.durationMs);
  const shot = shotAt(k.id, short, ms);
  const motion = reduced ? 0 : 1;

  switch (k.id) {
    case 'board_departure': {
      const agreement = k.context?.meetingOutcome === 'agreement';
      if (shot === 'exit' || (!agreement && !short && ms >= 1350)) {
        backdrop(c, 'passage', b, t);
        actor(c, d, b, 460 + u * 36, 148, 1.28, t, agreement ? 0.68 : -0.65, 1, {
          pose: pose(t, agreement ? 0.68 : -0.65, agreement ? 0 : 0.05, false, !reduced),
          gaze: 5,
        });
        return;
      }
      backdrop(c, 'office', b, t);
      if (agreement && (shot === 'greeting' || short)) {
        const g = short ? gripAt(ms, 30, 240, 560, 820) : gripAt(ms, 1360, 1590, 1970, 2230);
        handshake(c, f, reduced ? { ...g, shake: 0 } : g, 0.72);
        c.save();
        c.translate(0, 100);
        table(c);
        c.restore();
        return;
      }
      if (shot === 'reaction') {
        camera(c, 480, 250, 1.07);
        actor(c, agreement && p ? p : d, b, 480, 164, 2.05, t, agreement ? 0.55 : -0.75, 1, {
          pose: pose(t, agreement ? 0.55 : -0.75, 0.06 * ease(ms / 550), true),
        });
        table(c);
        documentOnTable(c, b, t);
        return;
      }
      if (agreement) {
        actor(c, d, b, 330, mix(186, 155, ease((ms - 650) / 550)), 1.55, t, 0.55);
        if (p) actor(c, p, b, 630, 155, 1.55, t + 0.4, 0.6, -1);
        c.save();
        c.translate(0, 100);
        table(c);
        c.restore();
        return;
      }
      const hit = short ? 350 : 940;
      const anticip = ease((ms - hit + 230) / 230);
      const release = ease((ms - hit) / 270);
      const hand = {
        x: 545,
        y:
          ms < hit
            ? mix(345, 285, ease((ms - hit + 250) / 125)) * (1 - ease((ms - hit + 125) / 125)) +
              390 * ease((ms - hit + 125) / 125)
            : mix(390, 350, release),
      };
      actor(c, d, b, 435, 162, 1.85, t, -0.8, 1, {
        handTarget: hand,
        omitHand: true,
        pose: pose(t, -0.8, 0.07 * anticip),
        mouthOpen: ms >= hit && ms < hit + 350 ? 2 : 0,
      });
      if (p) actor(c, p, b, 715, 180, 1.2, t + 0.8, -0.4, -1);
      table(c);
      documentOnTable(c, b, t);
      mitten(c, hand, d.skinColor, 1, ms >= hit ? 0 : 0.2);
      return;
    }
    case 'club_presentation': {
      if (shot === 'entry') {
        backdrop(c, 'media', b, t);
        actor(c, d, b, 480, 148, 1.28, t, 0.72, 1, { pose: pose(t, 0.72, 0, false, !reduced) });
        return;
      }
      backdrop(c, 'presentation', b, t);
      const two = shot === 'action' && !!p;
      const x = two ? 365 : 480,
        y = two ? 160 : 184,
        s = two ? 1.55 : 1.8;
      const lift = short ? ease(ms / 650) : ease((ms - 1650) / 1100);
      const down = short ? 0 : ease((ms - 4250) / 650);
      if (two && p) actor(c, p, b, 720, 175, 1.45, t + 0.6, 0.7, -1, { gesture: 0.1 });
      if (shot === 'object') camera(c, 480, 339, 1.73);
      heldProp(c, f, 'jersey', x, y, s, x, y + mix(235, 162, lift) + down * 25, 1.37, 0.85, t);
      forePress(c, f, reduced);
      return;
    }
    case 'coach_dismissal': {
      const sad = k.context?.departureReason === 'contract_end' ? -0.25 : -0.85;
      if (shot === 'door') {
        backdrop(c, 'passage', b, t);
        closingDoor(c, b, reduced ? 1 : ease((ms - 4400) / 160));
        return;
      }
      if (shot === 'reaction') {
        backdrop(c, 'office', b, t);
        actor(c, d, b, 480, 198, 2.0, t, sad, 1, { pose: pose(t, sad, 0.09 * ease(ms / 800), true), gaze: 1 });
        table(c);
        documentOnTable(c, b, t);
      } else {
        const walk = shot === 'exit';
        if (walk) backdrop(c, 'passage', b, t);
        else backdrop(c, 'office', b, t);
        const x = 480 + (walk ? u * 35 : 0);
        if (walk) heldProp(c, f, 'box', x, 148, 1.28, x, 304, 0.7, sad, t, !reduced);
        else heldProp(c, f, 'box', x, 170, 1.82, x, 395, 1.0, sad, t);
      }
      rect(c, -1000, -1000, 2960, 2540, 'rgba(28,53,77,.14)');
      return;
    }
    case 'season_celebration': {
      backdrop(c, 'stadium', b, t, f.venue);
      const kind = k.context?.achievement === 'promotion' ? 'scarf' : 'trophy';
      const start = short ? 0 : 1650;
      const lift = ease((ms - start) / (short ? 700 : 1300));
      const confT = Math.max(0, (ms - (short ? 350 : 1750)) / 1000);
      if (!reduced) confetti(c, b, k.seed ?? 77, confT, false);
      if (shot === 'reaction') {
        actor(c, d, b, 480, 202, 2.0, t, 1, 1, { gesture: 0.5, pose: pose(t, 1, -0.04), mouthOpen: 2 });
      } else {
        const y = kind === 'trophy' ? mix(386, 269, lift * lift) : mix(380, 326, lift);
        const x = kind === 'trophy' ? mix(480, 563, lift) : 480;
        const ax = kind === 'trophy' ? mix(480, 402, lift) : 480;
        const ay = kind === 'trophy' ? mix(188, 197, lift) : 199;
        const s = kind === 'trophy' ? 1.73 : 1.85;
        if (shot === 'reverse' && p) actor(c, p, b, 155, 195, 1.45, t + 0.55, 0.9, 1, { gesture: 0.5 });
        heldProp(c, f, kind, ax, ay, s, x, y, kind === 'trophy' ? 1.04 : 1.53, 1, t);
      }
      if (!reduced) confetti(c, b, k.seed ?? 77, confT, true);
      return;
    }
    case 'season_crisis': {
      backdrop(c, 'office', b, t);
      rain(c, reduced ? 0 : t);
      const rev = shot === 'reverse';
      if (rev) camera(c, 480, 258, 1.32);
      chair(c, 480, 322, 1.7);
      actor(c, d, b, 480, 190, 1.95, t, -0.88, rev ? -1 : 1, {
        pose: pose(t, -0.88, mix(0, 0.14, ease(u)), true),
        handTarget:{x:611-21*ease(t),y:366-130*ease((t-.54)/.74)+9*Math.sin(4*t)},
        gaze: rev ? 5 : 0,
      });
      table(c);
      documentOnTable(c, b, t);
      rect(c, -1000, -1000, 2960, 2540, 'rgba(32,53,77,.18)');
      return;
    }
    case 'supporters_meeting': {
      const training = k.context?.supportersLocation === 'training';
      backdrop(c, training ? 'training' : 'office', b, t);
      const a = training ? supporterDNAs[0] : (p ?? supporterDNAs[0]);
      const a2 = supporterDNAs[1];
      const firm = k.context?.supportersTone !== 'dialogue';
      const m = firm ? -0.55 : -0.15;
      const talking = !reduced && (f.dialogueTime !== undefined || shot==='meeting');

      if (shot === 'entry') {
        actor(c, d, b, 480, 148, 1.28, t, -0.2, 1, { pose: pose(t, -0.2, 0.02, false, !reduced) });
        return;
      }
      if (shot === 'action') {
        actor(c, a, b, 480, 192, 1.95, t, m, 1, {
          gesture: 0.35 + motion * 0.22 * Math.sin(t * 4),
          pose: pose(t, m),
          mouthOpen: talkFrame(t, !reduced),
        });
        if (training) actor(c, a2, b, 785, 220, 1.25, t + 0.52, -0.15, -1);
        else table(c);
        return;
      }
      if (shot === 'reverse') {
        actor(c, d, b, 480, 195, 2.0, t, -0.4, -1, {
          pose: pose(t, -0.4, 0.08 * ease((ms - (short ? 700 : 1650)) / 430), !training),
        });
        path(c, 'M -300 540 Q -80 310 130 435 L 230 620 H -300 Z', '#334b45', INK, 2.4);
        if (!training) table(c);
        return;
      }
      actor(c, d, b, 310, 178, 1.6, t, -0.35, 1, {
        gesture: reduced ? 0.1 : 0.18 + 0.12 * Math.sin(t * 2),
        pose: pose(t, -0.35, reduced ? 0 : 0.035 * Math.sin(t * 1.6), !training),
      });
      actor(c, a, b, 650, 172, 1.56, t + 0.37, m, -1, {
        gesture: 0.35,
        mouthOpen: talkFrame(t, talking),
      });
      if (training) {
        actor(c, a2, b, 845, 213, 1.05, t + 0.55, -0.3, -1);
      } else {
        table(c);
        documentOnTable(c, b, t);
      }
      return;
    }
    case 'ambient_vignette': {
      backdrop(c, 'office', b, t);
      const v = k.context?.vignette ?? 'blink';
      const e = Math.sin(Math.PI * u);
      actor(c, d, b, 480, 205, 1.98, t, v === 'sigh' ? -0.55 : 0.35, 1, {
        blink: v === 'blink' && u > 0.36 && u < 0.53,
        gaze: v === 'glance' ? mix(4, -4, e) : 4,
        handTarget:v==='wave'?{x:605+27*Math.sin(u*17),y:376-214*e}:undefined,
        gesture: v === 'wave' ? 0.6 * e : 0,
        pose: pose(t, v === 'sigh' ? -0.55 : 0.35, v === 'sigh' ? 0.1 * e : 0),
      });
      return;
    }
    default:
      return;
  }
}

export function renderCutsceneFrame(params: {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  config: CutsceneStageConfig;
  softLight?:boolean;
  clampedMs: number;
  coachDNA: NormalizedCharacterDNA;
  coachName: string;
  coachPose: RigPose;
  coachXNorm: number;
  coachClip: ActorClip;
  presDNA: NormalizedCharacterDNA | null;
  presidentName?: string;
  presPose: RigPose;
  presXNorm: number;
  presClip: ActorClip;
  brand: ClubBrandInfo;
  dialogueTime?: number;
  pressAction?: CutsceneStageProps['pressAction'];
  actionSeconds?: number;
  venue?: VenuePlan;
}) {
  const { ctx: c, w, h, config, coachDNA: d, presDNA: p, brand: b } = params;
  const board = config.id === 'board_arrival';
  const short = config.isShort;
  const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const ms = reduced && params.dialogueTime === undefined ? config.durationMs * 0.65 : params.clampedMs;
  const shot = shotAt(config.id, short, ms);
  const sec = reduced ? 0 : (params.dialogueTime ?? ms / 1000);
  const dialogue = params.dialogueTime !== undefined;
  const sidePress = config.id === 'press_arrival' && dialogue;
  const ambient = config.id === 'ambient_vignette';
  const cover = Math.max(w / 960, h / 540);
  const z = dialogue ? Math.min(cover, w / (sidePress ? 410 : 550)) : cover;
  if (z < cover) rect(c, 0, 0, w, h, '#070d19');
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(z, z);
  c.translate(-480, -270);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.save();
  if (dialogue) {
    if (sidePress) zoom(c, 1.04, 480, 260);
  } else if (!ambient && !reduced) {
    const travel = ease(ms / config.durationMs);
    const push = shot === 'entry' ? 0.12 * ease(ms / 1200) : 0.045 * travel;
    zoom(c, 1 + push, 480, 232);
  }

  if (config.id !== 'board_arrival' && config.id !== 'press_arrival') {
    renderEvent(c, reduced ? { ...params, clampedMs: ms } : params, reduced);
  } else if (board && shot === 'entry' && !short && ms >= 850 && p && config.actors.presidentPresent) {
    backdrop(c, 'office', b, sec);
    actor(c, p, b, 570, 195, 1.98, sec + 0.4, 0.48, -1, { gesture: 0.22 * ease((ms - 850) / 280) });
    path(c, 'M-5 540 V130 Q140 126 175 243 Q187 338 133 351 Q278 383 309 540Z', '#0b1121');
  } else if (shot === 'entry') {
    const t = reduced ? 0.65 : clamp(ms / (board ? 1250 : 1180));

    backdrop(c, board ? 'passage' : 'media', b, sec);
    const walkPose = {
      ...evaluateClipPose(reduced ? 'idle' : 'walk', sec),
      smile: config.context?.mood === 'pressured' ? -0.5 : 0.45,
    };
    drawPaperActor({
      ctx: c,
      dna: d,
      brand: b,
      x: 448 + t * 36,
      y: 148,
      scale: 1.28,
      pose: walkPose,
      timeSec: sec,
      lookDir: 1,
      gaze: 5,
    });
    if (!board && ms > 800) foreground(c, 105, 525, 1, flashAt(params, !!reduced));
  } else if (shot === 'greeting' && p && config.actors.presidentPresent) {
    backdrop(c, 'office', b, sec);
    const g = greetingAt(short, ms);
    handshake(
      c,
      reduced ? { ...params, clampedMs: ms } : params,
      reduced ? { ...g, shake: 0 } : g,
      config.context?.mood === 'pressured' ? 0.15 : 0.65,
    );
    c.save();
    c.translate(0, 100);
    table(c);
    c.restore();
  } else if (board) {
    backdrop(c, 'office', b, sec);
    const has = !!p && config.actors.presidentPresent;
    const t = reduced ? 1 : ease((ms - (short ? 790 : 3050)) / 400);
    const y = mix(162, 180, t);
    const s = has ? 1.54 : 1.9;
    const x = has ? 325 : 480;
    const talkingPres = !reduced && (params.dialogueTime !== undefined || ms>3200);
    chair(c, x, y + 133, 1.4);
    if (has) chair(c, 635, y + 133, 1.4);
    drawPaperActor({
      ctx: c,
      dna: d,
      brand: b,
      x,
      y,
      scale: s,
      pose: pose(sec, config.context?.mood === 'pressured' ? -0.5 : 0.45, 0.015, true),
      timeSec: sec,
      lookDir: 1,
      gesture: reduced ? 0.12 : 0.18 + 0.13 * Math.sin(sec * 2),
    });
    if (p && has) {
      drawPaperActor({
        ctx: c,
        dna: p,
        brand: b,
        x: 635,
        y: y - 5,
        scale: s,
        pose: pose(
          sec + 0.6,
          config.context?.mood === 'pressured' ? -0.6 : config.context?.mood === 'confident' ? 0.65 : 0.3,
          0.025 * Math.sin(sec * 2),
          true,
        ),
        timeSec: sec + 0.6,
        lookDir: -1,
        gesture: .38+.31*Math.sin(sec*4),
        mouthOpen: talkFrame(sec, talkingPres),
      });
    }
    table(c);
    documentOnTable(c, b, sec);
  } else {
    backdrop(c, 'press', b, sec);
    const t = ease((ms - (short ? 0 : 1180)) / 340);
    const y = mix(178, 192, t);
    chair(c, 480, y + 149, 1.65);
    const moodSmile = config.context?.mood === 'pressured' ? -0.6 : config.context?.mood === 'confident' ? 0.8 : 0.35;
    const beat = reduced ? 0 : sec;
    const action = params.pressAction;
    const elapsed = params.actionSeconds ?? 0;
    const speaking = !!action && elapsed < 4.6;
    const cycle = sidePress ? elapsed % 11 : (ms-1320)/1000;
    const sip = !action&&!reduced&&!short ? ease((cycle-.22)/.64)*(1-ease((cycle-1.44)/.65)):0;
    const tilt = !action&&!reduced&&!short ? ease((cycle-.78)/.27)*(1-ease((cycle-1.26)/.26)):0;
    const rude = action === 'rude' ? (reduced ? 1 : ease(elapsed / 0.42) * (1 - ease((elapsed - 2.4) / 0.55))) : 0;
    const emphasis = speaking && !reduced ? Math.max(0, Math.sin(beat * 5)) : 0;
    const lean = (0.036 * Math.sin(beat * 1.8) + 0.018 * Math.sin(beat * 3.1)) * (1 - sip);
    const glass = { x: mix(342, 459, sip), y: mix(375, 262, sip) - 20 * Math.sin(Math.PI * sip) };
    const hand = {
      x: mix(613 + emphasis * 18, 636, rude),
      y: mix(368 - 39 * emphasis + 4 * Math.sin(beat * 2), 228, rude),
    };
    const pPose = {
      ...evaluateClipPose('sit', beat),
      smile: moodSmile,
      torsoLean: lean + 0.015,
      headNod: 0.045 * Math.sin(beat * 2.1) + 0.06 * tilt + 0.05 * emphasis,
    };
    drawPaperActor({
      ctx: c,
      dna: d,
      brand: b,
      x: 480,
      y,
      scale: 1.94,
      pose: pPose,
      timeSec: beat,
      lookDir: 1,
      gaze: reduced ? 0 : Math.round(4 * Math.sin(beat * 1.15)),
      handTarget: hand,
      omitHand: rude > 0,
      backHandTarget: { x: glass.x - 21, y: glass.y + 3 },
      omitBackHand: true,
      mouthOpen: talkFrame(sec, !reduced && sip<.5 && (sidePress ? speaking : ms > 1500)),
    });
    table(c, true, b);
    pressGlass(c, glass.x, glass.y, 0.66 * tilt);
    mitten(c, { x: glass.x - 21, y: glass.y + 3 }, d.skinColor, -1, -0.18);
    if (rude > 0) pressFist(c, hand.x, hand.y, d.skinColor, rude);

    microphone(c, 368, 344, 1, 'SPN', '#f43f5e');
    microphone(c, 556, 342, -1, 'TV', '#38bdf8');
    rect(c, 381, 405, 198, 33, gradient(c, 381, 405, 579, 438, '#15263e', '#080f1b'), 4);
    rect(c, 381, 435, 198, 3, b.primaryColor);
    label(c, params.coachName.toUpperCase(), 480, 426, 14, '#fff8e3', 181);
    forePress(c, params, reduced);
  }
  c.restore();
  if (!dialogue && (config.id === 'press_arrival' || config.id === 'club_presentation')) {
    const flash = flashAt(params, reduced);
    if (flash) glow(c, 480, 180, 600, '#cfe7ff', 0.41 * flash);
  }
  const fade =
    dialogue || ambient || reduced
      ? 0
      : 1 - Math.min(ms, config.durationMs - ms) / Math.min(290, config.durationMs * 0.13);
  filmShade(c, fade, !dialogue && !ambient);
  c.restore();
}

function sceneCaption(config: CutsceneStageConfig, coach: string, club: string, second: boolean, president?: string) {
  const ctx = config.context;
  if (!second && !config.isShort) {
    switch (config.id) {
      case 'board_arrival':
        return [club, 'A diretoria recebe ' + coach + '.'];
      case 'coach_dismissal':
        return [
          club,
          ctx?.departureReason === 'contract_end' ? 'O contrato chega ao fim.' : 'A diretoria comunica sua decisão.',
        ];
      case 'season_celebration':
        return [club, 'A festa começa na arquibancada.'];
    }
  }
  switch (config.id) {
    case 'board_arrival':
      return [president ?? 'Diretoria', '“Vamos conversar sobre as metas da temporada?”'];
    case 'press_arrival':
      return [club, 'A coletiva vai começar.'];
    case 'board_departure':
      return [
        club,
        ctx?.meetingOutcome === 'agreement'
          ? 'A diretoria e a comissão técnica chegam a um acordo.'
          : 'A reunião termina em clima de tensão.',
      ];
    case 'club_presentation':
      return second ? [coach, '“É uma honra vestir essa camisa.”'] : [club, coach + ' assume o comando da equipe.'];
    case 'coach_dismissal':
      return [
        club,
        ctx?.departureReason === 'contract_end'
          ? coach + ' se despede do clube.'
          : coach + ' deixa o comando da equipe.',
      ];
    case 'season_celebration':
      return [
        club,
        ctx?.achievement === 'promotion'
          ? 'A torcida comemora o acesso!'
          : ctx?.achievement === 'both'
            ? 'Título e acesso na mesma temporada!'
            : 'A taça é nossa!',
      ];
    case 'season_crisis':
      return [
        club,
        ctx?.crisisReason === 'relegation'
          ? 'O rebaixamento está confirmado.'
          : 'A pressão aumenta sobre a comissão técnica.',
      ];
    case 'supporters_meeting':
      return ctx?.supportersLocation === 'training'
        ? [
            'Torcida organizada',
            ctx.supportersTone === 'firm'
              ? '“A gente quer uma reação em campo!”'
              : '“Professor, como a gente sai dessa?”',
          ]
        : [president ?? 'Diretoria', '“O que vai mudar nos próximos jogos?”'];
    case 'ambient_vignette':
      return ['', ''];
  }
}

export const CutsceneStage: React.FC<CutsceneStageProps> = ({
  config,
  coachAvatar,
  coachName,
  presidentAvatar,
  presidentName,
  brand,
  soundEnabled,filmOptions,
  onToggleSound,
  onDone,
  conversation,
  conversationMood,
  pressAction,
  venue,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const done = useRef(false);
  const sound = useRef(soundEnabled);
  const onDoneRef = useRef(onDone);
  const hasConversation = conversation !== undefined;
  const progress = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [secondBeat, setSecondBeat] = useState(false);
  const hold = useRef(false);
  const paused=useRef(false);
  const [isPaused,setPaused]=useState(false);
  const [captions,setCaptions]=useState(filmOptions?.captions!==false);
  const action = useRef(pressAction);
  action.current = pressAction;
  const mood = useRef(conversationMood);
  const latest = useRef(config);
  sound.current = soundEnabled;
  onDoneRef.current = onDone;
  mood.current = conversationMood;
  latest.current = config;

  const coachDNA = useMemo(() => normalizeAvatarConfig(coachAvatar), [coachAvatar]);
  const presDNA = useMemo(() => (presidentAvatar ? normalizeAvatarConfig(presidentAvatar) : null), [presidentAvatar]);
  const stableBrand = useMemo(
    () => brand,
    [brand.name, brand.shortName, brand.primaryColor, brand.secondaryColor, brand.badgeStyle, brand.customBadgeUrl],
  );

  const finish = () => {
    if (done.current || hold.current) return;
    if (hasConversation) {
      hold.current = true;
      setReady(true);
    } else {
      done.current = true;
      onDoneRef.current();
    }
  };

  useEffect(() => {
    if (stableBrand.customBadgeUrl) {
      getLoadedBadgeImage(stableBrand.customBadgeUrl, clearCutsceneActorSprites);
    }
    done.current = false;
    hold.current = false;
    setReady(false);
    setSecondBeat(false);

    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finish();
      return;
    }

    let w = 960,
      h = 540,
      dpr = 1;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      dpr = Math.min(1536 / w, 1200 / h, window.devicePixelRatio || 1);
    };
    resize();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    ro?.observe(canvas);
    window.addEventListener('resize', resize);

    let ms = 0,
      idle = 0,
      last = performance.now(),
      raf = 0,
      lastDraw = 0;
    let previousAction = action.current,
      actionStart = 0;
    const fired = new Set<number>();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const visibility = () => {
      last = performance.now();
    };
    document.addEventListener('visibilitychange', visibility);

    const tick = (now: number) => {
      if (done.current) return;
      if (document.hidden||paused.current&&!hold.current) {
        last = now;
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      const cfg = latest.current;
      if (!hold.current) {
        const previous = ms;
        ms = Math.min(cfg.durationMs, ms + dt);
        if (cfg.durationMs >= 4500 && previous < 2200 && ms >= 2200) setSecondBeat(true);
        for (const [i, cue] of cfg.soundCueAtMs.entries()) {
          if (ms >= cue.at && !fired.has(i)) {
            fired.add(i);
            if (!reducedMotion.matches && ms - cue.at < 150 && (cue.sound !== 'handshake' || presDNA)) {
              playCutsceneSound(cue.sound, sound.current,filmOptions?.volume);
            }
          }
        }
        if (ms >= cfg.durationMs) finish();
      } else {
        idle += dt / 1000;
      }

      const held = hold.current;
      if (previousAction !== action.current) {
        previousAction = action.current;
        actionStart = idle;
        if (previousAction === 'rude') playCutsceneSound('flash', sound.current,filmOptions?.volume);
      }
      const scene = held
        ? {
            ...cfg,
            isShort: false,
            context: { ...cfg.context, mood: mood.current ?? cfg.context?.mood },
            durationMs: 6000,
            soundCueAtMs: [],
          }
        : cfg;
      const at = held ? (cfg.id === 'supporters_meeting' ? 3000 : cfg.id === 'board_arrival' ? 3650 : 1850) : ms;

      if (now - lastDraw >= (held ? 72 : 36) || lastDraw === 0) {
        lastDraw = now;
        const cClip = scene.getCoachClipAt(at);
        const pClip = scene.getPresidentClipAt(at);
        // Resize and repaint in the same frame when the dialogue panel opens.
        if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
        if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
        ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
        renderCutsceneFrame({
          ctx,
          w,
          h,
          config: scene,softLight:filmOptions?.softLight,
          clampedMs: at,
          coachDNA,
          coachName,
          coachPose: evaluateClipPose(cClip.clip, at / 1000),
          coachXNorm: cClip.x,
          coachClip: cClip.clip,
          presDNA,
          presidentName,
          presPose: evaluateClipPose(pClip.clip, at / 1000),
          presXNorm: pClip.x,
          presClip: pClip.clip,
          brand: stableBrand,
          venue,
          pressAction: action.current,
          actionSeconds: idle - actionStart,
          dialogueTime: held ? at / 1000 + idle : undefined,
        });
      }

      if (progress.current) progress.current.style.transform = 'scaleX(' + ms / cfg.durationMs + ')';
      if (!done.current) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hold.current) finish();
    };
    window.addEventListener('keydown', key);

    return () => {
      cancelAnimationFrame(raf);
      clearCutsceneActorSprites();
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [
    config.id,
    config.context?.eventId,
    config.durationMs,
    coachDNA,
    presDNA,
    stableBrand,
    coachName,
    presidentName,
    hasConversation,
    venue,
  ]);

  const lateralHud = ready && hasConversation;
  const lowerTag = config.id === 'press_arrival' ? '● AO VIVO' : '● REUNIÃO';
  const lowerLabel =
    config.id === 'press_arrival'
      ? `SALA DE IMPRENSA · ${coachName}`
      : config.id === 'board_arrival'
        ? `SALA DA PRESIDÊNCIA · ${presidentName ? `${presidentName} & ${coachName}` : coachName}`
        : `${config.title.toUpperCase()} · ${coachName}`;

  const [speaker, caption] = sceneCaption(config, coachName, brand.name ?? brand.shortName, secondBeat, presidentName);
  return (
    <div
      className={`fixed inset-0 z-[120] overflow-hidden select-none bg-black text-white grid place-items-center ${lateralHud ? 'phase3-press-layout' : ''}`}
      style={{ touchAction: 'manipulation' }}
      role="region"
      aria-label={config.title}
    >
      <div
        className={lateralHud ? 'phase3-press-canvas absolute' : 'relative overflow-hidden'}
        style={lateralHud ? undefined : { width: 'min(100vw, 177.77dvh)', containerType: 'inline-size' }}
      >
        <canvas
          ref={ref}
          width={960}
          height={540}
          className={`block w-full ${lateralHud ? 'h-full' : 'aspect-video h-auto'}`}
          aria-hidden
        />
        {!ready && (
          <FilmOverlay
            captions={captions} onCaptions={()=>setCaptions(!captions)}
            paused={isPaused} onPause={()=>{paused.current=!paused.current;setPaused(paused.current)}}
            location={config.title}
            speaker={speaker}
            caption={caption}
            sound={soundEnabled}
            onToggleSound={onToggleSound}
            onSkip={finish}
            skipLabel={hasConversation ? 'Ir ao diálogo' : 'Pular'}
            progress={progress}
          />
        )}
      </div>
      {ready && hasConversation && (
        <>
          <div className="phase3-press-lower">
            <b>{lowerTag}</b>
            <span>{lowerLabel}</span>
          </div>
          <div
            className="phase3-press-header absolute top-0 flex justify-between items-center gap-2 px-3 py-1.5"
            style={{ paddingTop: 'max(6px,env(safe-area-inset-top))' }}
          >
            <b className="text-xs tracking-wide truncate">{config.title}</b>
            <button
              type="button"
              onClick={onToggleSound}
              className="rounded-full bg-black/50 p-2"
              aria-label={soundEnabled ? 'Silenciar' : 'Ativar som'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
          <div
            className="phase3-press-panel absolute overflow-y-auto overscroll-contain px-3 pt-2"
            style={{ paddingBottom: 'max(8px,env(safe-area-inset-bottom))' }}
          >
            {conversation}
          </div>
        </>
      )}
    </div>
  );
};

import { getLoadedBadgeImage } from '../characterTextures';
import type {PortraitMood} from '../portrait2DRenderer';
import {renderSouthParkActorPart, type SouthParkActorPartOptions} from './southParkRenderer';

const LEFT = -132,
  TOP = -148,
  WIDTH = 264,
  HEIGHT = 344,
  DPR = 1.5;
const LIMIT = 36;
const sprites = new Map<string, HTMLCanvasElement>();

export function moodFromSmile(smile: number): PortraitMood {
  return smile >= 0.55 ? 'feliz' : smile <= -0.45 ? 'tenso' : smile <= -0.12 ? 'serio' : 'neutro';
}

export function clearCutsceneActorSprites() {
  for (const sprite of sprites.values()) {
    sprite.width = 1;
    sprite.height = 1;
  }
  sprites.clear();
}

export function drawActorAppearancePart(options: SouthParkActorPartOptions) {
  const { ctx, dna, brand, part, mood, hem, blink, gaze, mouthOpen } = options;
  const direction = (gaze ?? 0) < -0.25 ? -1 : (gaze ?? 0) > 0.25 ? 1 : 0;
  const talkState: 0 | 1 | 2 = mouthOpen === 2 ? 2 : mouthOpen === 1 ? 1 : 0;
  const stable: SouthParkActorPartOptions = {
    ...options,
    gaze: direction,
    hem: Math.round(hem),
    mouthOpen: talkState,
  };

  if (typeof document === 'undefined') {
    renderSouthParkActorPart(stable);
    return;
  }

  const customBadgeReady = part === 'outfit' && Boolean(getLoadedBadgeImage(brand.customBadgeUrl));
  const key = JSON.stringify([
    'paper',
    part,
    dna,
    part === 'outfit'
      ? [
          brand.primaryColor,
          brand.secondaryColor,
          brand.shortName,
          brand.badgeStyle,
          brand.customBadgeUrl ?? '',
          customBadgeReady,
          stable.hem,
        ]
      : null,
    part === 'face' ? [mood, !!blink, direction, talkState] : null,
  ]);

  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = Math.ceil(WIDTH * DPR);
    sprite.height = Math.ceil(HEIGHT * DPR);
    const paint = sprite.getContext('2d');
    if (!paint) {
      renderSouthParkActorPart(stable);
      return;
    }
    paint.setTransform(DPR, 0, 0, DPR, -LEFT * DPR, -TOP * DPR);
    renderSouthParkActorPart({ ...stable, ctx: paint });
    // Bake the key light into the transparent sprite once per expression.
    const light = part === 'outfit'
      ? paint.createLinearGradient(-82, 0, 82, 0)
      : paint.createLinearGradient(-58, -26, 54, 16);
    light.addColorStop(0, '#ffd79a52');
    light.addColorStop(0.32, '#ffd79a0d');
    light.addColorStop(0.64, '#0b122814');
    light.addColorStop(0.95, '#040a2361');
    light.addColorStop(1, '#a9d8ff49');
    paint.globalCompositeOperation = 'source-atop';
    paint.fillStyle = light;
    paint.fillRect(LEFT, TOP, WIDTH, HEIGHT);
    if (sprites.size >= LIMIT) {
      const first = sprites.keys().next().value;
      if (first !== undefined) {
        const old = sprites.get(first)!;
        sprites.delete(first);
        old.width = 1;
        old.height = 1;
      }
    }
  } else {
    sprites.delete(key);
  }

  sprites.set(key, sprite);
  ctx.drawImage(sprite, LEFT, TOP, WIDTH, HEIGHT);
}

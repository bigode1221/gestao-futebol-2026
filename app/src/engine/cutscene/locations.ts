import { getLoadedBadgeImage, type ClubBrandInfo as Brand } from '../characterTextures';
import type { VenuePlan } from '../venue/model';
import { badge, flag, glow, gradient, label, layer, path, random, rect, spot, type Ctx } from './career/art';
import { skyline } from './career/hotel';
import { stadium, wavingStands } from './career/player';

function pennant(c: Ctx, b: Brand, x: number, y: number, w: number) {
  c.save();
  c.translate(x, y);
  c.scale(w / 120, w / 120);
  const outline = 'M-60 0 H60 V163 L0 201 L-60 163Z';
  path(c, outline, b.primaryColor);
  c.clip(new Path2D(outline));
  rect(c, -53, 0, 106, 198, b.secondaryColor);
  rect(c, -48, 0, 96, 190, b.primaryColor);
  rect(
    c,
    -60,
    0,
    120,
    210,
    gradient(c, -60, 0, 60, 0, '#05091bc4', '#ffffff20', '#04061499', '#ffffff22', '#01061691'),
  );
  badge(c, b, 0, 90, 76);
  path(c, 'M-60 153 L0 191 L60 153', '#ffdb96', 3);
  c.restore();
}

function office(c: Ctx, b: Brand) {
  c.save();
  c.translate(0, -70);
  skyline(c);
  c.restore();
  rect(c, 0, 0, 960, 540, gradient(c, 0, 0, 0, 540, '#14213655', '#5065950f', '#0f172acc'));
  path(c, 'M230 0 H354 L191 384 H67Z M373 0 H392 L229 384 H210Z', '#bbebff0d');
  for (const x of [211, 393, 558, 729]) {
    rect(c, x, 0, 14, 363, '#0a101e');
    rect(c, x, 0, 2, 363, '#c5d7fb55');
  }
  const rand = random(190);
  for (const x of [0, 743]) {
    rect(c, x, 0, 217, 392, gradient(c, x, 0, x + 217, 0, '#190f15', '#4d2f2b', '#23151b'));
    for (let i = 0; i < 450; i++) rect(c, x + rand() * 217, rand() * 360, 1, rand() * 150, '#ed9c5f0c');
    for (let i = 0; i < 5; i++) rect(c, x + i * 54, 0, 2, 372, '#09071599');
    rect(c, x + 18, 4, 180, 2, '#e3bd99');
    glow(c, x + 108, 81, 128, '#ffab57', 0.33, 202);
  }
  pennant(c, b, 114, 58, 117);
  for (const y of [122, 248, 346]) {
    rect(c, 770, y, 180, 10, '#130f17');
    rect(c, 770, y, 180, 1, '#fcd489');
    glow(c, 853, y - 12, 102, '#ffb15f', 0.4, 66);
  }
  for (let i = 0; i < 11; i++) {
    const h = 44 + rand() * 33,
      x = 782 + i * 14;
    rect(c, x, 248 - h, 12, h, ['#733333', '#1c273b', '#715239'][i % 3]);
    for (const dy of [6, 10, h - 8]) rect(c, x, 248 - h + dy, 12, 1, '#d5a760');
  }
  rect(c, 0, 356, 960, 184, gradient(c, 0, 356, 0, 540, '#131520', '#312028', '#0b1121'));
  rect(c, 0, 354, 960, 3, '#db9f606e');
  // Warm reading lamp against the city lights.
  rect(c, 826, 262, 7, 92, '#ab7d45');
  spot(c, 830, 349, 41, '#795130', 7);
  path(c, 'M790 240 H870 L891 297 H769Z', gradient(c, 770, 267, 891, 267, '#a4582f', '#ffe9a9', '#b07442'));
  spot(c, 830, 297, 61, '#fff6d3', 6);
  glow(c, 830, 295, 176, '#ff9b42', 0.49);
}

function passage(c: Ctx, b: Brand, press: boolean) {
  rect(c, 0, 0, 960, 540, gradient(c, 0, 0, 0, 540, '#0b152b', '#434258', '#0a1427'));
  rect(c, 342, 130, 276, 257, gradient(c, 0, 130, 0, 387, '#211f2b', '#be8269', '#fff2b4'));
  for (const mirror of [false, true]) {
    c.save();
    if (mirror) {
      c.translate(960, 0);
      c.scale(-1, 1);
    }
    path(c, 'M0 0 L356 130 V386 L0 525Z', gradient(c, 0, 0, 356, 0, '#050818', '#304159', '#21273b'));
    path(c, 'M0 293 L356 262 V286 L0 369Z', b.primaryColor);
    path(c, 'M0 286 L356 259 M0 382 L356 290', '#fff4dc', 3);
    for (const x of [12, 169, 259, 317, 351]) {
      const y = x * 0.365;
      rect(c, x, y, 6, 518 - y * 2, '#060e1f');
      rect(c, x + 6, y, 1, 518 - y * 2, '#a1c4d555');
    }
    path(c, 'M114 0 L386 130 M0 510 L356 382', '#ffe8ae', 4);
    c.restore();
    badge(c, b, mirror ? 870 : 90, 209, 107);
    badge(c, b, mirror ? 743 : 217, 214, 60);
  }
  path(c, 'M0 525 L356 386 H604 L960 525 V540 H0Z', gradient(c, 0, 386, 0, 540, '#837470', '#222c40', '#090d1a'));
  for (const y of [8, 68, 109, 134]) {
    const w = 194 - y;
    rect(c, 480 - w, y, w * 2, 8, '#fff3cc', 3);
    glow(c, 480, y, w * 1.8, '#ffd397', 0.46, 44);
  }
  rect(c, 658, 107, 255, 58, '#0a1121', 4);
  rect(c, 660, 108, 5, 56, b.primaryColor);
  label(c, press ? 'IMPRENSA   →' : 'DIRETORIA   →', 789, 143, 21, '#ffebc4', 220);
  glow(c, 480, 333, 298, '#ffc489', 0.42);
}

function pressRoom(c: Ctx, b: Brand, presentation: boolean) {
  rect(c, 0, 0, 960, 540, gradient(c, 0, 0, 0, 540, '#0e1324', '#344761', '#071124'));
  for (let r = 0; r < 5; r++)
    for (let k = 0; k < 8; k++) {
      const x = 28 + 113 * k,
        y = 68 + r * 70;
      const crest = (r + k) % 2 === 0;
      rect(c, x, y, 109, 66, crest ? '#132238' : '#e4e5de', 4);
      if (crest) badge(c, b, x + 55, y + 33, 42);
      else {
        const i = (k + 2 * r) % 3;
        label(c, ['GESTÃO', 'TV LIGA', 'SPN'][i], x + 54, y + 33, 17, '#15243a', 94, '900');
        label(c, ['F U T E B O L', 'A O   V I V O', 'E S P O R T E'][i], x + 54, y + 47, 8, '#91413a', 88);
      }
    }
  rect(c, 0, 0, 960, 540, gradient(c, 0, 0, 0, 540, '#0712258f', '#0b142951', '#071127f0'));
  for (const x of [20, 495]) {
    rect(c, x, 50, 445, 6, b.primaryColor);
    rect(c, x, 49, 445, 2, '#fffded');
    glow(c, x + 212, 52, 237, '#9dd7ff', 0.57, 68);
  }
  for (const x of [151, 809]) {
    if (presentation) pennant(c, b, x, 52, 139);
    glow(c, x, 48, 220, '#c6e8ff', 0.45, 260);
  }
}

function training(c: Ctx, b: Brand) {
  skyline(c);
  rect(c, 0, 0, 960, 340, gradient(c, 0, 0, 0, 340, '#13335c77', '#ff914f30', '#0b1c32cc'));
  for (const x of [128, 799]) {
    rect(c, x, 91, 5, 260, '#12182b');
    for (let i = 0; i < 24; i++) rect(c, x - 35 + 9 * (i % 8), 87 + 9 * Math.floor(i / 8), 8, 8, '#ffffdc');
    glow(c, x, 99, 164, '#bde6ff', 0.76, 130);
  }
  for (let x = 0; x < 960; x += 64) rect(c, x, 206, 3, 149, '#10182d');
  for (let y = 207; y < 340; y += 17) rect(c, 0, y, 960, 1, '#070c1d80');
  rect(c, 0, 336, 960, 204, gradient(c, 0, 336, 0, 540, '#587e4b', '#214d38', '#0e2a27'));
  path(c, 'M0 397 H960 M162 340 L17 540 M750 340 L940 540', '#d8e1b6', 3);
  rect(c, 0, 302, 960, 39, b.primaryColor);
  for (let x = 0; x < 960; x += 240) label(c, (b.name ?? b.shortName).toUpperCase(), x + 120, 328, 15, '#fffbe7', 202);
  glow(c, 297, 227, 344, '#ffb257', 0.41, 179);
}

type Location = 'office' | 'passage' | 'media' | 'press' | 'presentation' | 'training' | 'stadium';
const scenes = new WeakMap<Ctx, { key: string; paint: () => void }>();
export function backdrop(c: Ctx, place: Location, b: Brand, t: number, venue?: VenuePlan) {
  const key = JSON.stringify([
    place,
    b,
    !!getLoadedBadgeImage(b.customBadgeUrl),
    c.canvas.width,
    c.canvas.height,
    venue,
  ]);
  let current = scenes.get(c);
  if (current?.key !== key) {
    const paint = layer(c, (ctx) => {
      switch (place) {
        case 'office':
          return office(ctx, b);
        case 'passage':
        case 'media':
          return passage(ctx, b, place === 'media');
        case 'press':
        case 'presentation':
          return pressRoom(ctx, b, place === 'presentation');
        case 'training':
          return training(ctx, b);
        case 'stadium':
          return stadium(ctx, b, venue);
      }
    });
    current = { key, paint };
    scenes.set(c, current);
  }
  current.paint();
  if (place === 'stadium') wavingStands(c, b, t);
  if (place === 'training') {
    flag(c, b, 85, 159, 139, -0.12, t, 172);
    flag(c, b, 756, 185, 128, 0.11, t, 152);
  }
}

export function rain(c: Ctx, t: number) {
  c.save();
  c.beginPath();
  c.rect(217, 0, 512, 354);
  c.clip();
  const rand = random(307);
  for (let i = 0; i < 225; i++) {
    const y = ((rand() * 400 + t * (97 + rand() * 117)) % 400) - 28,
      x = 227 + rand() * 530 - y * 0.1;
    path(c, 'M' + x + ' ' + y + ' l-2 18', '#c7dfff45', 0.8);
  }
  c.restore();
  rect(c, 0, 0, 960, 540, '#081e3999');
}

export function closingDoor(c: Ctx, b: Brand, u: number) {
  const x = -335 * (1 - u);
  rect(c, x, 0, 960, 540, gradient(c, 0, 0, 960, 180, '#160f1a', '#75422c', '#261622'));
  for (let i = 0; i < 80; i++) rect(c, x + i * 12, 0, 1, 540, '#100d1b26');
  rect(c, x + 952, 0, 8, 540, '#090d17');
  rect(c, x + 275, 105, 410, 200, '#e6bb74', 8);
  rect(c, x + 278, 108, 404, 194, '#101527', 6);
  badge(c, b, x + 480, 181, 89);
  label(c, (b.name ?? b.shortName).toUpperCase(), x + 480, 270, 22, '#ffeac3', 358);
  spot(c, x + 826, 345, 28, '#201622');
  rect(c, x + 696, 331, 144, 22, gradient(c, 0, 331, 0, 353, '#a27647', '#f6cd84', '#725438'), 8);
  glow(c, x + 478, 82, 351, '#ffd387', 0.25, 211);
}

import type { ClubBrandInfo as Brand } from '../characterTextures';
import { badge, glow, gradient, label, path, rect, spot, type Ctx } from './career/art';

export function chair(c: Ctx, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  rect(c, -85, -99, 170, 198, '#0e101a', 29);
  rect(c, -81, -96, 162, 194, gradient(c, -81, 0, 81, 20, '#5c4643', '#14131b', '#241c23', '#664235'), 26);
  for (let i = 0; i < 5; i++) rect(c, -66, -72 + i * 27, 132, 2, '#16111b');
  c.restore();
}

export function table(c: Ctx, press = false, b?: Brand) {
  rect(
    c,
    0,
    372,
    960,
    74,
    press
      ? gradient(c, 0, 372, 0, 446, '#657288', '#263449', '#39455b')
      : gradient(c, 0, 376, 960, 410, '#321d21', '#a46240', '#764731', '#bd7750', '#412328'),
  );
  for (let y = 372; y < 444; y += 4) rect(c, 0, y, 960, 1, '#1009151f');
  rect(c, 0, 446, 960, 177, gradient(c, 0, 446, 0, 583, '#18111d', '#070b19'));
  rect(c, 0, 445, 960, 3, b?.primaryColor ?? '#d6a263');
  rect(c, 0, 444, 960, 1, '#ffe9c6');
}

export function documentOnTable(c: Ctx, b: Brand, time=0) {
  c.save();
  c.translate(480, 409);
  c.transform(1, -0.06, 0.35, 0.45, 0, 0);
  rect(c, -84, -60, 168, 125, '#19192a', 6);
  rect(c, -77, -55, 154, 108, '#fff0d7');
  badge(c, b, -52, -28, 30);
  for (let i = 0; i < 4; i++) rect(c, -58, -3 + i * 12, 112 - i * 4, 3, '#997b69');
  path(c, 'M65 47 L111 -29', '#0a1120', 8);
  path(c, 'M67 42 L74 31', '#e0b65d', 9);
  c.restore();
  spot(c, 745, 405, 46, '#1e101983', 11);
  spot(c, 738, 402, 36, '#ccbaac', 9);
  rect(c, 742, 372, 28, 17, '#efe4cf', 8);
  rect(c, 750, 376, 15, 9, '#79422e', 4);
  rect(c, 718, 367, 39, 34, gradient(c, 718, 0, 757, 0, '#96857c', '#fffcec', '#d0af94'), 7);
  spot(c, 737, 368, 20, '#fde5ca', 6);
  spot(c, 737, 368, 17, '#381c15', 4);
  for(let i=0;i<3;i++){
    const u=(time*.65+i/3)%1,x=727+i*9,y=363-53*u;
    const swirl=Math.sin(time*4+i*2)*10;
    c.save();c.globalAlpha=.38*Math.sin(Math.PI*u);
    path(c,'M'+x+' '+y+' q'+swirl+' -9 0 -16 t1 -14','#fff5df',2.2);
    c.restore();
  }
  glow(c, 789, 386, 165, '#ffb468', 0.18, 52);
}

export function microphone(c: Ctx, x: number, y: number, dir: number, text: string, color: string) {
  c.save();
  c.translate(x, y);
  spot(c, 0, 52, 26, '#0d111d', 7);
  path(c, 'M0 50 Q0 12 ' + dir * 24 + ' -16', '#101827', 9);
  path(c, 'M0 50 Q0 12 ' + dir * 24 + ' -16', '#7e8a9f', 1.5);
  c.translate(dir * 24, -17);
  c.rotate(dir * 0.28);
  rect(c, -14, -31, 28, 38, gradient(c, -14, 0, 14, 0, '#070d19', '#39465a', '#070b14'), 13);
  for (let i = -24; i < -2; i += 4) rect(c, -10, i, 20, 1, '#8593a577');
  rect(c, -19, -1, 38, 22, color, 3);
  label(c, text, 0, 14, 11, '#fff', 32);
  c.restore();
}

export function foreground(c: Ctx, x: number, y: number, dir: number, flash: number) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  path(c, 'M-160 71 Q-117 -43 -37 -83 L26 -80 Q114 -36 147 78Z', '#090f20');
  spot(c, -17, -100, 58, '#070c19', 75);
  path(c, 'M-74 -135 Q-26 -216 33 -140 Q-24 -205 -74 -135', '#ffdab17a');
  rect(c, 10, -138, 124, 80, '#040814', 9);
  rect(c, 39, -149, 53, 18, '#0a1021', 4);
  rect(c, 91, -170, 35, 29, '#04060c', 4);
  rect(c, 80, -187, 57, 24, '#111827', 4);
  rect(c, 84, -183, 49, 15, '#8894ac', 3);
  rect(c, 30, -124, 69, 48, gradient(c, 0, -124, 0, -76, '#677d9b', '#22314d'), 2);
  spot(c, 67, -106, 8, '#d3ad91', 11);
  path(c, 'M45 -77 Q66 -119 89 -77', '#141d30');
  spot(c, 108, -115, 3, '#ff4747');
  if (flash > 0) {
    glow(c, 110, -175, 260, '#d3eeff', flash);
    glow(c, 110, -175, 150, '#fefbff', flash, 14);
  }
  c.restore();
}

export type PropKind = 'jersey' | 'box' | 'trophy' | 'scarf';
export function paintProp(c: Ctx, kind: PropKind, x: number, y: number, s: number, b: Brand) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  switch (kind) {
    case 'jersey': {
      const shape =
        'M-40 -55 L-77 -41 L-107 -10 L-80 19 L-58 4 L-55 100 Q0 108 55 100 L58 4 L80 19 L107 -10 L77 -41 L40 -55 Q0 -34 -40 -55Z';
      path(c, shape, b.primaryColor);
      path(c, shape, '#ffe2a97a', 1);
      c.clip(new Path2D(shape));
      for (let i = -110; i < 110; i += 4) rect(c, i, -60, 1, 175, '#ffffff18');
      path(
        c,
        'M-40 -55 Q0 -34 40 -55 L31 -39 Q0 -18 -31 -39Z M-105 -10 L-80 19 L-72 11 L-97 -20Z M105 -10 L80 19 L72 11 L97 -20Z',
        b.secondaryColor,
      );
      path(c, 'M-63 -23 L-40 51 L-57 30 M61 -18 L33 42 L56 25 M-53 79 L0 58 L-54 90', '#050b2752');
      rect(
        c,
        -109,
        -60,
        220,
        180,
        gradient(c, -95, -36, 100, 7, '#0a1125a1', '#fff9d428', '#080e2522', '#ffffff29', '#070c24ac'),
      );
      badge(c, b, 27, -6, 25);
      label(c, b.shortName.toUpperCase(), 0, 53, 23, '#fff', 94, '900');
      break;
    }
    case 'box':
      path(c, 'M-75 -31 L-52 -49 H54 L76 -31 L67 58 H-67Z', '#533528');
      path(c, 'M-42 -30 L-49 -89 L-1 -95 L9 -26Z', '#15253d');
      path(c, 'M-39 -31 L-45 -85 L-4 -90', '#d3aa7a', 1);
      badge(c, b, -21, -61, 23);
      rect(c, 21, -70, 31, 47, gradient(c, 21, 0, 52, 0, '#b7907d', '#ffedcc', '#a18d75'), 6);
      path(c, 'M-75 -31 H76 L67 58 H-67Z', gradient(c, -75, -27, 66, 52, '#dca269', '#ac7048', '#855136'));
      rect(c, -12, -30, 24, 88, '#ffe3a570');
      path(c, 'M-75 -31 H76 L83 -11 H-82Z', '#edbf8e');
      rect(c, -49, 7, 27, 19, '#fbebdd');
      for (let i = 0; i < 7; i++) rect(c, -46 + i * 3, 10, 1 + (i % 2), 12, '#312231');
      break;
    case 'trophy': {
      const metal = gradient(
        c,
        -48,
        0,
        48,
        0,
        '#994415',
        '#ffda67',
        '#fffbd3',
        '#e69825',
        '#8c4118',
        '#f6b237',
        '#fff9ad',
      );
      for (const dir of [-1, 1]) {
        c.save();
        c.scale(dir, 1);
        const handle = 'M33 -66 Q91 -72 73 -15 Q62 7 31 -1';
        path(c, handle, '#9b561e', 14);
        path(c, handle, '#ffda74', 9);
        path(c, handle, '#fff6c6', 2);
        c.restore();
      }
      path(c, 'M-48 -79 Q0 -88 48 -79 L36 -23 Q27 8 0 12 Q-27 8 -36 -23Z', metal);
      spot(c, 0, -79, 48, '#fff3b3', 9);
      spot(c, 0, -79, 44, '#97521a', 6);
      path(c, 'M-44 -61 Q0 -46 44 -61 M-39 -33 Q0 -18 39 -33', '#fff4baaa', 2);
      path(c, 'M-9 6 H9 Q9 33 32 34 V44 H-32 V34 Q-9 33 -9 6Z', metal);
      rect(c, -45, 44, 90, 20, '#201921', 3);
      rect(c, -27, 49, 54, 9, metal);
      glow(c, -31, -74, 51, '#fff8a8', 0.9);
      glow(c, -31, -74, 63, '#fff', 0.85, 3);
      break;
    }
    case 'scarf':
      rect(c, -94, -19, 188, 39, b.primaryColor);
      for (const k of [-72, -49, 49, 72]) rect(c, k - 6, -19, 12, 39, b.secondaryColor);
      rect(c, -94, -19, 188, 39, gradient(c, 0, -19, 0, 20, '#fff9e942', '#030d27aa', '#0108175c'));
      label(c, 'ACESSO', 0, 6, 17, '#fff', 80, '900');
      for (let i = 0; i < 7; i++)
        path(c, 'M-94 ' + (-14 + i * 5) + ' h-10 M94 ' + (-14 + i * 5) + ' h10', b.secondaryColor, 2.4);
  }
  c.restore();
}

import { useLayoutEffect, useRef } from 'react'
import { drawPaperActor, mitten, evaluateClipPose } from '../../engine/cutscene/rig'
import { normalizeAvatarConfig as dna } from '../../engine/characterDNA'
import { spot, rect, gradient, glow, label, path } from '../../engine/cutscene/career/art'
import { chair } from '../../engine/cutscene/props'
import { clearCutsceneActorSprites } from '../../engine/cutscene/actorAppearance'
import { PRESS_REPORTERS } from '../../engine/pressBank'

type Context = CanvasRenderingContext2D
// Key by name so additions to the press bank don't change existing faces.
const cast: Record<string, ReturnType<typeof dna>> = {
  'Nina Sampaio': dna({
    gender: 'female',
    age: 31,
    skinColor: '#CA8E65',
    hairStyle3D: 'longo_ondulado',
    hairColor: '#4B2422',
    glassesStyle3D: 'redondo',
    outfitStyle3D: 'terno_aberto',
    suitPalette: 'vinho',
    accentColor: '#ed5c42',
    eyebrowStyle: 'arqueada',
    eyeStyle: 'amendoado',
    dnaSeed: 42,
  }),
  'Rafael Mendes': dna({
    skinColor: '#9a5733',
    hairColor: '#171821',
    hairStyle3D: 'cacheado',
    outfitStyle3D: 'polo_clube',
    glassesStyle3D: 'executivo_preto',
    beardStyle3D: 'cavanhaque',
    dnaSeed: 436,
  }),
  'Bruno Valença': dna({
    skinColor: '#efb792',
    hairStyle3D: 'social_lateral',
    hairColor: '#9c9085',
    outfitStyle3D: 'social_colete',
    eyebrowStyle: 'franzida',
    beardStyle3D: 'bigode',
    dnaSeed: 56,
  }),
  'Paula Nascimento': dna({
    gender: 'female',
    hairStyle3D: 'coque',
    skinColor: '#9e5b38',
    hairColor: '#20191b',
    outfitStyle3D: 'terno_italiano',
    suitPalette: 'cinza',
    dnaSeed: 62,
  }),
  'Felipe Motta': dna({
    skinColor: '#efba92',
    hairStyle3D: 'calvo_laterais',
    hairColor: '#643c23',
    beardStyle3D: 'sem',
    glassesStyle3D: 'metal_prata',
    dnaSeed: 92,
  }),
  'Júlia Farias': dna({
    gender: 'female',
    skinColor: '#fac397',
    hairStyle3D: 'chanel',
    hairColor: '#bc6e25',
    outfitStyle3D: 'terno_italiano',
    dnaSeed: 53,
  }),
  'Lívia Barreto': dna({
    gender: 'female',
    skinColor: '#eeb187',
    hairStyle3D: 'longo_liso',
    hairColor: '#251819',
    suitPalette: 'vinho',
    dnaSeed: 31,
  }),
  'Marina Furtado': dna({
    gender: 'female',
    skinColor: '#824829',
    hairStyle3D: 'afro',
    hairColor: '#201921',
    glassesStyle3D: 'metal_dourado',
    dnaSeed: 32,
  }),
  'Diego Azevedo': dna({
    skinColor: '#b87b53',
    hairStyle3D: 'topete',
    hairColor: '#352017',
    beardStyle3D: 'curta',
    dnaSeed: 33,
  }),
  'Clara Tavares': dna({
    gender: 'female',
    skinColor: '#e6ad84',
    hairStyle3D: 'medio_ondulado',
    hairColor: '#c19444',
    suitPalette: 'cinza',
    dnaSeed: 34,
  }),
  'Renato Silveira': dna({
    skinColor: '#a86542',
    hairStyle3D: 'careca',
    beardStyle3D: 'grisalha_cheia',
    glassesStyle3D: 'redondo',
    dnaSeed: 35,
  }),
  'Ana Lacerda': dna({
    gender: 'female',
    skinColor: '#ae6649',
    hairStyle3D: 'trancas',
    hairColor: '#361b15',
    outfitStyle3D: 'polo_clube',
    dnaSeed: 36,
  }),
  'Caio Duarte': dna({
    skinColor: '#e7a87d',
    hairStyle3D: 'slickback',
    hairColor: '#221a17',
    beardStyle3D: 'por_fazer',
    suitPalette: 'vinho',
    dnaSeed: 37,
  }),
  'Beatriz Monteiro': dna({
    gender: 'female',
    skinColor: '#f2bc93',
    hairStyle3D: 'coque',
    hairColor: '#852a21',
    glassesStyle3D: 'tartaruga',
    dnaSeed: 38,
  }),
  'Igor Batista': dna({
    skinColor: '#794628',
    hairStyle3D: 'degrade_baixo',
    hairColor: '#13151d',
    beardStyle3D: 'cheia',
    dnaSeed: 39,
  }),
  'Luana Peixoto': dna({
    gender: 'female',
    skinColor: '#b5714a',
    hairStyle3D: 'chanel',
    hairColor: '#201e25',
    glassesStyle3D: 'metal_prata',
    dnaSeed: 40,
  }),
  'Gustavo Reis': dna({
    skinColor: '#e8ad80',
    hairStyle3D: 'calvo_entradas',
    hairColor: '#836341',
    beardStyle3D: 'cavanhaque',
    dnaSeed: 41,
  }),
  'Vitor Nogueira': dna({
    skinColor: '#af6f47',
    hairStyle3D: 'social_lateral',
    hairColor: '#211a19',
    glassesStyle3D: 'executivo_preto',
    dnaSeed: 43,
  }),
  'Gabriela Coutinho': dna({
    gender: 'female',
    skinColor: '#f5c59a',
    hairStyle3D: 'longo_ondulado',
    hairColor: '#a1652e',
    suitPalette: 'cinza',
    dnaSeed: 44,
  }),
  'Lucas Paes': dna({
    skinColor: '#774128',
    hairStyle3D: 'trancas',
    hairColor: '#1b1318',
    beardStyle3D: 'bigode',
    dnaSeed: 45,
  }),
  'Helena Pires': dna({
    gender: 'female',
    skinColor: '#cf8d66',
    hairStyle3D: 'coque',
    hairColor: '#afa398',
    glassesStyle3D: 'redondo',
    dnaSeed: 46,
  }),
  'Eduardo Campos': dna({
    skinColor: '#ecb281',
    hairStyle3D: 'raspado',
    hairColor: '#392a24',
    beardStyle3D: 'lenhador',
    dnaSeed: 47,
  }),
  'Sofia Amaral': dna({
    gender: 'female',
    skinColor: '#8a4c2c',
    hairStyle3D: 'cacheado',
    hairColor: '#2a1518',
    glassesStyle3D: 'tartaruga',
    dnaSeed: 48,
  }),
  'Daniel Teixeira': dna({
    skinColor: '#e6a67d',
    hairStyle3D: 'medio_ondulado',
    hairColor: '#4a2820',
    glassesStyle3D: 'metal_dourado',
    dnaSeed: 49,
  }),
}
const reporters = PRESS_REPORTERS.map(({ name, outlet }, i) => ({
  actor: cast[name] ?? dna({ dnaSeed: 90 + i }),
  brand: {
    name: outlet.name,
    shortName: outlet.initials,
    primaryColor: '#384aa7',
    secondaryColor: '#0b1a44',
    badgeStyle: 'circle' as const,
  },
}))
function mic(c: Context, x: number, y: number, angle: number, color: string, text: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  rect(c, -5, 0, 10, 68, gradient(c, -5, 0, 5, 0, '#111b2d', '#4a4d61', '#161423'), 3)
  rect(c, -12, -17, 24, 30, gradient(c, -12, -15, 9, 14, '#4e5970', '#272e40', '#0e101f'), 11)
  for (let i = -12; i < 6; i += 3) rect(c, -9, i, 18, 1, '#090f1948', 0.5)
  rect(c, -17, 5, 34, 21, color, 2)
  rect(c, -17, 5, 34, 2, '#ffffff4f', 1)
  label(c, text, 0, 20, 12, '#fff', 31, '900')
  c.restore()
}

function person(
  c: Context,
  index: number,
  slot: number,
  x: number,
  y: number,
  s: number,
  elapsed = 0,
  speaking = true,
) {
  const { actor, brand } = reporters[index],
    lead = slot === 0,
    dir = slot === 2 ? -1 : 1
  const t = lead ? 1.25 + elapsed : slot * 0.87 + 0.51
  const hold = slot < 3,
    hx = lead ? 47 : slot === 1 ? 43 : -46,
    hy = lead ? 93 : 98
  const mouth = [1, 2, 1, 0, 1, 0, 2, 1, 0] as const
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  drawPaperActor({
    ctx: c,
    dna: actor,
    brand,
    pose: { ...evaluateClipPose('sit', t), smile: lead ? 0.08 : -0.3, torsoLean: lead ? -0.03 : 0 },
    x: 0,
    y: 0,
    scale: 1,
    timeSec: t,
    gaze: slot === 1 ? 2 : slot === 2 ? -2 : 0,
    lookDir: dir,
    mouthOpen: lead && speaking ? mouth[Math.floor(elapsed * 9) % mouth.length] : 0,
    handTarget: hold ? { x: hx, y: hy } : undefined,
    omitHand: hold,
  })
  if (hold) {
    const angle = hx < 0 ? 0.44 : -0.46
    mic(
      c,
      hx + Math.sin(angle) * 43,
      hy - Math.cos(angle) * 43,
      angle,
      lead ? '#674ced' : slot === 1 ? '#e5264a' : '#288ccd',
      brand.shortName,
    )
    mitten(c, { x: hx, y: hy }, actor.skinColor, dir, angle)
  }
  c.restore()
}
function camera(c: Context, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  for (let v = -1; v <= 1; v++) path(c, 'M 0 27 L ' + v * 48 + ' 178', '#090d19', 7)
  rect(c, -54, -28, 104, 66, '#090f1c', 8)
  rect(c, -48, -24, 89, 6, '#384655', 2)
  rect(c, 31, -12, 28, 37, '#1b253a', 6)
  rect(c, -32, -43, 58, 16, '#0f1524', 3)
  rect(c, -25, -38, 44, 5, '#485063', 2)
  for (let [r, color] of [
    [34, '#050a16'],
    [30, '#3e4955'],
    [27, '#0b1223'],
    [19, '#35486b'],
    [14, '#050918'],
  ] as const)
    spot(c, -9, 7, r, color)
  spot(c, -15, 0, 6, '#82d3fd83')
  spot(c, -4, 14, 3, '#ffffff87')
  spot(c, 36, -16, 3, '#fc593d')
  glow(c, 36, -16, 15, '#ff443a', 0.58)
  c.restore()
}

function audience(c: Context, speaker: number) {
  // Reserve the center for the current speaker. Each other reporter appears once.
  const seats = [1, 2, 8, 9, 3, 13, 14, 6, 20, 7, 18, 11].filter((i) => i !== speaker)
  rect(c, 0, 0, 960, 540, gradient(c, 0, 0, 0, 450, '#222642', '#566390', '#24263b', '#191922'))
  for (let x = 0; x <= 960; x += 32) {
    rect(c, x, 0, 3, 362, '#161a3060')
    rect(c, x + 3, 0, 1, 362, '#b1d6ff43')
  }
  rect(c, 0, 0, 960, 43, '#0e1326')
  for (const x of [85, 286, 472, 648, 864]) {
    rect(c, x - 46, 37, 92, 5, '#fafaff', 3)
    glow(c, x, 39, 97, '#96caff', 0.5, 100)
  }
  rect(c, 0, 265, 960, 168, '#283043')
  for (let i = 0; i < 7; i++) person(c, seats[i + 4], i + 5, 45 + i * 145, 108 - (i % 2) * 12, 0.75)
  camera(c, 149, 113, 1.08)
  camera(c, 811, 111, 1.07)
  rect(c, 0, 0, 960, 450, gradient(c, 0, 12, 0, 362, '#16153265', '#32335657', '#120f2860'))
  for (let x = 25; x < 960; x += 150) chair(c, x, 332, 1.32)
  person(c, seats[2], 3, 81, 183, 1.15)
  person(c, seats[3], 4, 894, 179, 1.17)
  person(c, seats[0], 1, 276, 164, 1.25)
  person(c, seats[1], 2, 687, 164, 1.26)
  rect(c, 0, 0, 960, 435, '#11092b3b')
  glow(c, 480, 103, 228, '#d6ccff', 0.32)
  rect(c, 0, 372, 960, 170, gradient(c, 0, 372, 0, 529, '#1c1423', '#110f1e'))
}

function paper(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const scale = Math.min(2, Math.max(1, Math.ceil((canvas.clientWidth * devicePixelRatio) / 960)))
  canvas.width = 960 * scale
  canvas.height = 450 * scale
  ctx.scale(scale, scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  return ctx
}
export function PressAudience({ who, token, animate }: { who: number; token: string; animate: boolean }) {
  const room = useRef<HTMLCanvasElement>(null),
    speaker = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => () => clearCutsceneActorSprites(), [])
  useLayoutEffect(() => {
    const ctx = paper(room.current!)
    if (ctx) audience(ctx, who)
  }, [who])
  useLayoutEffect(() => {
    const ctx = paper(speaker.current!)
    if (!ctx) return
    const motion = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let timer = 0
    function frame() {
      if (!ctx) return
      const elapsed = motion ? (performance.now() - start) / 1000 : 0
      const talking = elapsed < 3.7
      ctx.clearRect(0, 0, 960, 450)
      person(ctx, who, 0, 474, 118, 1.34, elapsed, talking)
      if (motion && talking) timer = window.setTimeout(frame, 80)
    }
    frame()
    return () => window.clearTimeout(timer)
  }, [who, token, animate])
  return (
    <div aria-hidden="true" className="pov-art">
      <canvas ref={room} />
      <canvas ref={speaker} />
    </div>
  )
}

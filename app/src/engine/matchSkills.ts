import type { Player, PlayerAttributes } from './types';

export function matchAttributes(a: PlayerAttributes) {
  const blended = (x: number, y: number, z: number) => Math.max(1, Math.min(20, Math.round((2 * x + y + z) / 4)));
  return {
    acceleration: a.acceleration ?? blended(a.velocidade, a.agilidade ?? a.drible, a.antecipacao),
    agilidade: a.agilidade ?? blended(a.drible, a.velocidade, a.decisoes),
    primeiroToque: a.primeiroToque ?? blended(a.drible, a.passe, a.decisoes),
    equilibrio: a.equilibrio ?? blended(a.forca, a.drible, a.posicionamento),
    compostura: a.compostura ?? blended(a.decisoes, a.determinacao, a.posicionamento),
    concentracao: a.concentracao ?? blended(a.posicionamento, a.antecipacao, a.determinacao),
    alcance: a.alcance ?? blended(a.reflexos, a.impulsao, a.posicionamento),
    cabeceio: a.cabeceio ?? blended(a.impulsao, a.finalizacao, a.posicionamento),
  };
}

export function movementProfile(speed: number, acceleration: number, agility: number, energy: number) {
  const fitness = Math.max(0, Math.min(100, energy)) / 100;
  return {
    topSpeed: (3.3 + speed * .245) * (.74 + .26 * fitness),
    drive: (2.3 + acceleration * .17) * (.77 + .23 * fitness),
    braking: (2.8 + agility * .18) * (.81 + .19 * fitness),
  };
}

export function matchReadiness(p: Player) {
  const sharpness = p.matchSharpness ?? 83;
  const load = p.trainingLoad ?? 27;
  const fitness = p.stamina * .64 + sharpness * .36;
  return Math.round(Math.max(0, Math.min(100, fitness - Math.max(0, load - 48) * .3)));
}

// Preparation affects execution in familiar roles, never the score or the division.
export function preparedRoleFit(fit:number, familiarity:number, stars:number) {
  const preparation = Math.min(1,Math.max(0,familiarity/100));
  return Math.min(100,fit*(1+(stars-3)*.024*preparation));
}

import { goalWindow, type Point } from './boxPlay';

export type FreeKickPlan = 'simple' | 'direct' | 'wide';
export type ThrowMotion = { id: string; inward: number; phase: 'lift' | 'ready' | 'release' };
export type RestartCounts = {
  outs:number; throws:number; penalties:number; frees:number;
  direct:number; wide:number; simple:number; reviews:number; cancelled:number; goals:number;
};
export const restartCounts = ():RestartCounts => ({
  outs:0, throws:0, penalties:0, frees:0, direct:0, wide:0, simple:0, reviews:0, cancelled:0, goals:0,
});

export function freeKickPlan(at:Point, direction:number): FreeKickPlan {
  const { angle, distance, depth } = goalWindow(at,direction);
  if (distance <= 25 && angle >= .26 && Math.abs(at.y-34) <= 13) return 'direct';
  if (depth <= 30 && Math.abs(at.y-34) > 10) return 'wide';
  return 'simple';
}

export function throwHeight(phase:ThrowMotion['phase']) {
  return phase==='lift' ? 1.35 : phase==='ready' ? 2.07 : 1.94;
}

// Reach the receiver at chest height or lower, starting above the thrower's head.
export function throwVelocity(from:Point, target:Point) {
  const dx=target.x-from.x, dy=target.y-from.y;
  const seconds=Math.max(.8,Math.hypot(dx,dy)/13);
  const z=throwHeight('release');
  return {vx:dx/seconds,vy:dy/seconds,z,vz:4.9*seconds-(z-.55)/seconds};
}

// Forward offset (metres) of the ball relative to the player on the line.
export function throwPose(current:ThrowMotion|undefined,next:ThrowMotion|undefined,f:number) {
  const motion=current??next;
  if (!motion) return;
  const offset=(phase?:ThrowMotion['phase'])=>phase==='ready'?-.16:phase==='release'?.44:.36;
  const start=offset(current?.phase), end=offset(next?.phase);
  return {
    id:motion.id,inward:motion.inward,
    strength:!current?f:!next?1-f:1,
    reach:start+(end-start)*f,
  };
}

export function wallPosition(at:Point, direction:number) {
  const {depth,distance}=goalWindow(at,direction);
  const dx=direction*depth/distance,dy=(34-at.y)/distance;
  return {x:at.x+9.35*dx,y:at.y+9.35*dy,dx,dy};
}

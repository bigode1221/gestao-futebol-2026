// Coordinates are in metres. A positive direction always points towards the opponent.
export type Point = { x: number; y: number };
export type Intervention = {
  kind: 'standing' | 'slide' | 'smother' | 'save';
  result: 'control' | 'loose' | 'miss' | 'foul';
  at: Point;
  time: number;
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function goalWindow(ball: Point, direction: number) {
  const depth = Math.max(.01, direction > 0 ? 105 - ball.x : ball.x);
  const offset = ball.y - 34;
  const angle = Math.atan2(3.66 - offset, depth) - Math.atan2(-3.66 - offset, depth);
  return { depth, angle, distance: Math.hypot(depth, offset) };
}

export function clearFinish(ball: Point, direction: number, opponents: readonly Point[], breakaway=false) {
  const { depth, angle, distance } = goalWindow(ball, direction);
  const isolated = breakaway && depth <= 16.5 && Math.abs(ball.y-34)<=4.8 && angle>=.39
    && !opponents.some(p=>Math.hypot(ball.x-p.x,ball.y-p.y)<3.5 || ((p.x-ball.x)*direction>0 && Math.abs(p.y-34)<7));
  if (!isolated && (distance > 10 || angle < .58 || (Math.abs(ball.y-34) > 3.66 && depth < distance * .68))) return false;
  const dx = direction * depth, dy = 34 - ball.y;
  // Only players who can intersect the shot count. A trailing marker
  // or a player beside the ball does not close the lane.
  return !opponents.some(p => {
    const x = p.x - ball.x, y = p.y - ball.y;
    const along = (x*dx + y*dy) / distance;
    return along > .05 && along <= distance && Math.abs(x*dy - y*dx)/distance < 1.02 + .035*along;
  });
}

export function keeperPosition(ball: Point, direction: number, breakaway: boolean) {
  const x = direction > 0 ? 0 : 105;
  const depth = Math.abs(ball.x-x), lateral = ball.y-34;
  const angle = Math.atan2(lateral, Math.max(.2, depth));
  const step = breakaway && depth > 1.5 ? clamp(depth*.38, .85, 4.6) : clamp(depth*.09, .7, 2.2);
  return { x:x+direction*step, y:34+clamp(Math.sin(angle)*3.36, -3.24, 3.24) };
}

export function keeperContact(previousBall: Point, ball: Point, previousKeeper: Point, keeper: Point) {
  const x=previousBall.x-previousKeeper.x, y=previousBall.y-previousKeeper.y;
  const dx=ball.x-keeper.x-x, dy=ball.y-keeper.y-y;
  const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy || 1),0,1);
  if (Math.hypot(x+t*dx,y+t*dy) > .92) return;
  return {
    t,
    ball: {x:previousBall.x+t*(ball.x-previousBall.x), y:previousBall.y+t*(ball.y-previousBall.y)},
    keeper: {x:previousKeeper.x+t*(keeper.x-previousKeeper.x), y:previousKeeper.y+t*(keeper.y-previousKeeper.y)},
  };
}

export function tackleStep(start: Point, now: Point, ball: Point, speed: number, slide: boolean) {
  const dx=ball.x-now.x, dy=ball.y-now.y, gap=Math.hypot(dx,dy);
  const reach=slide ? 1.04 : .89;
  const step=Math.max(0,gap-reach);
  const x=now.x + dx*step/(gap||1), y=now.y + dy*step/(gap||1);
  // One step, including the distance already travelled in this simulation tick.
  if (Math.hypot(x-start.x,y-start.y)>speed*.25+.001) return null;
  return {x,y};
}

// In a pitch snapshot 'time' is the age of the contact in seconds. Start
// winding up in the preceding frame, then ease back into the running cycle.
export function interventionPose(current: Intervention | undefined, next: Intervention | undefined, fraction: number) {
  const incoming = next?.time === 0 && next !== current;
  const action = incoming ? next : current;
  if (!action) return;
  const age = incoming ? (fraction - 1)*.25 : action.time + fraction*.25;
  const duration = action.kind === 'standing' ? .38 : .83;
  const t = clamp(age < 0 ? 1 + age/.25 : 1 - age/duration, 0, 1);
  if (!t) return;
  return { ...action, strength:t*t*(3-2*t) };
}

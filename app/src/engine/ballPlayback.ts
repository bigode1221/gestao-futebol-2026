import { travelBall } from './ballPhysics';
import { STEP_SECONDS } from './matchClock';
import type { LiveMatchState, MatchMicroStep } from './matchEngine';

// O campo usa percentuais no plano e metros na altura. Entre dois quadros de
// voo livre, reproduzir a física do próprio lance, inclusive no replay salvo.
export function sampleBall(a:MatchMicroStep|undefined, b:MatchMicroStep|undefined, match:LiveMatchState, fraction:number) {
    const x = a?.ballX ?? match.ballX, y = a?.ballY ?? match.ballY;
    const live = match.spatial?.ball;
    const height = a?.ballHeight ?? (live?.inHands ? 1.08 : live?.flight?.z ?? 0);
    if (!a || !b || a===b || fraction<=0) return {x,y,height};
    const dx = b.ballX - x, dy = b.ballY - y, h = b.ballHeight ?? height;
    if (b.ballRestart && Math.hypot(dx*1.05, dy*.68)>12) return {x,y,height};
    const t = Math.min(1,fraction);
    const motion = a.ballMotion;
    if (motion) {
        const end = travelBall(motion, motion, STEP_SECONDS);
        // Um toque, um corte de câmera ou um reinício pode encurtar o trecho.
        // Nunca extrapolar além do próximo quadro nesses casos.
        if (Math.abs(end.dx-dx*1.05)<1e-5 && Math.abs(end.dy-dy*.68)<1e-5 && Math.abs(end.z-h)<1e-5) {
            const at = travelBall(motion,motion,STEP_SECONDS*t);
            return {x:x+at.dx/1.05, y:y+at.dy/.68, height:at.z};
        }
    }
    return {x:x+dx*t,y:y+dy*t,height:height+(h-height)*t};
}

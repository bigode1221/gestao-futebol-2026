import { travelBall, type BallSurface, type BallVelocity } from './ballPhysics';
import { STEP_SECONDS } from './matchClock';
import type { LiveMatchState, MatchMicroStep } from './matchEngine';

// A reposição já está definida. Este trecho só acompanha a bola morta.
export type RunOut = BallVelocity & BallSurface & {x:number;y:number;start:number};
export function outsideBall(out:RunOut,seconds:number){
    const path=travelBall(out,out,Math.min(1,Math.max(0,seconds)));
    const board=(v:number,size:number)=>{
        const sign=v<0?-1:1, excess=Math.max(0,Math.abs(v)-size/2-3.8);
        return v-sign*(excess+Math.min(.95,excess*.24));
    };
    return {x:50+board(out.x+path.dx-52.5,105)/1.05,
        y:50+board(out.y+path.dy-34,68)/.68,height:path.z};
}

// O campo usa percentuais no plano e metros na altura. Entre dois quadros de
// voo livre, reproduzir a física do próprio lance, inclusive no replay salvo.
export function sampleBall(a:MatchMicroStep|undefined, b:MatchMicroStep|undefined, match:LiveMatchState, fraction:number) {
    const x = a?.ballX ?? match.ballX, y = a?.ballY ?? match.ballY;
    const live = match.spatial?.ball;
    const height = a?.ballHeight ?? (live?.inHands ? 1.08 : live?.flight?.z ?? 0);
    if (!a || !b || a===b || fraction<=0) return {x,y,height};
    if(a.runOut&&!b.runOut)return {x,y,height};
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

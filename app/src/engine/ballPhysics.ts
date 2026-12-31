// Metros e segundos. O ponto de mira nunca é uma condição de parada.
export type BallVelocity = { bend?:number; vx:number; vy:number; vz:number; z:number };
export type BallSurface = { drag:number; wet:boolean; water?:number; wind?:number };
export const GRAVITY = 9.8;
export const AIR_DRAG = .35;

export function groundPassSpeed(metres:number, dryDrag:number) {
    // Um toque curto pede menos força que uma inversão. A chuva ainda pode
    // encurtar a trajetória, porque a batida é calculada para o piso seco.
    const arrival = Math.min(12, 6 + .38 * metres);
    return Math.min(27, Math.sqrt(arrival ** 2 + 2 * dryDrag * metres));
}

export function airTravelTime(metres:number, speed:number) {
    return 2 * metres / (speed + Math.sqrt(Math.max(0, speed ** 2 - 2 * AIR_DRAG * metres)));
}

export function descendingTime(z:number, vz:number, height = 0) {
    return (vz + Math.sqrt(Math.max(0, vz ** 2 + 2 * GRAVITY * (z - height)))) / GRAVITY;
}

// Integra até o tempo indicado ou até uma distância horizontal (contato/linha).
// Cada quique encerra um trecho. O restante do passo usa a velocidade após o
// impacto. O último trecho de rolamento dura só até v = 0, sem inverter o rumo.
export function travelBall(initial:BallVelocity, surface:BallSurface, seconds:number, limit = Infinity) {
    const initialSpeed = Math.hypot(initial.vx, initial.vy);
    let speed = initialSpeed, z = initial.z, vz = initial.vz;
    let distance = 0, time = 0, airborne=0;
    const water=surface.water??(surface.wet?1:0);
    while (time < seconds) {
        const flying = z > 0 || vz > 0;
        const drag = flying ? AIR_DRAG : surface.drag;
        const landing = flying ? descendingTime(z, vz) : Infinity;
        const interval = Math.min(seconds - time, landing);
        const moving = Math.min(interval, speed / drag);
        const run = moving * (speed - .5 * drag * moving);
        const left = limit - distance;
        // Raiz menor de d = v*t - a*t²/2, estável também para distâncias curtas.
        const stop = left < run;
        const dt = stop ? 2 * left / (speed + Math.sqrt(Math.max(0, speed ** 2 - 2 * drag * left))) : interval;
        distance += stop ? left : run;
        speed = dt >= speed / drag ? 0 : speed - drag * dt;
        time += dt;
        if (flying) {
            airborne+=dt;
            z = Math.max(0, z + vz * dt - .5 * GRAVITY * dt ** 2);
            vz -= GRAVITY * dt;
            if (dt === landing) {
                z = 0;
                // A batida mais vertical dissipa mais velocidade horizontal.
                // O gramado molhado amortece o salto. Não perpetuar microquiques.
                speed *= 1 - Math.min(.26, -vz * (.024+.007*water));
                vz = -vz * (.43-.13*water);
                if (vz < .85) vz = 0;
            }
        } else vz = 0;
        if (stop || dt === interval && interval < landing) break;
    }
    const scale = initialSpeed ? distance / initialSpeed : 0;
    const factor = initialSpeed ? speed / initialSpeed : 0;
    // Vento lateral em km/h. Só há impulso durante o voo.
    const impulse=(surface.wind??0)*.025*airborne;
    // Integra o arco em metros. O mesmo sinal acompanha a rotação do intervalo.
    if(initial.bend && distance>0){
        const turn=initial.bend*distance,cos=Math.cos(turn),sin=Math.sin(turn);
        const along=scale*sin/turn,across=scale*(1-cos)/turn;
        const vx=(initial.vx*cos-initial.vy*sin)*factor;
        const vy=(initial.vy*cos+initial.vx*sin)*factor+(speed?impulse:0);
        return {dx:initial.vx*along-initial.vy*across,dy:initial.vy*along+initial.vx*across+impulse*(time-airborne*.5),
            vx,vy,z,vz,distance,time,speed:Math.hypot(vx,vy)};
    }
    const vx=initial.vx*factor,vy=initial.vy*factor+(speed?impulse:0);
    return {dx:initial.vx*scale,dy:initial.vy*scale+impulse*(time-airborne*.5),vx,vy,
        z,vz,distance,time,speed:impulse?Math.hypot(vx,vy):speed};
}

// Um domínio mal amortecido conserva parte do movimento relativo da bola.
// Um passe forte, longe do corpo ou mal recebido escapa mais do que uma bola
// próxima. O desvio lateral segue o lado do contato, não o lado do campo.
export function missedControl(ball:BallVelocity, player:{vx:number;vy:number}, skill:number, offset:number) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const miss = Math.min(1, Math.abs(offset));
    const retain = Math.min(.75, Math.max(.18, .4 + (12 - skill)*.015 + (speed-12)*.009 + miss*.18));
    const sideways = Math.max(-1,Math.min(1,offset))*.22;
    return {
        vx:ball.vx*retain - ball.vy*sideways + player.vx*(1-retain)*.5,
        vy:ball.vy*retain + ball.vx*sideways + player.vy*(1-retain)*.5,
        z:ball.z, vz:ball.vz*.35
    };
}

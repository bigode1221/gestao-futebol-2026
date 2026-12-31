import { framePeriod, heatCell, tacticalPoint } from '../engine/pitchOrientation';
import { sampleBall } from '../engine/ballPlayback';
import { throwPose } from '../engine/restarts';
import { interventionPose } from '../engine/boxPlay';
import { kitStyle } from '../engine/kitContrast';
import React, { useEffect, useRef } from 'react';
import type { LiveMatchState, MatchMicroStep } from '../engine/matchEngine';
export interface PitchPlayback {
    frames: MatchMicroStep[];
    cursor: number;
}
interface Props {
    clean?:boolean;
    match: LiveMatchState;
    playback: React.RefObject<PitchPlayback | null>;
    homeColor: string;
    awayColor: string;
    userClubId: string;
    ghosts: boolean;
    analysis: boolean;
    selectedId: string;
    camera?: '2d' | 'isometrica';
    onSelect?: (playerId: string) => void;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const safe = (s: string) => /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#4896bd';
/** Draws the actual simulation; independent of simulation RNG, never moves a player by itself. */
export function SpatialPitch(props: Props) {
    const canvas = useRef<HTMLCanvasElement | null>(null), latest = useRef(props);
    const hitTargets = useRef<{ id: string; x: number; y: number }[]>([]);
    latest.current = props;
    useEffect(() => {
        let raf = 0;
        const el = canvas.current;
        if (!el)
            return;
        const ctx = el.getContext('2d',{alpha:false});
        if (!ctx)
            return;
        let W = 0, H = 0, dpr = 1, revision = 0, lastRevision = -1, lastProps: Props | null = null, lastCursor = -1, lastFrames: MatchMicroStep[] | undefined;
        // Reutiliza a pintura estática até mudar a câmera, o tamanho ou a torcida.
        const turf=document.createElement('canvas');
        let cacheKey='',cap=2,previousFrame=0,slow=0;
        const resize = () => { const r = el.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(cap, window.devicePixelRatio || 1); el.width = Math.max(1, Math.round(W * dpr)); el.height = Math.max(1, Math.round(H * dpr)); revision++; };
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        observer?.observe(el);
        window.addEventListener('resize', resize);
        resize();
        const draw = () => {
            const { match, playback, homeColor, awayColor, userClubId, ghosts, analysis, selectedId, camera } = latest.current;
            const p = playback.current;
            if (lastProps === latest.current && lastRevision === revision && lastCursor === (p?.cursor ?? -1) && lastFrames === p?.frames) {
                raf = requestAnimationFrame(draw);
                return;
            }
            const now=performance.now(), dt=now-previousFrame;
            previousFrame=now;
            if(dt>42&&dt<400)slow++;else slow=Math.max(0,slow-1);
            if(slow>=6&&dpr>1.25){
                cap=1.25;
                resize();
            }
            lastProps = latest.current;
            lastRevision = revision;
            lastCursor = p?.cursor ?? -1;
            lastFrames = p?.frames;
            const a = p?.frames[Math.min(p.frames.length - 1, Math.floor(p.cursor))], b = p?.frames[Math.min(p.frames.length - 1, Math.floor(p.cursor) + 1)] ?? a;
            const f = p ? Math.min(1, p.cursor - Math.floor(p.cursor)) : 0;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (W < 5 || H < 5) {
                raf = requestAnimationFrame(draw);
                return;
            }
            const throwing=throwPose(a?.throwMotion,b?.throwMotion,f);
            const perspective = camera === 'isometrica';
            const fieldH = Math.max(1, Math.min(H - (perspective ? 58 : 30), (W - 16) / (perspective ? 2.6 : 1.55)));
            const fieldW = Math.max(1, Math.min(W - 28, fieldH * (perspective ? 2.67 : 1.86)));
            const padY = (H - fieldH) / 2;
            const X = (x: number, y = 50) => W / 2 + fieldW * (x / 100 - .5) * (perspective ? .68 + .32 * y / 100 : 1);
            const Y = (y: number) => padY + fieldH * y / 100;
            const polygon = (points: [number, number][]) => {
                ctx.beginPath();
                for (const [i, [x, y]] of points.entries()) {
                    if (i === 0) ctx.moveTo(X(x, y), Y(y));
                    else ctx.lineTo(X(x, y), Y(y));
                }
                ctx.closePath();
            };
            const quad = (x: number, y: number, w: number, h: number) => polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
            const key=[revision,camera,match.matchConditions?.occupancy].join('/');
            if(cacheKey!==key){
                const grass = ctx.createLinearGradient(0, 0, 0, H);
                grass.addColorStop(0, perspective ? '#121d2a' : '#173b31');
                grass.addColorStop(1, perspective ? '#20343e' : '#1c4437');
                ctx.fillStyle = grass;
                ctx.fillRect(0, 0, W, H);
                if (perspective) {
                    for (let row = 0; row < 4; row++) {
                        for (let i = 0; i < 64; i++) {
                            const density = (match.matchConditions?.occupancy ?? 70) / 100;
                            if ((i * 29 + row * 13) % 97 / 97 > density) continue;
                            ctx.fillStyle = (i + row * 9) % 5 === 0 ? '#c8b970' : (i + row) % 3 === 0 ? '#658b9d' : '#42596e';
                            ctx.fillRect(W / 2 - fieldW * .34 + i * fieldW * .68 / 64, 3 + row * 4, 3.2, 2.1);
                        }
                    }
                }
                for (let i = 0; i < 12; i++) {
                    ctx.fillStyle = i % 2 ? '#286a46' : '#317a51';
                    quad(i * 100 / 12, 0, 100 / 12, 100);
                    ctx.fill();
                }
                ctx.strokeStyle = 'rgba(225,252,235,.75)';
                ctx.lineWidth = 1;
                const mark = (x: number, y: number, w: number, h: number) => { quad(x, y, w, h); ctx.stroke(); };
                mark(0, 0, 100, 100);
                mark(0, 20.35, 15.71, 59.3);
                mark(84.29, 20.35, 15.71, 59.3);
                mark(0, 36.53, 5.24, 26.94);
                mark(94.76, 36.53, 5.24, 26.94);
                mark(-1.5, 44.62, 1.5, 10.76);
                mark(100, 44.62, 1.5, 10.76);
                ctx.beginPath();
                ctx.moveTo(X(50, 0), Y(0));
                ctx.lineTo(X(50, 100), Y(100));
                ctx.stroke();
                polygon(Array.from({ length: 36 }, (_, i) => {
                    const angle = i * Math.PI / 18;
                    return [50 + Math.cos(angle) * 8.71, 50 + Math.sin(angle) * 13.46];
                }));
                ctx.stroke();
                if (perspective) {
                    for (const gx of [0, 100]) {
                        const baseX = X(gx, 44.62), tipX = X(gx, 55.38);
                        ctx.strokeStyle = '#e2e8f0';
                        ctx.beginPath();
                        ctx.moveTo(baseX, Y(44.62));
                        ctx.lineTo(baseX, Y(44.62) - 10);
                        ctx.lineTo(tipX, Y(55.38) - 10);
                        ctx.lineTo(tipX, Y(55.38));
                        ctx.stroke();
                    }
                }
                turf.width=el.width;turf.height=el.height;
                const copy=turf.getContext('2d',{alpha:false});
                if(copy){
                    copy.drawImage(el,0,0);
                    cacheKey=key;
                }
            }else{
                ctx.setTransform(1,0,0,1,0,0);
                ctx.drawImage(turf,0,0);
                ctx.setTransform(dpr,0,0,dpr,0,0);
            }
            ctx.lineWidth=1;
            const dotList = a?.dots ?? match.dots;
            const byId = new Map((b?.dots ?? dotList).map(v => [v.playerId, v]));
            const pos = dotList.map(v => { const next = byId.get(v.playerId); return { ...v, x: next ? mix(v.x, next.x, f) : v.x, y: next ? mix(v.y, next.y, f) : v.y }; });
            const period=framePeriod(a,match), home = match.homeClubId === userClubId;
            const homeTactic=a?.homeTactic??match.homeTactic, awayTactic=a?.awayTactic??match.awayTactic;
            const t=home?homeTactic:awayTactic;
            if (ghosts) {
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = 'rgba(255,255,255,.32)';
                for (const slot of t.slots) {
                    if (!slot.playerId || !(pos.some(v => v.playerId === slot.playerId)))
                        continue;
                    ctx.beginPath();
                    const ghost=tacticalPoint(slot,home?'home':'away',period);
                    ctx.arc(X(ghost.x,ghost.y),Y(ghost.y),6,0,Math.PI*2);
                    ctx.stroke();
                }
                ctx.setLineDash([]);
            }
            if (analysis && match.spatial) {
                const tm = match.spatial.telemetry;
                const heat = tm.heat[selectedId];
                if (heat) {
                    const max = Math.max(1, ...heat);
                    // O mapa acumulado é relativo ao time. Exibir no sentido do quadro.
                    heat.forEach((v, index) => {
                        if (!v) return;
                        const i=heatCell(index,period);
                        ctx.fillStyle = `rgba(255,188,47,${Math.sqrt(v / max) * .48})`;
                        quad((i % 10) * 10, Math.floor(i / 10) * 100 / 6, 10, 100 / 6);
                        ctx.fill();
                    });
                }
                else {
                    const map = new Map(pos.map(v => [v.playerId, v]));
                    for (const [key, count] of Object.entries(tm.passes)) {
                        if (count < 2)
                            continue;
                        const [u, v] = key.split('|'), p = map.get(u), q = map.get(v);
                        if (!p || !q || p.team !== (home ? 'home' : 'away'))
                            continue;
                        ctx.strokeStyle = safe(home ? homeColor : awayColor);
                        ctx.globalAlpha=.65;
                        ctx.lineWidth = Math.min(3, Math.sqrt(count) * .7);
                        ctx.beginPath();
                        ctx.moveTo(X(p.x, p.y), Y(p.y));
                        ctx.lineTo(X(q.x, q.y), Y(q.y));
                        ctx.stroke();ctx.globalAlpha=1;
                    }
                }
                for (const side of ['home', 'away'] as const) {
                    const ids = new Set((side === 'home' ? homeTactic : awayTactic).slots.filter(s => s.macroHint === 'DEF').map(s => s.playerId));
                    const line = pos.filter(v => v.team === side && ids.has(v.playerId));
                    if (line.length < 2)
                        continue;
                    line.sort((x, y) => x.y - y.y);
                    ctx.strokeStyle = safe(side === 'home' ? homeColor : awayColor);
                    ctx.setLineDash([4, 4]);
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    line.forEach((v, i) => i ? ctx.lineTo(X(v.x, v.y), Y(v.y)) : ctx.moveTo(X(v.x, v.y), Y(v.y)));
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }
            hitTargets.current = pos.map(dot => ({ id: dot.playerId, x: X(dot.x, dot.y), y: Y(dot.y) - (perspective ? 7 : 0) }));
            const r = Math.max(5.5, Math.min(10, fieldH * .035));
            const homeKit=kitStyle(homeColor),awayKit=kitStyle(awayColor);
            const carrier = a?.ballCarrierId ?? (!a ? match.ballCarrierId : null);
            for (const dot of perspective ? pos.slice().sort((u, v) => u.y - v.y) : pos) {
                const x = X(dot.x, dot.y), y = Y(dot.y), kit=dot.team==='home'?homeKit:awayKit,col=kit.fill;
                const action = interventionPose(dot.intervention, byId.get(dot.playerId)?.intervention, f);
                const slide = action?.kind==='slide' ? action.strength : 0;
                const sign = action && action.at.x < dot.x*1.05 ? -1 : 1;
                ctx.fillStyle = 'rgba(0,0,0,.30)';
                ctx.beginPath();
                ctx.ellipse(x + 1, y + 2, r + 1, r * .7, 0, 0, Math.PI * 2);
                ctx.fill();
                if (perspective) {
                    const next = byId.get(dot.playerId);
                    const dx = next ? next.x - dot.x : 0;
                    const dy = next ? next.y - dot.y : 0;
                    const running = Math.hypot(dx, dy) > .10;
                    const stride = running ? Math.sin((p?.cursor ?? 0) * 1.05 + dot.shirtNumber) * (r * .43) : 0;
                    const scale = .72 + dot.y * .004;
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.scale(scale, scale);
                    ctx.rotate(-sign*slide*1.05);
                    if (action?.kind==='smother'||action?.kind==='save') ctx.rotate(sign*action.strength*.86);
                    ctx.lineCap = 'round';
                    ctx.strokeStyle = '#dbe7e6';
                    ctx.lineWidth = r * .29;
                    ctx.beginPath();
                    ctx.moveTo(-r * .23, -r * .74);
                    ctx.lineTo(-r * .28 + stride, -.25);
                    ctx.moveTo(r * .23, -r * .74);
                    ctx.lineTo(r * .28 - stride + sign*(action?.strength??0)*r, -.25);
                    ctx.stroke();
                    ctx.fillStyle = col;
                    ctx.strokeStyle = kit.stroke;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.roundRect(-r * .67, -r * 2.05, r * 1.34, r * 1.33, r * .23);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = ['#d9ac84','#b98466','#865b45'][dot.shirtNumber % 3];
                    ctx.beginPath();
                    ctx.arc(dx < -.04 ? -r * .12 : r * .10, -r * 2.28, r * .36, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.fillStyle = col;
                    ctx.strokeStyle = kit.stroke;
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.arc(x, y, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }
                if (action) {
                    const tx=X(action.at.x/1.05,action.at.y/.68), ty=Y(action.at.y/.68);
                    const angle=Math.atan2(ty-y,tx-x);
                    const extension=Math.min(Math.hypot(tx-x,ty-y),r*2)*action.strength
                        *(action.result==='miss'?.60:1);
                    ctx.save();
                    ctx.globalAlpha=action.strength;
                    ctx.lineCap='round';
                    ctx.strokeStyle=action.result==='foul'?'#fb7185':'#e2e8f0';
                    ctx.lineWidth=slide ? 3 : 2;
                    ctx.beginPath();
                    ctx.moveTo(x-Math.cos(angle)*slide*r*1.45,y-Math.sin(angle)*slide*r*1.45);
                    ctx.lineTo(x+Math.cos(angle)*extension,y+Math.sin(angle)*extension);
                    ctx.stroke();
                    ctx.restore();
                }
                if (a?.activeDuel?.defenderIds.includes(dot.playerId)) {
                    ctx.strokeStyle = a.activeDuel.doubleTeam ? '#fb7185' : '#7dd3fc';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
                    ctx.stroke();
                }
                if (dot.playerId === selectedId) {
                    ctx.strokeStyle = '#7dd3fc';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(x, y, r + 3, 0, Math.PI * 2);
                    ctx.stroke();
                }
                if (dot.playerId === carrier) {
                    ctx.strokeStyle = '#f8d95c';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(x, y, r + 2.2, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.fillStyle = kit.text;
                ctx.font = `bold ${Math.max(7, r * .93)}px system-ui`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.strokeStyle = 'rgba(0,0,0,.55)';
                ctx.lineWidth = 2;
                ctx.fillText(String(dot.shirtNumber), x, perspective ? y - r * 1.29 * (.72 + dot.y * .004) : y);
                if(dot.yellow){ctx.fillStyle='#facc15';ctx.fillRect(x+r*.6,y-r,4,6);}
                if (!latest.current.clean && (dot.playerId === carrier || dot.playerId === selectedId)) {
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 9px system-ui';
                    ctx.strokeText(dot.shortName, x, y + r + 7);
                    ctx.fillText(dot.shortName, x, y + r + 7);
                }
            }
            const point = sampleBall(a,b,match,f);
            const x = X(point.x,point.y), y = Y(point.y), height = point.height;
            const thrower=throwing && pos.find(v=>v.playerId===throwing.id);
            const ballY=thrower && throwing
                ? y - Math.min(15,height*3.2)*(1-throwing.strength)
                    + throwing.strength*(perspective ? -height*r*1.37*(.72+thrower.y*.004) : throwing.inward*r*.95)
                : y - Math.min(15,height*3.2);
            if (thrower && throwing) {
                const px=X(thrower.x,thrower.y), py=Y(thrower.y);
                ctx.save();
                ctx.lineCap='round';
                ctx.strokeStyle='#e5b790';
                ctx.globalAlpha=throwing.strength;
                ctx.lineWidth=r*.31;
                for (const side of [-1,1]) {
                    ctx.beginPath();
                    ctx.moveTo(px+side*r*.62,py-(perspective?r*1.22:0));
                    ctx.lineTo(px+side*r*.94,(py+ballY)/2-(perspective?r*.64:0));
                    ctx.lineTo(x+side*r*.40,ballY);
                    ctx.stroke();
                }
                ctx.restore();
            }
            if (a?.ballFlight && a.passTrailKind !== 'none') {
                ctx.beginPath();
                ctx.moveTo(X(a.ballFromX, a.ballFromY), Y(a.ballFromY));
                ctx.lineTo(x, y);
                ctx.strokeStyle = a.passTrailKind === 'shot' ? 'rgba(255,214,85,.65)' : 'rgba(255,255,255,.29)';
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }
            const ref=a?.referee??(match.spatial?.referee?{x:match.spatial.referee.x/105*100,y:match.spatial.referee.y/68*100}:undefined);
            if(ref){ctx.fillStyle='#111827';ctx.strokeStyle='#fef08a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(ref.x, ref.y),Y(ref.y),5,0,Math.PI*2);ctx.fill();ctx.stroke();}
            ctx.fillStyle = 'rgba(0,0,0,.38)';
            ctx.beginPath();
            ctx.ellipse(x, y + 1, Math.max(2,r*.31), Math.max(1.4,r*.22), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.strokeStyle = '#111a17';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, ballY, Math.max(3, r * .42), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(raf); observer?.disconnect(); window.removeEventListener('resize', resize); };
    }, []);
    return <canvas ref={canvas} className={`absolute inset-0 w-full h-full ${props.onSelect ? 'cursor-pointer' : 'pointer-events-none'}`}
        aria-label="Campo tático ao vivo" onClick={props.onSelect ? e => {
            const rect = e.currentTarget.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
            let closest = '', distance = 19;
            for (const target of hitTargets.current) {
                const gap = Math.hypot(target.x - x, target.y - y);
                if (gap < distance) { closest = target.id; distance = gap; }
            }
            props.onSelect?.(closest === props.selectedId ? '' : closest);
        } : undefined}/>;
}

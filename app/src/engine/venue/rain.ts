import {project,type V3} from './mesh';
import {strip,type Ground} from '../weather';
import type {Person} from './actors';

export type Shower={ground?:Ground;people:Person[];ball:V3;moving:boolean;time:number};
const fraction=(v:number)=>v-Math.floor(v);
// Nuvem em coordenadas do estádio. Os mesmos pingos mudam de perspectiva com a câmera.
const drops=Array.from({length:5400},(_,i)=>({
    x:fraction(73.526381*i)*126-63,z:fraction(69.152483*i)*101-48,
    phase:fraction(31.842261*i),rate:.42+.19*fraction(37.46323*i)
}));
export function rainLayer(ctx:CanvasRenderingContext2D,matrix:Float32Array,width:number,height:number,
    scene:Shower,quality:'light'|'auto'|'4k',night:boolean){
    const {ground:g,time:t,people,ball}=scene;
    if(!g||(!g.rain&&!g.water.some(x=>x>.08)))return;
    const scale=quality==='light'?.34:quality==='4k'?1:.67;
    const toScreen=(point:V3)=>project(matrix,point,width,height);
    ctx.save();
    if(g.rain){
        const count=Math.round(drops.length*scale*[0,.26,.62,1][g.rain]);
        const slope=g.wind*.014;
        ctx.fillStyle='rgba(42,67,89,'+(.036*g.rain)+')';
        ctx.fillRect(0,0,width,height);
        ctx.lineWidth=Math.max(.62,height/860);
        ctx.strokeStyle=night?'#e8f8ff':'#d2edff';
        for(let layer=0;layer<2;layer++){
            ctx.globalAlpha=(night?.39:.29)*(layer?1:.65);
            ctx.beginPath();
            for(let i=layer;i<count;i+=2){
                const d=drops[i],h=26*fraction(d.phase-t*d.rate);
                const z=d.z-h*slope;
                const p=toScreen([d.x,h,z]);
                if(!p||p.depth<3||p.x<0||p.x>width||p.y<0||p.y>height+30)continue;
                const length=(layer?.56:.34)*(.52+g.rain*.18);
                const q=toScreen([d.x,h+length,z-length*slope]);
                if(q){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)}
            }
            ctx.stroke();
        }
        ctx.globalAlpha=.36;
        ctx.beginPath();
        for(let i=0;i<count*.08;i++){
            const d=drops[i];
            if(Math.abs(d.z)>33||Math.abs(d.x)>52||g.water[strip(d.z+34)]<.42)continue;
            const p=toScreen([d.x,.055,d.z]);
            if(!p)continue;
            const radius=.24*height*fraction(d.phase+t*1.9)/Math.max(1,p.depth);
            ctx.moveTo(p.x+radius,p.y);
            ctx.ellipse(p.x,p.y,radius,radius*.30,0,0,Math.PI*2);
        }
        ctx.stroke();
    }
    // Trajetórias balísticas curtas nos pontos de contato, mesmo depois da chuva.
    ctx.fillStyle='#d9f5ff';
    const spray=(x:number,z:number,power:number,offset:number)=>{
        const water=g.water[strip(z+34)];
        if(water<.08)return;
        const count=Math.ceil(17*scale*power*water);
        for(let i=0;i<count;i++){
            const d=drops[i],a=d.x*1.31;
            const u=fraction(t*3.2+d.phase+offset);
            const r=(.18+.45*u)*power;
            const p=toScreen([x+r*Math.cos(a),.06+1.65*power*u*(1-u),z+r*Math.sin(a)]);
            if(!p)continue;
            const size=Math.max(1,.065*height/p.depth);
            ctx.globalAlpha=(1-u)*.84;
            ctx.fillRect(p.x,p.y,size,size);
        }
    };
    if(ball[1]<.37&&scene.moving)spray(ball[0],ball[2],.76,.4);
    for(const p of people){
        const fall=p.action&&['slide','save','smother'].includes(p.action.kind);
        if(fall||p.speed>2.5&&Math.abs(Math.sin(p.step))>.62)
            spray(p.x,p.z,fall?1.35:.45,p.step*.06);
    }
    ctx.restore();
}

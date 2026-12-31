import type {Club,Fixture,Player,TeamTactic} from './types';
import type {LiveMatchState} from './matchEngine';
import {fixtureKickoff} from './fixtureTime';

export const skies=['Seco','Garoa','Chuva','Temporal'] as const;
export const strips=['lado das cabines','centro','lado oposto'];
type Side='home'|'away';
export type Rain=0|1|2|3;
export type Forecast={chance:number;start:number;end:number;peak:Rain;wind:number;seed:number};
export type Ground={rain:Rain;water:number[];wear:number[];wind:number;minute:number};
export type PitchReport={
    minutes:number;peak:Rain;heavy:number;peakWater:number[];wear:number[];
    short:number[];slips:number[];spills:number;changed:Partial<Record<Side,number>>;
    maintenance:number;saved:number;
};
export type Weather={
    forecast:Forecast;ground:Ground;level:number;report:PitchReport;auto:Record<Side,boolean>;
    stress:Record<string,number>;alerts:string[];
};
function hash(s:string){
    let h=2166136261;
    for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
    return h>>>0;
}
const unit=(x:number)=>Math.max(0,Math.min(1,x));
export const strip=(y:number)=>y<22.67?0:y<45.33?1:2;
export const meanWater=(g?:Ground)=>g?(g.water[0]+g.water[1]+g.water[2])/3:0;
export const drenched=(g:Ground)=>Math.max(...g.water)>=.58;
export function forecast(f:Parameters<typeof fixtureKickoff>[0],city=f.homeClubId):Forecast{
    const hour=Number(fixtureKickoff(f).slice(0,2)),month=Number(f.dateIso.slice(5,7));
    // Clima fictício local. O relógio do dispositivo não participa do sorteio.
    const seed=hash([city,f.dateIso,hour].join('/'));
    const chance=10+hash(city)%15+([1,2,3,11,12].includes(month)?14:0)+(hour>=16?5:0);
    const peak:Rain=seed%100>=chance?0:(seed>>>8)%10<3?1:(seed>>>8)%10<8?2:3;
    const start=seed&256?(seed>>>16)%63:-1-(seed>>>12)%38;
    return {seed,chance,start,end:start+35+(seed>>>20)%90,peak,wind:((seed&1)?1:-1)*(4+(seed>>>10)%(peak===3?28:14))};
}
export function evolve(prev:Ground,f:Forecast,minute:number,level:number):Ground{
    const edge=Math.min(minute-f.start,f.end-minute);
    const rain=Math.min(f.peak,edge<0?0:edge<4?1:edge<8?2:3) as Rain;
    const wind=f.wind*(rain?.85+.15*Math.sin((minute+f.seed)*.19):0);
    const wear=prev.wear.map((v,i)=>unit(v+(minute>0?(i===1?.002:.0012)*(1+rain*.28):0)));
    const water=prev.water.map((v,i)=>{
        const lowSpot=.8+((f.seed>>>(i*6))%47)/100;
        const inflow=[0,.008,.023,.048][rain]*lowSpot*(1+wear[i]*.38);
        const drain=(.003+.004*level+v*(.012+.025*level))*(1-wear[i]*.38);
        return unit(v+inflow-drain*(rain?.55:1));
    });
    return {minute,rain,water,wear,wind};
}
export function initWeather(f:Fixture,home:Club,away:Club,level:number,user?:string,custom?:Forecast):Weather{
    const plan=custom??forecast(f,home.city);
    const last=home.pitchCare;
    const days=last?Math.max(0,(Date.parse(f.dateIso)-Date.parse(last.date))/86400000):0;
    const wear=last?last.wear.map(v=>unit(v-days*(.026+level*.009))):[0,0,0];
    let ground:Ground={rain:0,wind:0,water:[0,0,0],wear,minute:0};
    for(let m=Math.min(0,plan.start);m<=0;m++)ground=evolve(ground,plan,m,level);
    const auto=(c:Club)=>c.id!==user||c.rainPlan===f.id;
    return {forecast:plan,level,ground,auto:{home:auto(home),away:auto(away)},alerts:[],stress:{},
        report:{minutes:0,heavy:0,peak:0,peakWater:[0,0,0],wear,short:[0,0,0],slips:[0,0,0],spills:0,changed:{},maintenance:0,saved:0}};
}
export function weatherStep(s:LiveMatchState){
    const w=s.weather;
    if(!w)return;
    const minute=s.clock?.elapsed??s.minute;
    if(w.ground.minute>=minute)return;
    const prev=w.ground,g=w.ground=evolve(prev,w.forecast,minute,w.level),r=w.report;
    if(s.matchConditions)s.matchConditions.wet=!!g.rain||meanWater(g)>.02;
    if(g.rain)r.minutes++;
    r.peak=Math.max(g.rain,r.peak) as Rain;
    r.peakWater=r.peakWater.map((v,i)=>Math.max(v,g.water[i]));
    r.wear=g.wear;
    if(drenched(g)){
        r.heavy++;
        if(!drenched(prev)||minute===1){
            const min=Math.min(...g.water),driest=strips[g.water.indexOf(min)];
            const advice=Math.max(...g.water)-min>.1?'Inverta para o '+driest+'.':'Dispute a segunda bola.';
            w.alerts.push(s.minute+'′ · Campo pesado. '+advice);
        }
    }else if(prev.rain&&!g.rain)w.alerts.push(s.minute+'′ · Parou de chover. Confira as faixas antes de voltar ao passe curto.');
    // Custo de reparo em reais. A drenagem reduz o trabalho necessário.
    const base=(r.minutes*60+r.heavy*125);
    r.saved=Math.round(base*w.level*.18);
    r.maintenance=base-r.saved;
}
export function weatherTactic(s:LiveMatchState,side:Side,t:TeamTactic,record=false):TeamTactic{
    const w=s.weather;
    if(!w?.auto[side]||!drenched(w.ground))return t;
    const press=t.outOfPossession.pressingIntensity;
    const lower=press==='extrema'||press==='alta'?'normal':'menor';
    if(record&&s.minute>0&&(press!==lower||t.inPossession.passingDirectness!=='direto'||t.inTransition.gkDistribution!=='longo')){
        w.report.changed[side]??=s.minute;
    }
    return {...t,outOfPossession:{...t.outOfPossession,pressingIntensity:lower},
        inPossession:{...t.inPossession,passingDirectness:'direto'},
        inTransition:{...t.inTransition,gkDistribution:'longo'}};
}
export function stress(w:Weather,id:string,amount:number){
    w.stress[id]=(w.stress[id]??0)+amount;
}
// Somar exposição por ação, aplicar uma única vez na avaliação médica.
export function rainRisk(base:number,p:Player,minutes:number,w?:Weather,increase=.10){
    if(!w||!minutes)return base;
    const load=unit((w.stress[p.id]??0)/(minutes*.75));
    const balance=p.attributes.equilibrio??12;
    const susceptibility=unit(.72+(12-balance)*.025+Math.max(0,75-p.stamina)*.004+(p.medical?.type==='muscular'?.18:0));
    return Math.min(.085,base*(1+increase*load*susceptibility));
}
export function slip(w:Weather,p:Player,stamina:number,y:number,time:number){
    const i=strip(y),water=w.ground.water[i];
    stress(w,p.id,water);
    const chance=.006*water*water*(1+(12-(p.attributes.equilibrio??12))*.045+Math.max(0,70-stamina)*.018);
    if(hash(p.id+'|'+time+'|'+w.forecast.seed)/4294967296>=chance)return false;
    w.report.slips[i]++;
    if(stamina<63&&w.alerts.length<6)w.alerts.push(w.ground.minute+'′ · '+p.name+' perdeu o apoio com '+Math.round(stamina)+'% de energia.');
    return true;
}

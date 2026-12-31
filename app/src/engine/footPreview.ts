import {createNewGameSave} from './seasonEngine';
import {createLiveMatch} from './matchEngine';
import {playSpatialMinute} from './spatialMatch';
import {forecast,initWeather} from './weather';
import type {Player} from './types';
import type {Foot} from './footwork';

type Profile=Player['preferredFoot'];
export type Drill={attack:Profile;defense:Profile;plant:Foot;right:boolean;cover:boolean;wet:boolean};
export const defaults:Drill={attack:'Esquerdo',defense:'Direito',plant:1,right:true,cover:false,wet:false};

// Partida independente. Nunca lê nem grava a carreira do treinador.
export function prepareDrill(){
  const save=createNewGameSave({managerName:'Treino',managerNationality:'Brasil',userClubId:''});
  const fx=save.fixtures[0],team=(id:string)=>save.clubs.find(c=>c.id===id)!;
  const home=team(fx.homeClubId),away=team(fx.awayClubId);
  const start=createLiveMatch(fx,home,away,{userClubId:home.id});
  return (config:Drill,seed=5)=>{
    const {attack,defense,plant,right,cover,wet}=config;
    const m=structuredClone(start),z=m.spatial!;
    m.minute=14;
    m.rngSeed=seed-m.minute*997;
    m.weather=initWeather(fx,home,away,m.homePitchQuality??0,home.id,
      {...forecast(fx,home.city),start:-26,end:62,peak:wet?3:0,wind:0});
    m.matchConditions!.wet=wet;
    Object.assign(m.awayTactic.outOfPossession,{defensiveLine:'media',engagementBlock:'bloco_medio',pressingIntensity:'normal'});
    Object.assign(m.homeTactic.inPossession,{creativeFreedom:'equilibrado',passingDirectness:'normal',
      runPreference:'equilibrado',dribbling:'normal',tempo:'normal',timeWasting:'nunca'});
    const player=(slot:number,side='home')=>z.agents.find(p=>p.side===side&&p.slot===slot)!;
    const q=player(6),o=player(3,'away'),y=(v:number)=>right?68-v:v;
    for(const a of z.agents)Object.assign(a,{x:a.side==='home'?2:99,y:y(3+a.slot*5),vx:0,vy:0});
    Object.assign(q,{x:48,y:y(20),vx:2,facing:0});
    Object.assign(o,{x:52.1,y:y(20.6),vx:-1,facing:Math.PI,planted:{foot:plant,until:z.time+1}});
    if(cover)Object.assign(player(4,'away'),{x:54.2,y:y(18),vx:-1});
    Object.assign(player(5),{x:44,y:y(32)});
    Object.assign(m.homeTactic.slots.find(t=>t.playerId===q.id)!,{
      roleId:'wg_inverted',macroHint:'ATA',duty:'atacar',individualInstruction:'padrao',x:right?88:12});
    const attacker=m.homePlayers.find(p=>p.id===q.id)!,defender=m.awayPlayers.find(p=>p.id===o.id)!;
    const set=(p:Player,f:Profile)=>Object.assign(p,{preferredFoot:f,weakFoot:f==='Ambidestro'?20:8});
    set(attacker,attack);set(defender,defense);
    Object.assign(attacker.attributes,{drible:16,decisoes:15,primeiroToque:16,equilibrio:16,
      posicionamento:15,velocidade:17,acceleration:16,agilidade:16});
    m.homeStamina[q.id]=98;
    z.lastSide='home';z.lastChange=-20;z.hold=3;
    z.ball={x:48.65,y:q.y,carrier:q.id,restart:null,restartSide:'home',flight:null,wait:0};
    playSpatialMinute(m,true);
    const stop=m.microSteps.findIndex((f,i)=>i>0&&f.ballCarrierId!==q.id);
    const frames=m.microSteps.slice(0,stop>0?Math.min(18,stop+5):18);
    m.microSteps=frames;
    return {match:m,frames,attacker,defender,stop};
  };
}

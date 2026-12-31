import { createNewGameSave, getNextUserFixture } from '../seasonEngine';
import { createLiveMatch, stepMatchMinute } from '../matchEngine';
import { playSpatialMinute } from '../spatialMatch';
import { GoalReplayArchive, type GoalReplay } from '../goalReplay';

// Uma partida isolada e reproduzível. Não abre nem grava a carreira do usuário.
export async function previewPlays(movement=false){
  const save=createNewGameSave({managerName:'Teste 3D',managerNationality:'Brasil',userClubId:''});
  const fixture=getNextUserFixture(save)!;
  const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
  const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
  const match=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
  match.rngSeed=29;
  match.phaseLabel='Escanteio · bola na área';
  // Exercício de escanteio iniciado durante o voo. O motor decide quem chega,
  // a altura do contato, a finalização e a reação do goleiro.
  const z0=match.spatial!;
  const taker=match.homeTactic.slots.find(p=>p.macroHint==='MEI')!.playerId!;
  const runner=match.homeTactic.slots.find(p=>p.roleId.startsWith('st_'))!.playerId!;
  const from={x:104.75,y:.25},target={x:98,y:32};
  for(const a of z0.agents){
    if(a.id===taker)Object.assign(a,from);
    else if(a.id===runner)Object.assign(a,{x:95,y:31});
    else if(a.id===match.awayTactic.slots[0].playerId)Object.assign(a,{x:103.5,y:34});
    else if(a.side==='away')Object.assign(a,{x:80+a.slot*.55,y:14+a.slot*3.8});
    else if(a.slot>0)Object.assign(a,{x:61+a.slot*2,y:15+a.slot*3});
  }
  const t=1.75;
  z0.ball={...from,carrier:null,restart:null,restartSide:'home',wait:0,flight:{
    side:'home',kind:'cross',from:taker,target:runner,fromRestart:'corner',precise:true,offside:false,
    origin:from,destination:target,vx:(target.x-from.x)/t,vy:(target.y-from.y)/t+.25,
    vz:4.9*t+1.75/t,z:0,age:0}};
  z0.origin={side:'home',kind:'corner',time:z0.time};
  for(const team of [match.homeTactic,match.awayTactic])team.inTransition.gkDistribution='curto_zagueiros';
  const archive=new GoalReplayArchive();
  let distribution:GoalReplay|undefined;
  const tackles=new Map<string,GoalReplay>();
  for(let n=0;n<8;n++){
    if(n===1){
      // Start a separate keeper distribution exercise with the ball in hand.
      const z=match.spatial!,keeper=match.homeTactic.slots.find(s=>s.macroHint==='GOL')!.playerId!;
      const cb=match.homeTactic.slots.find(s=>s.roleId.startsWith('cb_'))!.playerId!;
      for(const a of z.agents){
        if(a.id===keeper)Object.assign(a,{x:7,y:34,vx:0,vy:0});
        else if(a.id===cb)Object.assign(a,{x:16,y:23,vx:0,vy:0});
        else if(a.side==='away')a.x=Math.max(48,a.x);
      }
      z.ball={x:7,y:34,inHands:true,carrier:keeper,flight:null,restart:null,restartSide:'home',wait:0};
      z.hold=0;z.lastSide='home';
    }
    if(n%3===0)await new Promise<void>(resolve=>setTimeout(resolve,0));
    stepMatchMinute(match,save.userClubId);
    archive.ingest(match);
    const frames=match.microSteps;
    collectTackles(match);
    const i=frames.findIndex(f=>f.ballAction?.kind==='throw');
    if(i>3 && i<frames.length-5 && !distribution){
      const playerId=frames[i].ballAction!.playerId;
      const player=frames[i].dots.find(p=>p.playerId===playerId)!;
      distribution={id:'throw',minute:match.minute,eventIndex:-1,teamSide:player.team,
        action:'Reposição com a mão',scorerName:player.shortName,scoreAfter:{home:frames[i].homeGoals!,away:frames[i].awayGoals!},
        frames:frames.slice(Math.max(0,i-12),i+9)};
    }
    if(distribution && archive.goals.some(g=>g.finishType==='cabeça'))break;
  }
  function collectTackles(game:typeof match){
    const frames=game.microSteps;
    for(let j=8;j<frames.length-6&&tackles.size<2;j++){
      const f=frames[j];
      for(const p of f.dots){
        const hit=p.intervention;
        if(!hit||hit.time!==0||!(hit.kind==='slide'||hit.kind==='standing')||
            hit.result==='miss'||hit.result==='foul'||tackles.has(hit.kind))continue;
        tackles.set(hit.kind,{id:hit.kind,minute:game.minute,eventIndex:-1,teamSide:p.team,
          action:hit.kind==='slide'?'Carrinho':'Desarme em pé',scorerId:p.playerId,scorerName:p.shortName,
          scoreAfter:{home:f.homeGoals??0,away:f.awayGoals??0},frames:frames.slice(j-8,j+7)});
      }
    }
  }
  // Priorizar um carrinho de jogo corrido, com o restante do time em
  // movimento, sem a recolocação dos atletas no meio do clipe de treino.
  if(movement&&!tackles.has('slide')){
    const duel=createLiveMatch(fixture,home,away,{save,userClubId:save.userClubId});
    duel.rngSeed=124;
    stepMatchMinute(duel,save.userClubId);
    collectTackles(duel);
  }
  // Montar a aproximação em vez de depender de um adversário a 2 m no
  // minuto sorteado. O motor decide contato, bola solta, falta ou domínio.
  for(const slide of [true,false]){
    if(tackles.has(slide?'slide':'standing'))continue;
    const drill=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
    drill.rngSeed=739;
    drill.minute=1;
    playSpatialMinute(drill,true,Array.from({length:5},(_,i)=>({frame:10+i*12,apply:(s:typeof match)=>{
      const z=s.spatial!,owner=z.agents.find(a=>a.side==='home'&&a.slot===10)!;
      const marker=z.agents.find(a=>a.side==='away'&&a.slot===2)!;
      for(const a of z.agents){
        Object.assign(a,{x:a===owner?71.35:a===marker?slide?73.6:72.88:35+a.slot*2,
          y:a===owner||a===marker?34:a.side==='home'?17:53,vx:0,vy:0,recoverUntil:undefined,intervention:undefined});
      }
      z.yellow[marker.id]=0;
      z.ball={x:72,y:34,carrier:owner.id,flight:null,restart:null,restartSide:'home',wait:0};
      z.hold=.25;z.lastSide='home';z.lastPass=null;
      z.challenge={defender:marker.id,carrier:owner.id,slide};
      return s;
    }})));
    collectTackles(drill);
  }
  const goal=archive.goals.find(g=>g.finishType==='cabeça')??archive.goals[0]??archive.tactical[0];
  const clips:GoalReplay[]=[];
  if(movement){
    // Três ações reais do mesmo minuto, com a mesma física da carreira.
    const demo=createLiveMatch(fixture,home,away,{save,userClubId:save.userClubId});
    demo.rngSeed=5;
    stepMatchMinute(demo,save.userClubId);
    const frames=demo.microSteps;
    const add=(id:string,action:string,i:number,actor?:string)=>{
      const p=frames[i]?.dots.find(p=>p.playerId===actor);
      if(!p)return;
      clips.push({id,action,minute:demo.minute,eventIndex:-1,teamSide:p.team,scorerId:actor,
        scorerName:p.shortName,scoreAfter:{home:frames[i].homeGoals??0,away:frames[i].awayGoals??0},
        frames:frames.slice(Math.max(0,i-5),i+9)});
    };
    const pass=frames.findIndex((f,i)=>{
      const k=f.passKick,p=f.dots.find(d=>d.playerId===k?.id);
      return k&&p&&Math.cos(Math.atan2(k.dz,k.dx)-(p.facing??0))<-.6&&
        frames.slice(i+1,i+7).some(v=>v.reception);
    });
    add('return','Recuo e domínio',pass,frames[pass]?.passKick?.id);
    const dribble=frames.findIndex(f=>f.technique?.age===0&&!f.strike);
    const move=frames[dribble]?.technique;
    if(move)add('feint','Drible · '+move.move,dribble,move.id);
    const shot=frames.findIndex((f,i)=>f.strike&&frames.slice(i+1,i+7).some(v=>
      v.dots.some(p=>p.intervention?.kind==='save'&&p.intervention.time===0)));
    add('save','Finalização e defesa',shot,frames[shot]?.strike?.id);
  }
  if(goal)clips.push({...goal,frames:goal.frames.slice(-19)});
  if(distribution)clips.push(distribution);
  for(const kind of ['slide','standing']){
    const play=tackles.get(kind);
    if(play)clips.push(play);
  }
  return {match,clips,userClubId:save.userClubId};
}

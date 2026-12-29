import { createNewGameSave, getNextUserFixture } from '../seasonEngine';
import { createLiveMatch, stepMatchMinute } from '../matchEngine';
import { GoalReplayArchive, type GoalReplay } from '../goalReplay';

// Uma partida isolada e reproduzível. Não abre nem grava a carreira do usuário.
export async function previewPlays(){
  const save=createNewGameSave({managerName:'Teste 3D',managerNationality:'Brasil',userClubId:''});
  const fixture=getNextUserFixture(save)!;
  const home=save.clubs.find(c=>c.id===fixture.homeClubId)!;
  const away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
  const match=createLiveMatch(fixture,home,away,{userClubId:save.userClubId});
  // A demonstração abre num escanteio. O motor da partida resolve o cruzamento e a conclusão.
  // No motor atual, esta partida reúne a cabeçada e uma saída do goleiro
  // com a mão no início do segundo tempo.
  match.rngSeed=68;
  match.homeTactic.setPieces.cornerRoutine='primeira_trave';
  match.spatial!.ball={x:104.75,y:.25,carrier:null,flight:null,restart:'corner',restartSide:'home',wait:1};
  for(const tactic of [match.homeTactic,match.awayTactic]){
    tactic.inPossession.crossType='flutuados';
    tactic.inTransition.gkDistribution='curto_zagueiros';
  }
  const archive=new GoalReplayArchive();
  let distribution:GoalReplay|undefined;
  for(let n=0;n<60;n++){
    if(n%3===0)await new Promise<void>(resolve=>setTimeout(resolve,0));
    stepMatchMinute(match,save.userClubId);
    archive.ingest(match);
    const frames=match.microSteps;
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
  const goal=archive.goals.find(g=>g.finishType==='cabeça')??archive.goals[0]??archive.tactical[0];
  const clips:GoalReplay[]=[];
  if(goal)clips.push({...goal,frames:goal.frames.slice(-19)});
  if(distribution)clips.push(distribution);
  return {match,clips,userClubId:save.userClubId};
}

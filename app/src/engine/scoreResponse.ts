import {activeStamina,type Side} from './matchClock';
import type {LiveMatchState} from './matchEngine';
import type {TeamTactic} from './types';

export type MatchResponse='contain'|'recover'|'protect'|'chase'|'allIn'|'break';
export type ScoreResponses=Partial<Record<Side,MatchResponse>>;
export const responseText:Record<MatchResponse,string>={
  contain:'preserva a cobertura e procura a saída rápida pelo chão',
  recover:'recompõe o meio e reduz a pressão para preservar a cobertura',
  protect:'protege a vantagem e mantém o bloco',
  chase:'aumenta a presença ofensiva para buscar o resultado',
  allIn:'antecipa a pressão para buscar o gol nos minutos finais',
  break:'acelera a transição ao encontrar espaço atrás da linha defensiva',
};
export function marginFor(s:LiveMatchState,side:Side){
  return (side==='home'?1:-1)*(s.homeGoals+(s.priorHome??0)-s.awayGoals-(s.priorAway??0));
}

// As instruções condicionais pertencem à comissão que as escolheu.
// O placar só afeta as escolhas, nunca a execução de um chute.
export function chooseResponse(s:LiveMatchState,side:Side,stars:number):MatchResponse|undefined{
  const h=side==='home', margin=marginFor(s,side);
  const own=s.spatial?.telemetry[side],rival=s.spatial?.telemetry[h?'away':'home'];
  const fewer=(h?s.homeSentOff:s.awaySentOff).length>(h?s.awaySentOff:s.homeSentOff).length;
  const exhausted=activeStamina(s,side).filter(n=>n<72).length>=3;
  const underPressure=!!own&&!!rival&&rival.shotsInBox>=own.shotsInBox+2&&rival.shotThreat>own.shotThreat+.3;
  const league=s.rules?.tieBreak==='draw'||(!s.rules&&s.competition==='league');
  // Um time desfalcado ou sofrendo ataques em sequência mantém uma cobertura.
  // Ainda há urgência em um mata-mata com o agregado em risco.
  if(margin<0&&s.minute>=45){
    const urgent=!league&&s.rules?.tieBreak!=='first_leg'&&s.minute>=75;
    if(!urgent&&(fewer||margin<=-2&&underPressure||underPressure&&exhausted))return 'contain';
    return s.minute>=75?'allIn':'chase';
  }
  if(margin===0&&league&&s.minute>=70&&underPressure)return 'recover';
  if(margin>0&&s.minute>=75)return 'protect';
  if(s.minute>=60&&margin>=0&&(fewer||underPressure&&exhausted))return 'recover';
  if(stars>=4&&margin<=0&&rival&&rival.lineSamples>=8&&rival.lineSum/rival.lineSamples>42)return 'break';
}

export function currentResponse(s:LiveMatchState,side:Side){
  if((side==='home'?s.homeClubId:s.awayClubId)===s.controlledClubId)return;
  const response=s.scoreResponses?.[side];
  if(!response)return;
  const diff=marginFor(s,side);
  if(response==='protect'?diff>0:response==='recover'?diff>=0:response==='break'?diff<=0:diff<0)return response;
}

// A cópia conserva o plano inicial e os quadros anteriores do replay.
export function withResponse(t:TeamTactic,response?:MatchResponse):TeamTactic{
  if(!response)return t;
  if(response==='contain')return {...t,mentality:'equilibrada',
    inPossession:{...t.inPossession,tempo:'normal',passingDirectness:'normal',timeWasting:'nunca',overlapLeft:false,overlapRight:false},
    outOfPossession:{...t.outOfPossession,defensiveLine:'media',engagementBlock:'bloco_medio',pressingIntensity:'normal'},
    inTransition:{...t.inTransition,whenBallLost:'reagrupar',whenBallWon:'contra_ataque'}};
  if(response==='break')return {...t,
    inPossession:{...t.inPossession,tempo:'elevado',passingDirectness:'direto'},
    inTransition:{...t.inTransition,whenBallWon:'contra_ataque'}};
  if(response==='protect'||response==='recover'){
    const protect=response==='protect';
    return {...t,mentality:protect?'defensiva':'equilibrada',
      inPossession:{...t.inPossession,tempo:protect?'lento':'normal',timeWasting:protect?'as_vezes':'nunca'},
      outOfPossession:{...t.outOfPossession,engagementBlock:'bloco_medio',pressingIntensity:'normal'},
      inTransition:{...t.inTransition,whenBallLost:'reagrupar',whenBallWon:'manter_posse'}};
  }
  return {...t,mentality:response==='allIn'?'muito_ofensiva':'ofensiva',
    inPossession:{...t.inPossession,tempo:'elevado',timeWasting:'nunca'},
    outOfPossession:response==='allIn'?{...t.outOfPossession,pressingIntensity:'alta'}:t.outOfPossession};
}

import type {LiveMatchState} from './matchEngine';
import type {Side} from './matchClock';

type Reading={
 left:number;right:number;centre:number;
 flank?:'left'|'right'|null;
 confidence?:number;
 failures:number;
};

// Usar apenas as saídas vistas desde a última decisão. Não ler a prancheta
// adversária. Uma hipótese antiga só muda se houver informação suficiente.
export function readBuildUp(s:LiveMatchState,side:Side,adapt:number){
  const home=side==='home';
  const m=s.spatial?.telemetry[home?'away':'home'];
  if(!m)return;
  const book=s.touchlineRead??={};
  const prev=book[side];
  const left=m.exitLeft-(prev?.left??0), right=m.exitRight-(prev?.right??0);
  const n=left+right+m.exitCentral-(prev?.centre??0);
  const failed=m.trapEscapes-m.trapLosses;
  const flank=prev?.flank===undefined?(home?s.matchPrep?.awayExposedFlank:s.matchPrep?.homeExposedFlank):prev.flank;
  const abandon=!!flank && failed-(prev?.failures??0)>=Math.max(2,5-Math.floor(adapt/5));
  if(!abandon&&n<Math.max(5,10-Math.floor(adapt/4)))return;
  const now:Reading={...prev,left:m.exitLeft,right:m.exitRight,centre:m.exitCentral,failures:prev?.failures??0};
  book[side]=now;
  const share=Math.max(left,right)/Math.max(1,n);
  const dominant=n>=5&&share>=.69-Math.min(20,adapt)*.006?(left>right?'left':'right'):null;
  if(dominant&&dominant!==flank){
    now.flank=dominant;
    now.confidence=Math.min(.9,share*(.6+adapt*.02));
    now.failures=failed;
    return 'direciona a pressão para a saída pela '+(dominant==='left'?'esquerda':'direita')+
      ' do rival ('+Math.max(left,right)+' de '+n+' saídas)';
  }
  // Uma série central ou equilibrada invalida a leitura anterior.
  const changed=!!flank&&!dominant&&n>=7&&(flank==='left'?left:right)/n<.36;
  if(abandon||changed){
    now.flank=null;
    now.confidence=0;
    now.failures=failed;
    if(changed&&!abandon)return 'abandona a pressão lateral após a mudança das saídas do rival';
    return 'desfaz a armadilha depois que o adversário escapou da pressão';
  }
}
export type PressingReads=Partial<Record<Side,Reading>>;

// A dupla precisa reconhecer o gatilho e fechar a devolução. A relação
// altera o tempo de coordenação, sem alterar os atributos dos dois.
export function coverDelay(bonds:LiveMatchState['relationships'],a:string,b:string,teamwork:number){
  const relation=bonds?.[[a,b].sort().join('|')]??0;
  return Math.max(0,Math.min(.75,.25+Math.round((12-teamwork-relation*2)/8)*.25));
}

// Só contam cobranças que já saíram do pé. O plano atual permanece privado.
export function readShortCorner(s:LiveMatchState,side:Side){
  const home=side==='home';
  if(s.controlledClubId===(home?s.homeClubId:s.awayClubId))return false;
  const skill=s.coaching?.[side]?.adaptability??(home?s.homeManagerStars:s.awayManagerStars)*4;
  const recent=s.cornerLog?.filter(c=>c.side!==side&&c.takenAt!==undefined).slice(-3)??[];
  return recent.at(-1)?.observed==='curto'&&recent.filter(c=>c.observed==='curto').length>=(skill>=12?2:3);
}

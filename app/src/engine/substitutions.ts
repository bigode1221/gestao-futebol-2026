import { attackDirection, pitchPeriod } from './pitchOrientation';
import {limits} from './matchRules';
import type {LiveMatchState} from './matchEngine';
import {windowCount,type Side} from './matchClock';
import {changeMarker} from './marking';

export type Replacement={side:Side;out:string|null;slot:number;incoming:string;transfer?:boolean};
export function cancelChange(s:LiveMatchState,side:Side,incoming:string){
 const changes=s.changesDue??[];
 s.changesDue=changes.filter(r=>r.side!==side||r.incoming!==incoming);
 return changes.length!==s.changesDue.length;
}
export function requestChange(s:LiveMatchState,r:Replacement){
 const list=s.changesDue??=[];
 const used=r.side==='home'?s.homeSubsUsed:s.awaySubsUsed;
 if(used+list.filter(v=>v.side===r.side).length>=(s.rules?.changes??limits.changes)||!windowCount(s,r.side).available)return;
 if(list.some(v=>v.side===r.side&&(v.slot===r.slot||v.incoming===r.incoming||r.out&&v.out===r.out)))return;
 list.push(r);
 if(!s.spatial||s.isHalftime||s.minute===0||s.spatial.ball.restart)applyChanges(s);
}
export function applyChanges(s:LiveMatchState){
 const list=s.changesDue??[];
 if(!list.length)return;
 s.changesDue=[];
 for(const {side,out,slot,incoming,transfer} of list){
   const home=side==='home',original=home?s.homeTactic:s.awayTactic;
   const squad=home?s.homePlayers:s.awayPlayers,stamina=home?s.homeStamina:s.awayStamina;
   const sent=home?s.homeSentOff:s.awaySentOff;
   const sub=squad.find(p=>p.id===incoming);
   if(!sub||sub.injuryDays>0||!original.benchIds.includes(incoming)||sent.includes(incoming)||
      s.spatial?.removed.includes(incoming)||original.slots.some(v=>v.playerId===incoming)||
      (home?s.homeSubsUsed:s.awaySubsUsed)>=(s.rules?.changes??limits.changes)||!windowCount(s,side).available)continue;
   const tactic=structuredClone(original);
   const place=out?tactic.slots.find(v=>v.playerId===out):tactic.slots[slot];
   if(!place||place.playerId!==out||out&&sent.includes(out))continue;
   if(!out&&tactic.slots.filter(v=>v.playerId&&!sent.includes(v.playerId)).length+sent.length>=11)continue;
   if(out&&s.spatial&&!s.spatial.removed.includes(out))s.spatial.removed.push(out);
   if(out&&tactic.markingOrders?.[out])tactic.markingOrders=changeMarker(tactic,out,transfer?incoming:undefined).markingOrders;
   place.playerId=incoming;
   // Duty belongs to the position. Personal orders belong to the outgoing player.
   place.individualInstruction='padrao';
   tactic.benchIds=tactic.benchIds.filter(id=>id!==incoming);
   if(home){s.homeTactic=tactic;s.homeSubsUsed++}else{s.awayTactic=tactic;s.awaySubsUsed++}
   const name=squad.find(p=>p.id===out)?.name??place.label;
   s.events.push({minute:s.minute,extra:s.clock?.extra||undefined,type:'sub',teamId:home?s.homeClubId:s.awayClubId,
     playerId:incoming,zoneX:50,zoneY:96,text:'Entra '+sub.name+' no lugar de '+name+'.',
     substitution:{window:s.clock?.window,outId:out??'',interval:s.isHalftime||undefined,scoreDiff:(s.homeGoals-s.awayGoals)*(home?1:-1),
       staminaOut:out?stamina[out]??70:0,staminaIn:stamina[incoming]??70}});
 }
}

// Um expulso segue indisponível. A camisa de goleiro passa a um atleta
// que já estava em campo. O reserva só entra com uma troca válida.
export function replaceDismissedKeeper(s:LiveMatchState,side:Side){
 const home=side==='home',t=home?s.homeTactic:s.awayTactic;
 const sent=home?s.homeSentOff:s.awaySentOff;
 if(!sent.length)return;
 const slot=t.slots.findIndex(v=>v.macroHint==='GOL');
 const out=t.slots[slot]?.playerId;
 if(!out||!sent.includes(out))return;
 const players=home?s.homePlayers:s.awayPlayers;
 const available=players.filter(p=>!sent.includes(p.id)&&!s.spatial?.removed.includes(p.id));
 const skill=(p:typeof players[number])=>p.attributes.reflexos*2+(p.attributes.alcance??p.attributes.impulsao);
 const standIn=available.filter(p=>t.slots.some(v=>v.playerId===p.id)).sort((a,b)=>skill(b)-skill(a))[0];
 if(!standIn)return;
 const next=structuredClone(t);
 const vacant=next.slots.find(v=>v.playerId===standIn.id)!;
 vacant.playerId=out;
 vacant.individualInstruction='padrao';
 next.slots[slot].playerId=standIn.id;
 next.slots[slot].individualInstruction='padrao';
 if(home)s.homeTactic=next;else s.awayTactic=next;
 const teamId=home?s.homeClubId:s.awayClubId;
 s.events.push({minute:s.minute,extra:s.clock?.extra||undefined,type:'ai_tactic',teamId,playerId:standIn.id,
   text:standIn.name+' assume o gol depois da expulsão.',zoneX:attackDirection(side,pitchPeriod(s))>0?0:100,zoneY:50});
 if(s.controlledClubId===undefined||s.controlledClubId===teamId||s.changesDue?.some(v=>v.side===side))return;
 const reserve=available.filter(p=>p.macroPosition==='GOL'&&p.injuryDays===0&&t.benchIds.includes(p.id))
    .sort((a,b)=>skill(b)-skill(a))[0];
 if(reserve)requestChange(s,{side,slot,out:standIn.id,incoming:reserve.id});
}

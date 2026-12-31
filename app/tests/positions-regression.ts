import {createLiveMatch} from '../src/engine/matchEngine';
import {playSpatialMinute} from '../src/engine/spatialMatch';
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {calculateRoleAffinity as fit, ensureFootProfile, footGap, positionLabel, roleReason, ROLE_LIST} from '../src/engine/roles';
import {fitLineup} from '../src/engine/formations';
import {generateYouthIntakePlayers} from '../src/engine/facilities';
import {buildClubsFromCommunityPack,validateCommunityPack} from '../src/engine/database';
import {createWorkshopCreatorTemplate,normalizeWorkshopPack} from '../src/engine/workshopPack';
import {migrateSave} from '../src/engine/storage';
import type {Player, RoleId} from '../src/engine/types';

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const club=save.clubs[0];
const players=save.clubs.flatMap(c=>[...c.players,...c.youthSub18!,...c.youthSub20!]);
players.push(...generateYouthIntakePlayers(club,save.seasonYear));
for(const c of save.clubs) for(const group of [c.players,c.youthSub18!,c.youthSub20!]){
  assert(group.every(p=>p.shirtNumber));
  assert.equal(new Set(group.map(p=>p.shirtNumber)).size,group.length);
}
const labels=new Set<string>();
for (const p of players) {
  assert(p.preferredSide && p.weakFoot && p.weakFoot>=1 && p.weakFoot<=20);
  labels.add(positionLabel(p));
  for (const role of ROLE_LIST) {
    const score=fit(p,role.id,14);
    assert(Number.isInteger(score) && score>=15 && score<=99);
  }
}
for(const label of ['GOL','DEF · LE','DEF · LD','DEF · ZAG','MEI · VOL','MEI · MC','MEI · MAT','ATA · PE','ATA · PD','ATA · CA']) assert(labels.has(label),label);

function sample(id:RoleId):Player {
  const p=structuredClone(players.find(p=>p.naturalRole===id)!);
  for(const k of Object.keys(p.attributes) as (keyof Player['attributes'])[]) p.attributes[k]=15;
  return Object.assign(p,{preferredFoot:'Direito' as const,preferredSide:'Direita' as const,weakFoot:8});
}
for(const [classic,inverted] of [['fb_classic','ifb_inverted'],['wg_classic','wg_inverted']] as const) {
  const right=sample(classic);
  const left:Player={...right,id:right.id+'-L',preferredFoot:'Esquerdo',preferredSide:'Esquerda'};
  const both:Player={...right,preferredFoot:'Ambidestro',preferredSide:'Ambos',weakFoot:20};
  for(const role of [classic,inverted]){
    const scores=[fit(right,role,14),fit(right,role,86)];
    assert.equal(scores[0],fit(left,role,86));
    assert.equal(scores[1],fit(left,role,14));
    assert.equal(fit(both,role,14),fit(both,role,86));
    assert.equal(footGap(both),0);
    assert.equal(scores[0]>scores[1],role===inverted);
    assert.notEqual(roleReason(right,role,14),roleReason(right,role,86));
    const slots=[14,86].map((x,i)=>({...club.tactic.slots[i+1],slotIndex:i,x,roleId:role,macroHint:right.macroPosition}));
    const picks=fitLineup(slots,[right,left]).map(s=>s.playerId);
    assert.deepEqual(picks,role===classic?[left.id,right.id]:[right.id,left.id]);
    console.log(role,scores,roleReason(right,role,14));
  }
  assert(fit(right,inverted,14)>fit(right,classic,14));
  assert(fit({...right,weakFoot:17},classic,14)>fit(right,classic,14));
  assert.equal(positionLabel(right),classic==='fb_classic'?'DEF · LD':'ATA · PD');
}
// The logged modifier must use the slot's side even on the opposite touchline.
const fixture=save.fixtures[0], home=save.clubs.find(c=>c.id===fixture.homeClubId)!, away=save.clubs.find(c=>c.id===fixture.awayClubId)!;
for(const x of [14,86]) for(const role of ['fb_classic','ifb_inverted'] as const) {
  const state=createLiveMatch(fixture,home,away,{userClubId:home.id});
  const slot=state.homeTactic.slots[1];
  const player=state.homePlayers.find(p=>p.id===slot.playerId)!;
  const runner=state.homeTactic.slots[9].playerId!;
  Object.assign(player,{preferredFoot:'Direito',weakFoot:8,preferredSide:'Direita',naturalRole:'fb_classic'});
  slot.x=x;
  slot.roleId=role;
  const z=state.spatial!;
  for(const a of z.agents) Object.assign(a,{x:50,y:55,vx:0,vy:0});
  Object.assign(z.agents.find(a=>a.id===player.id)!,{x:83.55,y:8});
  Object.assign(z.agents.find(a=>a.id===runner)!,{x:94,y:34});
  state.homeTactic.setPieces.cornerTakerId=player.id;
  z.ball={x:84,y:8,carrier:null,flight:null,restart:'free_kick',restartSide:'home',wait:.25};
  playSpatialMinute(state,true);
  const audit=state.auditEntries!.find(e=>e.actorId===player.id && e.kind==='cross');
  assert(audit);
  const delta=audit.modifiers.find(m=>m.label==='Afinidade da função direta')!.deltaPct;
  assert.equal(delta,(fit(player,role,x,true)-65)*.045);
  assert.equal(positionLabel(player),'DEF · LD');
}
const cb=sample('cb_stopper');
Object.assign(cb.attributes,{desarme:19,antecipacao:19,agressividade:19,marcacao:19,forca:19,passe:8,primeiroToque:8,decisoes:8});
assert.equal(fit(cb,'cb_stopper'),99);
assert(fit(cb,'cb_classic')>=90);
const low=fit(cb,'cb_ball_playing');
assert(low<fit(cb,'cb_classic')-15);
Object.assign(cb.attributes,{passe:19,primeiroToque:19,decisoes:19});
assert(fit(cb,'cb_ball_playing')>low+20);
console.log('Zaga',fit(cb,'cb_stopper'),fit(cb,'cb_classic'),low,fit(cb,'cb_ball_playing'));
const dm=sample('dm_destroyer');
dm.preferredSide='Centro';
Object.assign(dm.attributes,{desarme:17,marcacao:17,agressividade:19,posicionamento:19,forca:19});
assert.equal(fit(dm,'dm_destroyer'),99);
const improv=fit(dm,'fb_classic',86);
assert(improv>=70 && improv<=80);
assert.equal(fit({...dm,roleExperience:{fb_classic:100}},'fb_classic',86),improv+4);
dm.attributes.cruzamento=4;
assert(fit(dm,'fb_classic',86)<improv);
assert.match(roleReason(dm,'fb_classic',86),/cruzamento/);
console.log('Volante na lateral',improv,fit(dm,'fb_classic',86));
const pack=createWorkshopCreatorTemplate();
const incoming=pack.clubs[0].players!.find(p=>p.naturalRole==='fb_classic')!;
Object.assign(incoming,{preferredFoot:'Direito',weakFoot:14,preferredSide:'Esquerda'});
const imported=buildClubsFromCommunityPack(normalizeWorkshopPack(pack))[0].players.find(p=>p.name===incoming.name)!;
const profile=(p:Player)=>[p.preferredFoot,p.weakFoot,p.preferredSide,positionLabel(p)];
assert.deepEqual(profile(imported),['Direito',14,'Esquerda','DEF · LE']);
for(const bad of [{weakFoot:0},{weakFoot:21},{weakFoot:2.5},{preferredSide:'fora'},{preferredFoot:'x'}]) {
  const invalid=structuredClone(pack);
  Object.assign(invalid.clubs[0].players![0],bad);
  assert.throws(()=>normalizeWorkshopPack(invalid));
  assert(!validateCommunityPack(invalid).ok);
}
save.freeAgents=[structuredClone(dm)];
for(const p of [club.players[0],club.youthSub18![0],club.youthSub20![0],save.freeAgents[0]]) {
  delete p.weakFoot;
  delete p.preferredSide;
  Reflect.deleteProperty(p,'preferredFoot');
}
Object.assign(club.players[1],{preferredFoot:'Esquerdo',weakFoot:18,preferredSide:'Direita'});
const old=migrateSave(JSON.parse(JSON.stringify(save)));
assert.deepEqual(profile(old.clubs[0].players[1]),profile(club.players[1]));
for(const p of [old.clubs[0].players[0],old.clubs[0].youthSub18![0],old.clubs[0].youthSub20![0],old.freeAgents![0]]) {
  assert(p.preferredFoot && p.weakFoot && p.preferredSide);
  assert.deepEqual(ensureFootProfile(structuredClone(p)),p);
}
const reopened=migrateSave(JSON.parse(JSON.stringify(old)));
assert.deepEqual(reopened.clubs.flatMap(c=>c.players.map(profile)),old.clubs.flatMap(c=>c.players.map(profile)));
console.log('OK',players.length,'atletas, lateral e ponta, escalação, experiência, pacotes e carreiras antigas.');

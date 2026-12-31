// Transferência real de ida e volta, depois dez viradas no calendário regional.
import assert from 'node:assert/strict';
import {createNewGameSave,startNextSeason} from '../src/engine/seasonEngine';
import {settleSales} from '../src/engine/transferMarket';
import {signForeignPlayer} from '../src/engine/internationalMarket';
import {migrateSave} from '../src/engine/storage';
import {validFootProfile} from '../src/engine/roles';
import type {GameSave,Player} from '../src/engine/types';
import type {CommunityPackData} from '../src/engine/communityPacks';
const legacyBase=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const seller=legacyBase.clubs.find(c=>c.id===legacyBase.userClubId)!;
seller.budgetMillions=400;
const buyer=legacyBase.world!.foreignClubs.find(c=>c.players.length>=12&&c.reputation<=seller.reputation)!;
const p=seller.players.find(a=>a.macroPosition!=='GOL')!;
Object.assign(p,{preferredFoot:'Esquerdo',preferredSide:'Direita',weakFoot:14,footPractice:2});
const profile=(a:Player)=>[a.preferredFoot,a.preferredSide,a.weakFoot,a.footPractice??0];
const initial=profile(p);
legacyBase.signedSales=[{id:'ida',buyerId:buyer.id,sellerId:seller.id,playerId:p.id,isForeign:true,fee:3,date:legacyBase.currentDateIso}];
settleSales(legacyBase);
assert(!seller.players.some(a=>a.id===p.id));
const back=signForeignPlayer(legacyBase,buyer.id,p.id,8);
assert(back.ok,back.message);
assert.deepEqual(profile(back.save.clubs.find(c=>c.id===seller.id)!.players.find(a=>a.id===p.id)!),initial);
const players=(s:GameSave)=>s.clubs.flatMap(c=>[...c.players,...c.youthSub18??[],...c.youthSub20??[]]);
const smallPack: CommunityPackData = {
  meta: {
    id: 'pack-small-test',
    name: 'Torneio Regional 6',
    version: '1.0.0',
    author: 'QA',
    leagueName: 'Copa Regional',
    description: 'Teste mod pequeno',
    clubCount: 6,
    isOfficialDefault: false,
    installedAt: new Date().toISOString(),
  },
  clubs: legacyBase.clubs.slice(0, 6).map((c, i) => ({
    id: `mod-c${i + 1}`,
    name: `Mod Clube ${i + 1}`,
    shortName: `MC${i + 1}`,
    city: c.city,
    stadium: c.stadium,
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor,
    badgeStyle: c.badgeStyle,
    reputation: 70 + i,
    budgetMillions: 15,
    managerName: c.manager.name,
    managerStars: 3,
    managerStyle: 'Equilibrado',
    formation: '4-3-3',
  })),
};
const modSave = createNewGameSave({
  managerName: 'Mod QA',
  managerNationality: 'Brasil',
  userClubId: 'mod-c1',
  customPack: smallPack,
});
let s=modSave,kept=0,promoted=0;
const mix={Direito:0,Esquerdo:0,Ambidestro:0};
for(let season=1;season<=10;season++){
  const year=s.seasonYear;
  const before=new Map(players(s).map(p=>[p.id,profile(p)]));
  const youth=new Set(s.clubs.flatMap(c=>c.youthSub20?.map(p=>p.id)??[]));
  s=migrateSave(JSON.parse(JSON.stringify(startNextSeason(s))));
  assert.equal(s.seasonYear,year+1);
  for(const p of players(s)){
    assert(validFootProfile(p)&&p.weakFoot&&p.preferredSide&&p.preferredFoot);
    const prev=before.get(p.id);
    if(prev){assert.deepEqual(profile(p),prev,p.name+' · '+p.id);kept++;}
    else mix[p.preferredFoot]++;
  }
  for(const c of s.clubs)promoted+=c.players.filter(p=>youth.has(p.id)).length;
}
assert(promoted>0&&kept>0);
assert(Object.values(mix).every(n=>n>0));
console.log({seasons:10,kept,promoted,mix,roundTrip:back.ok});

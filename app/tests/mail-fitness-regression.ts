import assert from 'node:assert/strict';
import {createNewGameSave,getNextUserFixture} from '../src/engine/seasonEngine';
import {collectMail,mailPending} from '../src/engine/mail';
import {migrateSave} from '../src/engine/storage';
import {absenceRisk,recoveryFor} from '../src/engine/fitness';
import {addDays,playedMinutes,preparedClub} from '../src/engine/clubWeek';

const s=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const club=s.clubs.find(c=>c.id===s.userClubId)!;
const p=club.players.find(p=>p.macroPosition!=='GOL')!;
s.playerMessages=Array.from({length:25},(_,i)=>({
  id:'msg'+i,playerId:p.id,playerName:p.name,kind:'play_time',roundCreated:1,
  dateIso:addDays(s.currentDateIso,-i),text:'Pedido '+i,resolved:i!==0
}));
delete s.mailbox;
const save=migrateSave(structuredClone(s));
const sync=()=>collectMail(save,getNextUserFixture(save));
const pending=save.playerMessages.find(x=>x.id==='msg0')!;
const letter=()=>save.mailbox!.find(m=>m.source===pending.id)!;
assert.equal(save.mailbox!.filter(m=>m.category==='Vestiário').length,25);
assert.ok(mailPending(save,letter()));
letter().read=true;
pending.chosenPromise='play_next';
pending.resolved=true;
sync();
assert.ok(!mailPending(save,letter()));
delete pending.chosenPromise;
pending.outcome='kept';
sync();
save.playerMessages=save.playerMessages.slice(-14);
sync();
const archive=migrateSave(JSON.parse(JSON.stringify(save))).mailbox!.filter(m=>m.category==='Vestiário');
assert.equal(archive.length,25);
assert.equal(archive[0].read,true);
assert.equal(archive[0].reply,'Prometi a titularidade · Promessa cumprida');
assert.equal(archive[24].body,'Pedido 24');

const athlete=(age:number)=>{
  const player={...p,age,trainingLoad:28,recentMinutes:0,attributes:{...p.attributes,resistencia:12}};
  playedMinutes(player,90,70);
  return player;
};
const young=athlete(23),veteran=athlete(35);
const testClub={...club,players:[young,veteran],lastMatchIso:s.currentDateIso,preparationThrough:s.currentDateIso};
const [a,b]=preparedClub(testClub,addDays(s.currentDateIso,3)).players;
assert.ok(a.stamina>b.stamina && b.stamina>80 && a.stamina<100);
assert.ok(preparedClub(testClub,addDays(s.currentDateIso,7)).players.every(x=>x.stamina>=98));
assert.equal(young.stamina,70);
assert.ok(recoveryFor(club,3,true,young)>recoveryFor(club,3,true,{...young,trainingLoad:88}));
assert.equal(absenceRisk(young,0,1,3),0);
assert.ok(absenceRisk(young,90,1,3)>absenceRisk(young,20,1,3));
assert.ok(absenceRisk(veteran,90,1,3)>absenceRisk(young,90,1,3));
const repeated={...young,recentMinutes:145};
assert.ok(absenceRisk(repeated,90,1,3)>absenceRisk(repeated,90,1,7));
console.log('Histórico, migração, respostas, recuperação e risco OK');

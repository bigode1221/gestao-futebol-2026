import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {bookVisit,visitDays} from '../src/engine/press/training';
import {desk,myClub} from '../src/engine/press/model';
import {updateSources,observePressEvents} from '../src/engine/press/events';
import {migrateSave} from '../src/engine/storage';
import {addDays} from '../src/engine/clubWeek';
import {acceptOpenTrainingDeal} from '../src/engine/sectorAttendance';
import {leads} from '../src/engine/press/facts';
const save=createNewGameSave({userClubId:'',managerName:'Teste',managerNationality:'Brasil'});
const day=save.currentDateIso,due=addDays(day,7);
const c=myClub(save);
c.campus={};
assert(!acceptOpenTrainingDeal(save,'aquecimento').ok);
assert(leads(save,'radio').find(l=>l.id==='119')?.options.some(o=>o.act==='visit'));
desk(save).vows=[
 {key:'old',kind:'visit',label:'Realizar treino aberto',day,due},
 {key:'press',kind:'visit',label:'Abrir treino à imprensa',scope:'media',day,due}
];
for(const audience of ['fans','media','both'] as const)for(const duration of ['warm','quarter','all'] as const){
 const date=visitDays(save).at(-1)!;
 const next=bookVisit(save,{day:date,audience,duration});
 assert(!myClub(next).lastTrainingVisit);
 const s=migrateSave(JSON.parse(JSON.stringify(next)));
 s.currentDateIso=date;
 updateSources(s);
 assert(!myClub(s).trainingVisit);
 assert.equal(myClub(s).lastTrainingVisit?.day,date);
 assert.equal(!!myClub(s).tacticalMemory?.exposure,duration==='all');
 assert.equal(desk(s).vows.find(v=>v.key==='old')?.status?.startsWith('Cumprida')??false,audience!=='media');
 assert.equal(desk(s).vows.find(v=>v.key==='press')?.status?.startsWith('Cumprida')??false,audience!=='fans');
 assert(!visitDays(s).includes(date));
 assert(!myClub(s).lastOpenTraining);
 assert.equal(next.financeHistory.length,save.financeHistory.length);
}
assert(!myClub(save).trainingVisit);
c.campus={north:{level:0,remaining:1}};
const sponsored=acceptOpenTrainingDeal(save,'aquecimento');
assert(sponsored.ok);
observePressEvents(save,sponsored.save);
assert(desk(sponsored.save).vows[0].status?.startsWith('Cumprida'));
assert(!desk(sponsored.save).vows[1].status);
console.log('Acesso ao treino, agenda, patrocínio, exposição e promessas antigas OK');

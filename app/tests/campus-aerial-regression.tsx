import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {CampusAerial,campusProjection,campusViewRect,type CampusAngle,type CampusZoom} from '../src/components/CampusAerial';
import {FACILITY_LIST,createInitialFacilities} from '../src/engine/facilities';
import {PROJECTS,startCampusProject,advanceCampusProjects,stadiumCapacity,type StadiumProjectKey} from '../src/engine/clubCampus';
import type {Club} from '../src/engine/types';
const save=createNewGameSave({managerName:'QA Campus',managerNationality:'Brasil',userClubId:''});
const club=save.clubs.find(c=>c.id===save.userClubId)!;
club.budgetMillions=1000; club.campus={};
for(const st of Object.values(club.facilities)){st.level=1;st.upgradingRoundsLeft=0;}
const render=(c:Club,night=false)=>renderToStaticMarkup(<CampusAerial club={c} selected="stadium" night={night} onSelect={()=>{}}/>);
const base=render(club);const snapshot=JSON.stringify(club);
assert.equal((base.match(/role="button"/g)||[]).length,7);
assert(base.includes(club.primaryColor)&&base.includes(club.secondaryColor));
for(const def of FACILITY_LIST){for(let lv=2;lv<=5;lv++){const c=structuredClone(club);c.facilities[def.key].level=lv;assert.notEqual(render(c),base,`${def.key} level ${lv}`);for(const other of FACILITY_LIST.filter(d=>d.key!==def.key))assert.deepEqual(c.facilities[other.key],club.facilities[other.key]);}}
for(const key of Object.keys(PROJECTS) as StadiumProjectKey[]){const started=startCampusProject(save,club.id,key);assert(started.ok,started.message);const c=started.save.clubs.find(o=>o.id===club.id)!;const cap=stadiumCapacity(c);assert.equal(cap,stadiumCapacity(club));assert.notEqual(render(c),base);while(c.campus?.[key]?.remaining)advanceCampusProjects(c);assert.equal(c.campus?.[key]?.level,1);assert.notEqual(render(c),base);if(['north','south','east','west'].includes(key))assert(stadiumCapacity(c)>cap);else assert.equal(stadiumCapacity(c),cap);}
assert.equal(JSON.stringify(club),snapshot);assert.notEqual(render(club,true),base);
const other={...club,shortName:'AZL',primaryColor:'#123abc',secondaryColor:'#edcba9',customBadgeUrl:'data:image/png;base64,AA=='};const otherSvg=render(other);assert(otherSvg.includes('#123abc')&&otherSvg.includes('#edcba9')&&otherSvg.includes('data:image/png;base64,AA=='));
console.log('OK: 7 locais, 28 evolucoes isoladas, 8 projetos/obras, cores, escudo personalizado e dia/noite; sem mutacao do clube.');

// City model and identity must remain stable when cash/reputation fluctuate mid-season.
assert(base.includes('data-city=')&&base.includes('data-stadium-style='));
assert.equal(render({...club,budgetMillions:1,reputation:55}),base);
assert(createInitialFacilities(78,90).stadium.level>=createInitialFacilities(78,10).stadium.level);
assert(createInitialFacilities(89,92).stadium.level>createInitialFacilities(68,15).stadium.level);
const styles=new Set(save.clubs.map(c=>render(c).match(/data-stadium-style="(\d)"/)?.[1]));
assert.equal(styles.size,3);
assert.equal(new Set(save.clubs.map(c=>render(c))).size,save.clubs.length);
for(const a of [0,1,2] as CampusAngle[])for(const z of [0,1,2] as CampusZoom[]){
 const svg=renderToStaticMarkup(<CampusAerial club={club} selected="stadium" night={false} angle={a} zoom={z} onSelect={()=>{}}/>);
 assert(svg.includes(`data-camera-angle="${a}"`)&&svg.includes(`data-camera-zoom="${z}"`));assert.equal((svg.match(/role="button"/g)||[]).length,7);assert(svg.includes('data-district="front"')&&svg.includes('data-urban-parcel='));assert(!/NaN|Infinity/.test(svg));
 if(a!==0)assert.notDeepEqual(campusProjection(a)([100,100,0]),campusProjection(0)([100,100,0]));
 for(const aspect of [1.2,1.7,2.3]){const v=campusViewRect(a,z,aspect);assert(Math.abs(v.w/v.h-aspect)<1e-8);assert(v.w>0&&v.h>0);}
}
assert(Math.abs(campusViewRect(0,0,1.7).w/campusViewRect(0,2,1.7).w-1.2)<1e-8);assert.equal(JSON.stringify(club),snapshot);
console.log(`OK: ${save.clubs.length} clubes distintos, 3 arquiteturas, cidade, caixa nao altera geometria, zoom e perfil inicial.`);

// New urban variety and kickoff lighting, including legacy and away fixtures.
import {fixtureKickoff, kickoffLight, campusMatchContext, assignFixtureTimes} from '../src/engine/fixtureTime';
import {urbanParcelKind} from '../src/components/CampusAerial';
assert.equal(new Set(Array.from({length:100},(_,i)=>urbanParcelKind(i,false,-132))).size,8);
assert.equal(new Set(Array.from({length:100},(_,i)=>urbanParcelKind(i,true,526))).size,8);
const types=new Set([...base.matchAll(/data-urban-parcel="([^"]+)"/g)].map(m=>m[1]));assert(types.size>=6,`Only ${types.size} visible district types`);
assert(new Set([...base.matchAll(/data-building-style="(\d)"/g)].map(m=>m[1])).size>=5);
const dusk=renderToStaticMarkup(<CampusAerial club={club} selected="stadium" night={false} dusk matchday onSelect={()=>{}}/>);
assert(dusk.includes('data-campus-light="dusk"')&&dusk.includes('data-matchday="true"'));assert.notEqual(dusk,base);
const fixture=save.fixtures.find(f=>f.homeClubId===club.id)!;assert(save.fixtures.every(f=>/^\d\d:\d\d$/.test(f.kickoffTime??'')));assert(save.cupFixtures.every(f=>/^\d\d:\d\d$/.test(f.kickoffTime??'')));
for(const [time,light] of [['11:00','day'],['16:00','day'],['18:00','dusk'],['19:30','night'],['21:30','night']] as const){const f={...fixture,kickoffTime:time};assert.equal(kickoffLight(time),light);assert.equal(campusMatchContext(f,club.id,f.round).light,light);assert.equal(campusMatchContext({...f,played:true},club.id,f.round).matchday,false);assert.equal(campusMatchContext(f,fixture.awayClubId,f.round).light,'day');assert.equal(campusMatchContext(f,club.id,f.round+1).matchday,false);}
const legacy={...fixture,kickoffTime:undefined};assert.equal(fixtureKickoff(legacy),fixtureKickoff({...legacy}));assert.equal(assignFixtureTimes([legacy])[0].kickoffTime,fixtureKickoff(legacy));assert.equal(fixtureKickoff({...legacy,kickoffTime:'22:15'}),'22:15');assert.equal(fixtureKickoff({...legacy,kickoffTime:'99:99'}),fixtureKickoff(legacy));assert.equal(legacy.kickoffTime,undefined);
console.log(`OK: ${types.size} tipos de bairro visiveis; horarios, entardecer, noite, jogo fora, legado e determinismo.`);
import {loadSavedGame} from '../src/engine/storage';
const oldSave=structuredClone(save);for(const f of [...oldSave.fixtures,...oldSave.cupFixtures])delete f.kickoffTime;
oldSave.fixtures[0].kickoffTime='22:15';
const serialized=JSON.stringify(oldSave);
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>key==='gestao_futebol_save_v1'?serialized:null}});
const restored=loadSavedGame();assert(restored);assert.equal(restored.fixtures[0].kickoffTime,'22:15');assert([...restored.fixtures,...restored.cupFixtures].every(f=>f.kickoffTime===fixtureKickoff(f)));assert(restored.fixtures.every(f=>!!f.kickoffTime));assert.equal(restored.fixtures[1].kickoffTime,fixtureKickoff(oldSave.fixtures[1]));delete (globalThis as {localStorage?:Storage}).localStorage;
console.log('OK: migracao real de save sem horarios e preservacao de horario manual valido.');

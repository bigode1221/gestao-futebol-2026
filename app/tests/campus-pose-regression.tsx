import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {ClubCampusView,buildCampusPreview} from '../src/components/ClubCampusView';
import {CampusAerial,campusProjection,campusViewRect,type CampusAngle,type CampusZoom} from '../src/components/CampusAerial';
import {FACILITY_LIST} from '../src/engine/facilities';
import {PROJECTS,projectState,stadiumCapacity,type StadiumProjectKey} from '../src/engine/clubCampus';
import {armJoint,actorLocalTarget,evaluateClipPose} from '../src/engine/cutscene/rig';
const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:''});
const club=save.clubs.find(c=>c.id===save.userClubId)!;
for(const f of Object.values(club.facilities)){f.level=1;f.upgradingRoundsLeft=0;}
club.campus={}; const snapshot=JSON.stringify(save);
for(const d of FACILITY_LIST){
 const next=buildCampusPreview(club,d.key,'general');
 assert.equal(next.facilities[d.key].level,2);assert.equal(next.budgetMillions,club.budgetMillions);
 for(const other of FACILITY_LIST.filter(v=>v.key!==d.key))assert.equal(next.facilities[other.key],club.facilities[other.key]);
 assert.equal(JSON.stringify(save),snapshot);
 const svg=renderToStaticMarkup(<CampusAerial club={next} selected={d.key} focus={d.key} immersive night={false} onSelect={()=>{}}/>);
 assert(svg.includes(`data-camera-focus="${d.key}"`));assert(!/NaN|Infinity/.test(svg));assert.equal((svg.match(/role="button"/g)||[]).length,7);
}
for(const key of Object.keys(PROJECTS) as StadiumProjectKey[]){const p=buildCampusPreview(club,'stadium',key);assert.equal(projectState(p,key).level,1);assert.equal(projectState(club,key).level,0);assert.equal(p.budgetMillions,club.budgetMillions);assert.equal(p.facilities,club.facilities);assert(stadiumCapacity(p)>=stadiumCapacity(club));assert.equal(JSON.stringify(save),snapshot);}
assert.equal(buildCampusPreview({...club,facilities:{...club.facilities,stadium:{level:5,upgradingRoundsLeft:0}}},'stadium','general').facilities.stadium.level,5);
for(const a of [0,1,2] as CampusAngle[])for(const aspect of [.65,1.1,1.8,3.3])for(const z of [0,1,2] as CampusZoom[]){
 const v=campusViewRect(a,z,aspect,null,true);assert(Math.abs(v.w/v.h-aspect)<1e-8);const proj=campusProjection(a);
 for(const x of [0,920])for(const y of [0,490]){const [px,py]=proj([x,y]);assert(px>=v.x&&px<=v.x+v.w&&py>=v.y&&py<=v.y+v.h);}
 for(const d of FACILITY_LIST){const c=campusViewRect(a,z,aspect,d.key,true);assert(Math.abs(c.w/c.h-aspect)<1e-8);assert(c.w>0&&c.h>0);assert(c.w<v.w||c.h<v.h);}
}
const markup=renderToStaticMarkup(<ClubCampusView club={club} blocked={false} onUpgrade={()=>{}} onProject={()=>{}}/>);assert(markup.includes('data-campus-mode="overview"')&&markup.includes('data-camera-focus="overview"')&&markup.includes('Tela inteira'));assert(!markup.includes('campus-upgrade-card'));assert.equal(JSON.stringify(save),snapshot);
for(const side of [-1,1] as const)for(const dy of [10,35,55,90])for(const dx of [5,20,48,95]){const a={x:0,y:0},b={x:dx*side,y:dy},e=armJoint(a,b,side);assert(Number.isFinite(e.x)&&Number.isFinite(e.y));const dist=Math.hypot(dx,dy),stretch=Math.max(1,dist/74);assert(Math.abs(Math.hypot(e.x,e.y)-39*stretch)<1e-7);assert(Math.abs(Math.hypot(e.x-b.x,e.y-b.y)-37*stretch)<1e-7);}
for(const dir of [-1,1] as const)for(const lean of [-.10,0,.10]){const q={x:480,y:359},x=dir===1?325:635,y=158,s=1.55,pivot=144;const p=actorLocalTarget(q,x,y,s,dir,lean,pivot);const cos=Math.cos(lean),sin=Math.sin(lean),xx=x+s*dir*(cos*p.x-sin*(p.y-pivot)),yy=y+s*(sin*p.x+cos*(p.y-pivot)+pivot);assert(Math.abs(xx-q.x)<1e-9&&Math.abs(yy-q.y)<1e-9);}
for(const clip of ['idle','walk','handshake','sit','gesture_open','check_watch'] as const)for(let t=0;t<4;t+=.1)assert(Object.values(evaluateClipPose(clip,t)).every(Number.isFinite));
console.log('PASS: 7 instalações, 8 projetos, prévias sem mutação/débito, 3 ângulos, 3 zooms, 4 proporções, HUD inicial, articulações e sockets de mão.');

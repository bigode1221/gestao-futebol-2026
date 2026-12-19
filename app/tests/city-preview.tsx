import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createNewGameSave} from '../src/engine/seasonEngine';
import {CampusAerial, type CampusAngle, type CampusZoom} from '../src/components/CampusAerial';
import {PROJECTS} from '../src/engine/clubCampus';
import type {Club} from '../src/engine/types';
const save=createNewGameSave({managerName:'Preview',managerNationality:'Brasil',userClubId:''});
const club=save.clubs.find(c=>c.id===save.userClubId)!;
const out=process.argv[2]??'/mnt/data/campus_city_previews';mkdirSync(out,{recursive:true});
const render=(c:Club,name:string,night=false,angle:CampusAngle=0,zoom:CampusZoom=0,dusk=false,matchday=false)=>{const svg=renderToStaticMarkup(<CampusAerial club={c} selected="stadium" night={night} dusk={dusk} matchday={matchday} angle={angle} zoom={zoom} onSelect={()=>{}}/>).replace('<svg ','<svg width="1740" height="1020" ');writeFileSync(`${out}/${name}.svg`,svg);};
for(let level=1;level<=5;level++){const c=structuredClone(club);for(const st of Object.values(c.facilities)){st.level=level;st.upgradingRoundsLeft=0;}c.campus=Object.fromEntries(Object.keys(PROJECTS).map(key=>[key,{level:Math.min(3,Math.max(0,level-2)),remaining:0}]));if(level===2)c.facilities.training.upgradingRoundsLeft=2;render(c,`nivel-${level}`);if(level===5){render(c,'noturno',true,0,0,false,true);render(c,'entardecer',false,0,0,true,true);render(c,'dia-de-jogo',false,0,0,false,true);render(c,'giro-1',false,1);render(c,'giro-2',false,2);render(c,'zoom',false,0,2);}}
const sorted=[...save.clubs].sort((a,b)=>a.reputation-b.reputation);for(const [name,c] of [['clube-pequeno',sorted[0]],['clube-medio',sorted[Math.floor(sorted.length/2)]],['clube-grande',sorted[sorted.length-1]]] as const){render(c,name);console.log(name,c.name,c.city,c.stadium,c.reputation,c.budgetMillions,c.facilities.stadium.level);}
for(const [i,c] of sorted.entries())render(c,`clube-${String(i+1).padStart(2,'0')}`);
writeFileSync(`${out}/clubes.json`,JSON.stringify(sorted.map((c,i)=>({file:`clube-${String(i+1).padStart(2,'0')}.png`,name:c.name,reputation:c.reputation,capacity:([15000,28000,42000,60000,78000][c.facilities.stadium.level-1])})),null,2));

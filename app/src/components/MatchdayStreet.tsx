import {memo} from 'react';
import type {Club,GameSave} from '../engine/types';
import {tradition} from '../engine/tradition';
import './MatchdayStreet.css';

export function streetNews(s:GameSave,c:Club){
 const last=s.matchDiary?.find(x=>x.clubId===c.id);
 const archive=s.careerMemory?.seasonArchives.find(x=>x.clubId===c.id&&x.year===s.seasonYear-1);
 const cup=s.careerMemory?.museum.find(x=>x.won&&x.clubId===c.id&&x.year===s.seasonYear);
 const changed=archive&&c.division&&archive.division!==c.division;
 if(cup)return {headline:'É campeão!',wall:cup.competition,stamp:'CAMPEÃO',festive:true};
 if(changed&&s.currentRound<=5){
   const up=archive.division>c.division!;
   return {headline:up?'A cidade subiu junto!':'Hora de reconstruir',wall:up?'Bem-vindos à Série '+c.division:'Sempre ao seu lado',stamp:up?'ACESSO':'RECOMEÇO',festive:up};
 }
 if(archive&&s.currentRound<=2&&s.careerMemory?.museum.some(x=>x.won&&x.clubId===c.id&&x.year===archive.year))
    return {headline:'A volta dos campeões',wall:'O bairro agradece',stamp:'CAMPEÃO',festive:true};
 return {headline:last?last.club+' '+last.score+' '+last.opponent:'O bairro veste a camisa',
   wall:last?.result==='D'?'Estamos com vocês':last?.result==='V'?'Vamos, '+c.shortName+'!':tradition(c).title,
   stamp:last?.result==='V'?'VITÓRIA':last?.result==='D'?'REAÇÃO':last?'EMPATE':'ESTREIA',festive:last?.result==='V'};
}
export const MatchdayStreet=memo(function MatchdayStreet({s,c}:{s:GameSave;c:Club}){
 const {headline,wall,stamp,festive}=streetNews(s,c);
 const team=c.primaryColor,trim=c.secondaryColor;
 const gold=festive?'#ffd77c':'#b6e5df';
 return <div className="street24" aria-label="A cidade no dia seguinte">
  <svg viewBox="0 0 780 112" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="town24" x1="0" y1="0" x2="0" y2="1"><stop stopColor={festive?'#745778':'#246285'}/><stop offset=".86" stopColor={festive?'#ffaf6f':'#a9dfd9'}/></linearGradient>
      <linearGradient id="shade24"><stop offset=".09" stopColor="#091528"/><stop offset=".51" stopColor="#091528" stopOpacity="0"/></linearGradient>
    </defs>
    <rect width="780" height="112" fill="url(#town24)"/><circle cx="525" cy="39" r="21" fill="#fff1b1"/>
    <path fill="#3e5770" d="M0 48Q158 -22 315 49T510 48Q574 5 690 42L780 20V108H0"/>
    {Array.from({length:25},(_,i)=><g key={i} transform={'translate('+(251+i*23)+' '+(21+(i*17)%34)+')'}>
       <rect width={22} height={68} fill={i%2?'#2e4355':'#41526b'}/>
       {[5,16,27].map(v=><path key={v} d={'M4 '+v+'h14'} stroke={(i+v)%3?'#253448':gold} strokeWidth={4} strokeDasharray="5 3"/>)}
    </g>)}
    <path d="M253 5Q445 86 657 -9" fill="none" stroke="#122332" strokeWidth="1.8"/>
    {Array.from({length:festive?9:5},(_,i)=>{
      const x=331+i*31,y=4.7+.416*(x-253)-.00112*(x-253)**2;
      return <g key={i} transform={'translate('+x+' '+y+')'}><path className="town-jersey" style={{animationDelay:-i*.45+'s'}} d="M-5 0L-12 4L-9 10L-6 8V21H7V8L10 10L13 4L5 0Q0 6 -5 0" fill={i%2?trim:team} stroke="#101c2d" strokeWidth={1.4}/><path d="M-5 15H6" stroke={i%2?team:trim} strokeWidth={3}/></g>
    })}
    <rect y={65} width={780} height={47} fill="#263343"/>
    <path d="M250 68H780M248 96H780" stroke="#63717b" strokeWidth="4"/>
    <rect x="380" y="69" width="214" height="25" rx="2" fill={team}/><path d="M384 72H590M384 91H590" stroke={trim} strokeWidth="3"/>
    <text x="487" y="86" fontSize="13" fontWeight="1000" textAnchor="middle" stroke="#0f1b2f" strokeWidth="3" paintOrder="stroke" fill="white">{wall.slice(0,25).toUpperCase()}</text>
    <g transform="translate(605 23)">
     <path fill="#152938" d="M0 14H132V83H0Z"/><rect x="6" y="25" width="120" height="53" fill="#385564"/>
     <path stroke="#172d34" strokeWidth="2" d="M58 30V78M91 31V78M57 50H125M57 67H125"/>
     {Array.from({length:10},(_,i)=><rect key={i} x={61+i%5*13} y={32+Math.floor(i/5)*19} width="10" height="14" fill={[trim,'#fdd09b','#e86844','#76beaa','#f6edce'][i%5]}/>)}
     <path fill="#faf1d6" d="M9 24L57 23L55 75H11Z"/><text x="33" y="35" fill="#172938" fontSize="7" fontWeight="900" textAnchor="middle">{stamp}</text>
     <rect x="15" y="39" width="36" height="20" fill={team}/><text x="33" y="54" textAnchor="middle" fontWeight="bold" fill="white" stroke="#142235" paintOrder="stroke" strokeWidth={2} fontSize="12">{c.shortName.slice(0,3).toUpperCase()}</text>
     <path d="M15 64H50M15 69H45" stroke="#485462" strokeWidth="2"/>
     <rect x="-4" width="140" height="18" rx="3" fill="#162637"/><text x="66" y="13" fontSize="11" fontWeight="900" textAnchor="middle" fill={gold}>JORNAL DA BOLA</text>
     <path d="M-4 17H136" stroke={gold} strokeWidth="10" strokeDasharray="10 9"/>
    </g>
    {festive&&Array.from({length:30},(_,i)=><rect key={i} className="town-paper" x={330+(i*67)%450} y={-5} width={4} height={7} fill={[team,trim,gold][i%3]} style={{animationDelay:-i*.36+'s'}}/>)}
    <rect width="780" height="112" fill="url(#shade24)"/>
  </svg>
  <div><small>{c.city} · {stamp}</small><strong>{headline}</strong></div>
 </div>
})

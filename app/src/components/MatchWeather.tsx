import type {Club,Fixture} from '../engine/types';
import type {Weather} from '../engine/weather';
import {forecast,skies,strips} from '../engine/weather';
import {fixtureKickoff} from '../engine/fixtureTime';
import {projectState} from '../engine/clubCampus';

export function MatchForecast({fixture,host,active,onChange}:{
 fixture:Fixture;host:Club;active:boolean;onChange:()=>void;
}){
 const f=forecast(fixture,host.city);
 const window=f.start<2?'no início':f.start<45?'no primeiro tempo':'no segundo tempo';
 const level=projectState(host,'pitch').level;
 return <div className="rounded-lg bg-sky-950/70 border border-sky-700 p-3 text-xs text-sky-100 space-y-1.5">
    <b>{host.city} · {fixtureKickoff(fixture)} · {f.chance}% de chuva</b>
    <p>Possibilidade de chuva {window} · vento lateral de até {Math.abs(f.wind)} km/h · drenagem {level}/3</p>
    <p>{level<2?'Se a bola prender, procure a segunda bola e evite pressionar com atletas cansados.':'O campo escoa bem. Mantenha os passes curtos enquanto a bola correr.'}</p>
    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={active} onChange={onChange}/>
      Ensaiar saída longa e segunda bola. Reduzir a pressão e jogar direto enquanto o campo estiver pesado.</label>
 </div>;
}

export function PitchSummary({weather:w,home}:{weather?:Weather;home:boolean}){
 if(!w?.report.minutes&&!w?.report.peakWater.some(v=>v>.1))return null;
 const r=w.report;
 const team=r.changed[home?'home':'away'];
 return <div className="phase3-post-card">
   <h3>{skies[r.peak]} · {r.minutes} min de chuva · {r.heavy} min de campo pesado</h3>
   <p className="text-xs text-sky-100">{r.spills} rebotes de goleiro em piso molhado{team?' · Plano de chuva ativado aos '+team+'′':''}</p>
   <div className="overflow-x-auto py-2"><table className="w-full text-xs text-right leading-6"><thead>
    <tr><th className="text-left">Faixa</th><th>Pico de água</th><th>Passes curtos demais</th><th>Escorregões</th><th>Desgaste</th></tr></thead>
    <tbody>{strips.map((name,i)=><tr key={name} className="border-t border-slate-700">
     <td className="text-left">{name}</td><td>{Math.round(100*r.peakWater[i])}%</td>
     <td>{r.short[i]}</td><td>{r.slips[i]}</td><td>{Math.round(100*r.wear[i])}%</td>
    </tr>)}</tbody></table></div>
   {home&&<p className="text-xs">Diretoria · Reparos de R$ {r.maintenance.toLocaleString('pt-BR')} · Economia estimada com drenagem de nível {w.level} · R$ {r.saved.toLocaleString('pt-BR')}</p>}
 </div>
}

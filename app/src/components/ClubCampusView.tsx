import { Camera, Landmark, Hospital, Goal, Dumbbell, Brain, Sprout, Binoculars } from 'lucide-react';
import {CouncilRequest} from './CouncilRequest'
import { CampusVenue3D } from './Venue3D';
import { venuePlan } from '../engine/venue/model';
import type { campusMatchContext, CampusLight } from '../engine/fixtureTime';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, RotateCw, Minus, Plus, Maximize2, Minimize2, Map, X, Eye, HardHat, Check, Sun } from 'lucide-react';
import type { Club, FacilityKey } from '../engine/types';
import { FACILITY_LIST, FACILITY_DEFS } from '../engine/facilities';
import { PROJECTS, facilityNext, projectState, stadiumCapacity, type StadiumProjectKey } from '../engine/clubCampus';
import { CampusAerial, type CampusAngle, type CampusZoom } from './CampusAerial';
import './CampusGame.css';
import './CampusDetail.css';

const EFFECTS: Record<FacilityKey, string> = {
  stadium: 'Capacidade, bilheteria e vantagem de jogar em casa. Amplie cada setor ou modernize a arena.',
  hospital: 'Ajuda todo o elenco a recuperar lesões e reduz o risco de lesões musculares.',
  training: 'Acelera o desenvolvimento no treino e aumenta a familiaridade com a tática ao longo dos dias.',
  gym: '+0,35 de energia por dia por nível; reduz em 15% por nível a chance de queda física dos veteranos.',
  psychology: 'Proteção coletiva contra quedas de moral e apoio à mentoria. A sessão paga em Staff atende apenas o atleta selecionado.',
  youthAcademy: 'Melhora qualidade e potencial da próxima fornada, sem aumentar instantaneamente os atributos dos profissionais.',
  scoutingLab: 'Capacidade de observação simultânea: 1 + nível; margem estimada do potencial diminui com cada nível.',
};
const ICONS={stadium:Landmark,hospital:Hospital,training:Goal,gym:Dumbbell,psychology:Brain,youthAcademy:Sprout,scoutingLab:Binoculars};
const SHORT:Record<FacilityKey,string>={stadium:'Estádio',hospital:'Hospital',training:'CT',gym:'Academia',psychology:'Psicologia',youthAcademy:'Base',scoutingLab:'Scout'};
const CHOICES:readonly (StadiumProjectKey|'general')[]=['general',...(Object.keys(PROJECTS) as StadiumProjectKey[])];
const money=(n:number)=>`R$ ${n.toLocaleString('pt-BR',{maximumFractionDigits:2})} mi`;
export function buildCampusPreview(club:Club,key:FacilityKey,project:StadiumProjectKey|'general'):Club {
 if(key==='stadium'&&project!=='general'){
  const state=projectState(club,project);if(state.level>=3)return club;
  return {...club,campus:{...club.campus,[project]:{level:state.level+1,remaining:0}}};
 }
 const state=club.facilities[key];if(state.level>=5)return club;
 return {...club,facilities:{...club.facilities,[key]:{...state,level:state.level+1,upgradingRoundsLeft:0}}};
}
import {SpendingPreview} from "./BudgetPanel";
export const ClubCampusView=React.memo(function ClubCampusView({save,update,club,pins,onPin,blocked,onUpgrade,onProject,initialNight=false,cash,matchContext}:{save?:import('../engine/types').GameSave;update?:(s:import('../engine/types').GameSave)=>void;pins?:string[];onPin?:(key:string,title:string)=>void;initialNight?:boolean;cash?:number;matchContext?:ReturnType<typeof campusMatchContext>;club:Club;blocked:boolean;onUpgrade:(key:FacilityKey)=>void;onProject:(key:StadiumProjectKey)=>void}){
 const [photo,setPhoto]=useState(false);
 const [ultra,setUltra]=useState(false);
 const leavePhoto=useCallback(()=>setPhoto(false),[]);

 const [selected,setSelected]=useState<FacilityKey|null>(null),[project,setProject]=useState<StadiumProjectKey|'general'>('general');
 const [preview,setPreview]=useState(false),[confirm,setConfirm]=useState(false),[expanded,setExpanded]=useState(false);
 const [threeD,setThreeD]=useState(true),[failed3D,setFailed3D]=useState(false);
 const unavailable=useCallback(()=>{
   leavePhoto();
   if(ultra)setUltra(false);
   else setFailed3D(true);
 },[ultra,leavePhoto]);
 useEffect(()=>{
   const shortcut=(e:KeyboardEvent)=>{
     if(e.key==='Escape'&&photo){e.stopImmediatePropagation();setPhoto(false)}
     else if(threeD&&!failed3D&&!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)&&e.key.toLowerCase()==='h'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat)setPhoto(v=>!v)
   }
   window.addEventListener('keydown',shortcut,true)
   return ()=>window.removeEventListener('keydown',shortcut,true)
 },[photo,threeD,failed3D])
 const inspectorRef=useRef<HTMLDivElement>(null);
 const [lighting,setLighting]=useState<CampusLight|'auto'>(initialNight?'night':'auto');
 const [angle,setAngle]=useState<CampusAngle>(0),[zoom,setZoom]=useState<CampusZoom>(1);
 const free=cash??club.budgetMillions,light=lighting==='auto'?(matchContext?.light??'day'):lighting;
 const select=useCallback((key:FacilityKey)=>{setSelected(key);setProject('general');setPreview(false);setConfirm(false);setZoom(1);},[]);
 const overview=useCallback(()=>{setSelected(null);setProject('general');setPreview(false);setConfirm(false);setZoom(1);},[]);
 const rotate=useCallback((delta:number)=>setAngle(a=>Math.max(0,Math.min(2,a+delta)) as CampusAngle),[]);
 const setChoice=(next:StadiumProjectKey|'general')=>{setProject(next);setPreview(false);setConfirm(false);};
 const sceneClub=useMemo(()=>preview&&selected?buildCampusPreview(club,selected,project):club,[club,selected,project,preview]);
 const arena=useMemo(()=>venuePlan(sceneClub),[sceneClub]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;if(confirm){setConfirm(false);}else if(preview){setPreview(false);}else if(selected){overview();}else if(expanded){setExpanded(false);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[confirm,preview,selected,expanded,overview]);
 useEffect(()=>{if(inspectorRef.current)inspectorRef.current.scrollTop=0;},[selected,project]);
 useEffect(()=>{if(confirm&&inspectorRef.current)inspectorRef.current.scrollTop=inspectorRef.current.scrollHeight;},[confirm]);
 const facility=selected?facilityNext(club,selected):null;
 const specific=selected==='stadium'&&project!=='general'?project:null;
 const state=specific?projectState(club,specific):null;
 const level=state?.level??facility?.state.level??0,max=specific?3:5,remaining=state?.remaining??facility?.state.upgradingRoundsLeft??0;
 const cost=specific?(PROJECTS[specific].cost[level]??0):facility?.cost??0;
 const rounds=specific?PROJECTS[specific].rounds+level:facility?.rounds??0;
 const reason=remaining>0?`Obra em andamento · ${remaining} rodadas restantes`:level>=max?'Nível máximo atingido':blocked?'Obras suspensas pela diretoria':!Number.isFinite(cost)||cost<=0?'Projeto indisponível':free<cost?'Caixa insuficiente':null;
 const track=club.id+"/"+(specific?"project/"+specific:"facility/"+selected);
 const projectIndex=CHOICES.indexOf(project);
 const title=specific?PROJECTS[specific].name:selected==='stadium'?'Modernização geral':facility?.def.name;
 const desc=specific?PROJECTS[specific].description:selected?EFFECTS[selected]:'';
 const start=()=>{if(!selected||reason||!confirm)return;setConfirm(false);setPreview(false);if(specific)onProject(specific);else onUpgrade(selected);};
 return <section className={`campus-game${expanded||photo?' campus-game-expanded':''}`} aria-label="Gestão do complexo esportivo" data-photo={photo} data-campus-mode={selected?'inspection':'overview'}>
  <header className="cg-top">
   <div className="cg-identity"><span>CLUBE / INFRAESTRUTURA</span><strong>{club.name}</strong></div>
   <div className="cg-treasury"><small>CAIXA LIVRE</small><b>{money(free)}</b></div>
   {threeD&&!failed3D&&<button type="button" className="cg-icon cg-quality" aria-pressed={ultra} title={ultra?'Usar resolução automática':'Renderizar em até 4K'} aria-label="Resolução 4K" onClick={()=>setUltra(v=>!v)}>4K</button>}
   {threeD&&!failed3D&&<button type="button" className="cg-icon cg-photo" title="Modo foto (H) · toque para voltar" aria-label="Modo foto" onClick={()=>setPhoto(true)}><Camera size={19}/></button>}
   <button type="button" className="cg-icon" title={expanded?'Sair da tela inteira':'Tela inteira'} aria-label={expanded?'Sair da tela inteira':'Tela inteira'} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
  </header>
  <div className={`cg-world${selected?' cg-inspecting':''}`}>
   <div className="cg-scene">
    {photo&&<button className="cg-restore" aria-label="Voltar aos controles" onClick={leavePhoto}/>}
    {threeD&&!failed3D?<CampusVenue3D ultra={ultra} photo={photo} plan={arena} project={specific} preview={preview} selected={selected} light={light} matchday={matchContext?.matchday??false} angle={angle} zoom={zoom} onSelect={select} onUnavailable={unavailable}/>
    :<CampusAerial club={sceneClub} selected={selected} focus={selected} immersive night={light==='night'} dusk={light==='dusk'} matchday={matchContext?.matchday??false} angle={angle} zoom={zoom} onRotate={rotate} onSelect={select}/>}
    {failed3D&&<div role="status" className="venue3d-fallback cg-fallback">3D indisponível · mapa do complexo ativo</div>}

    <div className="cg-scene-top"><span>{specific?PROJECTS[specific].name:selected?`${SHORT[selected]} · vista próxima`:'Vista geral do complexo'}</span>{preview&&<b className="cg-preview-badge">{selected==="stadium"&&stadiumCapacity(sceneClub)>stadiumCapacity(club)?`+${(stadiumCapacity(sceneClub)-stadiumCapacity(club)).toLocaleString("pt-BR")} lugares`:"Prévia sem gasto"}</b>}</div>
    {!selected&&<div className="cg-hint">Toque nas instalações para gerenciar</div>}
    <div className="cg-scene-controls">
     {!failed3D&&<button type="button" className="venue3d-camera" aria-label="Alternar visualização do complexo" aria-pressed={threeD} onClick={()=>setThreeD(v=>!v)}>{threeD?'Mapa':'Complexo 3D'}</button>}
     {selected&&<button type="button" className="cg-icon" aria-label="Visão geral" title="Visão geral" onClick={overview}><Map size={16}/></button>}
     <button type="button" className="cg-icon" aria-label="Girar para esquerda" title="Girar para esquerda" disabled={angle===0} onClick={()=>rotate(-1)}><RotateCcw size={16}/></button>
     <button type="button" className="cg-icon" aria-label="Girar para direita" title="Girar para direita" disabled={angle===2} onClick={()=>rotate(1)}><RotateCw size={16}/></button>
     <button type="button" className="cg-icon" aria-label="Afastar" title="Afastar" disabled={zoom===0} onClick={()=>setZoom(z=>Math.max(0,z-1) as CampusZoom)}><Minus size={16}/></button>
     <button type="button" className="cg-icon" aria-label="Aproximar" title="Aproximar" disabled={zoom===2} onClick={()=>setZoom(z=>Math.min(2,z+1) as CampusZoom)}><Plus size={16}/></button>
     <label className="cg-light"><Sun size={15}/><select aria-label="Iluminação do complexo" value={lighting} onChange={e=>setLighting(e.target.value as CampusLight|'auto')}><option value="auto">Auto</option><option value="day">Dia</option><option value="dusk">Entardecer</option><option value="night">Noite</option></select></label>
    </div>
   </div>
   {selected&&facility&&<aside className="cg-inspector" aria-label={`Gerenciar ${facility.def.name}`}>
    <div className="cg-inspector-head"><div><small>GERENCIAR INSTALAÇÃO</small><h2>{facility.def.name}</h2></div><button type="button" className="cg-icon" aria-label="Fechar detalhes" onClick={overview}><X size={18}/></button></div>
    <div className="cg-inspector-scroll" ref={inspectorRef}>
     <div className="cg-level-row"><span>Nível atual <b>{facility.state.level}/5</b></span><div className="cg-levels" aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={n<=facility.state.level?'filled':''}/>)}</div></div>
     <p className="cg-effect">{EFFECTS[selected]}</p><div className="cg-level-list grid gap-1 text-[10px]">{[1,2,3,4,5].map(n=><div key={n} className="flex justify-between bg-slate-900 rounded px-2 py-1"><span>Nível {n} · {facility.def.levelSummary(n)}</span><b>{n<=facility.state.level?'Construído':n===facility.state.level+1?'Próximo':'Bloqueado'}</b></div>)}</div>
     {selected==='stadium'&&<div className="cg-metric">Capacidade atual <b>{stadiumCapacity(club).toLocaleString('pt-BR')} lugares</b></div>}
     <div className="cg-metric">Manutenção da instalação <b>{money(facility.def.weeklyMaintenanceM[facility.state.level-1])}/rod.</b></div>
     <div className="cg-project-label">{selected==='stadium'?'PROJETO DO ESTÁDIO':'PRÓXIMA EVOLUÇÃO'}</div>
     {selected==='stadium'?<div className="cg-project-picker"><button type="button" className="cg-icon" aria-label="Projeto anterior" disabled={projectIndex===0} onClick={()=>setChoice(CHOICES[projectIndex-1])}><ArrowLeft size={16}/></button><select aria-label="Projeto do estádio" value={project} onChange={e=>setChoice(e.target.value as StadiumProjectKey|'general')}>{CHOICES.map(k=><option key={k} value={k}>{k==='general'?'Modernização geral':PROJECTS[k].name}</option>)}</select><button type="button" className="cg-icon" aria-label="Próximo projeto" disabled={projectIndex===CHOICES.length-1} onClick={()=>setChoice(CHOICES[projectIndex+1])}><ArrowRight size={16}/></button></div>:<strong className="cg-project-name">{level<max?`Nível ${level} → ${level+1}`:'Estrutura concluída'}</strong>}
     {specific&&<p className="cg-effect">Etapa {level}/{max} · {desc}</p>}
     {level<max&&<div className="cg-project-cost"><div><small>INVESTIMENTO</small><strong>{money(cost)}</strong></div><div><small>PRAZO</small><strong>{rounds} rod.</strong></div></div>}
     {update&&save&&level<max&&!remaining&&<CouncilRequest key={track} save={save} project={specific||selected} update={update}/>}
     {reason&&<p className="cg-status" role="status">{reason}</p>}
     {remaining>0&&rounds>0&&<div className="cg-progress">
       <span>Andamento <b>{Math.round(Math.max(0,1-remaining/rounds)*100)}%</b></span>
       <progress aria-label="Andamento da obra" max={rounds} value={Math.max(0,rounds-remaining)}/>
     </div>}
     {onPin&&selected&&(remaining>0||pins?.includes(track))&&<button type="button" className="text-xs rounded p-2 bg-emerald-950 text-emerald-200" onClick={()=>onPin(track,title??'Obra')}>{pins?.includes(track)?'Deixar de seguir':'Acompanhar obra no Diário'}</button>}
     {preview&&selected==='stadium'&&<div className="cg-metric">Capacidade após a obra <b>{stadiumCapacity(sceneClub).toLocaleString('pt-BR')} lugares</b></div>}
     {preview&&<p className="cg-status">Simulação do próximo nível concluído. Nenhum valor foi debitado.</p>}
     {confirm&&<div className="cg-confirm" role="status">{title} · <b>{money(cost)}</b> agora · {rounds} rodadas</div>}
     {confirm&&selected&&save&&<SpendingPreview save={save} project={{cost,rounds,facility:selected,project:specific}}/>}
    </div>
    <div className="cg-actions">
     {!confirm&&<button type="button" disabled={level>=max} aria-pressed={preview} onClick={()=>{setPreview(p=>!p);setConfirm(false);}}><Eye size={16}/>{preview?'Voltar ao atual':'Ver evolução'}</button>}
     <button type="button" className="cg-build" aria-label={confirm?`Confirmar obra por ${money(cost)}`:undefined} disabled={!!reason} onClick={()=>confirm?start():setConfirm(true)}>{confirm?<Check size={16}/>:<HardHat size={16}/>} {confirm?'Confirmar obra':'Iniciar obra'}</button>
     {confirm&&<button type="button" className="cg-cancel" onClick={()=>setConfirm(false)}>Cancelar</button>}
    </div>
   </aside>}
  </div>
  <nav className="cg-dock" aria-label="Instalações do complexo">
   <button type="button" aria-pressed={!selected} onClick={overview}><Map size={17}/><span>Visão geral</span></button>
   {FACILITY_LIST.map(d=><button type="button" key={d.key} aria-pressed={selected===d.key} aria-label={`${d.name}, nível ${club.facilities[d.key].level}`} onClick={()=>select(d.key)}><span className="cg-dock-icon" aria-hidden="true">{React.createElement(ICONS[d.key],{size:19})}</span><span>{SHORT[d.key]}<small>{club.facilities[d.key].upgradingRoundsLeft>0||(d.key==='stadium'&&Object.values(club.campus??{}).some(x=>x.remaining>0))?'Em obra':`Nv. ${club.facilities[d.key].level}`}</small></span></button>)}
  </nav>
  <footer className="cg-foot">{matchContext?.matchday?`Jogo em casa · ${matchContext.date} · ${matchContext.time}`:'Dia sem partida em casa nesta etapa'}<span>{preview?'Visualização de projeto':`Cidade: ${club.city}`}</span></footer>
 </section>;
});

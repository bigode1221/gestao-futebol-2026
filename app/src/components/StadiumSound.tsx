import {useEffect,useRef,useState} from 'react';
import type {LiveMatchState} from '../engine/matchEngine';

function terrace(ctx:AudioContext){
 const bus=ctx.createGain(), crowd=ctx.createGain();
 bus.gain.value=0;crowd.gain.value=0;crowd.connect(bus);bus.connect(ctx.destination);
 // Independent home and visiting stands. Each has a low murmur and a brighter upper voice.
 const ends=[-0.46,.5].map((pan,i)=>{
   const spatial=ctx.createStereoPanner(),level=ctx.createGain();
   spatial.pan.value=pan;level.connect(spatial);spatial.connect(crowd);
   level.gain.value=.35;
   const len=Math.floor(ctx.sampleRate*(2.8+i*.55));
   const wave=ctx.createBuffer(1,len,ctx.sampleRate),data=wave.getChannelData(0);
   // Harmônicos suaves das arquibancadas, sem ruído branco contínuo.
   for(const hz of [125,148,166,197]){
     const cycles=Math.round(hz*len/ctx.sampleRate);
     for(let k=0;k<len;k++){
       const phase=Math.PI*2*k/len;
       data[k]+=.035*Math.sin(cycles*2*phase+.85*Math.sin(3*phase));
     }
   }
   const breeze=ctx.createBufferSource();breeze.buffer=wave;breeze.loop=true;
   const voices=[290,540,1030,1800].map((freq,j)=>{
      const band=ctx.createBiquadFilter(),voice=ctx.createGain();
      band.type='bandpass';band.frequency.value=freq*(1+.07*i);band.Q.value=j<2?4:2;
      voice.gain.value=[1.4,1,.54,.19][j];
      breeze.connect(band);band.connect(voice);voice.connect(level);
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      lfo.frequency.value=.28+j*.18+i*.06;depth.gain.value=voice.gain.value*.22;
      lfo.connect(depth);depth.connect(voice.gain);lfo.start();
      return band;
   });
   // The crowd sings a short vowel in unison on big chances. Each end has its own melody.
   const chorus=ctx.createGain();chorus.gain.value=0;chorus.connect(level);
   for(const detune of [-13,0,11]){
     const voice=ctx.createOscillator(),vowel=ctx.createBiquadFilter();
     voice.type='sawtooth';voice.detune.value=detune;voice.frequency.value=i?147:131;
     vowel.type='bandpass';vowel.frequency.value=540+detune*3;vowel.Q.value=5;
     voice.connect(vowel);vowel.connect(chorus);voice.start();
   }
   breeze.start();
   return {level,voices,chorus};
 });
 const update=(v:number,occupancy:number,awayShare:number,action:string,side:number)=>{
   const now=ctx.currentTime;
   bus.gain.setTargetAtTime(v*.004,now,.045);
   crowd.gain.setTargetAtTime(.08+occupancy*.9,now,.28);
   ends.forEach(({level,voices,chorus},i)=>{
     if(action){
       chorus.gain.cancelScheduledValues(now);
       chorus.gain.setTargetAtTime(0,now,.025);
       if(i===side&&(action==='goal'||action==='equal')){
         [0,.34,.7,1.46,1.84,2.16].forEach((t,n)=>{
           chorus.gain.setTargetAtTime(.13,now+t,.065);
           chorus.gain.setTargetAtTime(0,now+t+(n%3===2?.56:.22),.08);
         });
       }
     }
     const normal=i===0?.92:Math.min(.97,.12+Math.sqrt(awayShare));
     const loud=side===i;
     const gain=level.gain;
     gain.cancelScheduledValues(now);gain.setTargetAtTime(normal,now,.28);
     if(action==='var'){
        gain.setTargetAtTime(.045,now,.055);gain.setTargetAtTime(normal,now+1.1,.3);
     }else if(action){
        const power=action==='equal'?3.1:action==='goal'?2.6:action==='save'?1.7:1.34;
        gain.setTargetAtTime(loud?(i===0?power:power*Math.max(.36,normal)):normal*.48,now,.07);
        const sec=power>=2?3.6:1.2;
        gain.setTargetAtTime(normal,now+sec,.55);
        if(loud)for(const [j,b] of voices.entries()){
          const pitch=[290,540,1030,1800][j]*(1+.07*i);
          b.frequency.cancelScheduledValues(now);
          b.frequency.setTargetAtTime(pitch*1.35,now,.14);
          b.frequency.setTargetAtTime(pitch,now+sec,.5);
        }
     }
   });
 };
 return {ctx,update};
}
function saved(){try{const v=localStorage.getItem('gf26.crowd');if(v!==null&&Number.isFinite(+v))return Math.min(100,Math.max(0,+v))}catch{}return 0}
export function StadiumSound({m,muted}:{m:LiveMatchState;muted:boolean}){
 const ref=useRef<ReturnType<typeof terrace>|undefined>(undefined);
 const [volume,change]=useState(saved);
 const [awake,setAwake]=useState(false);
 const [visible,show]=useState(!document.hidden);
 const last=useRef(0);
 useEffect(()=>{
   const wake=()=>{
     try{
       if(!ref.current&&volume>0&&typeof AudioContext!=='undefined')ref.current=terrace(new AudioContext());
       const ctx=ref.current?.ctx;
       if(ctx&&ctx.state!=='running')void ctx.resume().catch(()=>{});
       if(ctx)setAwake(true);
     }catch{}
   };
   const visibility=()=>show(!document.hidden);
   if(navigator.userActivation?.isActive)wake();
   window.addEventListener('pointerdown',wake);window.addEventListener('keydown',wake);
   document.addEventListener('visibilitychange',visibility);
   return ()=>{window.removeEventListener('pointerdown',wake);window.removeEventListener('keydown',wake);document.removeEventListener('visibilitychange',visibility)};
 },[volume]);
 useEffect(()=>()=>{const rig=ref.current;ref.current=undefined;if(rig)void rig.ctx.close().catch(()=>{})},[]);
 const count=m.events.length;
 useEffect(()=>{
   const rig=ref.current;if(!rig)return;
   const events=m.events.slice(last.current);last.current=count;
   const e=events.find(x=>x.type==='goal'&&x.varOutcome!=='anulado')??events.find(x=>x.varOutcome||x.type==='save'||x.type==='chance');
   const action=e?.type==='goal'&&e.varOutcome!=='anulado'?(m.homeGoals===m.awayGoals?'equal':'goal'):e?.varOutcome?'var':e?.type??'';
   const report=m.sectorReport;
   const occupancy=report?report.rows.reduce((sum,r)=>sum+r.total,0)/Math.max(1,report.totalCapacity):(m.matchConditions?.occupancy??70)/100;
   rig.update(muted||!visible?0:volume,Math.min(1,occupancy),Math.min(1,(report?.awayCaravan??0)/Math.max(m.attendance,1)),action,e?.teamId===m.awayClubId?1:0);
 },[awake,volume,visible,muted,count,m.homeGoals,m.awayGoals]);
 return <label className="flex items-center gap-2 px-1">Ambiente do estádio <input type="range" aria-label="Ambiente do estádio" className="w-20 accent-emerald-400" value={volume} min={0} max={100} step={1} onChange={e=>{change(+e.target.value);try{localStorage.setItem('gf26.crowd',e.target.value)}catch{}}}/>{volume}%</label>
}

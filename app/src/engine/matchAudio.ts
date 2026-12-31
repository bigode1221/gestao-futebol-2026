import type { MatchEvent,Player } from './types';

export type Signal={offender?:string;whistle:'long'|'short',card?:{color:'red'|'yellow'|'second',name:string,number?:number}};
export function matchSignal(events:MatchEvent[],penalty:boolean,players:Player[]):Signal|undefined {
  const yellow=events.find(e=>e.type==='yellow'),red=events.find(e=>e.type==='red');
  const offence=red??yellow;
  if(!offence&&!penalty&&events.some(e=>e.text==='Árbitro dá vantagem'))return;
  if(events.some(e=>e.text.startsWith('Sem vantagem')))return {whistle:'short'};
  if(!offence&&!penalty&&!events.some(e=>e.type==='buildup'&&e.text.startsWith('Falta de ')))return;
  const player=offence&&players.find(p=>p.id===offence.playerId);
  const offender=offence?.playerId??events.find(e=>e.type==='buildup'&&e.text.startsWith('Falta de '))?.playerId;
  return {offender,whistle:penalty||red?'long':'short',card:player?{
    color:red?(yellow?.playerId===red.playerId?'second':'red'):'yellow',
    name:player.name,number:player.shirtNumber,
  }:undefined};
}
export type Mix={crowd:number,whistle:number};
// Pausa os cantos e a ambiência sem apagar os volumes salvos.
export const CROWD_AUDIO_ENABLED=false;
const key='gf-match-volume-1';
export function savedVolume(enabled:boolean):Mix {
  try {
    const {crowd,whistle}=JSON.parse(localStorage.getItem(key)??'{}');
    if([crowd,whistle].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return {crowd,whistle};
  } catch {/* Storage may be locked. */}
  return enabled?{crowd:44,whistle:46}:{crowd:0,whistle:0};
}
export const blasts=(kind:Signal['whistle']|'end')=>kind==='end'?[.16,.16]:kind==='long'?[.72]:[.21];

// Finite, pitched notes only. Each group sings two phrases, then rests.
export class MatchAudio {
  private ctx?:AudioContext;
  private voices=new Set<OscillatorNode>();
  private readyAt=0;
  private seed:number;
  constructor(home:string,private volume:Mix){
    this.seed=[...home].reduce((n,ch)=>(31*n+ch.charCodeAt(0))>>>0,17);
  }
  unlock=()=>{
    if(!this.volume.whistle&&!(CROWD_AUDIO_ENABLED&&this.volume.crowd))return;
    try{
      const ctx=this.ctx??=new AudioContext();
      if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
    }catch{/* Optional on older devices. */}
  };
  change(volume:Mix){
    this.silence();this.volume=volume;
    try{localStorage.setItem(key,JSON.stringify(volume));}catch{/* Session only. */}
    this.unlock();
  }
  silence=()=>{
    for(const o of this.voices){o.disconnect();o.stop();}
    this.voices.clear();
  };
  close=()=>{
    this.silence();
    if(this.ctx)void this.ctx.close().catch(()=>{});
    this.ctx=undefined;
  };
  private tone(delay:number,duration:number,hz:number,level:number,whistle=false){
    const ctx=this.ctx!;
    const at=ctx.currentTime+delay+.01,end=at+duration;
    const src=ctx.createOscillator(),amp=ctx.createGain();
    src.type=whistle?'sine':'triangle';
    src.frequency.setValueAtTime(hz*(whistle?.93:.98),at);
    src.frequency.linearRampToValueAtTime(hz,at+.035);
    src.frequency.linearRampToValueAtTime(hz*(whistle?.94:1.02),end);
    amp.gain.setValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(level,at+(whistle?.012:.06));
    amp.gain.linearRampToValueAtTime(level*.8,end-.065);
    amp.gain.linearRampToValueAtTime(0,end);
    src.connect(amp).connect(ctx.destination);
    this.voices.add(src);
    src.onended=()=>{this.voices.delete(src);src.disconnect();amp.disconnect();};
    src.start(at);src.stop(end+.01);
  }
  whistle(kind:Signal['whistle']|'end'){
    if(!this.volume.whistle||this.ctx?.state!=='running'||document.hidden)return;
    const gain=this.volume.whistle*.00068;
    blasts(kind).forEach((length,i)=>{
      this.tone(.29*i,length,2615,gain,true);
      this.tone(.29*i,length,2640,gain*.5,true);
    });
  }
  chant(danger=0){
    if(!CROWD_AUDIO_ENABLED)return;
    const ctx=this.ctx;
    if(!this.volume.crowd||ctx?.state!=='running'||ctx.currentTime+(danger>.7?10:0)<this.readyAt||document.hidden)return;
    this.readyAt=ctx.currentTime+23+this.seed%12;
    const melody=[[0,3,5,3,0],[7,7,5,3,5],[0,0,4,7,4],[5,3,5,7,0]][this.seed%4];
    for(const part of [0,1])melody.forEach((note,i)=>{
      const freq=(128+this.seed%28)*2**((note+part*2)/12);
      for(const pitch of [.979,1,1.023,1.992]){
        const t=part*2.95+i*.45+(pitch%1)*.075;
        const duration=i===4?.85:.39;
        const gain=this.volume.crowd*.00031;
        this.tone(t,duration,pitch*freq,gain);
        this.tone(t,duration,pitch*freq*(i%2?3:4),gain*.26);
      }
    });
  }
}

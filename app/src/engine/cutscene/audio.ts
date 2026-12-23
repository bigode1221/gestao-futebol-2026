/** Short foley-like procedural sounds. No audio files or network requests. */
let audioCtx: AudioContext | null = null;
let mixVolume=1;
let noiseBuffer: AudioBuffer | null = null;
function getAudioCtx(): AudioContext | null {
  if(typeof window==='undefined')return null;
  const Ctx=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!Ctx)return null;
  try{if(!audioCtx||audioCtx.state==='closed'){audioCtx=new Ctx();noiseBuffer=null;}if(audioCtx.state==='suspended')void audioCtx.resume().catch(()=>{});return audioCtx;}catch{return null;}
}
export type CutsceneSoundKind='footstep'|'handshake'|'chair'|'flash'|'murmur'|'cloth'|'impact'|'door'|'cheer'|'rain'|'splash';
function noise(ctx:AudioContext,at:number,duration:number,frequency:number,q:number,volume:number,type:BiquadFilterType='bandpass'){
  if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);const a=noiseBuffer.getChannelData(0);let state=137;for(let i=0;i<a.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;a[i]=(state/4294967296)*2-1;}}
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=noiseBuffer;filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
  gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(volume*mixVolume,at+Math.min(.009,duration*.18));gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  src.start(at,0,duration);src.stop(at+duration+.005);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
}
function thud(ctx:AudioContext,at:number,duration:number,start:number,end:number,volume:number){const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(start,at);osc.frequency.exponentialRampToValueAtTime(end,at+duration);gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(volume*mixVolume,at+.007);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+duration+.005);osc.onended=()=>{osc.disconnect();gain.disconnect();};}
export function playCutsceneSound(kind:CutsceneSoundKind,enabled:boolean,volume=1):void{
  if(!enabled||typeof document==="undefined"||document.hidden||volume<=0)return;mixVolume=Math.min(1,volume);const ctx=getAudioCtx();if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime+.005;
  try{switch(kind){
    case 'rain':for(let i=0;i<7;i++)noise(ctx,t+i*.23,.48,3300+i*161,.5,.013);break;
    case 'splash':noise(ctx,t,.35,1400,.55,.04);noise(ctx,t+.06,.25,2800,.8,.025);thud(ctx,t,.14,120,52,.037);break;
    case 'footstep':thud(ctx,t,.085,95,43,.045);noise(ctx,t,.095,570,.7,.033,'lowpass');break;
    case 'handshake':noise(ctx,t,.085,1100,.8,.025);noise(ctx,t+.045,.12,380,.9,.016);break;
    case 'chair':noise(ctx,t,.22,240,1.2,.03);noise(ctx,t+.03,.17,1500,1.8,.013);break;
    case 'flash':noise(ctx,t,.024,2400,.8,.032);noise(ctx,t+.045,.023,1350,1.3,.023);break;
    case 'cloth':noise(ctx,t,.19,850,.8,.022);break;
    case 'impact':thud(ctx,t,.12,125,48,.07);noise(ctx,t,.08,640,1,.022);break;
    case 'door':thud(ctx,t,.16,93,42,.055);noise(ctx,t,.12,390,.8,.03);break;
    case 'cheer':for(let i=0;i<4;i++)noise(ctx,t+i*.19,.35,650+i*190,.7,.032);break;
    case 'murmur':noise(ctx,t,.28,420,1.3,.012);noise(ctx,t+.045,.24,850,1.1,.009);break;
  }}catch{/* Audio is optional and must never interrupt the cutscene. */}
}

export function stopCutsceneAudio(){
  const ctx=audioCtx;
  audioCtx=null;
  noiseBuffer=null;
  if(ctx && ctx.state!=='closed')void ctx.close().catch(()=>{});
}

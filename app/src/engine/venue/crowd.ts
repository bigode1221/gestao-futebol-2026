import { color, Mesh, type RGB, type V3 } from './mesh';
import { supporterColors } from './supporters';
import type { Frustum } from './visibility';

// Cada assento das primeiras fileiras pode trocar o recorte por uma pessoa
// em 3D. A posição e a variação são as mesmas nos dois níveis de detalhe.
type Seat={x:number;y:number;z:number;seed:number;variant:number};
export function frontSeats(world:Float32Array){
  const seats:Seat[]=[];
  for(let i=0;i<world.length;i+=18){
    const tag=-world[i+3];
    // Só o primeiro triângulo do recorte tem o terceiro U igual a 1.
    if(tag<6||world[i+16]!==1)continue;
    const seed=tag-Math.floor(tag);
    seats.push({x:world[i],y:world[i+1],z:world[i+2],seed,variant:(tag>=8?8:0)+Math.floor(seed*8)});
  }
  return seats;
}

export const CROWD_LIMIT=72;
export class CrowdSelection {
  private visible:{seat:Seat;depth:number}[]=[];
  readonly counts=new Uint16Array(16);
  readonly groups=Array.from({length:16},()=>new Float32Array(CROWD_LIMIT*4));
  constructor(private seats:Seat[]){}
  select(view:Frustum,height:number){
    const m=view.matrix;
    const focal=height*.5*Math.hypot(m[1],m[5],m[9]);
    // Uma pessoa ocupa pelo menos 30 px. A distância máxima evita que
    // um zoom longo transforme a arquibancada inteira em modelos 3D.
    let limit=Math.min(38,1.8*focal/30);
    this.visible.length=0;
    this.counts.fill(0);
    for(const seat of this.seats){
      // O mesmo desempate no shader espalha a transição ao longo da fileira.
      const {x,y,z}=seat,depth=m[3]*x+m[7]*y+m[11]*z+m[15]+seat.seed*.67;
      if(depth>=limit||!view.intersects(x,y+1.34,z,.93,1.5,.93))continue;
      this.visible.push({seat,depth});
    }
    if(this.visible.length>CROWD_LIMIT){
      this.visible.sort((a,b)=>a.depth-b.depth);
      limit=this.visible[CROWD_LIMIT].depth-.001;
    }
    for(const {seat,depth} of this.visible){
      if(depth>=limit)continue;
      const {x,y,z,seed,variant}=seat;
      const data=this.groups[variant],i=4*this.counts[variant]++;
      data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=seed;
    }
    return limit;
  }
}

export function supporterModel(team:string,k:number){
  const m=new Mesh();
  const colors=supporterColors(team,k);
  const shirt=color(colors.shirt),ink=color(colors.ink),skin=color(colors.skin),hair=color(colors.hair);
  const jeans=color(k%2?'#303c56':'#1f283c'),white=color('#fff5e5'),black=color('#191720');
  const cap=k%3===0,scarf=k===0||k===4||k===6;
  const band=(x:number,y:number,z:number,w:number,h:number,c:RGB)=>{
    m.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c,true);
  };
  for(const s of [-1,1]){
    const ankle:V3=[s*.147,.092,s*.074];
    const knee:V3=[s*.13,.48,.05+s*.046];
    m.limb([s*.11,.91,0],knee,.115,.083,jeans,6);
    m.limb(knee,ankle,.085,.06,k===5?skin:jeans,5);
    m.beam(ankle,[ankle[0],.07,ankle[2]+.175],.078,k%3?white:black,.066);
  }
  m.limb([0,.824,0],[0,1.371,0],.199,.237,shirt,9);
  m.limb([0,.835,0],[0,.87,0],.21,.21,ink,9);
  if(k%3===0)band(-.049,.87,.233,.098,.49,ink);
  if(k%3===1)band(-.19,1.14,.227,.38,.086,ink);
  m.limb([0,1.33,0],[0,1.55,0],.091,.077,skin,6);
  m.ellipsoid([0,1.594,.038],[.142,.177,.15],skin,9,6);
  m.ellipsoid([0,1.68,.003],[.156,.117,.158],cap?shirt:hair,9,5);
  if(cap)m.beam([0,1.693,.076],[0,1.67,.266],.082,shirt,.028,6);
  if(k===4||k===7)for(const s of [-1,1]){
    m.ellipsoid([s*.114,1.615,-.059],[.067,.149,.104],hair,6,4);
  }
  if(k===3||k===5||k===7)m.ellipsoid([0,1.49,.087],[.112,.078,.091],hair,7,4);
  for(const s of [-1,1]){
    m.beam([0,1.265,.24],[s*.097,1.39,.16],.015,ink,.018,4);
    m.ellipsoid([s*.054,1.601,.176],[.013,.012,.012],black,5,3);
    m.beam([s*.055,1.564,.173],[s*.1,1.564,.143],.012,s>0?ink:shirt,.011,4);
  }
  if(k===1||k===6)m.beam([-.107,1.602,.177],[.107,1.602,.177],.03,black,.03,6);
  m.ellipsoid([0,1.54,.178],[.037,.025,.013],color('#552423'),6,3);
  band(-.026,1.541,.193,.052,.012,white);
  band(-.103,1.24,.235,.05,.062,k%2?ink:color('#ffda4b'));

  for(const s of [-1,1]){
    const arm=m.vertices.length;
    const shoulder:V3=[s*.205,1.354,0],elbow:V3=[s*.318,1.651,.109];
    const wrist:V3=[s*(scarf?.33:.216),1.963,.18];
    m.limb(shoulder,[s*.274,1.526,.067],.104,.093,shirt,7);
    m.limb([s*.261,1.5,.052],[s*.274,1.53,.065],.095,.094,ink,6);
    m.limb([s*.273,1.512,.063],elbow,.069,.063,skin,6);
    m.limb(elbow,wrist,.068,.044,skin,6);
    m.ellipsoid(wrist,[.069,.08,.063],skin,6,4);
    // Bandeiras de material por braço. Quem segura um cachecol move os dois juntos.
    const code=scarf?3:s===1?6:9;
    for(let i=arm+3;i<m.vertices.length;i+=6)m.vertices[i]+=code;
  }
  if(scarf){
    const cloth=m.vertices.length;
    band(-.39,1.915,.233,.78,.128,color(team));
    for(let i=0;i<6;i++)band(-.369+i*.135,1.915,.237,.048,.128,color(colors.trim));
    for(const s of [-1,1])band(s*.383-.021,1.835,.24,.042,.095,ink);
    for(let i=cloth+3;i<m.vertices.length;i+=6)m.vertices[i]+=3;
  }
  return m.floats();
}

const VERTEX=`
attribute vec3 aLocal,aPaint;
attribute vec4 aSeat;
uniform mat4 uCamera;
uniform float uTime,uReaction,uExposure;
varying vec3 vColor;
void main(){
  vec3 pos=aLocal;
  float seed=aSeat.w;
  float phase=uTime*(2.9+fract(seed*8.)*.72)+seed*37.;
  float beat=sin(phase*1.9+aSeat.x*.12);
  float jump=max(0.,beat)*(.045+.31*uReaction);
  vColor=aPaint;
  if(aPaint.r>2.){
    float arm=floor(aPaint.r/3.);
    vColor.r-=arm*3.;
    bool cloth=arm==1.;
    float side=arm==2.?1.:-1.;
    float offset=cloth?0.:side*(.27+fract(seed*7.)*1.7);
    float rise=smoothstep(-.36,.82,sin(phase*.63+offset)+uReaction*.95);
    float angle=(1.-rise)*(cloth?1.38:2.27)+.14*(1.+beat);
    if(!cloth){
      // Palmas alternadas com acenos e punhos erguidos.
      float clap=step(.57,fract(seed*31.))*smoothstep(-.64,.18,cos(phase*.47))*(1.-uReaction);
      angle=mix(angle,1.25,clap);
      float hand=smoothstep(1.62,1.96,pos.y);
      pos.x+=side*hand*mix(.112*sin(phase+offset),-.11+.086*beat,clap);
    }
    float c=cos(angle),s=sin(angle);
    pos.yz=mat2(c,s,-s,c)*(pos.yz-vec2(1.354,0.))+vec2(1.354,0.);
  }
  pos.x*=.91+.15*fract(seed*71.);
  pos.x+=max(0.,pos.y-.82)*sin(phase)*.069;
  pos.y=pos.y*(.92+.135*fract(seed*37.))+jump;
  vec2 inward=normalize(clamp(aSeat.xz,vec2(-48.,-29.),vec2(48.,29.))-aSeat.xz);
  float turn=(fract(seed*101.)-.5)*.52+sin(phase*.51)*.082;
  vec2 forward=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*inward;
  vec2 right=vec2(forward.y,-forward.x);
  vec3 world=aSeat.xyz+vec3(0.,pos.y,0.);
  // Mantém mãos e cachecóis atrás das faixas na mureta da primeira fila.
  vec2 offset=right*pos.x+forward*pos.z;
  world.xz+=offset-inward*max(0.,dot(offset,inward)-.54);
  gl_Position=uCamera*vec4(world,1.);
  vColor*=uExposure*(.83+.15*fract(seed*18.)+.08*pos.y);
}`;
const FRAGMENT=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;

type Model={buffer:WebGLBuffer;count:number};
export function createCrowd(gl:WebGLRenderingContext,link:(gl:WebGLRenderingContext,vs:string,fs:string)=>WebGLProgram){
  const program=link(gl,VERTEX,FRAGMENT);
  const instancing=gl.getExtension('ANGLE_instanced_arrays');
  const local=gl.getAttribLocation(program,'aLocal'),paint=gl.getAttribLocation(program,'aPaint');
  const seat=gl.getAttribLocation(program,'aSeat');
  const camera=gl.getUniformLocation(program,'uCamera'),time=gl.getUniformLocation(program,'uTime');
  const reaction=gl.getUniformLocation(program,'uReaction'),exposure=gl.getUniformLocation(program,'uExposure');
  const instances=gl.createBuffer();
  const models=new Map<number,Model>();
  let colors='';
  const clear=()=>{for(const model of models.values())gl.deleteBuffer(model.buffer);models.clear();};
  return {
    draw(group:CrowdSelection,view:Frustum,home:string,away:string,seconds:number,cheer:number,light:number){
      if(!group.counts.some(Boolean))return;
      if(colors!==home+away){clear();colors=home+away;}
      gl.useProgram(program);
      gl.uniformMatrix4fv(camera,false,view.matrix);
      gl.uniform1f(time,seconds);
      gl.uniform1f(exposure,light);
      gl.enableVertexAttribArray(local);gl.enableVertexAttribArray(paint);
      if(instancing&&instances){
        gl.enableVertexAttribArray(seat);
        instancing.vertexAttribDivisorANGLE(seat,1);
      }else gl.disableVertexAttribArray(seat);
      for(let k=0;k<16;k++){
        const n=group.counts[k];
        if(!n)continue;
        let model=models.get(k);
        if(!model){
          const buffer=gl.createBuffer();
          if(!buffer)throw new Error('Modelo de torcida indisponível');
          const data=supporterModel(k<8?home:away,k%8);
          gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
          model={buffer,count:data.length/6};
          models.set(k,model);
        }
        gl.uniform1f(reaction,Math.max(0,k<8?cheer:-cheer));
        gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);
        gl.vertexAttribPointer(local,3,gl.FLOAT,false,24,0);
        gl.vertexAttribPointer(paint,3,gl.FLOAT,false,24,12);
        const placements=group.groups[k];
        if(instancing&&instances){
          gl.bindBuffer(gl.ARRAY_BUFFER,instances);
          gl.bufferData(gl.ARRAY_BUFFER,placements.subarray(0,n*4),gl.STREAM_DRAW);
          gl.vertexAttribPointer(seat,4,gl.FLOAT,false,16,0);
          instancing.drawArraysInstancedANGLE(gl.TRIANGLES,0,model.count,n);
        }else for(let i=0;i<n*4;i+=4){
          gl.vertexAttrib4f(seat,placements[i],placements[i+1],placements[i+2],placements[i+3]);
          gl.drawArrays(gl.TRIANGLES,0,model.count);
        }
      }
      if(instancing&&instances)instancing.vertexAttribDivisorANGLE(seat,0);
      gl.disableVertexAttribArray(seat);
      gl.disableVertexAttribArray(local);gl.disableVertexAttribArray(paint);
    },
    dispose(){clear();gl.deleteBuffer(instances);gl.deleteProgram(program);},
  };
}

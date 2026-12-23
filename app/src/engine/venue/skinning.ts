import { athleteModel, type AthleteDraw } from './athlete';
import type { RGB } from './mesh';
import { bakePose, BONE_COUNT, STRIDE } from './rig';

const VERTEX=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aJointNormal;
uniform mat4 uCamera;
uniform mat4 uBones[${BONE_COUNT}];
uniform float uExposure;
uniform vec3 uSky;
varying vec3 vColor;
void main(){
  mat4 bone=uBones[int(aJointNormal.x)];
  gl_Position=uCamera*(bone*vec4(aPosition,1.));
  vec3 n=mat3(bone)*aJointNormal.yzw;
  float shade=length(n)>.0001?.86+.23*dot(normalize(n),vec3(-.52,.87,-.34)):1.;
  vColor=mix(aColor*shade*uExposure,uSky,smoothstep(170.,535.,gl_Position.w)*.73);
}`;
const FRAGMENT=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;

// Um cache por contexto. Limita a memória mesmo depois de várias trocas,
// mudanças de câmera e replays com jogadores que já saíram da partida.
export class ModelCache<T> {
  private models=new Map<string,T>();
  constructor(private create:(vertices:Float32Array)=>T,private release:(model:T)=>void){}
  get(actor:AthleteDraw){
    const existing=this.models.get(actor.key);
    if(existing!==undefined){
      this.models.delete(actor.key);
      this.models.set(actor.key,existing);
      return existing;
    }
    const model=this.create(athleteModel(actor.appearance));
    if(this.models.size>=96){
      const [key,oldest]=this.models.entries().next().value!;
      this.release(oldest);
      this.models.delete(key);
    }
    this.models.set(actor.key,model);
    return model;
  }
  dispose(){
    for(const model of this.models.values())this.release(model);
    this.models.clear();
  }
}

function cpuAthletes(){
  let data=new Float32Array(0);
  const cache=new ModelCache(data=>data,()=>{});
  return {
    bake(athletes:AthleteDraw[]){
      const models=athletes.map(actor=>cache.get(actor));
      const required=models.reduce((count,m)=>count+m.length/STRIDE*6,0);
      if(data.length<required)data=new Float32Array(Math.ceil(required*1.2));
      let offset=0;
      for(let i=0;i<athletes.length;i++)offset=bakePose(data,models[i],athletes[i].pose,offset);
      return data.subarray(0,offset);
    },
    dispose:()=>cache.dispose(),
  };
}

function gpuAthletes(gl:WebGLRenderingContext,program:WebGLProgram){
  const cache=new ModelCache(data=>{
    const buffer=gl.createBuffer();
    if(!buffer)throw new Error('Buffer de atleta indisponível');
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/STRIDE};
  },model=>gl.deleteBuffer(model.buffer));
  const camera=gl.getUniformLocation(program,'uCamera'),bones=gl.getUniformLocation(program,'uBones[0]');
  const sky=gl.getUniformLocation(program,'uSky'),exposure=gl.getUniformLocation(program,'uExposure');
  const position=gl.getAttribLocation(program,'aPosition'),color=gl.getAttribLocation(program,'aColor');
  const joint=gl.getAttribLocation(program,'aJointNormal');
  return {
    draw(athletes:AthleteDraw[],matrix:Float32Array,atmosphere:RGB,light:number){
      gl.useProgram(program);
      gl.uniformMatrix4fv(camera,false,matrix);
      gl.uniform3f(sky,...atmosphere);
      gl.uniform1f(exposure,light);
      gl.enableVertexAttribArray(position);
      gl.enableVertexAttribArray(color);
      gl.enableVertexAttribArray(joint);
      for(const actor of athletes){
        const {buffer,count}=cache.get(actor);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.vertexAttribPointer(position,3,gl.FLOAT,false,STRIDE*4,0);
        gl.vertexAttribPointer(color,3,gl.FLOAT,false,STRIDE*4,12);
        gl.vertexAttribPointer(joint,4,gl.FLOAT,false,STRIDE*4,24);
        gl.uniformMatrix4fv(bones,false,actor.pose);
        gl.drawArrays(gl.TRIANGLES,0,count);
      }
      gl.disableVertexAttribArray(joint);
      gl.disableVertexAttribArray(color);
      gl.disableVertexAttribArray(position);
    },
    dispose(){cache.dispose();gl.deleteProgram(program);},
  };
}

export function createAthletes(gl:WebGLRenderingContext,link:(gl:WebGLRenderingContext,vertex:string,fragment:string)=>WebGLProgram){
  try{
    return gpuAthletes(gl,link(gl,VERTEX,FRAGMENT));
  }catch(error){
    console.warn('Animação 3D por CPU',error);
    return cpuAthletes();
  }
}

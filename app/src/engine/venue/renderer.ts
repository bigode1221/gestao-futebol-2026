import { supporterAtlas } from './supporters';
import type { RGB } from './mesh';

const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aColor;
uniform mat4 uCamera;
varying vec3 vColor;
varying float vDepth;
varying vec3 vWorld;
uniform float uTime, uCheer;
void main() {
  vec3 pos=aPosition;
  vColor=aColor;
  if(aColor.r<0. && aColor.r>-5.){
    float seed=fract(-aColor.r);
    float visitor=step(3.,-aColor.r);
    float goal=max(0.,mix(uCheer,-uCheer,visitor));
    float t=uTime*(2.6+fract(seed*41.)*.6)+seed*18.;
    float beat=sin(uTime*6.8+seed*1.4+aPosition.x*.12);
    float activeFan=step(.73,fract(seed*17.));
    float pose=floor(1.+sin(t)*.92+activeFan*1.5);
    if(goal>.06)pose=3.+floor((beat+1.)*1.49);
    vec3 right=normalize(vec3(uCamera[0].x,0.,uCamera[2].x));
    float h=1.99+fract(seed*37.)*.31;
    pos+=right*((aColor.g-.5)*1.1+sin(t)*.07);
    pos.y+=(1.-aColor.b)*(h+.055*sin(t*2.))-.10+goal*(.28+.29*beat);
    vColor=vec3(-1.,(visitor*8.+floor(seed*8.)+aColor.g)/16.,(pose+aColor.b)/8.);
  }
  gl_Position=uCamera*vec4(pos,1.);
  vWorld=pos;
  vDepth = gl_Position.w;
}`;
const FRAGMENT = `
precision mediump float;
varying vec3 vColor;
varying float vDepth;
varying vec3 vWorld;
uniform sampler2D uFans;
uniform vec3 uSky;
uniform float uExposure;
uniform sampler2D uShadows;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
void main() {
  vec3 rgb=vColor;
  float night=1.0-smoothstep(.18,.56,uSky.r);
  if(vColor.r<0.){
    vec4 fan=texture2D(uFans,vColor.gb);
    if(fan.a<.32)discard;
    rgb=fan.rgb;
  }else if(vWorld.y<.19){
    vec2 q=vWorld.xz;
    if(abs(q.x)<52.6 && abs(q.y)<34.1){
      vec2 uv=q/vec2(53.,34.);
      float lighting=1.12-.16*dot(uv,uv)+night*.14;
      rgb*=lighting+.05*(hash(floor(q*3.))-.5);
    }else{
      float shadow=texture2D(uShadows,clamp((q+vec2(210.,230.))/512.,0.,1.)).a;
      rgb*=1.-.30*shadow;
      rgb*=1.-night*.37;
      if(night>.1 && abs(q.y-63.)<9.){
        vec2 lamp=vec2(mod(q.x+99.,16.)-8.,q.y-63.);
        rgb+=vec3(.41,.30,.14)*night*(1.-smoothstep(0.,8.,length(lamp)));
      }
    }
  }
  float fog = smoothstep(170.0, 535.0, vDepth) * 0.73;
  gl_FragColor = vec4(mix(rgb * uExposure, uSky, fog), 1.0);
}`;

// Projeta a geometria estática no chão uma vez, sem passe extra por frame.
function shadowMask(vertices:Float32Array){
  const mask=document.createElement('canvas');
  mask.width=mask.height=1024;
  const ctx=mask.getContext('2d')!;
  ctx.setTransform(2,0,0,2,420,460);
  ctx.beginPath();
  let pending=0;
  for(let i=0;i<vertices.length;i+=18){
    if(vertices[i+3]<0)continue;
    if(vertices[i+1]<.4&&vertices[i+7]<.4&&vertices[i+13]<.4)continue;
    if(Math.abs(vertices[i])>290||Math.abs(vertices[i+2])>270)continue;
    // Mesmo sentido evita vazios nas áreas sobrepostas de um lote.
    const ax=vertices[i]+vertices[i+1]*.58,az=vertices[i+2]+vertices[i+1]*.39;
    const bx=vertices[i+6]+vertices[i+7]*.58,bz=vertices[i+8]+vertices[i+7]*.39;
    const cx=vertices[i+12]+vertices[i+13]*.58,cz=vertices[i+14]+vertices[i+13]*.39;
    const flip=(bx-ax)*(cz-az)<(bz-az)*(cx-ax);
    ctx.moveTo(ax,az);
    if(flip){ctx.lineTo(cx,cz);ctx.lineTo(bx,bz);}
    else{ctx.lineTo(bx,bz);ctx.lineTo(cx,cz);}
    ctx.closePath();
    if(++pending===160){ctx.fill();ctx.beginPath();pending=0;}
  }
  ctx.fill();
  return mask;
}

function compile(gl:WebGLRenderingContext,kind:number,source:string){
  const shader=gl.createShader(kind);
  if(!shader) throw new Error('Shader indisponível');
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    const message=gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message||'Shader inválido');
  }
  return shader;
}

export function createVenueRenderer(canvas:HTMLCanvasElement) {
  const opts:WebGLContextAttributes={ alpha:false, antialias:true, depth:true, stencil:false, preserveDrawingBuffer:false, powerPreference:'low-power' };
  const gl=(canvas.getContext('webgl',opts)
    ?? canvas.getContext('webgl',{ alpha:false, antialias:false, depth:true, stencil:false, preserveDrawingBuffer:false })
    ?? canvas.getContext('experimental-webgl',opts)) as WebGLRenderingContext|null;
  if(!gl) throw new Error('WebGL indisponível');
  const vertex=compile(gl,gl.VERTEX_SHADER,VERTEX);
  const fragment=compile(gl,gl.FRAGMENT_SHADER,FRAGMENT);
  const program=gl.createProgram();
  if(!program)throw new Error('Programa 3D indisponível');
  gl.attachShader(program,vertex);gl.attachShader(program,fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);gl.deleteShader(fragment);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    throw new Error('Programa 3D inválido');
  }
  const world=gl.createBuffer(), actors=gl.createBuffer();
  if(!world||!actors){
    gl.deleteBuffer(world);gl.deleteBuffer(actors);gl.deleteProgram(program);
    throw new Error('Buffer 3D indisponível');
  }
  const position=gl.getAttribLocation(program,'aPosition'), tint=gl.getAttribLocation(program,'aColor');
  const camera=gl.getUniformLocation(program,'uCamera'),sky=gl.getUniformLocation(program,'uSky'),exposure=gl.getUniformLocation(program,'uExposure');
  const shadows=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,shadows);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,'uShadows'),0);
  const time=gl.getUniformLocation(program,'uTime'),cheer=gl.getUniformLocation(program,'uCheer');
  const fans=gl.createTexture();
  gl.uniform1i(gl.getUniformLocation(program,'uFans'),1);
  let colors='';
  gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(tint);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  let identity:Float32Array|null=null, dynamicCapacity=0;
  function drawBuffer(buffer:WebGLBuffer,count:number){
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    gl!.vertexAttribPointer(position,3,gl!.FLOAT,false,24,0);
    gl!.vertexAttribPointer(tint,3,gl!.FLOAT,false,24,12);
    gl!.drawArrays(gl!.TRIANGLES,0,count);
  }
  return {
    draw(matrix:Float32Array,geometry:Float32Array,dynamic:Float32Array|null,atmosphere:RGB,expose:number,seconds=0,reaction=0,home='#be2738',away='#2863ab'){
      if(colors!==home+away){
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,fans);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,supporterAtlas(home,away));
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
        colors=home+away;
      }
      gl.uniform1f(time,seconds);
      gl.uniform1f(cheer,reaction);
      if(identity!==geometry){
        gl.bindBuffer(gl.ARRAY_BUFFER,world);
        gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shadowMask(geometry));
        identity=geometry;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(...atmosphere,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(camera,false,matrix);
      gl.uniform3f(sky,...atmosphere);gl.uniform1f(exposure,expose);
      drawBuffer(world,geometry.length/6);
      if(dynamic?.length){
        gl.bindBuffer(gl.ARRAY_BUFFER,actors);
        if(dynamic.byteLength>dynamicCapacity){
          dynamicCapacity=Math.ceil(dynamic.byteLength*1.15);
          gl.bufferData(gl.ARRAY_BUFFER,dynamicCapacity,gl.DYNAMIC_DRAW);
        }
        gl.bufferSubData(gl.ARRAY_BUFFER,0,dynamic);
        drawBuffer(actors,dynamic.length/6);
      }
    },
    dispose(){
      try{
        gl.deleteTexture(fans);gl.deleteTexture(shadows);gl.deleteBuffer(world);gl.deleteBuffer(actors);gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }catch{ /* ignore */ }
    },
  };
}

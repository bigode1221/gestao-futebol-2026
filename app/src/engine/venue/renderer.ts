import {ambience,surfaceNoise} from './ambience'
import {campusSun,sunShader} from './sun';
import type { CampusLight } from '../fixtureTime';
import { lighting } from './shadows';
import { createCrowd, CrowdSelection, frontSeats } from './crowd';
import type { ActorFrame } from './actors';
import { createAthletes } from './skinning';
import { drawVisible, type Frustum, partitionWorld } from './visibility';
import { supporterAtlas } from './supporters';
import type { RGB } from './mesh';

const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aColor;
uniform mat4 uCamera;
varying vec3 vColor;
varying float vDepth;
#ifdef GL_FRAGMENT_PRECISION_HIGH
varying highp vec3 vWorld;
#else
varying mediump vec3 vWorld;
#endif
uniform float uTime, uCheer, uFanDepth;
void main() {
  vec3 pos=aPosition;
  vColor=aColor;
  if(aColor.r<0. && aColor.r!= -5.){
    bool front=aColor.r< -5.5;
    float seed=fract(-aColor.r);
    if(front&&(uCamera*vec4(pos,1.)).w+seed*.67<uFanDepth){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float visitor=step(front?8.:3.,-aColor.r);
    float goal=max(0.,mix(uCheer,-uCheer,visitor));
    float t=uTime*(2.6+fract(seed*41.)*.6)+seed*18.;
    float beat=sin(uTime*(6.25+fract(seed*59.))+seed*32.+aPosition.x*.12);
    float activeFan=step(.73,fract(seed*17.));
    float pose=floor(1.+sin(t)*.92+activeFan*1.5);
    if(activeFan>.5 && sin(t*.65+pos.x*.23)>.45)pose=4.+step(.0,beat);
    if(goal>.06)pose=2.+min(3.,floor((beat+1.)*1.98));
    vec3 right=normalize(vec3(uCamera[0].x,0.,uCamera[2].x));
    float h=2.12+fract(seed*37.)*.28;
    pos+=right*((aColor.g-.5)*(1.02+fract(seed*23.)*.15)+sin(t)*.09*(1.-aColor.b));
    pos.y+=(1.-aColor.b)*(h+.055*sin(t*2.))-.10+goal*(.28+.29*beat);
    vColor=vec3(-1.,(visitor*8.+floor(seed*8.)+aColor.g)/16.,(pose+aColor.b)/8.);
  }
  gl_Position=uCamera*vec4(pos,1.);
  vWorld=pos;
  vDepth = gl_Position.w;
}`;
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor;
varying float vDepth;
#ifdef GL_FRAGMENT_PRECISION_HIGH
varying highp vec3 vWorld;
#else
varying mediump vec3 vWorld;
#endif
uniform sampler2D uFans;
uniform vec3 uSky, uWater, uWear;
uniform float uExposure;
uniform sampler2D uShadows, uGrass;
uniform vec3 uShadowMap;
#ifdef DETAILED
uniform bool uMoving;
${sunShader}
#endif
void main() {
  // As sombras móveis usam UV local e opacidade no lugar da cor.
  if(vColor.b>2.5){
    gl_FragColor=vec4(vec3(vColor.rg,vColor.b-3.)*uExposure,1.);
    return;
  }
  if(vColor.g < 0.){
    vec2 uv=vec2(vColor.g+2.,vColor.b);
    float alpha=vColor.r*(1.-smoothstep(.04,1.,dot(uv,uv)));
    if(alpha<.008)discard;
    gl_FragColor=vec4(.018,.054,.072,alpha);
    return;
  }
  #ifdef DETAILED
  // A iluminação dos uniformes, da bola e da rede é própria de cada modelo.
  if(uMoving){
    gl_FragColor=vec4(vColor*uExposure,1.);
    return;
  }
  #endif
  vec3 rgb=vColor;
  float night=1.0-smoothstep(.18,.56,uSky.r);
  if(vColor.r<0.){
    vec4 fan=texture2D(uFans,vColor.gb);
    if(fan.a<.32)discard;
    rgb=fan.rgb;
    if(vColor.r> -2.) {
      float shade=.73+.18*fract(vColor.g*16.)+.10*sin(vWorld.x*.48+vWorld.z*.25);
      rgb*=shade*(1.-.14*night);
    }
  }else if(vWorld.y<.19){
    vec2 q=vWorld.xz;
    vec2 projected=q*uShadowMap.z+uShadowMap.xy;
    float shade=texture2D(uShadows,projected).a;
    vec2 edge=abs(projected-.5);
    shade*=1.-smoothstep(.47,.5,max(edge.x,edge.y));
    bool pitch=abs(q.x)<52.6 && abs(q.y)<34.1;
    bool apron=abs(vWorld.y-.008)<.001 && abs(q.x)<=57. && abs(q.y)<=37.5;
    if(pitch || apron){
      if(apron || abs(vWorld.y-.04)<.002){
        if(apron)rgb=mix(vec3(.205,.44,.218),vec3(.145,.36,.195),night);
        vec2 uv=q/vec2(52.5,34.);
        // Lâminas, tufos e variação de cor em escalas diferentes.
        float blade=texture2D(uGrass,q/6.).r-.5;
        float clump=texture2D(uGrass,vec2(q.y,-q.x)/23.).r-.5;
        float patch=texture2D(uGrass,q/93.).r-.5;
        float grain=blade*.65+clump*.36+patch*.23;
        float crossCut=smoothstep(.45,.55,abs(fract((q.y+34.)/13.6)*2.-1.)+.045*patch);
        vec2 goalArea=vec2((52.5-abs(q.x))*.23,q.y*.17);
        vec2 penalty=vec2((41.5-abs(q.x))*.74,q.y*.68);
        float wear=1.-smoothstep(.02,1.,dot(goalArea,goalArea)+patch*.77);
        wear+=.45*(1.-smoothstep(.0,1.,dot(penalty,penalty)+grain));
        rgb*=vec3(.95,1.,1.03)+grain*vec3(1.35,.88,.53)+.083*(crossCut-.5);
        rgb=mix(rgb,vec3(.54,.45,.24),wear*clamp(.37+grain*1.26,0.,.74));
        float dusk=smoothstep(.25,.55,uSky.r)*(1.-smoothstep(.60,.68,uSky.r));
        vec3 sun=mix(vec3(1.04,1.,.94),vec3(1.23,.99,.81),dusk);
        vec3 lights=vec3(1.12,1.04,1.01)*(1.22-.1*uv.y*uv.y);
        rgb*=mix(sun,lights,night)*(1.07-.113*dot(uv,uv));
        float water=q.y< -11.33?uWater.r:(q.y<11.33?uWater.g:uWater.b);
        if(water>.001){
          float damage=q.y< -11.33?uWear.r:(q.y<11.33?uWear.g:uWear.b);
          float pool=smoothstep(.97,1.21,water*.91+patch*.72+clump*.52+wear*.24);
          rgb*=mix(vec3(1.),vec3(.61,.76,.83),water);
          rgb=mix(rgb,vec3(.28,.215,.128),water*damage*clamp(.4+wear+grain,0.,1.));
          vec3 reflection=mix(vec3(.47,.62,.67),vec3(.51,.72,.82),night);
          #ifdef DETAILED
          reflection*=.93+.17*sin(q.x*1.8+q.y*5.+blade*3.)+night*.23*cos(q.x*.5);
          #endif
          rgb=mix(rgb,reflection,water*(.085+.52*pool));
        }
      }
    }else{
      rgb*=1.-night*.37;
      if(night>.1 && abs(q.y-63.)<9.){
        vec2 lamp=vec2(mod(q.x+99.,16.)-8.,q.y-63.);
        rgb+=vec3(.41,.30,.14)*night*(1.-smoothstep(0.,8.,length(lamp)));
      }
    }
    rgb*=1.-mix(.32,.14,night)*shade;
  }
  #ifdef DETAILED
  if(vColor.r>=0.){
    gl_FragColor=vec4(grade(rgb,vWorld,night),1.);
    return;
  }
  #endif
  float fog=smoothstep(170.0,535.0,vDepth)*.73;
  gl_FragColor = vec4(mix(rgb * uExposure, uSky,fog), 1.0);
}`;

// Projeta a geometria estática no chão uma vez, sem passe extra por frame.
function shadowMask(vertices:Float32Array,light:CampusLight,live:boolean){
  const {x,z}=lighting[light];
  const mask=document.createElement('canvas');
  mask.width=mask.height=1024;
  const ctx=mask.getContext('2d')!;
  // Na transmissão os mesmos texels cobrem 128 m, em vez de toda a cidade.
  const scale=live?8:2,ox=live?512:420,oz=live?512:460;
  ctx.setTransform(scale,0,0,scale,ox,oz);
  ctx.beginPath();
  let pending=0;
  for(let i=0;i<vertices.length;i+=18){
    if(vertices[i+3]<0)continue;
    if(vertices[i+1]<.4&&vertices[i+7]<.4&&vertices[i+13]<.4)continue;
    if(Math.abs(vertices[i])>(live?105:290)||Math.abs(vertices[i+2])>(live?105:270))continue;
    // Mesmo sentido evita vazios nas áreas sobrepostas de um lote.
    const ax=vertices[i]+vertices[i+1]*x,az=vertices[i+2]+vertices[i+1]*z;
    const bx=vertices[i+6]+vertices[i+7]*x,bz=vertices[i+8]+vertices[i+7]*z;
    const cx=vertices[i+12]+vertices[i+13]*x,cz=vertices[i+14]+vertices[i+13]*z;
    const flip=(bx-ax)*(cz-az)<(bz-az)*(cx-ax);
    ctx.moveTo(ax,az);
    if(flip){ctx.lineTo(cx,cz);ctx.lineTo(bx,bz);}
    else{ctx.lineTo(bx,bz);ctx.lineTo(cx,cz);}
    ctx.closePath();
    if(++pending===160){ctx.fill();ctx.beginPath();pending=0;}
  }
  ctx.fill();
  return {mask,scale,ox,oz};
}

// Textura repetível construída uma vez. Mipmaps evitam cintilação nas câmeras altas.
function grassTexture(gl:WebGLRenderingContext){
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  const data=new Uint8ClampedArray(512*512);
  let seed=73;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed>>>24;
  };
  // Variação local de tom e traços direcionais com continuidade nas bordas.
  for(let i=0;i<data.length;i++)data[i]=83+random()*.35;
  for(let i=0;i<76000;i++){
    const x=random()*2+(random()&1),y=random()*2+(random()&1);
    const tilt=(random()-128)/225,length=2+(random()&3),intensity=(random()-128)*.77;
    for(let k=0;k<length;k++){
      const at=((y+k)&511)*512+((x+Math.round(tilt*k))&511);
      data[at]+=intensity*(1-.5*k/length);
    }
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,512,512,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(data.buffer));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  return texture;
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

function link(gl:WebGLRenderingContext,vertexSource:string,fragmentSource:string){
  const program=gl.createProgram();
  if(!program)throw new Error('Programa 3D indisponível');
  try{
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]] as const){
      const shader=compile(gl,kind,source);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Programa 3D inválido');
    return program;
  }catch(error){
    gl.deleteProgram(program);
    throw error;
  }
}

export function createVenueRenderer(canvas:HTMLCanvasElement,ultra=false,detailedMatch=false) {
  const opts:WebGLContextAttributes={ alpha:false, antialias:true, depth:true, stencil:false, preserveDrawingBuffer:false, powerPreference:'low-power' };
  const gl=(canvas.getContext('webgl',opts)
    ?? canvas.getContext('webgl',{ alpha:false, antialias:false, depth:true, stencil:false, preserveDrawingBuffer:false })
    ?? canvas.getContext('experimental-webgl',opts)) as WebGLRenderingContext|null;
  if(!gl) throw new Error('WebGL indisponível');
  const campus=canvas.dataset.cameraFocus!==undefined;
  const detailed=campus||detailedMatch;
  const derivatives=detailed&&gl.getExtension('OES_standard_derivatives');
  const defines=(derivatives?'#extension GL_OES_standard_derivatives : enable\n#define NORMALS 1\n':'')
    +(detailed?'#define DETAILED 1\n':'')+(detailedMatch&&!ultra?'#define AUTO_LIVE 1\n':'');
  const program=link(gl,VERTEX,defines+FRAGMENT);
  const sun=detailed?campusSun(gl,program,link,ultra,detailedMatch):null;
  const occlusion=sun&&(campus||ultra)?ambience(gl,program,link):null;
  const noise=sun?surfaceNoise(gl,program):null;
  const viewPos=gl.getUniformLocation(program,'uEye');
  const screen=gl.getUniformLocation(program,'uScreen');
  const moving=gl.getUniformLocation(program,'uMoving');
  const maxDimension=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const driver=campus&&gl.getExtension('WEBGL_debug_renderer_info');
  const animatedCity=!!driver&&!/swiftshader|llvmpipe|software/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL));
  let players:ReturnType<typeof createAthletes>|undefined;
  let crowd:ReturnType<typeof createCrowd>|undefined,selection:CrowdSelection|undefined;
  const fanDepth=gl.getUniformLocation(program,'uFanDepth');
  let sectors:ReturnType<typeof partitionWorld>['sectors']=[];
  const world=gl.createBuffer(), actors=gl.createBuffer();
  if(!world||!actors){
    gl.deleteBuffer(world);gl.deleteBuffer(actors);gl.deleteProgram(program);
    throw new Error('Buffer 3D indisponível');
  }
  const position=gl.getAttribLocation(program,'aPosition'), tint=gl.getAttribLocation(program,'aColor');
  const camera=gl.getUniformLocation(program,'uCamera'),sky=gl.getUniformLocation(program,'uSky'),exposure=gl.getUniformLocation(program,'uExposure');
  const water=gl.getUniformLocation(program,'uWater'),wear=gl.getUniformLocation(program,'uWear');
  const shadowMap=gl.getUniformLocation(program,'uShadowMap');
  const shadows=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,shadows);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,'uShadows'),0);
  const time=gl.getUniformLocation(program,'uTime'),cheer=gl.getUniformLocation(program,'uCheer');
  const fans=gl.createTexture();
  const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  gl.uniform1i(gl.getUniformLocation(program,'uFans'),1);
  const grass=grassTexture(gl);
  gl.uniform1i(gl.getUniformLocation(program,'uGrass'),2);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  let colors='';
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  let identity:Float32Array|null=null, dynamicCapacity=0;
  function bind(buffer:WebGLBuffer){
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    gl!.vertexAttribPointer(position,3,gl!.FLOAT,false,24,0);
    gl!.vertexAttribPointer(tint,3,gl!.FLOAT,false,24,12);
  }
  function drawDynamic(data:Float32Array,opaqueCount=data.length/6){
    bind(actors!);
    if(data.byteLength>dynamicCapacity){
      dynamicCapacity=Math.ceil(data.byteLength*1.15);
      gl!.bufferData(gl!.ARRAY_BUFFER,dynamicCapacity,gl!.DYNAMIC_DRAW);
    }
    gl!.bufferSubData(gl!.ARRAY_BUFFER,0,data);
    gl!.drawArrays(gl!.TRIANGLES,0,opaqueCount);
    if(opaqueCount<data.length/6){
      // O contato e a projeção dos membros se sobrepõem no mesmo plano.
      gl!.depthMask(false);
      gl!.drawArrays(gl!.TRIANGLES,opaqueCount,data.length/6-opaqueCount);
      gl!.depthMask(true);
    }
  }
  return {
    maxDimension,animatedCity,
    draw(view:Frustum,geometry:Float32Array,frame:Float32Array|ActorFrame|null,atmosphere:RGB,expose:number,seconds=0,reaction=0,home='#be2738',away='#2863ab',height=390,light:CampusLight='day',eye:RGB=[0,0,0],ground?:import('../weather').Ground){
      const matrix=view.matrix;
      gl.useProgram(program);
      gl.enableVertexAttribArray(position);
      gl.enableVertexAttribArray(tint);
      if(colors!==home+away){
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,fans);
        const atlasSize=maxSize>=2048&&canvas.width>=1280?2048:1024;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,supporterAtlas(home,away,atlasSize));
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
        colors=home+away;
      }
      gl.uniform1f(time,seconds);
      gl.uniform1f(cheer,reaction);
      if(identity!==geometry){
        gl.bindBuffer(gl.ARRAY_BUFFER,world);
        const partition=partitionWorld(geometry);
        sectors=partition.sectors;
        gl.bufferData(gl.ARRAY_BUFFER,partition.data,gl.STATIC_DRAW);
        if(sun){
          bind(world);
          sun.bake(partition.data.length/6,light);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
        }else{
          const {mask,scale,ox,oz}=shadowMask(geometry,light,!!frame&&'athletes' in frame);
          gl.uniform3f(shadowMap,ox/mask.width,oz/mask.height,scale/mask.width);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
        }
        gl.generateMipmap(gl.TEXTURE_2D);
        const seats=frontSeats(geometry);
        selection=undefined;
        if(seats.length){
          try{
            crowd??=createCrowd(gl,link);
            selection=new CrowdSelection(seats);
          }catch(error){
            console.warn('Torcida em recortes animados',error);
          }
        }
        identity=geometry;
      }
      if(occlusion){
        bind(world)
        occlusion.draw(matrix,()=>drawVisible(sectors,view,(first,count)=>gl.drawArrays(gl.TRIANGLES,first,count)))
      }
      if(sun){
        gl.uniform3f(viewPos,...eye);
        if(!occlusion)gl.uniform2f(screen,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform1i(moving,0);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(...atmosphere,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(camera,false,matrix);
      gl.uniform3fv(water,ground?.water??[0,0,0]);
      gl.uniform3fv(wear,ground?.wear??[0,0,0]);
      gl.uniform3f(sky,...atmosphere);gl.uniform1f(exposure,expose);
      gl.uniform1f(fanDepth,selection?.select(view,height)??-10000);
      bind(world);
      drawVisible(sectors,view,(first,count)=>gl.drawArrays(gl.TRIANGLES,first,count));
      if(detailedMatch)gl.uniform1i(moving,1);
      const dynamic=frame instanceof Float32Array?frame:frame?.dynamic;
      if(dynamic?.length){
        gl.enable(gl.BLEND);
        drawDynamic(dynamic,frame&&'opaqueCount' in frame?frame.opaqueCount:undefined);
        gl.disable(gl.BLEND);
      }
      if(selection&&crowd){
        crowd.draw(selection,view,home,away,seconds,reaction,expose);
      }
      if(frame&&'athletes' in frame&&frame.athletes.length){
        players??=createAthletes(gl,link);
        if('draw' in players)players.draw(frame.athletes,matrix,atmosphere,expose);
        else {
          gl.useProgram(program);
          gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(tint);
          drawDynamic(players.bake(frame.athletes));
        }
      }
    },
    dispose(){
      try{
        occlusion?.dispose();gl.deleteTexture(noise);sun?.dispose();crowd?.dispose();players?.dispose();
        gl.deleteTexture(grass);gl.deleteTexture(fans);gl.deleteTexture(shadows);gl.deleteBuffer(world);gl.deleteBuffer(actors);gl.deleteProgram(program);
        // Em uma remontagem de efeitos o React pode reutilizar o mesmo canvas.
        if(!canvas.isConnected)gl.getExtension('WEBGL_lose_context')?.loseContext();
      }catch{ /* ignore */ }
    },
  };
}

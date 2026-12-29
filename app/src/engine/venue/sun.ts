import type {CampusLight} from '../fixtureTime'
import {lighting} from './shadows'

// Altura máxima da geometria na direção do sol. RG guarda frações de metro
// mesmo no WebGL 1 sem a extensão de textura de profundidade.
export function campusSun(gl:WebGLRenderingContext, program:WebGLProgram, link:(g:WebGLRenderingContext,v:string,f:string)=>WebGLProgram,ultra:boolean,live=false){
  const size=Math.min(ultra?3584:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  const pass=link(gl,`
    attribute vec3 aPosition;
    uniform vec2 uSlope;
    varying highp float h;
    void main(){
      h=(aPosition.y+4.)/128.;
      vec2 uv=(aPosition.xz+uSlope*aPosition.y-vec2(40.,-10.))/354.;
      gl_Position=vec4(uv*2.,1.-2.*h,1.);
    }`,`
    precision highp float;
    varying highp float h;
    void main(){
      float hi=floor(h*255.);
      gl_FragColor=vec4(hi/255.,h*255.-hi,0.,1.);
    }`)
  const loc=gl.getAttribLocation(pass,'aPosition')
  const map=gl.createTexture(), fbo=gl.createFramebuffer(), depth=gl.createRenderbuffer()
  gl.activeTexture(gl.TEXTURE3)
  gl.bindTexture(gl.TEXTURE_2D,map)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.activeTexture(gl.TEXTURE0)
  if(!ready){
    gl.deleteRenderbuffer(depth);gl.deleteFramebuffer(fbo);gl.deleteTexture(map);gl.deleteProgram(pass)
    throw new Error('Memória insuficiente para as sombras do complexo')
  }
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program,'uSun'),3)
  gl.uniform1f(gl.getUniformLocation(program,'uPixel'),1/size)
  return {
    bake(n:number,light:CampusLight){
      const {x,z}=!live&&light==="day"?{x:.91,z:-.26}:lighting[light]
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
      gl.viewport(0,0,size,size)
      gl.clearColor(0,0,0,1)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.useProgram(pass)
      gl.uniform2f(gl.getUniformLocation(pass,'uSlope'),x,z)
      gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,0)
      gl.enableVertexAttribArray(loc)
      gl.drawArrays(gl.TRIANGLES,0,n)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.useProgram(program)
      gl.uniform2f(gl.getUniformLocation(program,'uSlope'),x,z)
    },
    dispose(){gl.deleteRenderbuffer(depth);gl.deleteFramebuffer(fbo);gl.deleteTexture(map);gl.deleteProgram(pass)}
  }
}
export const sunShader=`
uniform sampler2D uSun,uDepth,uNoise;
uniform float uPixel;
uniform vec2 uSlope,uScreen;
uniform vec3 uEye;

float sunlight(vec3 p){
  vec2 uv=(p.xz+uSlope*p.y-vec2(40.,-10.))/354.+.5;
  vec2 t=uv/uPixel-.5;
  vec2 f=fract(t);
  vec2 q=(floor(t)+.5)*uPixel;
  vec2 r=vec2(128.,128./255.);
  vec4 h=vec4(dot(texture2D(uSun,q).rg,r),dot(texture2D(uSun,q+vec2(uPixel,0.)).rg,r),
    dot(texture2D(uSun,q+vec2(0.,uPixel)).rg,r),dot(texture2D(uSun,q+uPixel).rg,r));
  vec4 s=smoothstep(vec4(.095),vec4(.38),h-(4.+p.y));
  vec2 edge=abs(uv-.5);
  return 1.-mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y)*(1.-smoothstep(.45,.5,max(edge.x,edge.y)));
}
float sampleDepth(vec2 uv){
  return dot(texture2D(uDepth,uv).rg,vec2(510.,2.));
}
float pairAO(vec2 center,vec2 dir,float scale){
  vec2 delta=sampleDepth(center)-vec2(sampleDepth(center+dir),sampleDepth(center-dir));
  vec2 slope=delta*inversesqrt(vec2(scale*scale)+delta*delta);
  vec2 falloff=1.-smoothstep(vec2(3.*scale+.26),vec2(14.*scale+1.),abs(delta));
  return clamp(dot(slope,falloff)-.095,0.,1.25);
}
float cavities(){
  vec2 size=ceil(uScreen*.6);
  vec2 center=(floor(gl_FragCoord.xy/uScreen*size)+.5)/size;
  vec2 px=vec2(1.)/uScreen;
  float radius=clamp(uScreen.y*.49/vDepth,4.,24.);
  float s=radius*vDepth/uScreen.y;
  vec2 d=px*radius;
  float ao=pairAO(center,vec2(d.x,0.),s)+pairAO(center,vec2(0.,d.y),s);
  ao+=pairAO(center,d*.38,s*.54)+pairAO(center,d*vec2(-.38,.38),s*.54);
  ao+=pairAO(center,d*vec2(.91,1.56),s*1.8)+pairAO(center,d*vec2(-1.56,.91),s*1.8);
  return max(.50,1.-ao*.124);
}

vec3 skyColor(vec3 ray,float dusk,float night){
  float y=clamp(ray.y*2.1+.055,.0,1.);
  float t=sqrt(y);
  vec3 day=mix(vec3(1.,.903,.742),vec3(.25,.60,.91),t);
  vec3 eve=mix(vec3(1.,.57,.32),vec3(.127,.202,.414),t);
  vec3 sky=mix(day,eve,dusk);
  vec2 uv=ray.xz/(.25+max(.01,ray.y));
  uv.y*=.56;
  vec4 n=texture2D(uNoise,uv*.24);
  vec4 f=texture2D(uNoise,uv*.56+.3);
  float vapour=dot(n,vec4(.39,.25,.078,.018))+dot(f,vec4(.188,.059,.017,0.));
  float veil=smoothstep(.43,.67,vapour);
  vec3 cloud=mix(vec3(1.,.98,.91),mix(vec3(1.,.72,.52),vec3(.48,.39,.515),t),dusk);
  sky=mix(sky,cloud,veil*.74);
  float light=pow(max(0.,dot(ray,normalize(vec3(-.55,.14,-1.)))),9.);
  sky+=vec3(.32,.18,.07)*light*dusk;
  return mix(sky,mix(vec3(.17,.24,.38),vec3(.015,.036,.095),t),night);
}
vec3 grade(vec3 base,vec3 p,float night){
  float dusk=smoothstep(.35,.55,uSky.r)*(1.-smoothstep(.61,.68,uSky.r));
  vec3 V=normalize(uEye-p);
  vec3 N=vec3(0.,1.,0.);
  #ifdef NORMALS
  vec3 norm=cross(dFdx(p),dFdy(p));
  N=norm*inversesqrt(max(1e-20,dot(norm,norm)));
  #endif
  if(base.g>1.32)return skyColor(-V,dusk,night);
  if(base.b>1.1)return base.b>1.8?vec3(.58,1.,.95):vec3(.025,.87,.79);
  if(base.r>1.1)return vec3(1.,.934,.766);
  vec3 L=normalize(vec3(-uSlope.x,1.,-uSlope.y));
  float diff=max(0.,dot(N,L));
  float up=max(0.,N.y);
  float view=max(0.,dot(V,N));
  float sun=sunlight(p);
  #ifdef AUTO_LIVE
  // A sombra do estádio já foi calculada na carga. Evita repetir a geometria
  // inteira no passe de profundidade a cada deslocamento da câmera.
  float ao=1.;
  #else
  float ao=cavities();
  #endif
  vec2 uv=p.xz+p.y*vec2(.73,.82);
  vec4 pat=texture2D(uNoise,uv*.055)-.5;
  float tex=dot(pat,vec4(.22,.26,.18,.33));
  bool pitch=p.y<.10 && ((abs(p.x)<57. && abs(p.z)<37.6)||
                (p.x>76. && p.x<166. && p.z< -58. && p.z> -104.));
  bool lawn=p.y<.15 && base.g>base.r+.055 && base.g>base.b*1.20;
  bool tree=p.y>.25 && (base.g>base.r*1.06 && base.g>base.b*1.23 || (base.r>.4 && base.b>base.g*1.25 && base.r>base.g*1.24));
  bool metal=base.r>.63 && abs(base.r-base.g)<.12 && base.b>.6;
  bool glass=base.b>base.r+.085 && base.b>base.g+.026 && base.b>.31 && up<.65;
  float polish=metal?.22:glass?.57:.058;
  float rough=glass?84.:metal?30.:12.;
  vec3 albedo=base;
  if(pitch&&lawn){
    float blade=texture2D(uGrass,p.xz/4.5).r-.5;
    vec4 turf=texture2D(uNoise,p.xz*.032)-.5;
    float grain=dot(turf,vec4(.092,.07,.09,.105))+.38*blade;
    bool mainPitch=abs(p.x)<57.;
    float cut=mainPitch?step(0.,sin((p.x+52.5)*.359039)):step(0.,sin((p.z+102.)*.8767));
    float across=mainPitch?cos(p.z*.465):cos(p.x*.58);
    float value=clamp((base.g-.49)*.6+.22*cut+.09*across+.2+grain,.0,1.);
    albedo=mix(vec3(.097,.359,.196),vec3(.424,.722,.31),value);
    albedo*=1.+grain*.51+tex*.09;
    if(mainPitch&&(abs(p.x)>52.55||abs(p.z)>34.08))albedo*=.77;
    polish=.025;
  }else if(tree){
    vec4 n=texture2D(uNoise,uv*.205)-.5;
    albedo*=vec3(.85,.945,.85)*(1.09+dot(n,vec4(.25,.42,.69,.84))+.18*tex);
    albedo+=max(0.,n.z+n.w-.36)*vec3(.24,.29,.09);
    polish=.06;
  }else if(lawn){
    albedo*=vec3(.73,.86,.79)*(1.+tex*.52);
  }else if(p.y<.13){
    vec2 t=abs(fract(p.xz/1.62)-.5);
    float paving=smoothstep(.454,.50,max(t.x,t.y));
    albedo*=1.+.17*tex-.11*paving*step(.56,base.r);
  }else{
    albedo*=1.+.11*tex;
    if(glass){
      vec3 R=reflect(-V,N);
      float skyline=smoothstep(-.16,.34,R.y+.16*pat.x);
      vec3 refl=mix(vec3(.12,.24,.29),skyColor(R,dusk,night),skyline);
      albedo=mix(albedo,refl,.49);
    }
    if(base.r>base.g*2.2 && base.r>.47){
      albedo*=vec3(.88,.68,.64);
      polish=.115;
    }
  }
  float incidence=diff*sun;
  vec3 direct=mix(vec3(.56,.50,.396),vec3(.77,.423,.245),dusk);
  vec3 fill=vec3(.643,.685,.744)*(.875+.125*up);
  vec3 light=(fill+direct*incidence)*ao;
  float field=1.-smoothstep(0.,7.,max(abs(p.x)-52.5,abs(p.z)-34.));
  light=mix(light,mix(vec3(.43,.55,.69),vec3(1.,1.06,1.18),max(field,.26))*(.74+.26*sun)*ao,night);
  if(p.x>75. && p.x<166. && p.z< -59. && p.z> -104. && p.y>.15)light+=vec3(.24,.19,.12)*(1.-night);
  if(pitch)light=mix(light,vec3(1.,1.07,1.14),.32*dusk);
  float fresnel=pow(1.-min(view,1.),4.);
  float spec=pow(max(0.,dot(N,normalize(V+L))),rough)*sun;
  if(p.x>76.&&p.x<116.&&p.z> -54.52&&p.z< -54.1&&p.y>.33&&p.y<8.32)light+=vec3(.19,.135,.085);
  vec3 rgb=albedo*light+polish*(spec*vec3(1.,.927,.815)+fresnel*.375*vec3(.84,.94,1.));
  // A luz interna atravessa a parede envidraçada do centro de treino.
  if(p.x>=77. && p.x<108. && p.z> -54. && p.z< -46.9 && p.y>.3 && p.y<8.2){
    vec2 hit=p.xy+V.xy*((-54.-p.z)/min(-.01,V.z));
    float band=texture2D(uNoise,hit*vec2(.014,.065)).g;
    rgb+=albedo*vec3(.43,.295,.158);
    rgb=mix(rgb,vec3(.48,.67,.8),(.028+.127*band)*smoothstep(.05,.79,-V.z));
  }
  rgb=vec3(1.)-max(vec3(.0),1.-rgb);
  rgb=max(vec3(.0),(rgb-.325)*1.105+.325);
  float radius=length((gl_FragCoord.xy/uScreen-.5)*vec2(.9,1.));
  rgb*=1.-.14*smoothstep(.26,.69,radius);
  float haze=smoothstep(117.,455.,vDepth)*.535;
  return mix(rgb,mix(vec3(.835,.90,.928),uSky,night),haze);
}
`

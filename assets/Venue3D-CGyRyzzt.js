var De=Object.defineProperty;var Se=(e,a,o)=>a in e?De(e,a,{enumerable:!0,configurable:!0,writable:!0,value:o}):e[a]=o;var ue=(e,a,o)=>Se(e,typeof a!="symbol"?a+"":a,o);import{bW as ye,bX as pe,bY as Ce,bZ as Ae,b_ as Le,b$ as O,c0 as xe,c1 as ge,c2 as Be,c3 as de,c4 as ke,c5 as Ne,c6 as Ie,r as z,c7 as ze,c8 as Me,c9 as Ge,j as H,ca as Xe,cb as Oe,cc as We,cd as qe,ce as Ve,cf as je,cg as He,ch as Ye,ci as Re,cj as $e,ck as Je,cl as Ze}from"./index-DFrodO_y.js";class Qe{constructor(a){ue(this,"planes",new Float32Array(24));this.matrix=a;const o=a;for(let s=0;s<6;s++){const t=s>>1,n=s%2?-1:1;for(let c=0;c<4;c++)this.planes[4*s+c]=o[4*c+3]+n*o[4*c+t]}}intersects(a,o,s,t,n,c){const r=this.planes;for(let h=0;h<24;h+=4){const f=r[h],d=r[h+1],u=r[h+2];if(f*a+d*o+u*s+r[h+3]+Math.abs(f)*t+Math.abs(d)*n+Math.abs(u)*c<0)return!1}return!0}}function Ke(e){const a=new Map;for(let n=0;n<e.length;n+=18){const c=(e[n]+e[n+6]+e[n+12])/3,r=(e[n+2]+e[n+8]+e[n+14])/3,f=Math.max(Math.abs(e[n]-c),Math.abs(e[n+2]-r),Math.abs(e[n+6]-c),Math.abs(e[n+8]-r),Math.abs(e[n+12]-c),Math.abs(e[n+14]-r))>18?1/0:Math.floor(r/24)*1024+Math.floor(c/24);let d=a.get(f);d||a.set(f,d=[]),d.push(n)}const o=new Float32Array(e.length);let s=0;const t=[];for(const n of[...a.keys()].sort((c,r)=>c-r)){const c=s/6;let r=1/0,h=1/0,f=1/0,d=-1/0,u=-1/0,m=-1/0;for(const p of a.get(n))for(let i=p;i<p+18;i+=6){const l=e[i],v=e[i+1],y=e[i+2],E=e[i+3],R=E<0&&E!==-5,M=R?.93:0;r=Math.min(r,l-M),d=Math.max(d,l+M),f=Math.min(f,y-M),m=Math.max(m,y+M),h=Math.min(h,v-(R?.11:0)),u=Math.max(u,v+(R?3:E>2?.5:0));for(let x=0;x<6;x++)o[s++]=e[i+x]}t.push({first:c,count:s/6-c,x:(r+d)/2,y:(h+u)/2,z:(f+m)/2,rx:(d-r)/2,ry:(u-h)/2,rz:(m-f)/2})}return{data:o,sectors:t}}function Te(e,a,o){let s=0,t=0;for(const n of e)a.intersects(n.x,n.y,n.z,n.rx,n.ry,n.rz)?(t||(s=n.first),t+=n.count):t&&(o(s,t),t=0);t&&o(s,t)}const re=e=>e-Math.floor(e),be=Array.from({length:5400},(e,a)=>({x:re(73.526381*a)*126-63,z:re(69.152483*a)*101-48,phase:re(31.842261*a),rate:.42+.19*re(37.46323*a)}));function et(e,a,o,s,t,n,c){const{ground:r,time:h,people:f,ball:d}=t;if(!r||!r.rain&&!r.water.some(i=>i>.08))return;const u=n==="light"?.34:n==="4k"?1:.67,m=i=>pe(a,i,o,s);if(e.save(),r.rain){const i=Math.round(be.length*u*[0,.26,.62,1][r.rain]),l=r.wind*.014;e.fillStyle="rgba(42,67,89,"+.036*r.rain+")",e.fillRect(0,0,o,s),e.lineWidth=Math.max(.62,s/860),e.strokeStyle=c?"#e8f8ff":"#d2edff";for(let v=0;v<2;v++){e.globalAlpha=(c?.39:.29)*(v?1:.65),e.beginPath();for(let y=v;y<i;y+=2){const E=be[y],R=26*re(E.phase-h*E.rate),M=E.z-R*l,x=m([E.x,R,M]);if(!x||x.depth<3||x.x<0||x.x>o||x.y<0||x.y>s+30)continue;const T=(v?.56:.34)*(.52+r.rain*.18),U=m([E.x,R+T,M-T*l]);U&&(e.moveTo(x.x,x.y),e.lineTo(U.x,U.y))}e.stroke()}e.globalAlpha=.36,e.beginPath();for(let v=0;v<i*.08;v++){const y=be[v];if(Math.abs(y.z)>33||Math.abs(y.x)>52||r.water[ye(y.z+34)]<.42)continue;const E=m([y.x,.055,y.z]);if(!E)continue;const R=.24*s*re(y.phase+h*1.9)/Math.max(1,E.depth);e.moveTo(E.x+R,E.y),e.ellipse(E.x,E.y,R,R*.3,0,0,Math.PI*2)}e.stroke()}e.fillStyle="#d9f5ff";const p=(i,l,v,y)=>{const E=r.water[ye(l+34)];if(E<.08)return;const R=Math.ceil(17*u*v*E);for(let M=0;M<R;M++){const x=be[M],T=x.x*1.31,U=re(h*3.2+x.phase+y),C=(.18+.45*U)*v,L=m([i+C*Math.cos(T),.06+1.65*v*U*(1-U),l+C*Math.sin(T)]);if(!L)continue;const F=Math.max(1,.065*s/L.depth);e.globalAlpha=(1-U)*.84,e.fillRect(L.x,L.y,F,F)}};d[1]<.37&&t.moving&&p(d[0],d[2],.76,.4);for(const i of f){const l=i.action&&["slide","save","smother"].includes(i.action.kind);(l||i.speed>2.5&&Math.abs(Math.sin(i.step))>.62)&&p(i.x,i.z,l?1.35:.45,i.step*.06)}e.restore()}function tt(e,a,o){const s=Ce*e/(2*a*Math.tan(o*Math.PI/360));return{physical:s,radius:Math.max(1,s)}}function ot(e,a,o,s,t,n,c){const r=pe(a,o,s,t);if(!r||r.depth<.8)return;const{x:h,y:f,depth:d}=r,{radius:u}=tt(t,d,n);e.save();const m=Math.max(0,Math.min(1,(o[1]-.7)/1.8));if(m&&c){const i=pe(a,c,s,t);if(i){const l=i.x-h,v=i.y-f,y=Math.hypot(l,v);if(y>u){const E=Math.min(1,u*6/y),R=h+E*l,M=f+E*v,x=e.createLinearGradient(h,f,R,M);x.addColorStop(0,"#fffce3"),x.addColorStop(1,"#fffce300"),e.globalAlpha=.48*m,e.lineWidth=u*1.18,e.strokeStyle=x,e.beginPath(),e.moveTo(h,f),e.lineTo(R,M),e.stroke()}}}e.globalAlpha=Math.min(1,Math.max(0,(5.4-u)/2.25)),e.translate(h,f),e.beginPath(),e.arc(0,0,u,0,Math.PI*2),e.clip(),e.lineWidth=Math.min(.85,u*.32),e.strokeStyle="#102220",e.stroke();const p=e.createRadialGradient(-.3*u,-.4*u,.08*u,0,0,u);p.addColorStop(0,"#ffffff"),p.addColorStop(.63,"#fffef0"),p.addColorStop(1,"#bdc9ca"),e.fillStyle=p,e.fill(),e.rotate((o[0]+.52*o[2])*2.5),e.fillStyle="#253445",e.beginPath();for(let i=0;i<5;i++)e.lineTo((.28+.35*Math.cos(i*1.257))*u,.35*Math.sin(i*1.257)*u);e.fill(),e.restore()}function at(e,a,o){const s=o(e,`
    attribute vec3 aPosition;
    uniform mat4 camera;
    varying highp float d;
    void main(){
      gl_Position=camera*vec4(aPosition,1.);
      d=gl_Position.w;
    }`,`
    precision highp float;
    varying highp float d;
    void main(){
      float h=d*.5;
      gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.);
    }`),t=e.getAttribLocation(s,"aPosition"),n=e.getUniformLocation(s,"camera"),c=e.createTexture(),r=e.createFramebuffer(),h=e.createRenderbuffer();let f=0,d=0;const u=e.getUniformLocation(a,"uScreen");return e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uDepth"),4),{draw(m,p){const i=e.drawingBufferWidth,l=e.drawingBufferHeight;if(e.bindFramebuffer(e.FRAMEBUFFER,r),f!==Math.ceil(i*.6)||d!==Math.ceil(l*.6)){f=Math.ceil(i*.6),d=Math.ceil(l*.6),e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,c),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,f,d,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const v of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,v,e.NEAREST);for(const v of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,v,e.CLAMP_TO_EDGE);if(e.bindRenderbuffer(e.RENDERBUFFER,h),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,f,d),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,h),e.activeTexture(e.TEXTURE0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw e.bindFramebuffer(e.FRAMEBUFFER,null),new Error("Memória insuficiente para a iluminação do complexo")}e.viewport(0,0,f,d),e.clearColor(1,1,1,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(s),e.uniformMatrix4fv(n,!1,m),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(t),p(),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(a),e.uniform2f(u,i,l)},dispose(){e.deleteTexture(c),e.deleteProgram(s),e.deleteFramebuffer(r),e.deleteRenderbuffer(h)}}}function rt(e,a){const o=new Uint8Array(1048576),s=e.createTexture();let t=43081;const n=()=>((t=Math.imul(t,1664525)+1013904223|0)>>>0)/4294967296;for(let c=0;c<4;c++){const r=[8,32,128,512][c],h=Float32Array.from({length:r*r},n),f=d=>d*d*(3-2*d);for(let d=0;d<512;d++){const u=d/512*r,m=Math.floor(u),p=(m+1)%r,i=f(u-m);for(let l=0;l<512;l++){const v=l/512*r,y=Math.floor(v),E=(y+1)%r,R=f(v-y),M=h[m*r+y]*(1-R)+h[m*r+E]*R,x=h[p*r+y]*(1-R)+h[p*r+E]*R;o[(d*512+l)*4+c]=255*(M+(x-M)*i)}}}return e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,s),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,512,512,0,e.RGBA,e.UNSIGNED_BYTE,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D),e.uniform1i(e.getUniformLocation(a,"uNoise"),5),e.activeTexture(e.TEXTURE0),s}function nt(e,a,o,s,t=!1){const n=Math.min(s?3584:2048,e.getParameter(e.MAX_TEXTURE_SIZE),e.getParameter(e.MAX_RENDERBUFFER_SIZE)),c=o(e,`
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
    }`),r=e.getAttribLocation(c,"aPosition"),h=e.createTexture(),f=e.createFramebuffer(),d=e.createRenderbuffer();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,h),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,n,n,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const m of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,m,e.NEAREST);for(const m of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,m,e.CLAMP_TO_EDGE);e.bindRenderbuffer(e.RENDERBUFFER,d),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,n,n),e.bindFramebuffer(e.FRAMEBUFFER,f),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,h,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,d);const u=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),!u)throw e.deleteRenderbuffer(d),e.deleteFramebuffer(f),e.deleteTexture(h),e.deleteProgram(c),new Error("Memória insuficiente para as sombras do complexo");return e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uSun"),3),e.uniform1f(e.getUniformLocation(a,"uPixel"),1/n),{bake(m,p){const{x:i,z:l}=!t&&p==="day"?{x:.91,z:-.26}:Ae[p];e.bindFramebuffer(e.FRAMEBUFFER,f),e.viewport(0,0,n,n),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(c),e.uniform2f(e.getUniformLocation(c,"uSlope"),i,l),e.vertexAttribPointer(r,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(r),e.drawArrays(e.TRIANGLES,0,m),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(a),e.uniform2f(e.getUniformLocation(a,"uSlope"),i,l)},dispose(){e.deleteRenderbuffer(d),e.deleteFramebuffer(f),e.deleteTexture(h),e.deleteProgram(c)}}}const it=`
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
`;function st(e){const a=[];for(let o=0;o<e.length;o+=18){const s=-e[o+3];if(s<6||e[o+16]!==1)continue;const t=s-Math.floor(s);a.push({x:e[o],y:e[o+1],z:e[o+2],seed:t,variant:(s>=8?8:0)+Math.floor(t*8)})}return a}const Ee=72;class ct{constructor(a){ue(this,"visible",[]);ue(this,"counts",new Uint16Array(16));ue(this,"groups",Array.from({length:16},()=>new Float32Array(Ee*4)));this.seats=a}select(a,o){const s=a.matrix,t=o*.5*Math.hypot(s[1],s[5],s[9]);let n=Math.min(38,1.8*t/30);this.visible.length=0,this.counts.fill(0);for(const c of this.seats){const{x:r,y:h,z:f}=c,d=s[3]*r+s[7]*h+s[11]*f+s[15]+c.seed*.67;d>=n||!a.intersects(r,h+1.34,f,.93,1.5,.93)||this.visible.push({seat:c,depth:d})}this.visible.length>Ee&&(this.visible.sort((c,r)=>c.depth-r.depth),n=this.visible[Ee].depth-.001);for(const{seat:c,depth:r}of this.visible){if(r>=n)continue;const{x:h,y:f,z:d,seed:u,variant:m}=c,p=this.groups[m],i=4*this.counts[m]++;p[i]=h,p[i+1]=f,p[i+2]=d,p[i+3]=u}return n}}function ft(e,a){const o=new xe,s=Le(e,a),t=O(s.shirt),n=O(s.ink),c=O(s.skin),r=O(a%2?"#303c56":"#1f283c"),h=O("#fff5e5"),f=O("#191720"),d=a%3===0,u=a===0||a===4||a===6,m=(i,l,v,y,E,R)=>{o.quad([i,l,v],[i+y,l,v],[i+y,l+E,v],[i,l+E,v],R,!0)};for(const i of[-1,1]){const l=[i*.125,.086,i*.038];o.limb([i*.111,.478,0],l,.119,.088,r,6),o.ellipsoid([l[0],.071,l[2]+.05],[.102,.076,.134],a%3?h:f,6,3)}o.ellipsoid([0,.475,0],[.241,.126,.149],r,8,4);const p=(i,l)=>[(l?.222:.264)*Math.cos(i),l?.908:.491,(l?.125:.16)*Math.sin(i)];for(let i=0;i<12;i++){const l=i*Math.PI/6,v=(i+1)*Math.PI/6;o.quad(p(l,!1),p(v,!1),p(v,!0),p(l,!0),t,!0)}if(m(-.211,.509,.155,.422,.026,n),a%3===0&&m(-.043,.528,.163,.086,.328,n),a%3===1&&m(-.216,.682,.148,.432,.067,n),m(-.139,.756,.154,.052,.057,a%2?n:O("#ffda4b")),a===2||a===5)for(const i of[-1,1]){m(i*.126-.033,.563,.167,.066,.316,n);for(let l=0;l<4;l++)m(i*.126-.033,.585+l*.066,.171,.066,.023,O(e))}ge(o,{skin:s.skin,hair:s.hair,seed:a+14,hairStyle:[0,1,2,0,3,1,0,3][a],hasBeard:a===3||a===5||a===7},(i,l,v)=>[i,1.18+l,.02+v],.696,a%2?.82:.46,0),d&&(o.ellipsoid([0,1.39,0],[.278,.149,.239],t,10,5),o.beam([-.182,1.335,.231],[.206,1.335,.231],.046,n,.046,6));for(const i of[-1,1]){const l=o.vertices.length,v=[i*(u?.322:.375),1.713,.134];o.ellipsoid([i*.23,.829,0],[.092,.098,.088],t,6,3),o.limb([i*.233,.826,0],[i*.346,1.054,.061],.094,.085,t,6),o.beam([i*.329,1.021,.059],[i*.352,1.067,.066],.089,n,.087,6),o.limb([i*.346,1.051,.063],[i*.399,1.356,.122],.071,.062,c,6),o.limb([i*.399,1.342,.122],v,.062,.054,c,6),o.ellipsoid(v,[.071,.085,.071],c,6,4);const y=u?3:i===1?6:9;for(let E=l+3;E<o.vertices.length;E+=6)o.vertices[E]+=y}if(u){const i=o.vertices.length;m(-.39,1.657,.193,.78,.135,O(e));for(let l=0;l<6;l++)m(-.369+l*.135,1.657,.198,.048,.135,O(s.trim));for(const l of[-1,1])m(l*.383-.021,1.58,.194,.042,.091,n);for(let l=i+3;l<o.vertices.length;l+=6)o.vertices[l]+=3}return o.floats()}const ut=`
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
    float angle=(1.-rise)*(cloth?1.57:2.42)+.062*(1.+beat);
    if(!cloth){
      // Palmas alternadas com acenos e punhos erguidos.
      float clap=step(.57,fract(seed*31.))*smoothstep(-.64,.18,cos(phase*.47))*(1.-uReaction);
      angle=mix(angle,1.53,clap);
      float hand=smoothstep(1.34,1.71,pos.y);
      pos.x+=side*hand*mix(.112*sin(phase+offset),-.255+.067*beat,clap);
    }
    float c=cos(angle),s=sin(angle);
    pos.yz=mat2(c,s,-s,c)*(pos.yz-vec2(.83,0.))+vec2(.83,0.);
  }
  pos.x*=.92+.10*fract(seed*71.);
  pos.x+=max(0.,pos.y-.59)*sin(phase)*.069;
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
}`,lt=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;function dt(e,a){const o=a(e,ut,lt),s=e.getExtension("ANGLE_instanced_arrays"),t=e.getAttribLocation(o,"aLocal"),n=e.getAttribLocation(o,"aPaint"),c=e.getAttribLocation(o,"aSeat"),r=e.getUniformLocation(o,"uCamera"),h=e.getUniformLocation(o,"uTime"),f=e.getUniformLocation(o,"uReaction"),d=e.getUniformLocation(o,"uExposure"),u=e.createBuffer(),m=new Map;let p="";const i=()=>{for(const l of m.values())e.deleteBuffer(l.buffer);m.clear()};return{draw(l,v,y,E,R,M,x){if(l.counts.some(Boolean)){p!==y+E&&(i(),p=y+E),e.useProgram(o),e.uniformMatrix4fv(r,!1,v.matrix),e.uniform1f(h,R),e.uniform1f(d,x),e.enableVertexAttribArray(t),e.enableVertexAttribArray(n),s&&u?(e.enableVertexAttribArray(c),s.vertexAttribDivisorANGLE(c,1)):e.disableVertexAttribArray(c);for(let T=0;T<16;T++){const U=l.counts[T];if(!U)continue;let C=m.get(T);if(!C){const F=e.createBuffer();if(!F)throw new Error("Modelo de torcida indisponível");const k=ft(T<8?y:E,T%8);e.bindBuffer(e.ARRAY_BUFFER,F),e.bufferData(e.ARRAY_BUFFER,k,e.STATIC_DRAW),C={buffer:F,count:k.length/6},m.set(T,C)}e.uniform1f(f,Math.max(0,T<8?M:-M)),e.bindBuffer(e.ARRAY_BUFFER,C.buffer),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.vertexAttribPointer(n,3,e.FLOAT,!1,24,12);const L=l.groups[T];if(s&&u)e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferData(e.ARRAY_BUFFER,L.subarray(0,U*4),e.STREAM_DRAW),e.vertexAttribPointer(c,4,e.FLOAT,!1,16,0),s.drawArraysInstancedANGLE(e.TRIANGLES,0,C.count,U);else for(let F=0;F<U*4;F+=4)e.vertexAttrib4f(c,L[F],L[F+1],L[F+2],L[F+3]),e.drawArrays(e.TRIANGLES,0,C.count)}s&&u&&s.vertexAttribDivisorANGLE(c,0),e.disableVertexAttribArray(c),e.disableVertexAttribArray(t),e.disableVertexAttribArray(n)}},dispose(){i(),e.deleteBuffer(u),e.deleteProgram(o)}}}const mt=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aJointNormal;
uniform mat4 uCamera;
uniform mat4 uBones[${Be}];
uniform float uExposure;
uniform vec3 uSky;
varying vec3 vColor;
void main(){
  mat4 bone=uBones[int(aJointNormal.x)];
  gl_Position=uCamera*(bone*vec4(aPosition,1.));
  vec3 n=mat3(bone)*aJointNormal.yzw;
  float shade=length(n)>.0001?.86+.23*dot(normalize(n),vec3(-.52,.87,-.34)):1.;
  vColor=mix(aColor*shade*uExposure,uSky,smoothstep(170.,535.,gl_Position.w)*.73);
}`,ht=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;class _e{constructor(a,o){ue(this,"models",new Map);this.create=a,this.release=o}get(a){const o=this.models.get(a.key);if(o!==void 0)return this.models.delete(a.key),this.models.set(a.key,o),o;const s=this.create(Ne(a.appearance));if(this.models.size>=96){const[t,n]=this.models.entries().next().value;this.release(n),this.models.delete(t)}return this.models.set(a.key,s),s}dispose(){for(const a of this.models.values())this.release(a);this.models.clear()}}function vt(){let e=new Float32Array(0);const a=new _e(o=>o,()=>{});return{bake(o){const s=o.map(c=>a.get(c)),t=s.reduce((c,r)=>c+r.length/de*6,0);e.length<t&&(e=new Float32Array(Math.ceil(t*1.2)));let n=0;for(let c=0;c<o.length;c++)n=ke(e,s[c],o[c].pose,n);return e.subarray(0,n)},dispose:()=>a.dispose()}}function bt(e,a){const o=new _e(d=>{const u=e.createBuffer();if(!u)throw new Error("Buffer de atleta indisponível");return e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferData(e.ARRAY_BUFFER,d,e.STATIC_DRAW),{buffer:u,count:d.length/de}},d=>e.deleteBuffer(d.buffer)),s=e.getUniformLocation(a,"uCamera"),t=e.getUniformLocation(a,"uBones[0]"),n=e.getUniformLocation(a,"uSky"),c=e.getUniformLocation(a,"uExposure"),r=e.getAttribLocation(a,"aPosition"),h=e.getAttribLocation(a,"aColor"),f=e.getAttribLocation(a,"aJointNormal");return{draw(d,u,m,p){e.useProgram(a),e.uniformMatrix4fv(s,!1,u),e.uniform3f(n,...m),e.uniform1f(c,p),e.enableVertexAttribArray(r),e.enableVertexAttribArray(h),e.enableVertexAttribArray(f);for(const i of d){const{buffer:l,count:v}=o.get(i);e.bindBuffer(e.ARRAY_BUFFER,l),e.vertexAttribPointer(r,3,e.FLOAT,!1,de*4,0),e.vertexAttribPointer(h,3,e.FLOAT,!1,de*4,12),e.vertexAttribPointer(f,4,e.FLOAT,!1,de*4,24),e.uniformMatrix4fv(t,!1,i.pose),e.drawArrays(e.TRIANGLES,0,v)}e.disableVertexAttribArray(f),e.disableVertexAttribArray(h),e.disableVertexAttribArray(r)},dispose(){o.dispose(),e.deleteProgram(a)}}}function pt(e,a){try{return bt(e,a(e,mt,ht))}catch(o){return console.warn("Animação 3D por CPU",o),vt()}}const Et=`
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
}`,xt=`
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
${it}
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
}`;function yt(e,a,o){const{x:s,z:t}=Ae[a],n=document.createElement("canvas");n.width=n.height=1024;const c=n.getContext("2d"),r=o?8:2,h=o?512:420,f=o?512:460;c.setTransform(r,0,0,r,h,f),c.beginPath();let d=0;for(let u=0;u<e.length;u+=18){if(e[u+3]<0||e[u+1]<.4&&e[u+7]<.4&&e[u+13]<.4||Math.abs(e[u])>(o?105:290)||Math.abs(e[u+2])>(o?105:270))continue;const m=e[u]+e[u+1]*s,p=e[u+2]+e[u+1]*t,i=e[u+6]+e[u+7]*s,l=e[u+8]+e[u+7]*t,v=e[u+12]+e[u+13]*s,y=e[u+14]+e[u+13]*t,E=(i-m)*(y-p)<(l-p)*(v-m);c.moveTo(m,p),E?(c.lineTo(v,y),c.lineTo(i,l)):(c.lineTo(i,l),c.lineTo(v,y)),c.closePath(),++d===160&&(c.fill(),c.beginPath(),d=0)}return c.fill(),{mask:n,scale:r,ox:h,oz:f}}function Rt(e){const a=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,a);const o=new Uint8ClampedArray(512*512);let s=73;const t=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s>>>24);for(let n=0;n<o.length;n++)o[n]=83+t()*.35;for(let n=0;n<76e3;n++){const c=t()*2+(t()&1),r=t()*2+(t()&1),h=(t()-128)/225,f=2+(t()&3),d=(t()-128)*.77;for(let u=0;u<f;u++){const m=(r+u&511)*512+(c+Math.round(h*u)&511);o[m]+=d*(1-.5*u/f)}}return e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,512,512,0,e.LUMINANCE,e.UNSIGNED_BYTE,new Uint8Array(o.buffer)),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),a}function Tt(e,a,o){const s=e.createShader(a);if(!s)throw new Error("Shader indisponível");if(e.shaderSource(s,o),e.compileShader(s),!e.getShaderParameter(s,e.COMPILE_STATUS)){const t=e.getShaderInfoLog(s);throw e.deleteShader(s),new Error(t||"Shader inválido")}return s}function le(e,a,o){const s=e.createProgram();if(!s)throw new Error("Programa 3D indisponível");try{for(const[t,n]of[[e.VERTEX_SHADER,a],[e.FRAGMENT_SHADER,o]]){const c=Tt(e,t,n);e.attachShader(s,c),e.deleteShader(c)}if(e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(s)||"Programa 3D inválido");return s}catch(t){throw e.deleteProgram(s),t}}function At(e,a=!1,o=!1){const s={alpha:!1,antialias:!0,depth:!0,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"},t=e.getContext("webgl",s)??e.getContext("webgl",{alpha:!1,antialias:!1,depth:!0,stencil:!1,preserveDrawingBuffer:!1})??e.getContext("experimental-webgl",s);if(!t)throw new Error("WebGL indisponível");const n=e.dataset.cameraFocus!==void 0,c=n||o,h=(c&&t.getExtension("OES_standard_derivatives")?`#extension GL_OES_standard_derivatives : enable
#define NORMALS 1
`:"")+(c?`#define DETAILED 1
`:"")+(o&&!a?`#define AUTO_LIVE 1
`:""),f=le(t,Et,h+xt),d=c?nt(t,f,le,a,o):null,u=d&&(n||a)?at(t,f,le):null,m=d?rt(t,f):null,p=t.getUniformLocation(f,"uEye"),i=t.getUniformLocation(f,"uScreen"),l=t.getUniformLocation(f,"uMoving"),v=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE)),y=n&&t.getExtension("WEBGL_debug_renderer_info"),E=!!y&&!/swiftshader|llvmpipe|software/i.test(t.getParameter(y.UNMASKED_RENDERER_WEBGL));let R,M,x;const T=t.getUniformLocation(f,"uFanDepth");let U=[];const C=t.createBuffer(),L=t.createBuffer();if(!C||!L)throw t.deleteBuffer(C),t.deleteBuffer(L),t.deleteProgram(f),new Error("Buffer 3D indisponível");const F=t.getAttribLocation(f,"aPosition"),k=t.getAttribLocation(f,"aColor"),D=t.getUniformLocation(f,"uCamera"),A=t.getUniformLocation(f,"uSky"),w=t.getUniformLocation(f,"uExposure"),_=t.getUniformLocation(f,"uWater"),N=t.getUniformLocation(f,"uWear"),I=t.getUniformLocation(f,"uShadowMap"),Y=t.createTexture();t.bindTexture(t.TEXTURE_2D,Y),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.useProgram(f),t.uniform1i(t.getUniformLocation(f,"uShadows"),0);const $=t.getUniformLocation(f,"uTime"),te=t.getUniformLocation(f,"uCheer"),K=t.createTexture(),ne=t.getParameter(t.MAX_TEXTURE_SIZE);t.uniform1i(t.getUniformLocation(f,"uFans"),1);const P=Rt(t);t.uniform1i(t.getUniformLocation(f,"uGrass"),2),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let J="";t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL);let oe=null,ae=0;function S(b){t.bindBuffer(t.ARRAY_BUFFER,b),t.vertexAttribPointer(F,3,t.FLOAT,!1,24,0),t.vertexAttribPointer(k,3,t.FLOAT,!1,24,12)}function W(b,B=b.length/6){S(L),b.byteLength>ae&&(ae=Math.ceil(b.byteLength*1.15),t.bufferData(t.ARRAY_BUFFER,ae,t.DYNAMIC_DRAW)),t.bufferSubData(t.ARRAY_BUFFER,0,b),t.drawArrays(t.TRIANGLES,0,B),B<b.length/6&&(t.depthMask(!1),t.drawArrays(t.TRIANGLES,B,b.length/6-B),t.depthMask(!0))}return{maxDimension:v,animatedCity:E,draw(b,B,g,G,q,X=0,me=0,ie="#be2738",se="#2863ab",V=390,j="day",he=[0,0,0],Z){const ee=b.matrix;if(t.useProgram(f),t.enableVertexAttribArray(F),t.enableVertexAttribArray(k),J!==ie+se){t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,K);const Q=ne>=2048&&e.width>=1280?2048:1024;t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Ie(ie,se,Q)),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.activeTexture(t.TEXTURE0),J=ie+se}if(t.uniform1f($,X),t.uniform1f(te,me),oe!==B){t.bindBuffer(t.ARRAY_BUFFER,C);const Q=Ke(B);if(U=Q.sectors,t.bufferData(t.ARRAY_BUFFER,Q.data,t.STATIC_DRAW),d)S(C),d.bake(Q.data.length/6,j),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4));else{const{mask:fe,scale:we,ox:Pe,oz:Ue}=yt(B,j,!!g&&"athletes"in g);t.uniform3f(I,Pe/fe.width,Ue/fe.height,we/fe.width),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,fe)}t.generateMipmap(t.TEXTURE_2D);const ce=st(B);if(x=void 0,ce.length)try{M??(M=dt(t,le)),x=new ct(ce)}catch(fe){console.warn("Torcida em recortes animados",fe)}oe=B}u&&(S(C),u.draw(ee,()=>Te(U,b,(Q,ce)=>t.drawArrays(t.TRIANGLES,Q,ce)))),d&&(t.uniform3f(p,...he),u||t.uniform2f(i,t.drawingBufferWidth,t.drawingBufferHeight),t.uniform1i(l,0)),t.viewport(0,0,e.width,e.height),t.clearColor(...G,1),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.uniformMatrix4fv(D,!1,ee),t.uniform3fv(_,(Z==null?void 0:Z.water)??[0,0,0]),t.uniform3fv(N,(Z==null?void 0:Z.wear)??[0,0,0]),t.uniform3f(A,...G),t.uniform1f(w,q),t.uniform1f(T,(x==null?void 0:x.select(b,V))??-1e4),S(C),Te(U,b,(Q,ce)=>t.drawArrays(t.TRIANGLES,Q,ce)),o&&t.uniform1i(l,1);const ve=g instanceof Float32Array?g:g==null?void 0:g.dynamic;ve!=null&&ve.length&&(t.enable(t.BLEND),W(ve,g&&"opaqueCount"in g?g.opaqueCount:void 0),t.disable(t.BLEND)),x&&M&&M.draw(x,b,ie,se,X,me,q),g&&"athletes"in g&&g.athletes.length&&(R??(R=pt(t,le)),"draw"in R?R.draw(g.athletes,ee,G,q):(t.useProgram(f),t.enableVertexAttribArray(F),t.enableVertexAttribArray(k),W(R.bake(g.athletes))))},dispose(){var b;try{u==null||u.dispose(),t.deleteTexture(m),d==null||d.dispose(),M==null||M.dispose(),R==null||R.dispose(),t.deleteTexture(P),t.deleteTexture(K),t.deleteTexture(Y),t.deleteBuffer(C),t.deleteBuffer(L),t.deleteProgram(f),e.isConnected||(b=t.getExtension("WEBGL_lose_context"))==null||b.loseContext()}catch{}}}}const Mt={day:"#b3cbc7",dusk:"#978d95",night:"#1c3041"};function Pt({quality:e,onChange:a}){return H.jsxs("select",{className:"venue3d-camera","aria-label":"Qualidade do estádio 3D",title:"Qualidade do estádio 3D",value:e,onChange:o=>a(o.target.value),children:[H.jsx("option",{value:"auto",children:"Auto HD"}),H.jsx("option",{value:"4k",children:"4K"}),H.jsx("option",{value:"light",children:"Leve"})]})}function _t(e,a,o,s,t){const n=Math.max(e,a),c=Math.min(e,a),r=o?Math.min(3840/n,2160/c):Math.min(Math.max(1,t),1920/n,1080/c);return Math.min(r,s/n)}function Fe(e){const a=z.useRef(null),o=z.useRef(null),s=z.useRef([]),t=z.useRef(e);return t.current=e,z.useEffect(()=>{const n=a.current,c=o.current;if(!n||!c)return;const r=c.getContext("2d");if(!r){t.current.onUnavailable();return}let h;try{h=At(n,e.ultra,!!e.quality&&e.quality!=="light")}catch(D){console.error(D),t.current.onUnavailable();return}let f=0,d=!0,u=!1,m=-100,p=1,i=1,l=1,v,y=-1,E;const R=window.matchMedia("(prefers-reduced-motion: reduce)");let M=0,x=0,T=1,U=0;const C=()=>{const D=n.getBoundingClientRect();i=Math.max(1,D.width),l=Math.max(1,D.height);const A=window.devicePixelRatio||1;p=_t(i,l,!!e.ultra,h.maxDimension,e.quality==="light"?1:e.clock?Math.min(A,1.6):A);const w=Math.max(1,Math.round(i*p)),_=Math.max(1,Math.round(l*p)),N=Math.max(1,Math.round(w*T)),I=Math.max(1,Math.round(_*T));n.width===N&&n.height===I&&c.width===w&&c.height===_||(n.width!==N&&(n.width=N),n.height!==I&&(n.height=I),c.width!==w&&(c.width=w),c.height!==_&&(c.height=_),d=!0)},L=D=>{D.preventDefault(),u=!0,t.current.onUnavailable()};n.addEventListener("webglcontextlost",L);const F=typeof ResizeObserver<"u"?new ResizeObserver(C):null;F==null||F.observe(n),window.addEventListener("resize",C),C();const k=D=>{var I,Y,$,te,K,ne;if(u)return;f=requestAnimationFrame(k);const A=t.current,w=((Y=(I=A.clock)==null?void 0:I.current)==null?void 0:Y.cursor)??0,_=(te=($=A.clock)==null?void 0:$.current)==null?void 0:te.frames;!A.clock&&D-m>260&&m>0&&D-m<3e3&&x++;const N=!!A.ambient&&!R.matches&&(!!A.clock||h.animatedCity&&x<3);if(!(document.hidden||D-m<(A.clock?30:120)||!N&&!d&&v===A.revision&&y===w&&E===_)){if(A.quality==="auto"&&m>0&&!d&&N){const P=D-m;x=P>53?x+1:0,U=P<38?U+1:0,(x>=8&&T>.65||U>=100&&T<1)&&(T=x>=8?Math.max(.65,T-.18):Math.min(1,T+.09),x=U=0,C())}N&&(M+=Math.min(90,Math.max(0,D-m))/1e3),m=D,d=!1,v=A.revision,y=w,E=_;try{const P=A.frame({width:i,height:l,ambientTime:M,time:D/1e3}),J=Ye(P.eye,P.target,i/l,P.fov),oe=new Qe(J);h.draw(oe,A.world,((K=P.actors)==null?void 0:K.call(P,oe))??P.dynamic??null,O(Mt[A.light]),A.light==="night"?.91:A.light==="dusk"?.98:1.05,M,P.cheer,P.home,P.away,l,A.light,P.eye,(ne=P.shower)==null?void 0:ne.ground),r.setTransform(p,0,0,p,0,0),r.clearRect(0,0,i,l),P.shower&&et(r,J,i,l,P.shower,A.quality??"auto",A.light==="night"),P.ball&&ot(r,J,P.ball,i,l,P.fov,R.matches?void 0:P.trail);const ae=P.labels.flatMap(b=>{const B=pe(J,b.at,i,l);return B?[{...B,...b}]:[]}).sort((b,B)=>B.depth-b.depth),S=[],W=[];r.textAlign="center",r.textBaseline="middle";for(const b of ae){if(b.x<5||b.x>i-5||b.y<11||b.y>l-7)continue;if(!b.text){b.select&&S.push({key:b.key,x:b.x,y:b.y});continue}if(b.shirt){const j=b.y-11;j>8&&(r.font="900 11px system-ui",r.lineWidth=2.8,r.lineJoin="round",r.strokeStyle="#07121c",r.strokeText(b.text,b.x,j),r.fillStyle=b.tone??"#fff",r.fillText(b.text,b.x,j)),b.select&&S.push({key:b.key,x:b.x,y:b.y});continue}const B=A.cameraFocus!==void 0&&l<350,g=B?void 0:b.detail;r.font=B?"750 10px system-ui":"750 12px system-ui";const G=Math.max(r.measureText(b.text).width,g?48:0)+(B?12:18),q=g?33:B?18:16,X=Math.min(i-G/2-1,Math.max(G/2+1,b.x)),me=B?[0,-22,22,-44,44,-66,66]:g?[0,-30,30,-51,51]:[0,-17,17,-34],ie=B?6:g?32:0,se=b.detail?39:0,V=me.map(j=>b.y+j).find(j=>{const he=j-q/2,Z=j+q/2;return he>=ie&&Z<=l-se&&!W.some(ee=>ee.left<X+G/2+3&&ee.right>X-G/2-3&&ee.top<Z+3&&ee.bottom>he-3)});if(V===void 0){b.select&&S.push({key:b.key,x:b.x,y:b.y});continue}W.push({left:X-G/2,top:V-q/2,right:X+G/2,bottom:V+q/2}),b.select&&S.push({key:b.key,x:X,y:V}),Math.abs(V-b.y)>8&&b.detail&&(r.strokeStyle="#a4c9c1",r.lineWidth=.75,r.beginPath(),r.moveTo(b.x,b.y),r.lineTo(X,V),r.stroke()),r.fillStyle="#0a1922ed",r.beginPath(),typeof r.roundRect=="function"?r.roundRect(X-G/2,V-q/2,G,q,5):r.rect(X-G/2,V-q/2,G,q),r.fill(),r.strokeStyle=b.tone??"#6d9899",r.lineWidth=.8,r.stroke(),r.fillStyle="#fff",r.fillText(b.text,X,V-(g?6:0)),g&&(r.font="600 10px system-ui",r.fillStyle=b.tone??"#c8e4e2",r.fillText(g,X,V+7))}s.current=S}catch(P){console.error(P),u=!0,cancelAnimationFrame(f),t.current.onUnavailable()}}};return f=requestAnimationFrame(k),()=>{cancelAnimationFrame(f),F==null||F.disconnect(),window.removeEventListener("resize",C),n.removeEventListener("webglcontextlost",L),h.dispose()}},[e.ultra,e.quality]),H.jsxs(H.Fragment,{children:[H.jsx("canvas",{ref:a,className:"venue3d-world","aria-label":e.label,"data-camera-focus":e.cameraFocus,onClick:e.onSelect?n=>{var u;const c=n.currentTarget.getBoundingClientRect(),r=n.clientX-c.left,h=n.clientY-c.top;let f="",d=26;for(const m of s.current){const p=Math.hypot(m.x-r,m.y-h);p<d&&(d=p,f=m.key)}f&&((u=e.onSelect)==null||u.call(e,f))}:void 0}),H.jsx("canvas",{ref:o,className:"venue3d-labels","aria-hidden":"true"})]})}function Ut({ultra:e=!1,photo:a=!1,project:o,preview:s,plan:t,light:n,matchday:c,angle:r,zoom:h,selected:f,onSelect:d,onUnavailable:u}){const m=Re.indexOf(o),p=s&&m>=0?Re[m]:void 0,i=z.useMemo(()=>{try{return Me(t,n,c?72:0,!1,{ghost:p})}catch(v){return console.error(v),null}},[t,n,c,p]),l=z.useMemo(()=>$e(t),[t]);return z.useEffect(()=>{i||u()},[i,u]),i?H.jsx(Fe,{label:"Complexo esportivo em 3D",cameraFocus:f??"overview",light:n,world:i,ultra:e,ambient:!e&&!a&&!f,revision:`${t.id}/${i.length}/${n}/${c}/${r}/${h}/${f}/${o}/${s}/${a}/${JSON.stringify(t)}`,frame:({width:v,height:y,ambientTime:E})=>{const R=new xe;Je(R,E,n);const M=f||a?[]:l.map(A=>({key:A.key,at:A.at,text:{training:"CT",youthAcademy:"Base",hospital:"Médico",scoutingLab:"Olheiros"}[A.key]??A.name,detail:A.progress.remaining?"Em obra":`Nível ${A.progress.level}`,tone:A.progress.remaining?"#ffd58a":void 0,select:!0})),x=v/y,T=Ze(f),U=[-.25,.24,.69][r]??0,C=f==="stadium"?121:f?49:172,L=f?1.36:1.89,F=C*[1.19,1,.81][h]*Math.min(2.3,Math.max(1,L/x));if(!f&&(T[0]=42,T[1]=2,T[2]=-5.5,x<.9)){const A=182*[1.1,1,.86][h]*Math.max(1,.65/x),w=[1.48,1.73,2.02][r];return{eye:[42+Math.sin(w)*A,1.25*A,-5.5+Math.cos(w)*A],target:T,fov:Math.max(49,Math.min(75,32/x)),dynamic:R.floats(),home:t.primary,labels:M}}let k=[T[0]+Math.sin(U)*F,T[1]+F*(f&&f!=="stadium"?.7:.94),T[2]+Math.cos(U)*F],D=f?46:40;if(f==="training"){const A=[.26,-.14,-.34][r],w=[52,42,28][h]*Math.max(1,1.34/x);T[0]=97.3,T[1]=3.35,T[2]=-60,k=[97.3+A*w,3.35+w*.28,-60-w],D=40}if(m>=0){const A=[0,1,0,-1][m],w=[-1,0,1,0][m],_=[-.215,.03,.31][r],N=(m%2?58:74)*[1.13,1,.8][h],I=m%2?60:42;T[0]=A*I,T[1]=10.6,T[2]=w*I,k=[A*(I-N)-w*N*_,9.4+r*1.3,w*(I-N)+A*N*_],D=Math.min(80,Math.max(39,70/x))}return{eye:k,target:T,fov:D,dynamic:R.floats(),home:t.primary,labels:M}},onSelect:v=>d(v),onUnavailable:u},e?"4k":"auto"):null}function Dt({clean:e,celebration:a,match:o,plan:s,light:t,playback:n,view:c,selectedId:r,onSelect:h,onUnavailable:f,quality:d="auto",playing:u=!0}){var L;const m=z.useMemo(()=>new ze,[]),p=z.useRef({at:0,level:0}),i=z.useRef(null),l=z.useRef({home:o.homeGoals,away:o.awayGoals,start:-10,side:0}),v=((L=o.matchConditions)==null?void 0:L.occupancy)??Math.round((o.attendance??0)/Math.max(1,s.capacity)*100),y=d!=="light",E=z.useMemo(()=>{try{return Me(s,t,v,!0,y?{}:void 0)}catch{return null}},[s,t,v,y]);z.useEffect(()=>{E||f()},[E,f]);const{homePlayers:R,awayPlayers:M}=o,x=z.useMemo(()=>Ge({homePlayers:R,awayPlayers:M}),[R,M]),T=O(o.homeColor),U=O(o.awayColor),C=z.useMemo(()=>({match:o,view:c,selectedId:r,world:E}),[o,c,r,E]);return E?H.jsx(Fe,{label:"Campo do jogo em 3D",world:E,light:t,ambient:u,clock:n,revision:C,quality:d,ultra:d==="4k",frame:({width:F,height:k,ambientTime:D,time:A})=>{const w=l.current;(o.homeGoals!==w.home||o.awayGoals!==w.away)&&(w.side=o.homeGoals>w.home?1:o.awayGoals>w.away?-1:0,w.start=D,w.home=o.homeGoals,w.away=o.awayGoals);const _=Xe(o,n.current,x),N=Oe(p.current.level,_.danger,D-p.current.at);p.current={at:D,level:N};const I=D>0?w.side*Math.max(0,Math.min(1,(w.start+6-D)/2))||N:0,Y=a==null?void 0:a.current,$=Y&&We(_,Y,F/k);($||c!=="tv")&&(i.current=null);const te=S=>{const W=new xe;return je(W,D,I,s.primary,o.awayColor,v,S),$||He(W,_.ball,_.time,T,U,S,t),m.prepare(_,T,U,x,W,t,S,k)},K={ground:_.ground,time:D,people:_.people,ball:_.ball,moving:_.moving};if($)return{...$,labels:[],actors:te,shower:K,cheer:Y.goal.teamSide==="home"?1:-1,home:s.primary,away:o.awayColor};const ne=_.carrier||r,P=c==="tv"?qe(_.ball,F/k,A,i.current,_.danger,_.command?{cue:_.command,official:_.people.find(S=>S.id==="referee")}:void 0):null;i.current=(P==null?void 0:P.state)??null;const{eye:J,target:oe,fov:ae}=P??Ve(c,F/k,n.current,_.ball);return{target:oe,eye:J,ball:_.ball,trail:_.trail,fov:ae,actors:te,shower:K,cheer:I,home:s.primary,away:o.awayColor,labels:e?[]:[..._.people.map(S=>{var W;return{key:S.id,at:[S.x,(((W=x.get(S.id))==null?void 0:W.stature)??1.8)+.18+(S.jump??0),S.z],shirt:!0,text:S.id===ne&&S.number?String(S.number):"",tone:S.team==="official"?"#edef77":S.id===_.carrier?"#f9ce6a":"#a4dade",select:S.team!=="official"}}),{key:"var",at:[0,3.9,36.4],text:_.reviewing?"VAR · revisão":"VAR",tone:_.reviewing?"#ffcd67":"#8ba7af"}]}},onSelect:h,onUnavailable:f},d):null}export{Ut as C,Dt as M,Pt as a};

var Me=Object.defineProperty;var _e=(e,o,a)=>o in e?Me(e,o,{enumerable:!0,configurable:!0,writable:!0,value:a}):e[o]=a;var ce=(e,o,a)=>_e(e,typeof o!="symbol"?o+"":o,a);import{by as me,bz as Fe,bA as pe,bB as we,bC as W,bD as he,bE as De,bF as ue,bG as Ue,bH as Pe,bI as Se,r as z,bJ as Ce,bK as Ee,bL as Le,j as Q,bM as Be,bN as Ne,bO as ke,bP as ge,bQ as Ie,bR as Ge,bS as ze,bT as be,bU as Xe,bV as Oe,bW as Ve}from"./index-agpiGkyk.js";class We{constructor(o){ce(this,"planes",new Float32Array(24));this.matrix=o;const a=o;for(let s=0;s<6;s++){const t=s>>1,r=s%2?-1:1;for(let i=0;i<4;i++)this.planes[4*s+i]=a[4*i+3]+r*a[4*i+t]}}intersects(o,a,s,t,r,i){const n=this.planes;for(let m=0;m<24;m+=4){const c=n[m],l=n[m+1],f=n[m+2];if(c*o+l*a+f*s+n[m+3]+Math.abs(c)*t+Math.abs(l)*r+Math.abs(f)*i<0)return!1}return!0}}function qe(e){const o=new Map;for(let r=0;r<e.length;r+=18){const i=(e[r]+e[r+6]+e[r+12])/3,n=(e[r+2]+e[r+8]+e[r+14])/3,c=Math.max(Math.abs(e[r]-i),Math.abs(e[r+2]-n),Math.abs(e[r+6]-i),Math.abs(e[r+8]-n),Math.abs(e[r+12]-i),Math.abs(e[r+14]-n))>18?1/0:Math.floor(n/24)*1024+Math.floor(i/24);let l=o.get(c);l||o.set(c,l=[]),l.push(r)}const a=new Float32Array(e.length);let s=0;const t=[];for(const r of[...o.keys()].sort((i,n)=>i-n)){const i=s/6;let n=1/0,m=1/0,c=1/0,l=-1/0,f=-1/0,h=-1/0;for(const v of o.get(r))for(let u=v;u<v+18;u+=6){const d=e[u],E=e[u+1],x=e[u+2],_=e[u+3],A=_<0&&_!==-5,M=A?.93:0;n=Math.min(n,d-M),l=Math.max(l,d+M),c=Math.min(c,x-M),h=Math.max(h,x+M),m=Math.min(m,E-(A?.11:0)),f=Math.max(f,E+(A?3:_>2?.5:0));for(let R=0;R<6;R++)a[s++]=e[u+R]}t.push({first:i,count:s/6-i,x:(n+l)/2,y:(m+f)/2,z:(c+h)/2,rx:(l-n)/2,ry:(f-m)/2,rz:(h-c)/2})}return{data:a,sectors:t}}function ve(e,o,a){let s=0,t=0;for(const r of e)o.intersects(r.x,r.y,r.z,r.rx,r.ry,r.rz)?(t||(s=r.first),t+=r.count):t&&(a(s,t),t=0);t&&a(s,t)}function He(e,o,a){const s=Fe*e/(2*o*Math.tan(a*Math.PI/360));return{physical:s,radius:Math.max(1,s)}}function je(e,o,a,s,t,r,i){const n=me(o,a,s,t);if(!n||n.depth<.8)return;const{x:m,y:c,depth:l}=n,{radius:f}=He(t,l,r);e.save();const h=Math.max(0,Math.min(1,(a[1]-.7)/1.8));if(h&&i){const u=me(o,i,s,t);if(u){const d=u.x-m,E=u.y-c,x=Math.hypot(d,E);if(x>f){const _=Math.min(1,f*6/x),A=m+_*d,M=c+_*E,R=e.createLinearGradient(m,c,A,M);R.addColorStop(0,"#fffce3"),R.addColorStop(1,"#fffce300"),e.globalAlpha=.48*h,e.lineWidth=f*1.18,e.strokeStyle=R,e.beginPath(),e.moveTo(m,c),e.lineTo(A,M),e.stroke()}}}e.globalAlpha=Math.min(1,Math.max(0,(5.4-f)/2.25)),e.translate(m,c),e.beginPath(),e.arc(0,0,f,0,Math.PI*2),e.clip(),e.lineWidth=Math.min(.85,f*.32),e.strokeStyle="#102220",e.stroke();const v=e.createRadialGradient(-.3*f,-.4*f,.08*f,0,0,f);v.addColorStop(0,"#ffffff"),v.addColorStop(.63,"#fffef0"),v.addColorStop(1,"#bdc9ca"),e.fillStyle=v,e.fill(),e.rotate((a[0]+.52*a[2])*2.5),e.fillStyle="#253445",e.beginPath();for(let u=0;u<5;u++)e.lineTo((.28+.35*Math.cos(u*1.257))*f,.35*Math.sin(u*1.257)*f);e.fill(),e.restore()}function Ye(e,o,a){const s=a(e,`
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
    }`),t=e.getAttribLocation(s,"aPosition"),r=e.getUniformLocation(s,"camera"),i=e.createTexture(),n=e.createFramebuffer(),m=e.createRenderbuffer();let c=0,l=0;const f=e.getUniformLocation(o,"uScreen");return e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uDepth"),4),{draw(h,v){const u=e.drawingBufferWidth,d=e.drawingBufferHeight;if(e.bindFramebuffer(e.FRAMEBUFFER,n),c!==Math.ceil(u*.6)||l!==Math.ceil(d*.6)){c=Math.ceil(u*.6),l=Math.ceil(d*.6),e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,i),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,c,l,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const E of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,E,e.NEAREST);for(const E of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,E,e.CLAMP_TO_EDGE);if(e.bindRenderbuffer(e.RENDERBUFFER,m),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,c,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,m),e.activeTexture(e.TEXTURE0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw e.bindFramebuffer(e.FRAMEBUFFER,null),new Error("Memória insuficiente para a iluminação do complexo")}e.viewport(0,0,c,l),e.clearColor(1,1,1,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(s),e.uniformMatrix4fv(r,!1,h),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(t),v(),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(o),e.uniform2f(f,u,d)},dispose(){e.deleteTexture(i),e.deleteProgram(s),e.deleteFramebuffer(n),e.deleteRenderbuffer(m)}}}function $e(e,o){const a=new Uint8Array(1048576),s=e.createTexture();let t=43081;const r=()=>((t=Math.imul(t,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<4;i++){const n=[8,32,128,512][i],m=Float32Array.from({length:n*n},r),c=l=>l*l*(3-2*l);for(let l=0;l<512;l++){const f=l/512*n,h=Math.floor(f),v=(h+1)%n,u=c(f-h);for(let d=0;d<512;d++){const E=d/512*n,x=Math.floor(E),_=(x+1)%n,A=c(E-x),M=m[h*n+x]*(1-A)+m[h*n+_]*A,R=m[v*n+x]*(1-A)+m[v*n+_]*A;a[(l*512+d)*4+i]=255*(M+(R-M)*u)}}}return e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,s),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,512,512,0,e.RGBA,e.UNSIGNED_BYTE,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D),e.uniform1i(e.getUniformLocation(o,"uNoise"),5),e.activeTexture(e.TEXTURE0),s}function Je(e,o,a,s,t=!1){const r=Math.min(s?3584:2048,e.getParameter(e.MAX_TEXTURE_SIZE),e.getParameter(e.MAX_RENDERBUFFER_SIZE)),i=a(e,`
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
    }`),n=e.getAttribLocation(i,"aPosition"),m=e.createTexture(),c=e.createFramebuffer(),l=e.createRenderbuffer();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,m),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,r,r,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const h of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,h,e.NEAREST);for(const h of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,h,e.CLAMP_TO_EDGE);e.bindRenderbuffer(e.RENDERBUFFER,l),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,r,r),e.bindFramebuffer(e.FRAMEBUFFER,c),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,m,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,l);const f=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),!f)throw e.deleteRenderbuffer(l),e.deleteFramebuffer(c),e.deleteTexture(m),e.deleteProgram(i),new Error("Memória insuficiente para as sombras do complexo");return e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uSun"),3),e.uniform1f(e.getUniformLocation(o,"uPixel"),1/r),{bake(h,v){const{x:u,z:d}=!t&&v==="day"?{x:.91,z:-.26}:pe[v];e.bindFramebuffer(e.FRAMEBUFFER,c),e.viewport(0,0,r,r),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(i),e.uniform2f(e.getUniformLocation(i,"uSlope"),u,d),e.vertexAttribPointer(n,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(n),e.drawArrays(e.TRIANGLES,0,h),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(o),e.uniform2f(e.getUniformLocation(o,"uSlope"),u,d)},dispose(){e.deleteRenderbuffer(l),e.deleteFramebuffer(c),e.deleteTexture(m),e.deleteProgram(i)}}}const Ze=`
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
`;function Qe(e){const o=[];for(let a=0;a<e.length;a+=18){const s=-e[a+3];if(s<6||e[a+16]!==1)continue;const t=s-Math.floor(s);o.push({x:e[a],y:e[a+1],z:e[a+2],seed:t,variant:(s>=8?8:0)+Math.floor(t*8)})}return o}const de=72;class Ke{constructor(o){ce(this,"visible",[]);ce(this,"counts",new Uint16Array(16));ce(this,"groups",Array.from({length:16},()=>new Float32Array(de*4)));this.seats=o}select(o,a){const s=o.matrix,t=a*.5*Math.hypot(s[1],s[5],s[9]);let r=Math.min(38,1.8*t/30);this.visible.length=0,this.counts.fill(0);for(const i of this.seats){const{x:n,y:m,z:c}=i,l=s[3]*n+s[7]*m+s[11]*c+s[15]+i.seed*.67;l>=r||!o.intersects(n,m+1.34,c,.93,1.5,.93)||this.visible.push({seat:i,depth:l})}this.visible.length>de&&(this.visible.sort((i,n)=>i.depth-n.depth),r=this.visible[de].depth-.001);for(const{seat:i,depth:n}of this.visible){if(n>=r)continue;const{x:m,y:c,z:l,seed:f,variant:h}=i,v=this.groups[h],u=4*this.counts[h]++;v[u]=m,v[u+1]=c,v[u+2]=l,v[u+3]=f}return r}}function et(e,o){const a=new he,s=we(e,o),t=W(s.shirt),r=W(s.ink),i=W(s.skin),n=W(s.hair),m=W(o%2?"#303c56":"#1f283c"),c=W("#fff5e5"),l=W("#191720"),f=o%3===0,h=o===0||o===4||o===6,v=(u,d,E,x,_,A)=>{a.quad([u,d,E],[u+x,d,E],[u+x,d+_,E],[u,d+_,E],A,!0)};for(const u of[-1,1]){const d=[u*.147,.092,u*.074],E=[u*.13,.48,.05+u*.046];a.limb([u*.11,.91,0],E,.115,.083,m,6),a.limb(E,d,.085,.06,o===5?i:m,5),a.beam(d,[d[0],.07,d[2]+.175],.078,o%3?c:l,.066)}if(a.limb([0,.824,0],[0,1.371,0],.199,.237,t,9),a.limb([0,.835,0],[0,.87,0],.21,.21,r,9),o%3===0&&v(-.049,.87,.233,.098,.49,r),o%3===1&&v(-.19,1.14,.227,.38,.086,r),a.limb([0,1.33,0],[0,1.55,0],.091,.077,i,6),a.ellipsoid([0,1.594,.038],[.142,.177,.15],i,9,6),a.ellipsoid([0,1.68,.003],[.156,.117,.158],f?t:n,9,5),f&&a.beam([0,1.693,.076],[0,1.67,.266],.082,t,.028,6),o===4||o===7)for(const u of[-1,1])a.ellipsoid([u*.114,1.615,-.059],[.067,.149,.104],n,6,4);(o===3||o===5||o===7)&&a.ellipsoid([0,1.49,.087],[.112,.078,.091],n,7,4);for(const u of[-1,1])a.beam([0,1.265,.24],[u*.097,1.39,.16],.015,r,.018,4),a.ellipsoid([u*.054,1.601,.176],[.013,.012,.012],l,5,3),a.beam([u*.055,1.564,.173],[u*.1,1.564,.143],.012,u>0?r:t,.011,4);(o===1||o===6)&&a.beam([-.107,1.602,.177],[.107,1.602,.177],.03,l,.03,6),a.ellipsoid([0,1.54,.178],[.037,.025,.013],W("#552423"),6,3),v(-.026,1.541,.193,.052,.012,c),v(-.103,1.24,.235,.05,.062,o%2?r:W("#ffda4b"));for(const u of[-1,1]){const d=a.vertices.length,E=[u*.205,1.354,0],x=[u*.318,1.651,.109],_=[u*(h?.33:.216),1.963,.18];a.limb(E,[u*.274,1.526,.067],.104,.093,t,7),a.limb([u*.261,1.5,.052],[u*.274,1.53,.065],.095,.094,r,6),a.limb([u*.273,1.512,.063],x,.069,.063,i,6),a.limb(x,_,.068,.044,i,6),a.ellipsoid(_,[.069,.08,.063],i,6,4);const A=h?3:u===1?6:9;for(let M=d+3;M<a.vertices.length;M+=6)a.vertices[M]+=A}if(h){const u=a.vertices.length;v(-.39,1.915,.233,.78,.128,W(e));for(let d=0;d<6;d++)v(-.369+d*.135,1.915,.237,.048,.128,W(s.trim));for(const d of[-1,1])v(d*.383-.021,1.835,.24,.042,.095,r);for(let d=u+3;d<a.vertices.length;d+=6)a.vertices[d]+=3}return a.floats()}const tt=`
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
}`,ot=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;function at(e,o){const a=o(e,tt,ot),s=e.getExtension("ANGLE_instanced_arrays"),t=e.getAttribLocation(a,"aLocal"),r=e.getAttribLocation(a,"aPaint"),i=e.getAttribLocation(a,"aSeat"),n=e.getUniformLocation(a,"uCamera"),m=e.getUniformLocation(a,"uTime"),c=e.getUniformLocation(a,"uReaction"),l=e.getUniformLocation(a,"uExposure"),f=e.createBuffer(),h=new Map;let v="";const u=()=>{for(const d of h.values())e.deleteBuffer(d.buffer);h.clear()};return{draw(d,E,x,_,A,M,R){if(d.counts.some(Boolean)){v!==x+_&&(u(),v=x+_),e.useProgram(a),e.uniformMatrix4fv(n,!1,E.matrix),e.uniform1f(m,A),e.uniform1f(l,R),e.enableVertexAttribArray(t),e.enableVertexAttribArray(r),s&&f?(e.enableVertexAttribArray(i),s.vertexAttribDivisorANGLE(i,1)):e.disableVertexAttribArray(i);for(let T=0;T<16;T++){const N=d.counts[T];if(!N)continue;let P=h.get(T);if(!P){const w=e.createBuffer();if(!w)throw new Error("Modelo de torcida indisponível");const L=et(T<8?x:_,T%8);e.bindBuffer(e.ARRAY_BUFFER,w),e.bufferData(e.ARRAY_BUFFER,L,e.STATIC_DRAW),P={buffer:w,count:L.length/6},h.set(T,P)}e.uniform1f(c,Math.max(0,T<8?M:-M)),e.bindBuffer(e.ARRAY_BUFFER,P.buffer),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.vertexAttribPointer(r,3,e.FLOAT,!1,24,12);const B=d.groups[T];if(s&&f)e.bindBuffer(e.ARRAY_BUFFER,f),e.bufferData(e.ARRAY_BUFFER,B.subarray(0,N*4),e.STREAM_DRAW),e.vertexAttribPointer(i,4,e.FLOAT,!1,16,0),s.drawArraysInstancedANGLE(e.TRIANGLES,0,P.count,N);else for(let w=0;w<N*4;w+=4)e.vertexAttrib4f(i,B[w],B[w+1],B[w+2],B[w+3]),e.drawArrays(e.TRIANGLES,0,P.count)}s&&f&&s.vertexAttribDivisorANGLE(i,0),e.disableVertexAttribArray(i),e.disableVertexAttribArray(t),e.disableVertexAttribArray(r)}},dispose(){u(),e.deleteBuffer(f),e.deleteProgram(a)}}}const rt=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aJointNormal;
uniform mat4 uCamera;
uniform mat4 uBones[${De}];
uniform float uExposure;
uniform vec3 uSky;
varying vec3 vColor;
void main(){
  mat4 bone=uBones[int(aJointNormal.x)];
  gl_Position=uCamera*(bone*vec4(aPosition,1.));
  vec3 n=mat3(bone)*aJointNormal.yzw;
  float shade=length(n)>.0001?.86+.23*dot(normalize(n),vec3(-.52,.87,-.34)):1.;
  vColor=mix(aColor*shade*uExposure,uSky,smoothstep(170.,535.,gl_Position.w)*.73);
}`,it=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;class xe{constructor(o,a){ce(this,"models",new Map);this.create=o,this.release=a}get(o){const a=this.models.get(o.key);if(a!==void 0)return this.models.delete(o.key),this.models.set(o.key,a),a;const s=this.create(Pe(o.appearance));if(this.models.size>=96){const[t,r]=this.models.entries().next().value;this.release(r),this.models.delete(t)}return this.models.set(o.key,s),s}dispose(){for(const o of this.models.values())this.release(o);this.models.clear()}}function nt(){let e=new Float32Array(0);const o=new xe(a=>a,()=>{});return{bake(a){const s=a.map(i=>o.get(i)),t=s.reduce((i,n)=>i+n.length/ue*6,0);e.length<t&&(e=new Float32Array(Math.ceil(t*1.2)));let r=0;for(let i=0;i<a.length;i++)r=Ue(e,s[i],a[i].pose,r);return e.subarray(0,r)},dispose:()=>o.dispose()}}function st(e,o){const a=new xe(l=>{const f=e.createBuffer();if(!f)throw new Error("Buffer de atleta indisponível");return e.bindBuffer(e.ARRAY_BUFFER,f),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),{buffer:f,count:l.length/ue}},l=>e.deleteBuffer(l.buffer)),s=e.getUniformLocation(o,"uCamera"),t=e.getUniformLocation(o,"uBones[0]"),r=e.getUniformLocation(o,"uSky"),i=e.getUniformLocation(o,"uExposure"),n=e.getAttribLocation(o,"aPosition"),m=e.getAttribLocation(o,"aColor"),c=e.getAttribLocation(o,"aJointNormal");return{draw(l,f,h,v){e.useProgram(o),e.uniformMatrix4fv(s,!1,f),e.uniform3f(r,...h),e.uniform1f(i,v),e.enableVertexAttribArray(n),e.enableVertexAttribArray(m),e.enableVertexAttribArray(c);for(const u of l){const{buffer:d,count:E}=a.get(u);e.bindBuffer(e.ARRAY_BUFFER,d),e.vertexAttribPointer(n,3,e.FLOAT,!1,ue*4,0),e.vertexAttribPointer(m,3,e.FLOAT,!1,ue*4,12),e.vertexAttribPointer(c,4,e.FLOAT,!1,ue*4,24),e.uniformMatrix4fv(t,!1,u.pose),e.drawArrays(e.TRIANGLES,0,E)}e.disableVertexAttribArray(c),e.disableVertexAttribArray(m),e.disableVertexAttribArray(n)},dispose(){a.dispose(),e.deleteProgram(o)}}}function ct(e,o){try{return st(e,o(e,rt,it))}catch(a){return console.warn("Animação 3D por CPU",a),nt()}}const ft=`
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
}`,ut=`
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
uniform vec3 uSky;
uniform float uExposure;
uniform sampler2D uShadows, uGrass;
uniform vec3 uShadowMap;
#ifdef DETAILED
uniform bool uMoving;
${Ze}
#endif
void main() {
  // As sombras móveis usam UV local e opacidade no lugar da cor.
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
}`;function lt(e,o,a){const{x:s,z:t}=pe[o],r=document.createElement("canvas");r.width=r.height=1024;const i=r.getContext("2d"),n=a?8:2,m=a?512:420,c=a?512:460;i.setTransform(n,0,0,n,m,c),i.beginPath();let l=0;for(let f=0;f<e.length;f+=18){if(e[f+3]<0||e[f+1]<.4&&e[f+7]<.4&&e[f+13]<.4||Math.abs(e[f])>(a?105:290)||Math.abs(e[f+2])>(a?105:270))continue;const h=e[f]+e[f+1]*s,v=e[f+2]+e[f+1]*t,u=e[f+6]+e[f+7]*s,d=e[f+8]+e[f+7]*t,E=e[f+12]+e[f+13]*s,x=e[f+14]+e[f+13]*t,_=(u-h)*(x-v)<(d-v)*(E-h);i.moveTo(h,v),_?(i.lineTo(E,x),i.lineTo(u,d)):(i.lineTo(u,d),i.lineTo(E,x)),i.closePath(),++l===160&&(i.fill(),i.beginPath(),l=0)}return i.fill(),{mask:r,scale:n,ox:m,oz:c}}function dt(e){const o=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,o);const a=new Uint8ClampedArray(512*512);let s=73;const t=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s>>>24);for(let r=0;r<a.length;r++)a[r]=83+t()*.35;for(let r=0;r<76e3;r++){const i=t()*2+(t()&1),n=t()*2+(t()&1),m=(t()-128)/225,c=2+(t()&3),l=(t()-128)*.77;for(let f=0;f<c;f++){const h=(n+f&511)*512+(i+Math.round(m*f)&511);a[h]+=l*(1-.5*f/c)}}return e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,512,512,0,e.LUMINANCE,e.UNSIGNED_BYTE,new Uint8Array(a.buffer)),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),o}function mt(e,o,a){const s=e.createShader(o);if(!s)throw new Error("Shader indisponível");if(e.shaderSource(s,a),e.compileShader(s),!e.getShaderParameter(s,e.COMPILE_STATUS)){const t=e.getShaderInfoLog(s);throw e.deleteShader(s),new Error(t||"Shader inválido")}return s}function fe(e,o,a){const s=e.createProgram();if(!s)throw new Error("Programa 3D indisponível");try{for(const[t,r]of[[e.VERTEX_SHADER,o],[e.FRAGMENT_SHADER,a]]){const i=mt(e,t,r);e.attachShader(s,i),e.deleteShader(i)}if(e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(s)||"Programa 3D inválido");return s}catch(t){throw e.deleteProgram(s),t}}function ht(e,o=!1,a=!1){const s={alpha:!1,antialias:!0,depth:!0,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"},t=e.getContext("webgl",s)??e.getContext("webgl",{alpha:!1,antialias:!1,depth:!0,stencil:!1,preserveDrawingBuffer:!1})??e.getContext("experimental-webgl",s);if(!t)throw new Error("WebGL indisponível");const r=e.dataset.cameraFocus!==void 0,i=r||a,m=(i&&t.getExtension("OES_standard_derivatives")?`#extension GL_OES_standard_derivatives : enable
#define NORMALS 1
`:"")+(i?`#define DETAILED 1
`:"")+(a&&!o?`#define AUTO_LIVE 1
`:""),c=fe(t,ft,m+ut),l=i?Je(t,c,fe,o,a):null,f=l&&(r||o)?Ye(t,c,fe):null,h=l?$e(t,c):null,v=t.getUniformLocation(c,"uEye"),u=t.getUniformLocation(c,"uScreen"),d=t.getUniformLocation(c,"uMoving"),E=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE)),x=r&&t.getExtension("WEBGL_debug_renderer_info"),_=!!x&&!/swiftshader|llvmpipe|software/i.test(t.getParameter(x.UNMASKED_RENDERER_WEBGL));let A,M,R;const T=t.getUniformLocation(c,"uFanDepth");let N=[];const P=t.createBuffer(),B=t.createBuffer();if(!P||!B)throw t.deleteBuffer(P),t.deleteBuffer(B),t.deleteProgram(c),new Error("Buffer 3D indisponível");const w=t.getAttribLocation(c,"aPosition"),L=t.getAttribLocation(c,"aColor"),S=t.getUniformLocation(c,"uCamera"),p=t.getUniformLocation(c,"uSky"),y=t.getUniformLocation(c,"uExposure"),X=t.getUniformLocation(c,"uShadowMap"),k=t.createTexture();t.bindTexture(t.TEXTURE_2D,k),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.useProgram(c),t.uniform1i(t.getUniformLocation(c,"uShadows"),0);const I=t.getUniformLocation(c,"uTime"),K=t.getUniformLocation(c,"uCheer"),ee=t.createTexture(),oe=t.getParameter(t.MAX_TEXTURE_SIZE);t.uniform1i(t.getUniformLocation(c,"uFans"),1);const G=dt(t);t.uniform1i(t.getUniformLocation(c,"uGrass"),2),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let U="";t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL);let $=null,Y=0;function J(C){t.bindBuffer(t.ARRAY_BUFFER,C),t.vertexAttribPointer(w,3,t.FLOAT,!1,24,0),t.vertexAttribPointer(L,3,t.FLOAT,!1,24,12)}function O(C,b=C.length/6){J(B),C.byteLength>Y&&(Y=Math.ceil(C.byteLength*1.15),t.bufferData(t.ARRAY_BUFFER,Y,t.DYNAMIC_DRAW)),t.bufferSubData(t.ARRAY_BUFFER,0,C),t.drawArrays(t.TRIANGLES,0,b),b<C.length/6&&(t.depthMask(!1),t.drawArrays(t.TRIANGLES,b,C.length/6-b),t.depthMask(!0))}return{maxDimension:E,animatedCity:_,draw(C,b,F,q,D,g=0,H=0,ae="#be2738",re="#2863ab",le=390,j="day",Z=[0,0,0]){const ie=C.matrix;if(t.useProgram(c),t.enableVertexAttribArray(w),t.enableVertexAttribArray(L),U!==ae+re){t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,ee);const V=oe>=2048&&e.width>=1280?2048:1024;t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Se(ae,re,V)),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.activeTexture(t.TEXTURE0),U=ae+re}if(t.uniform1f(I,g),t.uniform1f(K,H),$!==b){t.bindBuffer(t.ARRAY_BUFFER,P);const V=qe(b);if(N=V.sectors,t.bufferData(t.ARRAY_BUFFER,V.data,t.STATIC_DRAW),l)J(P),l.bake(V.data.length/6,j),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4));else{const{mask:se,scale:Re,ox:Te,oz:Ae}=lt(b,j,!!F&&"athletes"in F);t.uniform3f(X,Te/se.width,Ae/se.height,Re/se.width),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,se)}t.generateMipmap(t.TEXTURE_2D);const ne=Qe(b);if(R=void 0,ne.length)try{M??(M=at(t,fe)),R=new Ke(ne)}catch(se){console.warn("Torcida em recortes animados",se)}$=b}f&&(J(P),f.draw(ie,()=>ve(N,C,(V,ne)=>t.drawArrays(t.TRIANGLES,V,ne)))),l&&(t.uniform3f(v,...Z),f||t.uniform2f(u,t.drawingBufferWidth,t.drawingBufferHeight),t.uniform1i(d,0)),t.viewport(0,0,e.width,e.height),t.clearColor(...q,1),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.uniformMatrix4fv(S,!1,ie),t.uniform3f(p,...q),t.uniform1f(y,D),t.uniform1f(T,(R==null?void 0:R.select(C,le))??-1e4),J(P),ve(N,C,(V,ne)=>t.drawArrays(t.TRIANGLES,V,ne)),a&&t.uniform1i(d,1);const te=F instanceof Float32Array?F:F==null?void 0:F.dynamic;te!=null&&te.length&&(t.enable(t.BLEND),O(te,F&&"opaqueCount"in F?F.opaqueCount:void 0),t.disable(t.BLEND)),R&&M&&M.draw(R,C,ae,re,g,H,D),F&&"athletes"in F&&F.athletes.length&&(A??(A=ct(t,fe)),"draw"in A?A.draw(F.athletes,ie,q,D):(t.useProgram(c),t.enableVertexAttribArray(w),t.enableVertexAttribArray(L),O(A.bake(F.athletes))))},dispose(){var C;try{f==null||f.dispose(),t.deleteTexture(h),l==null||l.dispose(),M==null||M.dispose(),A==null||A.dispose(),t.deleteTexture(G),t.deleteTexture(ee),t.deleteTexture(k),t.deleteBuffer(P),t.deleteBuffer(B),t.deleteProgram(c),e.isConnected||(C=t.getExtension("WEBGL_lose_context"))==null||C.loseContext()}catch{}}}}const bt={day:"#b3cbc7",dusk:"#978d95",night:"#1c3041"};function xt({quality:e,onChange:o}){return Q.jsxs("select",{className:"venue3d-camera","aria-label":"Qualidade do estádio 3D",title:"Qualidade do estádio 3D",value:e,onChange:a=>o(a.target.value),children:[Q.jsx("option",{value:"auto",children:"Auto HD"}),Q.jsx("option",{value:"4k",children:"4K"}),Q.jsx("option",{value:"light",children:"Leve"})]})}function vt(e,o,a,s,t){const r=Math.max(e,o),i=Math.min(e,o),n=a?Math.min(3840/r,2160/i):Math.min(Math.max(1,t),1920/r,1080/i);return Math.min(n,s/r)}function ye(e){const o=z.useRef(null),a=z.useRef(null),s=z.useRef([]),t=z.useRef(e);return t.current=e,z.useEffect(()=>{const r=o.current,i=a.current;if(!r||!i)return;const n=i.getContext("2d");if(!n){t.current.onUnavailable();return}let m;try{m=ht(r,e.ultra,!!e.quality&&e.quality!=="light")}catch(S){console.error(S),t.current.onUnavailable();return}let c=0,l=!0,f=!1,h=-100,v=1,u=1,d=1,E,x=-1,_;const A=window.matchMedia("(prefers-reduced-motion: reduce)");let M=0,R=0,T=1,N=0;const P=()=>{const S=r.getBoundingClientRect();u=Math.max(1,S.width),d=Math.max(1,S.height);const p=window.devicePixelRatio||1;v=vt(u,d,!!e.ultra,m.maxDimension,e.quality==="light"?1:e.clock?Math.min(p,1.6):p);const y=Math.max(1,Math.round(u*v)),X=Math.max(1,Math.round(d*v)),k=Math.max(1,Math.round(y*T)),I=Math.max(1,Math.round(X*T));r.width===k&&r.height===I&&i.width===y&&i.height===X||(r.width!==k&&(r.width=k),r.height!==I&&(r.height=I),i.width!==y&&(i.width=y),i.height!==X&&(i.height=X),l=!0)},B=S=>{S.preventDefault(),f=!0,t.current.onUnavailable()};r.addEventListener("webglcontextlost",B);const w=typeof ResizeObserver<"u"?new ResizeObserver(P):null;w==null||w.observe(r),window.addEventListener("resize",P),P();const L=S=>{var I,K,ee,oe,G;if(f)return;c=requestAnimationFrame(L);const p=t.current,y=((K=(I=p.clock)==null?void 0:I.current)==null?void 0:K.cursor)??0,X=(oe=(ee=p.clock)==null?void 0:ee.current)==null?void 0:oe.frames;!p.clock&&S-h>260&&h>0&&S-h<3e3&&R++;const k=!!p.ambient&&!A.matches&&(!!p.clock||m.animatedCity&&R<3);if(!(document.hidden||S-h<(p.clock?30:120)||!k&&!l&&E===p.revision&&x===y&&_===X)){if(p.quality==="auto"&&h>0&&!l&&k){const U=S-h;R=U>53?R+1:0,N=U<38?N+1:0,(R>=8&&T>.65||N>=100&&T<1)&&(T=R>=8?Math.max(.65,T-.18):Math.min(1,T+.09),R=N=0,P())}k&&(M+=Math.min(90,Math.max(0,S-h))/1e3),h=S,l=!1,E=p.revision,x=y,_=X;try{const U=p.frame({width:u,height:d,ambientTime:M,time:S/1e3}),$=ze(U.eye,U.target,u/d,U.fov),Y=new We($);m.draw(Y,p.world,((G=U.actors)==null?void 0:G.call(U,Y))??U.dynamic??null,W(bt[p.light]),p.light==="night"?.91:p.light==="dusk"?.98:1.05,M,U.cheer,U.home,U.away,d,p.light,U.eye),n.setTransform(v,0,0,v,0,0),n.clearRect(0,0,u,d),U.ball&&je(n,$,U.ball,u,d,U.fov,A.matches?void 0:U.trail);const J=U.labels.flatMap(b=>{const F=me($,b.at,u,d);return F?[{...F,...b}]:[]}).sort((b,F)=>F.depth-b.depth),O=[],C=[];n.textAlign="center",n.textBaseline="middle";for(const b of J){if(b.x<5||b.x>u-5||b.y<11||b.y>d-7)continue;if(!b.text){b.select&&O.push({key:b.key,x:b.x,y:b.y});continue}if(b.shirt){const Z=b.y-11;Z>8&&(n.font="900 11px system-ui",n.lineWidth=2.8,n.lineJoin="round",n.strokeStyle="#07121c",n.strokeText(b.text,b.x,Z),n.fillStyle=b.tone??"#fff",n.fillText(b.text,b.x,Z)),b.select&&O.push({key:b.key,x:b.x,y:b.y});continue}const F=p.cameraFocus!==void 0&&d<350,q=F?void 0:b.detail;n.font=F?"750 10px system-ui":"750 12px system-ui";const D=Math.max(n.measureText(b.text).width,q?48:0)+(F?12:18),g=q?33:F?18:16,H=Math.min(u-D/2-1,Math.max(D/2+1,b.x)),ae=F?[0,-22,22,-44,44,-66,66]:q?[0,-30,30,-51,51]:[0,-17,17,-34],re=F?6:q?32:0,le=b.detail?39:0,j=ae.map(Z=>b.y+Z).find(Z=>{const ie=Z-g/2,te=Z+g/2;return ie>=re&&te<=d-le&&!C.some(V=>V.left<H+D/2+3&&V.right>H-D/2-3&&V.top<te+3&&V.bottom>ie-3)});if(j===void 0){b.select&&O.push({key:b.key,x:b.x,y:b.y});continue}C.push({left:H-D/2,top:j-g/2,right:H+D/2,bottom:j+g/2}),b.select&&O.push({key:b.key,x:H,y:j}),Math.abs(j-b.y)>8&&b.detail&&(n.strokeStyle="#a4c9c1",n.lineWidth=.75,n.beginPath(),n.moveTo(b.x,b.y),n.lineTo(H,j),n.stroke()),n.fillStyle="#0a1922ed",n.beginPath(),typeof n.roundRect=="function"?n.roundRect(H-D/2,j-g/2,D,g,5):n.rect(H-D/2,j-g/2,D,g),n.fill(),n.strokeStyle=b.tone??"#6d9899",n.lineWidth=.8,n.stroke(),n.fillStyle="#fff",n.fillText(b.text,H,j-(q?6:0)),q&&(n.font="600 10px system-ui",n.fillStyle=b.tone??"#c8e4e2",n.fillText(q,H,j+7))}s.current=O}catch(U){console.error(U),f=!0,cancelAnimationFrame(c),t.current.onUnavailable()}}};return c=requestAnimationFrame(L),()=>{cancelAnimationFrame(c),w==null||w.disconnect(),window.removeEventListener("resize",P),r.removeEventListener("webglcontextlost",B),m.dispose()}},[e.ultra,e.quality]),Q.jsxs(Q.Fragment,{children:[Q.jsx("canvas",{ref:o,className:"venue3d-world","aria-label":e.label,"data-camera-focus":e.cameraFocus,onClick:e.onSelect?r=>{var f;const i=r.currentTarget.getBoundingClientRect(),n=r.clientX-i.left,m=r.clientY-i.top;let c="",l=26;for(const h of s.current){const v=Math.hypot(h.x-n,h.y-m);v<l&&(l=v,c=h.key)}c&&((f=e.onSelect)==null||f.call(e,c))}:void 0}),Q.jsx("canvas",{ref:a,className:"venue3d-labels","aria-hidden":"true"})]})}function yt({ultra:e=!1,photo:o=!1,project:a,preview:s,plan:t,light:r,matchday:i,angle:n,zoom:m,selected:c,onSelect:l,onUnavailable:f}){const h=be.indexOf(a),v=s&&h>=0?be[h]:void 0,u=z.useMemo(()=>{try{return Ee(t,r,i?72:0,!1,{ghost:v})}catch(E){return console.error(E),null}},[t,r,i,v]),d=z.useMemo(()=>Xe(t),[t]);return z.useEffect(()=>{u||f()},[u,f]),u?Q.jsx(ye,{label:"Complexo esportivo em 3D",cameraFocus:c??"overview",light:r,world:u,ultra:e,ambient:!e&&!o&&!c,revision:`${t.id}/${u.length}/${r}/${i}/${n}/${m}/${c}/${a}/${s}/${o}/${JSON.stringify(t)}`,frame:({width:E,height:x,ambientTime:_})=>{const A=new he;Oe(A,_,r);const M=c||o?[]:d.map(p=>({key:p.key,at:p.at,text:{training:"CT",youthAcademy:"Base",hospital:"Médico",scoutingLab:"Olheiros"}[p.key]??p.name,detail:p.progress.remaining?"Em obra":`Nível ${p.progress.level}`,tone:p.progress.remaining?"#ffd58a":void 0,select:!0})),R=E/x,T=Ve(c),N=[-.25,.24,.69][n]??0,P=c==="stadium"?121:c?49:172,B=c?1.36:1.89,w=P*[1.19,1,.81][m]*Math.min(2.3,Math.max(1,B/R));if(!c&&(T[0]=42,T[1]=2,T[2]=-5.5,R<.9)){const p=182*[1.1,1,.86][m]*Math.max(1,.65/R),y=[1.48,1.73,2.02][n];return{eye:[42+Math.sin(y)*p,1.25*p,-5.5+Math.cos(y)*p],target:T,fov:Math.max(49,Math.min(75,32/R)),dynamic:A.floats(),home:t.primary,labels:M}}let L=[T[0]+Math.sin(N)*w,T[1]+w*(c&&c!=="stadium"?.7:.94),T[2]+Math.cos(N)*w],S=c?46:40;if(c==="training"){const p=[.26,-.14,-.34][n],y=[52,42,28][m]*Math.max(1,1.34/R);T[0]=97.3,T[1]=3.35,T[2]=-60,L=[97.3+p*y,3.35+y*.28,-60-y],S=40}if(h>=0){const p=[0,1,0,-1][h],y=[-1,0,1,0][h],X=[-.215,.03,.31][n],k=(h%2?58:74)*[1.13,1,.8][m],I=h%2?60:42;T[0]=p*I,T[1]=10.6,T[2]=y*I,L=[p*(I-k)-y*k*X,9.4+n*1.3,y*(I-k)+p*k*X],S=Math.min(80,Math.max(39,70/R))}return{eye:L,target:T,fov:S,dynamic:A.floats(),home:t.primary,labels:M}},onSelect:E=>l(E),onUnavailable:f},e?"4k":"auto"):null}function Rt({celebration:e,match:o,plan:a,light:s,playback:t,view:r,selectedId:i,onSelect:n,onUnavailable:m,quality:c="auto",playing:l=!0}){var P;const f=z.useMemo(()=>new Ce,[]),h=z.useRef({at:0,level:0}),v=z.useRef(null),u=z.useRef({home:o.homeGoals,away:o.awayGoals,start:-10,side:0}),d=((P=o.matchConditions)==null?void 0:P.occupancy)??Math.round((o.attendance??0)/Math.max(1,a.capacity)*100),E=c!=="light",x=z.useMemo(()=>{try{return Ee(a,s,d,!0,E?{}:void 0)}catch{return null}},[a,s,d,E]);z.useEffect(()=>{x||m()},[x,m]);const{homePlayers:_,awayPlayers:A}=o,M=z.useMemo(()=>Le({homePlayers:_,awayPlayers:A}),[_,A]),R=W(o.homeColor),T=W(o.awayColor),N=z.useMemo(()=>({match:o,view:r,selectedId:i,world:x}),[o,r,i,x]);return x?Q.jsx(ye,{label:"Campo do jogo em 3D",world:x,light:s,ambient:l,clock:t,revision:N,quality:c,ultra:c==="4k",frame:({width:B,height:w,ambientTime:L,time:S})=>{const p=u.current;(o.homeGoals!==p.home||o.awayGoals!==p.away)&&(p.side=o.homeGoals>p.home?1:o.awayGoals>p.away?-1:0,p.start=L,p.home=o.homeGoals,p.away=o.awayGoals);const y=Be(o,t.current,M),X=Ne(h.current.level,y.danger,L-h.current.at);h.current={at:L,level:X};const k=L>0?p.side*Math.max(0,Math.min(1,(p.start+6-L)/2))||X:0,I=e==null?void 0:e.current,K=I&&ke(y,I,B/w);(K||r!=="tv")&&(v.current=null);const ee=D=>{const g=new he;return Ie(g,L,k,a.primary,o.awayColor,d,D),K||Ge(g,y.ball,y.time,R,T,D,s),f.prepare(y,R,T,M,g,s,D,w)};if(K)return{...K,labels:[],actors:ee,cheer:I.goal.teamSide==="home"?1:-1,home:a.primary,away:o.awayColor};const oe=y.carrier||i,G=r==="tv"?ge(y.ball,B/w,S,v.current,y.danger):null;v.current=(G==null?void 0:G.state)??null;const U=r==="opposite",$=r!=="arena",Y=r==="close"||U,J=$?y.ball[0]*(Y?1:.81):0,O=$?y.ball[2]*(Y?1:.6):0,C=[J,Y?Math.max(.85,y.ball[1]*.65):0,O],b=Math.max(1,1.24/(B/w)),F=Math.min(13*b,40-(U?-O:O)),q=Y?[Math.min(55,J+6),Math.hypot(7.5*b,13*b-F),O+(U?-F:F)]:$?[Math.min(54,J+17),26*b,Math.min(47,O+38*b)]:[8,88*b,62*b];return{target:(G==null?void 0:G.target)??C,eye:(G==null?void 0:G.eye)??q,ball:y.ball,trail:y.trail,fov:(G==null?void 0:G.fov)??($&&!Y?48:49),actors:ee,cheer:k,home:a.primary,away:o.awayColor,labels:[...y.people.map(D=>{var g;return{key:D.id,at:[D.x,(((g=M.get(D.id))==null?void 0:g.stature)??1.8)+.18+(D.jump??0),D.z],shirt:!0,text:D.id===oe&&D.number?String(D.number):"",tone:D.team==="official"?"#edef77":D.id===y.carrier?"#f9ce6a":"#a4dade",select:D.team!=="official"}}),{key:"var",at:[0,3.9,36.4],text:y.reviewing?"VAR · revisão":"VAR",tone:y.reviewing?"#ffcd67":"#8ba7af"}]}},onSelect:n,onUnavailable:m},c):null}export{yt as C,Rt as M,xt as a};

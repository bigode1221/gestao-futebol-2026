var Me=Object.defineProperty;var _e=(e,o,a)=>o in e?Me(e,o,{enumerable:!0,configurable:!0,writable:!0,value:a}):e[o]=a;var ce=(e,o,a)=>_e(e,typeof o!="symbol"?o+"":o,a);import{bK as me,bL as Fe,bM as pe,bN as Ue,bO as j,bP as he,bQ as we,bR as De,bS as ue,bT as Pe,bU as Ce,bV as Se,r as z,bW as Le,bX as Ee,bY as Be,j as Q,bZ as Ne,b_ as ke,b$ as ge,c0 as Ie,c1 as Ge,c2 as ze,c3 as Xe,c4 as ve,c5 as Oe,c6 as Ve,c7 as We}from"./index-BVEqZ8Y3.js";class qe{constructor(o){ce(this,"planes",new Float32Array(24));this.matrix=o;const a=o;for(let s=0;s<6;s++){const t=s>>1,r=s%2?-1:1;for(let i=0;i<4;i++)this.planes[4*s+i]=a[4*i+3]+r*a[4*i+t]}}intersects(o,a,s,t,r,i){const n=this.planes;for(let h=0;h<24;h+=4){const c=n[h],d=n[h+1],u=n[h+2];if(c*o+d*a+u*s+n[h+3]+Math.abs(c)*t+Math.abs(d)*r+Math.abs(u)*i<0)return!1}return!0}}function He(e){const o=new Map;for(let r=0;r<e.length;r+=18){const i=(e[r]+e[r+6]+e[r+12])/3,n=(e[r+2]+e[r+8]+e[r+14])/3,c=Math.max(Math.abs(e[r]-i),Math.abs(e[r+2]-n),Math.abs(e[r+6]-i),Math.abs(e[r+8]-n),Math.abs(e[r+12]-i),Math.abs(e[r+14]-n))>18?1/0:Math.floor(n/24)*1024+Math.floor(i/24);let d=o.get(c);d||o.set(c,d=[]),d.push(r)}const a=new Float32Array(e.length);let s=0;const t=[];for(const r of[...o.keys()].sort((i,n)=>i-n)){const i=s/6;let n=1/0,h=1/0,c=1/0,d=-1/0,u=-1/0,m=-1/0;for(const b of o.get(r))for(let f=b;f<b+18;f+=6){const l=e[f],E=e[f+1],y=e[f+2],M=e[f+3],A=M<0&&M!==-5,F=A?.93:0;n=Math.min(n,l-F),d=Math.max(d,l+F),c=Math.min(c,y-F),m=Math.max(m,y+F),h=Math.min(h,E-(A?.11:0)),u=Math.max(u,E+(A?3:M>2?.5:0));for(let R=0;R<6;R++)a[s++]=e[f+R]}t.push({first:i,count:s/6-i,x:(n+d)/2,y:(h+u)/2,z:(c+m)/2,rx:(d-n)/2,ry:(u-h)/2,rz:(m-c)/2})}return{data:a,sectors:t}}function be(e,o,a){let s=0,t=0;for(const r of e)o.intersects(r.x,r.y,r.z,r.rx,r.ry,r.rz)?(t||(s=r.first),t+=r.count):t&&(a(s,t),t=0);t&&a(s,t)}function je(e,o,a){const s=Fe*e/(2*o*Math.tan(a*Math.PI/360));return{physical:s,radius:Math.max(1,s)}}function Ye(e,o,a,s,t,r,i){const n=me(o,a,s,t);if(!n||n.depth<.8)return;const{x:h,y:c,depth:d}=n,{radius:u}=je(t,d,r);e.save();const m=Math.max(0,Math.min(1,(a[1]-.7)/1.8));if(m&&i){const f=me(o,i,s,t);if(f){const l=f.x-h,E=f.y-c,y=Math.hypot(l,E);if(y>u){const M=Math.min(1,u*6/y),A=h+M*l,F=c+M*E,R=e.createLinearGradient(h,c,A,F);R.addColorStop(0,"#fffce3"),R.addColorStop(1,"#fffce300"),e.globalAlpha=.48*m,e.lineWidth=u*1.18,e.strokeStyle=R,e.beginPath(),e.moveTo(h,c),e.lineTo(A,F),e.stroke()}}}e.globalAlpha=Math.min(1,Math.max(0,(5.4-u)/2.25)),e.translate(h,c),e.beginPath(),e.arc(0,0,u,0,Math.PI*2),e.clip(),e.lineWidth=Math.min(.85,u*.32),e.strokeStyle="#102220",e.stroke();const b=e.createRadialGradient(-.3*u,-.4*u,.08*u,0,0,u);b.addColorStop(0,"#ffffff"),b.addColorStop(.63,"#fffef0"),b.addColorStop(1,"#bdc9ca"),e.fillStyle=b,e.fill(),e.rotate((a[0]+.52*a[2])*2.5),e.fillStyle="#253445",e.beginPath();for(let f=0;f<5;f++)e.lineTo((.28+.35*Math.cos(f*1.257))*u,.35*Math.sin(f*1.257)*u);e.fill(),e.restore()}function $e(e,o,a){const s=a(e,`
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
    }`),t=e.getAttribLocation(s,"aPosition"),r=e.getUniformLocation(s,"camera"),i=e.createTexture(),n=e.createFramebuffer(),h=e.createRenderbuffer();let c=0,d=0;const u=e.getUniformLocation(o,"uScreen");return e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uDepth"),4),{draw(m,b){const f=e.drawingBufferWidth,l=e.drawingBufferHeight;if(e.bindFramebuffer(e.FRAMEBUFFER,n),c!==Math.ceil(f*.6)||d!==Math.ceil(l*.6)){c=Math.ceil(f*.6),d=Math.ceil(l*.6),e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,i),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,c,d,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const E of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,E,e.NEAREST);for(const E of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,E,e.CLAMP_TO_EDGE);if(e.bindRenderbuffer(e.RENDERBUFFER,h),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,c,d),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,h),e.activeTexture(e.TEXTURE0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw e.bindFramebuffer(e.FRAMEBUFFER,null),new Error("Memória insuficiente para a iluminação do complexo")}e.viewport(0,0,c,d),e.clearColor(1,1,1,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(s),e.uniformMatrix4fv(r,!1,m),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(t),b(),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(o),e.uniform2f(u,f,l)},dispose(){e.deleteTexture(i),e.deleteProgram(s),e.deleteFramebuffer(n),e.deleteRenderbuffer(h)}}}function Ze(e,o){const a=new Uint8Array(1048576),s=e.createTexture();let t=43081;const r=()=>((t=Math.imul(t,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<4;i++){const n=[8,32,128,512][i],h=Float32Array.from({length:n*n},r),c=d=>d*d*(3-2*d);for(let d=0;d<512;d++){const u=d/512*n,m=Math.floor(u),b=(m+1)%n,f=c(u-m);for(let l=0;l<512;l++){const E=l/512*n,y=Math.floor(E),M=(y+1)%n,A=c(E-y),F=h[m*n+y]*(1-A)+h[m*n+M]*A,R=h[b*n+y]*(1-A)+h[b*n+M]*A;a[(d*512+l)*4+i]=255*(F+(R-F)*f)}}}return e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,s),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,512,512,0,e.RGBA,e.UNSIGNED_BYTE,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D),e.uniform1i(e.getUniformLocation(o,"uNoise"),5),e.activeTexture(e.TEXTURE0),s}function Je(e,o,a,s,t=!1){const r=Math.min(s?3584:2048,e.getParameter(e.MAX_TEXTURE_SIZE),e.getParameter(e.MAX_RENDERBUFFER_SIZE)),i=a(e,`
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
    }`),n=e.getAttribLocation(i,"aPosition"),h=e.createTexture(),c=e.createFramebuffer(),d=e.createRenderbuffer();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,h),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,r,r,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const m of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,m,e.NEAREST);for(const m of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,m,e.CLAMP_TO_EDGE);e.bindRenderbuffer(e.RENDERBUFFER,d),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,r,r),e.bindFramebuffer(e.FRAMEBUFFER,c),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,h,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,d);const u=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),!u)throw e.deleteRenderbuffer(d),e.deleteFramebuffer(c),e.deleteTexture(h),e.deleteProgram(i),new Error("Memória insuficiente para as sombras do complexo");return e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uSun"),3),e.uniform1f(e.getUniformLocation(o,"uPixel"),1/r),{bake(m,b){const{x:f,z:l}=!t&&b==="day"?{x:.91,z:-.26}:pe[b];e.bindFramebuffer(e.FRAMEBUFFER,c),e.viewport(0,0,r,r),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(i),e.uniform2f(e.getUniformLocation(i,"uSlope"),f,l),e.vertexAttribPointer(n,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(n),e.drawArrays(e.TRIANGLES,0,m),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(o),e.uniform2f(e.getUniformLocation(o,"uSlope"),f,l)},dispose(){e.deleteRenderbuffer(d),e.deleteFramebuffer(c),e.deleteTexture(h),e.deleteProgram(i)}}}const Qe=`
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
`;function Ke(e){const o=[];for(let a=0;a<e.length;a+=18){const s=-e[a+3];if(s<6||e[a+16]!==1)continue;const t=s-Math.floor(s);o.push({x:e[a],y:e[a+1],z:e[a+2],seed:t,variant:(s>=8?8:0)+Math.floor(t*8)})}return o}const de=72;class et{constructor(o){ce(this,"visible",[]);ce(this,"counts",new Uint16Array(16));ce(this,"groups",Array.from({length:16},()=>new Float32Array(de*4)));this.seats=o}select(o,a){const s=o.matrix,t=a*.5*Math.hypot(s[1],s[5],s[9]);let r=Math.min(38,1.8*t/30);this.visible.length=0,this.counts.fill(0);for(const i of this.seats){const{x:n,y:h,z:c}=i,d=s[3]*n+s[7]*h+s[11]*c+s[15]+i.seed*.67;d>=r||!o.intersects(n,h+1.34,c,.93,1.5,.93)||this.visible.push({seat:i,depth:d})}this.visible.length>de&&(this.visible.sort((i,n)=>i.depth-n.depth),r=this.visible[de].depth-.001);for(const{seat:i,depth:n}of this.visible){if(n>=r)continue;const{x:h,y:c,z:d,seed:u,variant:m}=i,b=this.groups[m],f=4*this.counts[m]++;b[f]=h,b[f+1]=c,b[f+2]=d,b[f+3]=u}return r}}function tt(e,o){const a=new he,s=Ue(e,o),t=j(s.shirt),r=j(s.ink),i=j(s.skin),n=j(o%2?"#303c56":"#1f283c"),h=j("#fff5e5"),c=j("#191720"),d=o%3===0,u=o===0||o===4||o===6,m=(f,l,E,y,M,A)=>{a.quad([f,l,E],[f+y,l,E],[f+y,l+M,E],[f,l+M,E],A,!0)};for(const f of[-1,1]){const l=[f*.125,.086,f*.038];a.limb([f*.111,.478,0],l,.119,.088,n,6),a.ellipsoid([l[0],.071,l[2]+.05],[.102,.076,.134],o%3?h:c,6,3)}a.ellipsoid([0,.475,0],[.241,.126,.149],n,8,4);const b=(f,l)=>[(l?.222:.264)*Math.cos(f),l?.908:.491,(l?.125:.16)*Math.sin(f)];for(let f=0;f<12;f++){const l=f*Math.PI/6,E=(f+1)*Math.PI/6;a.quad(b(l,!1),b(E,!1),b(E,!0),b(l,!0),t,!0)}if(m(-.211,.509,.155,.422,.026,r),o%3===0&&m(-.043,.528,.163,.086,.328,r),o%3===1&&m(-.216,.682,.148,.432,.067,r),m(-.139,.756,.154,.052,.057,o%2?r:j("#ffda4b")),o===2||o===5)for(const f of[-1,1]){m(f*.126-.033,.563,.167,.066,.316,r);for(let l=0;l<4;l++)m(f*.126-.033,.585+l*.066,.171,.066,.023,j(e))}we(a,{skin:s.skin,hair:s.hair,seed:o+14,hairStyle:[0,1,2,0,3,1,0,3][o],hasBeard:o===3||o===5||o===7},(f,l,E)=>[f,1.18+l,.02+E],.696,o%2?.82:.46,0),d&&(a.ellipsoid([0,1.39,0],[.278,.149,.239],t,10,5),a.beam([-.182,1.335,.231],[.206,1.335,.231],.046,r,.046,6));for(const f of[-1,1]){const l=a.vertices.length,E=[f*(u?.322:.375),1.713,.134];a.ellipsoid([f*.23,.829,0],[.092,.098,.088],t,6,3),a.limb([f*.233,.826,0],[f*.346,1.054,.061],.094,.085,t,6),a.beam([f*.329,1.021,.059],[f*.352,1.067,.066],.089,r,.087,6),a.limb([f*.346,1.051,.063],[f*.399,1.356,.122],.071,.062,i,6),a.limb([f*.399,1.342,.122],E,.062,.054,i,6),a.ellipsoid(E,[.071,.085,.071],i,6,4);const y=u?3:f===1?6:9;for(let M=l+3;M<a.vertices.length;M+=6)a.vertices[M]+=y}if(u){const f=a.vertices.length;m(-.39,1.657,.193,.78,.135,j(e));for(let l=0;l<6;l++)m(-.369+l*.135,1.657,.198,.048,.135,j(s.trim));for(const l of[-1,1])m(l*.383-.021,1.58,.194,.042,.091,r);for(let l=f+3;l<a.vertices.length;l+=6)a.vertices[l]+=3}return a.floats()}const ot=`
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
}`,at=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;function rt(e,o){const a=o(e,ot,at),s=e.getExtension("ANGLE_instanced_arrays"),t=e.getAttribLocation(a,"aLocal"),r=e.getAttribLocation(a,"aPaint"),i=e.getAttribLocation(a,"aSeat"),n=e.getUniformLocation(a,"uCamera"),h=e.getUniformLocation(a,"uTime"),c=e.getUniformLocation(a,"uReaction"),d=e.getUniformLocation(a,"uExposure"),u=e.createBuffer(),m=new Map;let b="";const f=()=>{for(const l of m.values())e.deleteBuffer(l.buffer);m.clear()};return{draw(l,E,y,M,A,F,R){if(l.counts.some(Boolean)){b!==y+M&&(f(),b=y+M),e.useProgram(a),e.uniformMatrix4fv(n,!1,E.matrix),e.uniform1f(h,A),e.uniform1f(d,R),e.enableVertexAttribArray(t),e.enableVertexAttribArray(r),s&&u?(e.enableVertexAttribArray(i),s.vertexAttribDivisorANGLE(i,1)):e.disableVertexAttribArray(i);for(let T=0;T<16;T++){const N=l.counts[T];if(!N)continue;let P=m.get(T);if(!P){const w=e.createBuffer();if(!w)throw new Error("Modelo de torcida indisponível");const L=tt(T<8?y:M,T%8);e.bindBuffer(e.ARRAY_BUFFER,w),e.bufferData(e.ARRAY_BUFFER,L,e.STATIC_DRAW),P={buffer:w,count:L.length/6},m.set(T,P)}e.uniform1f(c,Math.max(0,T<8?F:-F)),e.bindBuffer(e.ARRAY_BUFFER,P.buffer),e.vertexAttribPointer(t,3,e.FLOAT,!1,24,0),e.vertexAttribPointer(r,3,e.FLOAT,!1,24,12);const B=l.groups[T];if(s&&u)e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferData(e.ARRAY_BUFFER,B.subarray(0,N*4),e.STREAM_DRAW),e.vertexAttribPointer(i,4,e.FLOAT,!1,16,0),s.drawArraysInstancedANGLE(e.TRIANGLES,0,P.count,N);else for(let w=0;w<N*4;w+=4)e.vertexAttrib4f(i,B[w],B[w+1],B[w+2],B[w+3]),e.drawArrays(e.TRIANGLES,0,P.count)}s&&u&&s.vertexAttribDivisorANGLE(i,0),e.disableVertexAttribArray(i),e.disableVertexAttribArray(t),e.disableVertexAttribArray(r)}},dispose(){f(),e.deleteBuffer(u),e.deleteProgram(a)}}}const nt=`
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
`;class xe{constructor(o,a){ce(this,"models",new Map);this.create=o,this.release=a}get(o){const a=this.models.get(o.key);if(a!==void 0)return this.models.delete(o.key),this.models.set(o.key,a),a;const s=this.create(Ce(o.appearance));if(this.models.size>=96){const[t,r]=this.models.entries().next().value;this.release(r),this.models.delete(t)}return this.models.set(o.key,s),s}dispose(){for(const o of this.models.values())this.release(o);this.models.clear()}}function st(){let e=new Float32Array(0);const o=new xe(a=>a,()=>{});return{bake(a){const s=a.map(i=>o.get(i)),t=s.reduce((i,n)=>i+n.length/ue*6,0);e.length<t&&(e=new Float32Array(Math.ceil(t*1.2)));let r=0;for(let i=0;i<a.length;i++)r=Pe(e,s[i],a[i].pose,r);return e.subarray(0,r)},dispose:()=>o.dispose()}}function ct(e,o){const a=new xe(d=>{const u=e.createBuffer();if(!u)throw new Error("Buffer de atleta indisponível");return e.bindBuffer(e.ARRAY_BUFFER,u),e.bufferData(e.ARRAY_BUFFER,d,e.STATIC_DRAW),{buffer:u,count:d.length/ue}},d=>e.deleteBuffer(d.buffer)),s=e.getUniformLocation(o,"uCamera"),t=e.getUniformLocation(o,"uBones[0]"),r=e.getUniformLocation(o,"uSky"),i=e.getUniformLocation(o,"uExposure"),n=e.getAttribLocation(o,"aPosition"),h=e.getAttribLocation(o,"aColor"),c=e.getAttribLocation(o,"aJointNormal");return{draw(d,u,m,b){e.useProgram(o),e.uniformMatrix4fv(s,!1,u),e.uniform3f(r,...m),e.uniform1f(i,b),e.enableVertexAttribArray(n),e.enableVertexAttribArray(h),e.enableVertexAttribArray(c);for(const f of d){const{buffer:l,count:E}=a.get(f);e.bindBuffer(e.ARRAY_BUFFER,l),e.vertexAttribPointer(n,3,e.FLOAT,!1,ue*4,0),e.vertexAttribPointer(h,3,e.FLOAT,!1,ue*4,12),e.vertexAttribPointer(c,4,e.FLOAT,!1,ue*4,24),e.uniformMatrix4fv(t,!1,f.pose),e.drawArrays(e.TRIANGLES,0,E)}e.disableVertexAttribArray(c),e.disableVertexAttribArray(h),e.disableVertexAttribArray(n)},dispose(){a.dispose(),e.deleteProgram(o)}}}function ft(e,o){try{return ct(e,o(e,nt,it))}catch(a){return console.warn("Animação 3D por CPU",a),st()}}const ut=`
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
}`,lt=`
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
${Qe}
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
}`;function dt(e,o,a){const{x:s,z:t}=pe[o],r=document.createElement("canvas");r.width=r.height=1024;const i=r.getContext("2d"),n=a?8:2,h=a?512:420,c=a?512:460;i.setTransform(n,0,0,n,h,c),i.beginPath();let d=0;for(let u=0;u<e.length;u+=18){if(e[u+3]<0||e[u+1]<.4&&e[u+7]<.4&&e[u+13]<.4||Math.abs(e[u])>(a?105:290)||Math.abs(e[u+2])>(a?105:270))continue;const m=e[u]+e[u+1]*s,b=e[u+2]+e[u+1]*t,f=e[u+6]+e[u+7]*s,l=e[u+8]+e[u+7]*t,E=e[u+12]+e[u+13]*s,y=e[u+14]+e[u+13]*t,M=(f-m)*(y-b)<(l-b)*(E-m);i.moveTo(m,b),M?(i.lineTo(E,y),i.lineTo(f,l)):(i.lineTo(f,l),i.lineTo(E,y)),i.closePath(),++d===160&&(i.fill(),i.beginPath(),d=0)}return i.fill(),{mask:r,scale:n,ox:h,oz:c}}function mt(e){const o=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,o);const a=new Uint8ClampedArray(512*512);let s=73;const t=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s>>>24);for(let r=0;r<a.length;r++)a[r]=83+t()*.35;for(let r=0;r<76e3;r++){const i=t()*2+(t()&1),n=t()*2+(t()&1),h=(t()-128)/225,c=2+(t()&3),d=(t()-128)*.77;for(let u=0;u<c;u++){const m=(n+u&511)*512+(i+Math.round(h*u)&511);a[m]+=d*(1-.5*u/c)}}return e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,512,512,0,e.LUMINANCE,e.UNSIGNED_BYTE,new Uint8Array(a.buffer)),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),o}function ht(e,o,a){const s=e.createShader(o);if(!s)throw new Error("Shader indisponível");if(e.shaderSource(s,a),e.compileShader(s),!e.getShaderParameter(s,e.COMPILE_STATUS)){const t=e.getShaderInfoLog(s);throw e.deleteShader(s),new Error(t||"Shader inválido")}return s}function fe(e,o,a){const s=e.createProgram();if(!s)throw new Error("Programa 3D indisponível");try{for(const[t,r]of[[e.VERTEX_SHADER,o],[e.FRAGMENT_SHADER,a]]){const i=ht(e,t,r);e.attachShader(s,i),e.deleteShader(i)}if(e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(s)||"Programa 3D inválido");return s}catch(t){throw e.deleteProgram(s),t}}function vt(e,o=!1,a=!1){const s={alpha:!1,antialias:!0,depth:!0,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"},t=e.getContext("webgl",s)??e.getContext("webgl",{alpha:!1,antialias:!1,depth:!0,stencil:!1,preserveDrawingBuffer:!1})??e.getContext("experimental-webgl",s);if(!t)throw new Error("WebGL indisponível");const r=e.dataset.cameraFocus!==void 0,i=r||a,h=(i&&t.getExtension("OES_standard_derivatives")?`#extension GL_OES_standard_derivatives : enable
#define NORMALS 1
`:"")+(i?`#define DETAILED 1
`:"")+(a&&!o?`#define AUTO_LIVE 1
`:""),c=fe(t,ut,h+lt),d=i?Je(t,c,fe,o,a):null,u=d&&(r||o)?$e(t,c,fe):null,m=d?Ze(t,c):null,b=t.getUniformLocation(c,"uEye"),f=t.getUniformLocation(c,"uScreen"),l=t.getUniformLocation(c,"uMoving"),E=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE)),y=r&&t.getExtension("WEBGL_debug_renderer_info"),M=!!y&&!/swiftshader|llvmpipe|software/i.test(t.getParameter(y.UNMASKED_RENDERER_WEBGL));let A,F,R;const T=t.getUniformLocation(c,"uFanDepth");let N=[];const P=t.createBuffer(),B=t.createBuffer();if(!P||!B)throw t.deleteBuffer(P),t.deleteBuffer(B),t.deleteProgram(c),new Error("Buffer 3D indisponível");const w=t.getAttribLocation(c,"aPosition"),L=t.getAttribLocation(c,"aColor"),C=t.getUniformLocation(c,"uCamera"),p=t.getUniformLocation(c,"uSky"),x=t.getUniformLocation(c,"uExposure"),X=t.getUniformLocation(c,"uShadowMap"),k=t.createTexture();t.bindTexture(t.TEXTURE_2D,k),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.useProgram(c),t.uniform1i(t.getUniformLocation(c,"uShadows"),0);const I=t.getUniformLocation(c,"uTime"),K=t.getUniformLocation(c,"uCheer"),ee=t.createTexture(),oe=t.getParameter(t.MAX_TEXTURE_SIZE);t.uniform1i(t.getUniformLocation(c,"uFans"),1);const G=mt(t);t.uniform1i(t.getUniformLocation(c,"uGrass"),2),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let D="";t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL);let $=null,Y=0;function Z(S){t.bindBuffer(t.ARRAY_BUFFER,S),t.vertexAttribPointer(w,3,t.FLOAT,!1,24,0),t.vertexAttribPointer(L,3,t.FLOAT,!1,24,12)}function O(S,v=S.length/6){Z(B),S.byteLength>Y&&(Y=Math.ceil(S.byteLength*1.15),t.bufferData(t.ARRAY_BUFFER,Y,t.DYNAMIC_DRAW)),t.bufferSubData(t.ARRAY_BUFFER,0,S),t.drawArrays(t.TRIANGLES,0,v),v<S.length/6&&(t.depthMask(!1),t.drawArrays(t.TRIANGLES,v,S.length/6-v),t.depthMask(!0))}return{maxDimension:E,animatedCity:M,draw(S,v,U,W,_,g=0,q=0,ae="#be2738",re="#2863ab",le=390,H="day",J=[0,0,0]){const ne=S.matrix;if(t.useProgram(c),t.enableVertexAttribArray(w),t.enableVertexAttribArray(L),D!==ae+re){t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,ee);const V=oe>=2048&&e.width>=1280?2048:1024;t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Se(ae,re,V)),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.activeTexture(t.TEXTURE0),D=ae+re}if(t.uniform1f(I,g),t.uniform1f(K,q),$!==v){t.bindBuffer(t.ARRAY_BUFFER,P);const V=He(v);if(N=V.sectors,t.bufferData(t.ARRAY_BUFFER,V.data,t.STATIC_DRAW),d)Z(P),d.bake(V.data.length/6,H),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4));else{const{mask:se,scale:Re,ox:Te,oz:Ae}=dt(v,H,!!U&&"athletes"in U);t.uniform3f(X,Te/se.width,Ae/se.height,Re/se.width),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,se)}t.generateMipmap(t.TEXTURE_2D);const ie=Ke(v);if(R=void 0,ie.length)try{F??(F=rt(t,fe)),R=new et(ie)}catch(se){console.warn("Torcida em recortes animados",se)}$=v}u&&(Z(P),u.draw(ne,()=>be(N,S,(V,ie)=>t.drawArrays(t.TRIANGLES,V,ie)))),d&&(t.uniform3f(b,...J),u||t.uniform2f(f,t.drawingBufferWidth,t.drawingBufferHeight),t.uniform1i(l,0)),t.viewport(0,0,e.width,e.height),t.clearColor(...W,1),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.uniformMatrix4fv(C,!1,ne),t.uniform3f(p,...W),t.uniform1f(x,_),t.uniform1f(T,(R==null?void 0:R.select(S,le))??-1e4),Z(P),be(N,S,(V,ie)=>t.drawArrays(t.TRIANGLES,V,ie)),a&&t.uniform1i(l,1);const te=U instanceof Float32Array?U:U==null?void 0:U.dynamic;te!=null&&te.length&&(t.enable(t.BLEND),O(te,U&&"opaqueCount"in U?U.opaqueCount:void 0),t.disable(t.BLEND)),R&&F&&F.draw(R,S,ae,re,g,q,_),U&&"athletes"in U&&U.athletes.length&&(A??(A=ft(t,fe)),"draw"in A?A.draw(U.athletes,ne,W,_):(t.useProgram(c),t.enableVertexAttribArray(w),t.enableVertexAttribArray(L),O(A.bake(U.athletes))))},dispose(){var S;try{u==null||u.dispose(),t.deleteTexture(m),d==null||d.dispose(),F==null||F.dispose(),A==null||A.dispose(),t.deleteTexture(G),t.deleteTexture(ee),t.deleteTexture(k),t.deleteBuffer(P),t.deleteBuffer(B),t.deleteProgram(c),e.isConnected||(S=t.getExtension("WEBGL_lose_context"))==null||S.loseContext()}catch{}}}}const bt={day:"#b3cbc7",dusk:"#978d95",night:"#1c3041"};function yt({quality:e,onChange:o}){return Q.jsxs("select",{className:"venue3d-camera","aria-label":"Qualidade do estádio 3D",title:"Qualidade do estádio 3D",value:e,onChange:a=>o(a.target.value),children:[Q.jsx("option",{value:"auto",children:"Auto HD"}),Q.jsx("option",{value:"4k",children:"4K"}),Q.jsx("option",{value:"light",children:"Leve"})]})}function pt(e,o,a,s,t){const r=Math.max(e,o),i=Math.min(e,o),n=a?Math.min(3840/r,2160/i):Math.min(Math.max(1,t),1920/r,1080/i);return Math.min(n,s/r)}function ye(e){const o=z.useRef(null),a=z.useRef(null),s=z.useRef([]),t=z.useRef(e);return t.current=e,z.useEffect(()=>{const r=o.current,i=a.current;if(!r||!i)return;const n=i.getContext("2d");if(!n){t.current.onUnavailable();return}let h;try{h=vt(r,e.ultra,!!e.quality&&e.quality!=="light")}catch(C){console.error(C),t.current.onUnavailable();return}let c=0,d=!0,u=!1,m=-100,b=1,f=1,l=1,E,y=-1,M;const A=window.matchMedia("(prefers-reduced-motion: reduce)");let F=0,R=0,T=1,N=0;const P=()=>{const C=r.getBoundingClientRect();f=Math.max(1,C.width),l=Math.max(1,C.height);const p=window.devicePixelRatio||1;b=pt(f,l,!!e.ultra,h.maxDimension,e.quality==="light"?1:e.clock?Math.min(p,1.6):p);const x=Math.max(1,Math.round(f*b)),X=Math.max(1,Math.round(l*b)),k=Math.max(1,Math.round(x*T)),I=Math.max(1,Math.round(X*T));r.width===k&&r.height===I&&i.width===x&&i.height===X||(r.width!==k&&(r.width=k),r.height!==I&&(r.height=I),i.width!==x&&(i.width=x),i.height!==X&&(i.height=X),d=!0)},B=C=>{C.preventDefault(),u=!0,t.current.onUnavailable()};r.addEventListener("webglcontextlost",B);const w=typeof ResizeObserver<"u"?new ResizeObserver(P):null;w==null||w.observe(r),window.addEventListener("resize",P),P();const L=C=>{var I,K,ee,oe,G;if(u)return;c=requestAnimationFrame(L);const p=t.current,x=((K=(I=p.clock)==null?void 0:I.current)==null?void 0:K.cursor)??0,X=(oe=(ee=p.clock)==null?void 0:ee.current)==null?void 0:oe.frames;!p.clock&&C-m>260&&m>0&&C-m<3e3&&R++;const k=!!p.ambient&&!A.matches&&(!!p.clock||h.animatedCity&&R<3);if(!(document.hidden||C-m<(p.clock?30:120)||!k&&!d&&E===p.revision&&y===x&&M===X)){if(p.quality==="auto"&&m>0&&!d&&k){const D=C-m;R=D>53?R+1:0,N=D<38?N+1:0,(R>=8&&T>.65||N>=100&&T<1)&&(T=R>=8?Math.max(.65,T-.18):Math.min(1,T+.09),R=N=0,P())}k&&(F+=Math.min(90,Math.max(0,C-m))/1e3),m=C,d=!1,E=p.revision,y=x,M=X;try{const D=p.frame({width:f,height:l,ambientTime:F,time:C/1e3}),$=Xe(D.eye,D.target,f/l,D.fov),Y=new qe($);h.draw(Y,p.world,((G=D.actors)==null?void 0:G.call(D,Y))??D.dynamic??null,j(bt[p.light]),p.light==="night"?.91:p.light==="dusk"?.98:1.05,F,D.cheer,D.home,D.away,l,p.light,D.eye),n.setTransform(b,0,0,b,0,0),n.clearRect(0,0,f,l),D.ball&&Ye(n,$,D.ball,f,l,D.fov,A.matches?void 0:D.trail);const Z=D.labels.flatMap(v=>{const U=me($,v.at,f,l);return U?[{...U,...v}]:[]}).sort((v,U)=>U.depth-v.depth),O=[],S=[];n.textAlign="center",n.textBaseline="middle";for(const v of Z){if(v.x<5||v.x>f-5||v.y<11||v.y>l-7)continue;if(!v.text){v.select&&O.push({key:v.key,x:v.x,y:v.y});continue}if(v.shirt){const J=v.y-11;J>8&&(n.font="900 11px system-ui",n.lineWidth=2.8,n.lineJoin="round",n.strokeStyle="#07121c",n.strokeText(v.text,v.x,J),n.fillStyle=v.tone??"#fff",n.fillText(v.text,v.x,J)),v.select&&O.push({key:v.key,x:v.x,y:v.y});continue}const U=p.cameraFocus!==void 0&&l<350,W=U?void 0:v.detail;n.font=U?"750 10px system-ui":"750 12px system-ui";const _=Math.max(n.measureText(v.text).width,W?48:0)+(U?12:18),g=W?33:U?18:16,q=Math.min(f-_/2-1,Math.max(_/2+1,v.x)),ae=U?[0,-22,22,-44,44,-66,66]:W?[0,-30,30,-51,51]:[0,-17,17,-34],re=U?6:W?32:0,le=v.detail?39:0,H=ae.map(J=>v.y+J).find(J=>{const ne=J-g/2,te=J+g/2;return ne>=re&&te<=l-le&&!S.some(V=>V.left<q+_/2+3&&V.right>q-_/2-3&&V.top<te+3&&V.bottom>ne-3)});if(H===void 0){v.select&&O.push({key:v.key,x:v.x,y:v.y});continue}S.push({left:q-_/2,top:H-g/2,right:q+_/2,bottom:H+g/2}),v.select&&O.push({key:v.key,x:q,y:H}),Math.abs(H-v.y)>8&&v.detail&&(n.strokeStyle="#a4c9c1",n.lineWidth=.75,n.beginPath(),n.moveTo(v.x,v.y),n.lineTo(q,H),n.stroke()),n.fillStyle="#0a1922ed",n.beginPath(),typeof n.roundRect=="function"?n.roundRect(q-_/2,H-g/2,_,g,5):n.rect(q-_/2,H-g/2,_,g),n.fill(),n.strokeStyle=v.tone??"#6d9899",n.lineWidth=.8,n.stroke(),n.fillStyle="#fff",n.fillText(v.text,q,H-(W?6:0)),W&&(n.font="600 10px system-ui",n.fillStyle=v.tone??"#c8e4e2",n.fillText(W,q,H+7))}s.current=O}catch(D){console.error(D),u=!0,cancelAnimationFrame(c),t.current.onUnavailable()}}};return c=requestAnimationFrame(L),()=>{cancelAnimationFrame(c),w==null||w.disconnect(),window.removeEventListener("resize",P),r.removeEventListener("webglcontextlost",B),h.dispose()}},[e.ultra,e.quality]),Q.jsxs(Q.Fragment,{children:[Q.jsx("canvas",{ref:o,className:"venue3d-world","aria-label":e.label,"data-camera-focus":e.cameraFocus,onClick:e.onSelect?r=>{var u;const i=r.currentTarget.getBoundingClientRect(),n=r.clientX-i.left,h=r.clientY-i.top;let c="",d=26;for(const m of s.current){const b=Math.hypot(m.x-n,m.y-h);b<d&&(d=b,c=m.key)}c&&((u=e.onSelect)==null||u.call(e,c))}:void 0}),Q.jsx("canvas",{ref:a,className:"venue3d-labels","aria-hidden":"true"})]})}function Rt({ultra:e=!1,photo:o=!1,project:a,preview:s,plan:t,light:r,matchday:i,angle:n,zoom:h,selected:c,onSelect:d,onUnavailable:u}){const m=ve.indexOf(a),b=s&&m>=0?ve[m]:void 0,f=z.useMemo(()=>{try{return Ee(t,r,i?72:0,!1,{ghost:b})}catch(E){return console.error(E),null}},[t,r,i,b]),l=z.useMemo(()=>Oe(t),[t]);return z.useEffect(()=>{f||u()},[f,u]),f?Q.jsx(ye,{label:"Complexo esportivo em 3D",cameraFocus:c??"overview",light:r,world:f,ultra:e,ambient:!e&&!o&&!c,revision:`${t.id}/${f.length}/${r}/${i}/${n}/${h}/${c}/${a}/${s}/${o}/${JSON.stringify(t)}`,frame:({width:E,height:y,ambientTime:M})=>{const A=new he;Ve(A,M,r);const F=c||o?[]:l.map(p=>({key:p.key,at:p.at,text:{training:"CT",youthAcademy:"Base",hospital:"Médico",scoutingLab:"Olheiros"}[p.key]??p.name,detail:p.progress.remaining?"Em obra":`Nível ${p.progress.level}`,tone:p.progress.remaining?"#ffd58a":void 0,select:!0})),R=E/y,T=We(c),N=[-.25,.24,.69][n]??0,P=c==="stadium"?121:c?49:172,B=c?1.36:1.89,w=P*[1.19,1,.81][h]*Math.min(2.3,Math.max(1,B/R));if(!c&&(T[0]=42,T[1]=2,T[2]=-5.5,R<.9)){const p=182*[1.1,1,.86][h]*Math.max(1,.65/R),x=[1.48,1.73,2.02][n];return{eye:[42+Math.sin(x)*p,1.25*p,-5.5+Math.cos(x)*p],target:T,fov:Math.max(49,Math.min(75,32/R)),dynamic:A.floats(),home:t.primary,labels:F}}let L=[T[0]+Math.sin(N)*w,T[1]+w*(c&&c!=="stadium"?.7:.94),T[2]+Math.cos(N)*w],C=c?46:40;if(c==="training"){const p=[.26,-.14,-.34][n],x=[52,42,28][h]*Math.max(1,1.34/R);T[0]=97.3,T[1]=3.35,T[2]=-60,L=[97.3+p*x,3.35+x*.28,-60-x],C=40}if(m>=0){const p=[0,1,0,-1][m],x=[-1,0,1,0][m],X=[-.215,.03,.31][n],k=(m%2?58:74)*[1.13,1,.8][h],I=m%2?60:42;T[0]=p*I,T[1]=10.6,T[2]=x*I,L=[p*(I-k)-x*k*X,9.4+n*1.3,x*(I-k)+p*k*X],C=Math.min(80,Math.max(39,70/R))}return{eye:L,target:T,fov:C,dynamic:A.floats(),home:t.primary,labels:F}},onSelect:E=>d(E),onUnavailable:u},e?"4k":"auto"):null}function Tt({celebration:e,match:o,plan:a,light:s,playback:t,view:r,selectedId:i,onSelect:n,onUnavailable:h,quality:c="auto",playing:d=!0}){var P;const u=z.useMemo(()=>new Le,[]),m=z.useRef({at:0,level:0}),b=z.useRef(null),f=z.useRef({home:o.homeGoals,away:o.awayGoals,start:-10,side:0}),l=((P=o.matchConditions)==null?void 0:P.occupancy)??Math.round((o.attendance??0)/Math.max(1,a.capacity)*100),E=c!=="light",y=z.useMemo(()=>{try{return Ee(a,s,l,!0,E?{}:void 0)}catch{return null}},[a,s,l,E]);z.useEffect(()=>{y||h()},[y,h]);const{homePlayers:M,awayPlayers:A}=o,F=z.useMemo(()=>Be({homePlayers:M,awayPlayers:A}),[M,A]),R=j(o.homeColor),T=j(o.awayColor),N=z.useMemo(()=>({match:o,view:r,selectedId:i,world:y}),[o,r,i,y]);return y?Q.jsx(ye,{label:"Campo do jogo em 3D",world:y,light:s,ambient:d,clock:t,revision:N,quality:c,ultra:c==="4k",frame:({width:B,height:w,ambientTime:L,time:C})=>{const p=f.current;(o.homeGoals!==p.home||o.awayGoals!==p.away)&&(p.side=o.homeGoals>p.home?1:o.awayGoals>p.away?-1:0,p.start=L,p.home=o.homeGoals,p.away=o.awayGoals);const x=Ne(o,t.current,F),X=ke(m.current.level,x.danger,L-m.current.at);m.current={at:L,level:X};const k=L>0?p.side*Math.max(0,Math.min(1,(p.start+6-L)/2))||X:0,I=e==null?void 0:e.current,K=I&&ge(x,I,B/w);(K||r!=="tv")&&(b.current=null);const ee=_=>{const g=new he;return Ge(g,L,k,a.primary,o.awayColor,l,_),K||ze(g,x.ball,x.time,R,T,_,s),u.prepare(x,R,T,F,g,s,_,w)};if(K)return{...K,labels:[],actors:ee,cheer:I.goal.teamSide==="home"?1:-1,home:a.primary,away:o.awayColor};const oe=x.carrier||i,G=r==="tv"?Ie(x.ball,B/w,C,b.current,x.danger,x.command?{cue:x.command,official:x.people.find(_=>_.id==="referee")}:void 0):null;b.current=(G==null?void 0:G.state)??null;const D=r==="opposite",$=r!=="arena",Y=r==="close"||D,Z=$?x.ball[0]*(Y?1:.81):0,O=$?x.ball[2]*(Y?1:.6):0,S=[Z,Y?Math.max(.85,x.ball[1]*.65):0,O],v=Math.max(1,1.24/(B/w)),U=Math.min(13*v,40-(D?-O:O)),W=Y?[Math.min(55,Z+6),Math.hypot(7.5*v,13*v-U),O+(D?-U:U)]:$?[Math.min(54,Z+17),26*v,Math.min(47,O+38*v)]:[8,88*v,62*v];return{target:(G==null?void 0:G.target)??S,eye:(G==null?void 0:G.eye)??W,ball:x.ball,trail:x.trail,fov:(G==null?void 0:G.fov)??($&&!Y?48:49),actors:ee,cheer:k,home:a.primary,away:o.awayColor,labels:[...x.people.map(_=>{var g;return{key:_.id,at:[_.x,(((g=F.get(_.id))==null?void 0:g.stature)??1.8)+.18+(_.jump??0),_.z],shirt:!0,text:_.id===oe&&_.number?String(_.number):"",tone:_.team==="official"?"#edef77":_.id===x.carrier?"#f9ce6a":"#a4dade",select:_.team!=="official"}}),{key:"var",at:[0,3.9,36.4],text:x.reviewing?"VAR · revisão":"VAR",tone:x.reviewing?"#ffcd67":"#8ba7af"}]}},onSelect:n,onUnavailable:h},c):null}export{Rt as C,Tt as M,yt as a};

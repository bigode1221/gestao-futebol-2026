var ye=Object.defineProperty;var Re=(e,a,r)=>a in e?ye(e,a,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[a]=r;var te=(e,a,r)=>Re(e,typeof a!="symbol"?a+"":a,r);import{bx as fe,by as Te,bz as me,bA as Ae,bB as V,bC as ue,bD as Me,bE as re,bF as Fe,bG as _e,bH as Pe,r as g,bI as Ue,bJ as he,bK as we,j as oe,bL as Se,bM as Ce,bN as De,bO as Le,bP as Be,bQ as Ne,bR as ke,bS as le,bT as Ie,bU as ge,bV as Ge}from"./index-DcIQ5MCJ.js";class ze{constructor(a){te(this,"planes",new Float32Array(24));this.matrix=a;const r=a;for(let t=0;t<6;t++){const s=t>>1,n=t%2?-1:1;for(let i=0;i<4;i++)this.planes[4*t+i]=r[4*i+3]+n*r[4*i+s]}}intersects(a,r,t,s,n,i){const o=this.planes;for(let l=0;l<24;l+=4){const u=o[l],m=o[l+1],f=o[l+2];if(u*a+m*r+f*t+o[l+3]+Math.abs(u)*s+Math.abs(m)*n+Math.abs(f)*i<0)return!1}return!0}}function Xe(e){const a=new Map;for(let n=0;n<e.length;n+=18){const i=(e[n]+e[n+6]+e[n+12])/3,o=(e[n+2]+e[n+8]+e[n+14])/3,u=Math.max(Math.abs(e[n]-i),Math.abs(e[n+2]-o),Math.abs(e[n+6]-i),Math.abs(e[n+8]-o),Math.abs(e[n+12]-i),Math.abs(e[n+14]-o))>18?1/0:Math.floor(o/24)*1024+Math.floor(i/24);let m=a.get(u);m||a.set(u,m=[]),m.push(n)}const r=new Float32Array(e.length);let t=0;const s=[];for(const n of[...a.keys()].sort((i,o)=>i-o)){const i=t/6;let o=1/0,l=1/0,u=1/0,m=-1/0,f=-1/0,h=-1/0;for(const b of a.get(n))for(let c=b;c<b+18;c+=6){const d=e[c],p=e[c+1],x=e[c+2],A=e[c+3],M=A<0&&A!==-5,T=M?.93:0;o=Math.min(o,d-T),m=Math.max(m,d+T),u=Math.min(u,x-T),h=Math.max(h,x+T),l=Math.min(l,p-(M?.11:0)),f=Math.max(f,p+(M?3:A>2?.5:0));for(let F=0;F<6;F++)r[t++]=e[c+F]}s.push({first:i,count:t/6-i,x:(o+m)/2,y:(l+f)/2,z:(u+h)/2,rx:(m-o)/2,ry:(f-l)/2,rz:(h-u)/2})}return{data:r,sectors:s}}function de(e,a,r){let t=0,s=0;for(const n of e)a.intersects(n.x,n.y,n.z,n.rx,n.ry,n.rz)?(s||(t=n.first),s+=n.count):s&&(r(t,s),s=0);s&&r(t,s)}function Oe(e,a,r){const t=Te*e/(2*a*Math.tan(r*Math.PI/360));return{physical:t,radius:t}}function Ve(e,a,r,t,s,n,i){const o=fe(a,r,t,s);if(!o||o.depth<.8)return;const{x:l,y:u,depth:m}=o,{radius:f}=Oe(s,m,n);e.save();const h=Math.max(0,Math.min(1,(r[1]-.7)/1.8));if(h&&i){const c=fe(a,i,t,s);if(c){const d=c.x-l,p=c.y-u,x=Math.hypot(d,p);if(x>f){const A=Math.min(1,f*6/x),M=l+A*d,T=u+A*p,F=e.createLinearGradient(l,u,M,T);F.addColorStop(0,"#fffce3"),F.addColorStop(1,"#fffce300"),e.globalAlpha=.48*h,e.lineWidth=f*1.18,e.strokeStyle=F,e.beginPath(),e.moveTo(l,u),e.lineTo(M,T),e.stroke()}}}e.globalAlpha=Math.min(1,Math.max(0,(5.4-f)/2.25)),e.translate(l,u),e.beginPath(),e.arc(0,0,f,0,Math.PI*2),e.clip(),e.lineWidth=Math.min(.85,f*.32),e.strokeStyle="#102220",e.stroke();const b=e.createRadialGradient(-.3*f,-.4*f,.08*f,0,0,f);b.addColorStop(0,"#ffffff"),b.addColorStop(.63,"#fffef0"),b.addColorStop(1,"#bdc9ca"),e.fillStyle=b,e.fill(),e.rotate((r[0]+.52*r[2])*2.5),e.fillStyle="#253445",e.beginPath();for(let c=0;c<5;c++)e.lineTo((.28+.35*Math.cos(c*1.257))*f,.35*Math.sin(c*1.257)*f);e.fill(),e.restore()}function We(e,a,r){const t=r(e,`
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
    }`),s=e.getAttribLocation(t,"aPosition"),n=e.getUniformLocation(t,"camera"),i=e.createTexture(),o=e.createFramebuffer(),l=e.createRenderbuffer();let u=0,m=0;const f=e.getUniformLocation(a,"uScreen");return e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uDepth"),4),{draw(h,b){const c=e.drawingBufferWidth,d=e.drawingBufferHeight;if(e.bindFramebuffer(e.FRAMEBUFFER,o),u!==Math.ceil(c*.6)||m!==Math.ceil(d*.6)){u=Math.ceil(c*.6),m=Math.ceil(d*.6),e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,i),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,u,m,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const p of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,p,e.NEAREST);for(const p of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,p,e.CLAMP_TO_EDGE);if(e.bindRenderbuffer(e.RENDERBUFFER,l),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,u,m),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,l),e.activeTexture(e.TEXTURE0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw e.bindFramebuffer(e.FRAMEBUFFER,null),new Error("Memória insuficiente para a iluminação do complexo")}e.viewport(0,0,u,m),e.clearColor(1,1,1,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(t),e.uniformMatrix4fv(n,!1,h),e.vertexAttribPointer(s,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(s),b(),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(a),e.uniform2f(f,c,d)},dispose(){e.deleteTexture(i),e.deleteProgram(t),e.deleteFramebuffer(o),e.deleteRenderbuffer(l)}}}function qe(e,a){const r=new Uint8Array(1048576),t=e.createTexture();let s=43081;const n=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<4;i++){const o=[8,32,128,512][i],l=Float32Array.from({length:o*o},n),u=m=>m*m*(3-2*m);for(let m=0;m<512;m++){const f=m/512*o,h=Math.floor(f),b=(h+1)%o,c=u(f-h);for(let d=0;d<512;d++){const p=d/512*o,x=Math.floor(p),A=(x+1)%o,M=u(p-x),T=l[h*o+x]*(1-M)+l[h*o+A]*M,F=l[b*o+x]*(1-M)+l[b*o+A]*M;r[(m*512+d)*4+i]=255*(T+(F-T)*c)}}}return e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,512,512,0,e.RGBA,e.UNSIGNED_BYTE,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.generateMipmap(e.TEXTURE_2D),e.uniform1i(e.getUniformLocation(a,"uNoise"),5),e.activeTexture(e.TEXTURE0),t}function He(e,a,r,t){const s=Math.min(t?3584:2048,e.getParameter(e.MAX_TEXTURE_SIZE),e.getParameter(e.MAX_RENDERBUFFER_SIZE)),n=r(e,`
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
    }`),i=e.getAttribLocation(n,"aPosition"),o=e.createTexture(),l=e.createFramebuffer(),u=e.createRenderbuffer();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,s,s,0,e.RGBA,e.UNSIGNED_BYTE,null);for(const f of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,f,e.NEAREST);for(const f of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,f,e.CLAMP_TO_EDGE);e.bindRenderbuffer(e.RENDERBUFFER,u),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT16,s,s),e.bindFramebuffer(e.FRAMEBUFFER,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,o,0),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,u);const m=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),!m)throw e.deleteRenderbuffer(u),e.deleteFramebuffer(l),e.deleteTexture(o),e.deleteProgram(n),new Error("Memória insuficiente para as sombras do complexo");return e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uSun"),3),e.uniform1f(e.getUniformLocation(a,"uPixel"),1/s),{bake(f,h){const{x:b,z:c}=h==="day"?{x:.91,z:-.26}:me[h];e.bindFramebuffer(e.FRAMEBUFFER,l),e.viewport(0,0,s,s),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(n),e.uniform2f(e.getUniformLocation(n,"uSlope"),b,c),e.vertexAttribPointer(i,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(i),e.drawArrays(e.TRIANGLES,0,f),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(a),e.uniform2f(e.getUniformLocation(a,"uSlope"),b,c)},dispose(){e.deleteRenderbuffer(u),e.deleteFramebuffer(l),e.deleteTexture(o),e.deleteProgram(n)}}}const Ye=`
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
  float ao=cavities();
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
`;function je(e){const a=[];for(let r=0;r<e.length;r+=18){const t=-e[r+3];if(t<6||e[r+16]!==1)continue;const s=t-Math.floor(t);a.push({x:e[r],y:e[r+1],z:e[r+2],seed:s,variant:(t>=8?8:0)+Math.floor(s*8)})}return a}const ce=72;class $e{constructor(a){te(this,"visible",[]);te(this,"counts",new Uint16Array(16));te(this,"groups",Array.from({length:16},()=>new Float32Array(ce*4)));this.seats=a}select(a,r){const t=a.matrix,s=r*.5*Math.hypot(t[1],t[5],t[9]);let n=Math.min(38,1.8*s/30);this.visible.length=0,this.counts.fill(0);for(const i of this.seats){const{x:o,y:l,z:u}=i,m=t[3]*o+t[7]*l+t[11]*u+t[15]+i.seed*.67;m>=n||!a.intersects(o,l+1.34,u,.93,1.5,.93)||this.visible.push({seat:i,depth:m})}this.visible.length>ce&&(this.visible.sort((i,o)=>i.depth-o.depth),n=this.visible[ce].depth-.001);for(const{seat:i,depth:o}of this.visible){if(o>=n)continue;const{x:l,y:u,z:m,seed:f,variant:h}=i,b=this.groups[h],c=4*this.counts[h]++;b[c]=l,b[c+1]=u,b[c+2]=m,b[c+3]=f}return n}}function Je(e,a){const r=new ue,t=Ae(e,a),s=V(t.shirt),n=V(t.ink),i=V(t.skin),o=V(t.hair),l=V(a%2?"#303c56":"#1f283c"),u=V("#fff5e5"),m=V("#191720"),f=a%3===0,h=a===0||a===4||a===6,b=(c,d,p,x,A,M)=>{r.quad([c,d,p],[c+x,d,p],[c+x,d+A,p],[c,d+A,p],M,!0)};for(const c of[-1,1]){const d=[c*.147,.092,c*.074],p=[c*.13,.48,.05+c*.046];r.limb([c*.11,.91,0],p,.115,.083,l,6),r.limb(p,d,.085,.06,a===5?i:l,5),r.beam(d,[d[0],.07,d[2]+.175],.078,a%3?u:m,.066)}if(r.limb([0,.824,0],[0,1.371,0],.199,.237,s,9),r.limb([0,.835,0],[0,.87,0],.21,.21,n,9),a%3===0&&b(-.049,.87,.233,.098,.49,n),a%3===1&&b(-.19,1.14,.227,.38,.086,n),r.limb([0,1.33,0],[0,1.55,0],.091,.077,i,6),r.ellipsoid([0,1.594,.038],[.142,.177,.15],i,9,6),r.ellipsoid([0,1.68,.003],[.156,.117,.158],f?s:o,9,5),f&&r.beam([0,1.693,.076],[0,1.67,.266],.082,s,.028,6),a===4||a===7)for(const c of[-1,1])r.ellipsoid([c*.114,1.615,-.059],[.067,.149,.104],o,6,4);(a===3||a===5||a===7)&&r.ellipsoid([0,1.49,.087],[.112,.078,.091],o,7,4);for(const c of[-1,1])r.beam([0,1.265,.24],[c*.097,1.39,.16],.015,n,.018,4),r.ellipsoid([c*.054,1.601,.176],[.013,.012,.012],m,5,3),r.beam([c*.055,1.564,.173],[c*.1,1.564,.143],.012,c>0?n:s,.011,4);(a===1||a===6)&&r.beam([-.107,1.602,.177],[.107,1.602,.177],.03,m,.03,6),r.ellipsoid([0,1.54,.178],[.037,.025,.013],V("#552423"),6,3),b(-.026,1.541,.193,.052,.012,u),b(-.103,1.24,.235,.05,.062,a%2?n:V("#ffda4b"));for(const c of[-1,1]){const d=r.vertices.length,p=[c*.205,1.354,0],x=[c*.318,1.651,.109],A=[c*(h?.33:.216),1.963,.18];r.limb(p,[c*.274,1.526,.067],.104,.093,s,7),r.limb([c*.261,1.5,.052],[c*.274,1.53,.065],.095,.094,n,6),r.limb([c*.273,1.512,.063],x,.069,.063,i,6),r.limb(x,A,.068,.044,i,6),r.ellipsoid(A,[.069,.08,.063],i,6,4);const M=h?3:c===1?6:9;for(let T=d+3;T<r.vertices.length;T+=6)r.vertices[T]+=M}if(h){const c=r.vertices.length;b(-.39,1.915,.233,.78,.128,V(e));for(let d=0;d<6;d++)b(-.369+d*.135,1.915,.237,.048,.128,V(t.trim));for(const d of[-1,1])b(d*.383-.021,1.835,.24,.042,.095,n);for(let d=c+3;d<r.vertices.length;d+=6)r.vertices[d]+=3}return r.floats()}const Ze=`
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
}`,Ke=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;function Qe(e,a){const r=a(e,Ze,Ke),t=e.getExtension("ANGLE_instanced_arrays"),s=e.getAttribLocation(r,"aLocal"),n=e.getAttribLocation(r,"aPaint"),i=e.getAttribLocation(r,"aSeat"),o=e.getUniformLocation(r,"uCamera"),l=e.getUniformLocation(r,"uTime"),u=e.getUniformLocation(r,"uReaction"),m=e.getUniformLocation(r,"uExposure"),f=e.createBuffer(),h=new Map;let b="";const c=()=>{for(const d of h.values())e.deleteBuffer(d.buffer);h.clear()};return{draw(d,p,x,A,M,T,F){if(d.counts.some(Boolean)){b!==x+A&&(c(),b=x+A),e.useProgram(r),e.uniformMatrix4fv(o,!1,p.matrix),e.uniform1f(l,M),e.uniform1f(m,F),e.enableVertexAttribArray(s),e.enableVertexAttribArray(n),t&&f?(e.enableVertexAttribArray(i),t.vertexAttribDivisorANGLE(i,1)):e.disableVertexAttribArray(i);for(let R=0;R<16;R++){const L=d.counts[R];if(!L)continue;let C=h.get(R);if(!C){const y=e.createBuffer();if(!y)throw new Error("Modelo de torcida indisponível");const E=Je(R<8?x:A,R%8);e.bindBuffer(e.ARRAY_BUFFER,y),e.bufferData(e.ARRAY_BUFFER,E,e.STATIC_DRAW),C={buffer:y,count:E.length/6},h.set(R,C)}e.uniform1f(u,Math.max(0,R<8?T:-T)),e.bindBuffer(e.ARRAY_BUFFER,C.buffer),e.vertexAttribPointer(s,3,e.FLOAT,!1,24,0),e.vertexAttribPointer(n,3,e.FLOAT,!1,24,12);const z=d.groups[R];if(t&&f)e.bindBuffer(e.ARRAY_BUFFER,f),e.bufferData(e.ARRAY_BUFFER,z.subarray(0,L*4),e.STREAM_DRAW),e.vertexAttribPointer(i,4,e.FLOAT,!1,16,0),t.drawArraysInstancedANGLE(e.TRIANGLES,0,C.count,L);else for(let y=0;y<L*4;y+=4)e.vertexAttrib4f(i,z[y],z[y+1],z[y+2],z[y+3]),e.drawArrays(e.TRIANGLES,0,C.count)}t&&f&&t.vertexAttribDivisorANGLE(i,0),e.disableVertexAttribArray(i),e.disableVertexAttribArray(s),e.disableVertexAttribArray(n)}},dispose(){c(),e.deleteBuffer(f),e.deleteProgram(r)}}}const et=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aJointNormal;
uniform mat4 uCamera;
uniform mat4 uBones[${Me}];
uniform float uExposure;
uniform vec3 uSky;
varying vec3 vColor;
void main(){
  mat4 bone=uBones[int(aJointNormal.x)];
  gl_Position=uCamera*(bone*vec4(aPosition,1.));
  vec3 n=mat3(bone)*aJointNormal.yzw;
  float shade=length(n)>.0001?.86+.23*dot(normalize(n),vec3(-.52,.87,-.34)):1.;
  vColor=mix(aColor*shade*uExposure,uSky,smoothstep(170.,535.,gl_Position.w)*.73);
}`,tt=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.);}
`;class be{constructor(a,r){te(this,"models",new Map);this.create=a,this.release=r}get(a){const r=this.models.get(a.key);if(r!==void 0)return this.models.delete(a.key),this.models.set(a.key,r),r;const t=this.create(_e(a.appearance));if(this.models.size>=96){const[s,n]=this.models.entries().next().value;this.release(n),this.models.delete(s)}return this.models.set(a.key,t),t}dispose(){for(const a of this.models.values())this.release(a);this.models.clear()}}function ot(){let e=new Float32Array(0);const a=new be(r=>r,()=>{});return{bake(r){const t=r.map(i=>a.get(i)),s=t.reduce((i,o)=>i+o.length/re*6,0);e.length<s&&(e=new Float32Array(Math.ceil(s*1.2)));let n=0;for(let i=0;i<r.length;i++)n=Fe(e,t[i],r[i].pose,n);return e.subarray(0,n)},dispose:()=>a.dispose()}}function at(e,a){const r=new be(m=>{const f=e.createBuffer();if(!f)throw new Error("Buffer de atleta indisponível");return e.bindBuffer(e.ARRAY_BUFFER,f),e.bufferData(e.ARRAY_BUFFER,m,e.STATIC_DRAW),{buffer:f,count:m.length/re}},m=>e.deleteBuffer(m.buffer)),t=e.getUniformLocation(a,"uCamera"),s=e.getUniformLocation(a,"uBones[0]"),n=e.getUniformLocation(a,"uSky"),i=e.getUniformLocation(a,"uExposure"),o=e.getAttribLocation(a,"aPosition"),l=e.getAttribLocation(a,"aColor"),u=e.getAttribLocation(a,"aJointNormal");return{draw(m,f,h,b){e.useProgram(a),e.uniformMatrix4fv(t,!1,f),e.uniform3f(n,...h),e.uniform1f(i,b),e.enableVertexAttribArray(o),e.enableVertexAttribArray(l),e.enableVertexAttribArray(u);for(const c of m){const{buffer:d,count:p}=r.get(c);e.bindBuffer(e.ARRAY_BUFFER,d),e.vertexAttribPointer(o,3,e.FLOAT,!1,re*4,0),e.vertexAttribPointer(l,3,e.FLOAT,!1,re*4,12),e.vertexAttribPointer(u,4,e.FLOAT,!1,re*4,24),e.uniformMatrix4fv(s,!1,c.pose),e.drawArrays(e.TRIANGLES,0,p)}e.disableVertexAttribArray(u),e.disableVertexAttribArray(l),e.disableVertexAttribArray(o)},dispose(){r.dispose(),e.deleteProgram(a)}}}function rt(e,a){try{return at(e,a(e,et,tt))}catch(r){return console.warn("Animação 3D por CPU",r),ot()}}const nt=`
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
}`,it=`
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
#ifdef CAMPUS
${Ye}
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
  #ifdef CAMPUS
  if(vColor.r>=0.){
    gl_FragColor=vec4(grade(rgb,vWorld,night),1.);
    return;
  }
  #endif
  float fog=smoothstep(170.0,535.0,vDepth)*.73;
  gl_FragColor = vec4(mix(rgb * uExposure, uSky,fog), 1.0);
}`;function st(e,a,r){const{x:t,z:s}=me[a],n=document.createElement("canvas");n.width=n.height=1024;const i=n.getContext("2d"),o=r?8:2,l=r?512:420,u=r?512:460;i.setTransform(o,0,0,o,l,u),i.beginPath();let m=0;for(let f=0;f<e.length;f+=18){if(e[f+3]<0||e[f+1]<.4&&e[f+7]<.4&&e[f+13]<.4||Math.abs(e[f])>(r?105:290)||Math.abs(e[f+2])>(r?105:270))continue;const h=e[f]+e[f+1]*t,b=e[f+2]+e[f+1]*s,c=e[f+6]+e[f+7]*t,d=e[f+8]+e[f+7]*s,p=e[f+12]+e[f+13]*t,x=e[f+14]+e[f+13]*s,A=(c-h)*(x-b)<(d-b)*(p-h);i.moveTo(h,b),A?(i.lineTo(p,x),i.lineTo(c,d)):(i.lineTo(c,d),i.lineTo(p,x)),i.closePath(),++m===160&&(i.fill(),i.beginPath(),m=0)}return i.fill(),{mask:n,scale:o,ox:l,oz:u}}function ct(e){const a=e.createTexture();e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,a);const r=new Uint8ClampedArray(512*512);let t=73;const s=()=>(t=Math.imul(t,1664525)+1013904223>>>0,t>>>24);for(let n=0;n<r.length;n++)r[n]=83+s()*.35;for(let n=0;n<76e3;n++){const i=s()*2+(s()&1),o=s()*2+(s()&1),l=(s()-128)/225,u=2+(s()&3),m=(s()-128)*.77;for(let f=0;f<u;f++){const h=(o+f&511)*512+(i+Math.round(l*f)&511);r[h]+=m*(1-.5*f/u)}}return e.texImage2D(e.TEXTURE_2D,0,e.LUMINANCE,512,512,0,e.LUMINANCE,e.UNSIGNED_BYTE,new Uint8Array(r.buffer)),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),a}function ft(e,a,r){const t=e.createShader(a);if(!t)throw new Error("Shader indisponível");if(e.shaderSource(t,r),e.compileShader(t),!e.getShaderParameter(t,e.COMPILE_STATUS)){const s=e.getShaderInfoLog(t);throw e.deleteShader(t),new Error(s||"Shader inválido")}return t}function ae(e,a,r){const t=e.createProgram();if(!t)throw new Error("Programa 3D indisponível");try{for(const[s,n]of[[e.VERTEX_SHADER,a],[e.FRAGMENT_SHADER,r]]){const i=ft(e,s,n);e.attachShader(t,i),e.deleteShader(i)}if(e.linkProgram(t),!e.getProgramParameter(t,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(t)||"Programa 3D inválido");return t}catch(s){throw e.deleteProgram(t),s}}function ut(e,a=!1){const r={alpha:!1,antialias:!0,depth:!0,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"},t=e.getContext("webgl",r)??e.getContext("webgl",{alpha:!1,antialias:!1,depth:!0,stencil:!1,preserveDrawingBuffer:!1})??e.getContext("experimental-webgl",r);if(!t)throw new Error("WebGL indisponível");const s=e.dataset.cameraFocus!==void 0,i=(s&&t.getExtension("OES_standard_derivatives")?`#extension GL_OES_standard_derivatives : enable
#define NORMALS 1
`:"")+(s?`#define CAMPUS 1
`:""),o=ae(t,nt,i+it),l=s?He(t,o,ae,a):null,u=l?We(t,o,ae):null,m=l?qe(t,o):null,f=t.getUniformLocation(o,"uEye"),h=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE)),b=s&&t.getExtension("WEBGL_debug_renderer_info"),c=!!b&&!/swiftshader|llvmpipe|software/i.test(t.getParameter(b.UNMASKED_RENDERER_WEBGL));let d,p,x;const A=t.getUniformLocation(o,"uFanDepth");let M=[];const T=t.createBuffer(),F=t.createBuffer();if(!T||!F)throw t.deleteBuffer(T),t.deleteBuffer(F),t.deleteProgram(o),new Error("Buffer 3D indisponível");const R=t.getAttribLocation(o,"aPosition"),L=t.getAttribLocation(o,"aColor"),C=t.getUniformLocation(o,"uCamera"),z=t.getUniformLocation(o,"uSky"),y=t.getUniformLocation(o,"uExposure"),E=t.getUniformLocation(o,"uShadowMap"),Y=t.createTexture();t.bindTexture(t.TEXTURE_2D,Y),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.useProgram(o),t.uniform1i(t.getUniformLocation(o,"uShadows"),0);const w=t.getUniformLocation(o,"uTime"),B=t.getUniformLocation(o,"uCheer"),W=t.createTexture(),j=t.getParameter(t.MAX_TEXTURE_SIZE);t.uniform1i(t.getUniformLocation(o,"uFans"),1);const J=ct(t);t.uniform1i(t.getUniformLocation(o,"uGrass"),2),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let N="";t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL);let K=null,_=0;function X(S){t.bindBuffer(t.ARRAY_BUFFER,S),t.vertexAttribPointer(R,3,t.FLOAT,!1,24,0),t.vertexAttribPointer(L,3,t.FLOAT,!1,24,12)}function Q(S,k=S.length/6){X(F),S.byteLength>_&&(_=Math.ceil(S.byteLength*1.15),t.bufferData(t.ARRAY_BUFFER,_,t.DYNAMIC_DRAW)),t.bufferSubData(t.ARRAY_BUFFER,0,S),t.drawArrays(t.TRIANGLES,0,k),k<S.length/6&&(t.depthMask(!1),t.drawArrays(t.TRIANGLES,k,S.length/6-k),t.depthMask(!0))}return{maxDimension:h,animatedCity:c,draw(S,k,P,v,I,U=0,D=0,q="#be2738",G="#2863ab",ie=390,ne="day",se=[0,0,0]){const O=S.matrix;if(t.useProgram(o),t.enableVertexAttribArray(R),t.enableVertexAttribArray(L),N!==q+G){t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,W);const $=j>=2048&&e.width>=1280?2048:1024;t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Pe(q,G,$)),t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.activeTexture(t.TEXTURE0),N=q+G}if(t.uniform1f(w,U),t.uniform1f(B,D),K!==k){t.bindBuffer(t.ARRAY_BUFFER,T);const $=Xe(k);if(M=$.sectors,t.bufferData(t.ARRAY_BUFFER,$.data,t.STATIC_DRAW),l)X(T),l.bake($.data.length/6,ne),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4));else{const{mask:Z,scale:pe,ox:Ee,oz:xe}=st(k,ne,!!P&&"athletes"in P);t.uniform3f(E,Ee/Z.width,xe/Z.height,pe/Z.width),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Z)}t.generateMipmap(t.TEXTURE_2D);const ee=je(k);if(x=void 0,ee.length)try{p??(p=Qe(t,ae)),x=new $e(ee)}catch(Z){console.warn("Torcida em recortes animados",Z)}K=k}u&&(X(T),u.draw(O,()=>de(M,S,($,ee)=>t.drawArrays(t.TRIANGLES,$,ee))),t.uniform3f(f,...se)),t.viewport(0,0,e.width,e.height),t.clearColor(...v,1),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.uniformMatrix4fv(C,!1,O),t.uniform3f(z,...v),t.uniform1f(y,I),t.uniform1f(A,(x==null?void 0:x.select(S,ie))??-1e4),X(T),de(M,S,($,ee)=>t.drawArrays(t.TRIANGLES,$,ee));const H=P instanceof Float32Array?P:P==null?void 0:P.dynamic;H!=null&&H.length&&(t.enable(t.BLEND),Q(H,P&&"opaqueCount"in P?P.opaqueCount:void 0),t.disable(t.BLEND)),x&&p&&p.draw(x,S,q,G,U,D,I),P&&"athletes"in P&&P.athletes.length&&(d??(d=rt(t,ae)),"draw"in d?d.draw(P.athletes,O,v,I):(t.useProgram(o),t.enableVertexAttribArray(R),t.enableVertexAttribArray(L),Q(d.bake(P.athletes))))},dispose(){var S;try{u==null||u.dispose(),t.deleteTexture(m),l==null||l.dispose(),p==null||p.dispose(),d==null||d.dispose(),t.deleteTexture(J),t.deleteTexture(W),t.deleteTexture(Y),t.deleteBuffer(T),t.deleteBuffer(F),t.deleteProgram(o),e.isConnected||(S=t.getExtension("WEBGL_lose_context"))==null||S.loseContext()}catch{}}}}const lt={day:"#b3cbc7",dusk:"#978d95",night:"#1c3041"};function dt(e,a,r,t){const s=Math.max(e,a),n=Math.min(e,a),i=r?Math.min(3840/s,2160/n):Math.min(Math.max(1,window.devicePixelRatio||1),1920/s,1080/n);return Math.min(i,t/s)}function ve(e){const a=g.useRef(null),r=g.useRef(null),t=g.useRef([]),s=g.useRef(e);return s.current=e,g.useEffect(()=>{const n=a.current,i=r.current;if(!n||!i)return;const o=i.getContext("2d");if(!o){s.current.onUnavailable();return}let l;try{l=ut(n,e.ultra)}catch(y){console.error(y),s.current.onUnavailable();return}let u=0,m=!0,f=!1,h=-100,b=1,c=1,d=1,p,x=-1,A;const M=window.matchMedia("(prefers-reduced-motion: reduce)");let T=0,F=0;const R=()=>{const y=n.getBoundingClientRect();c=Math.max(1,y.width),d=Math.max(1,y.height),b=e.clock?Math.min(1.35,window.devicePixelRatio||1):dt(c,d,!!e.ultra,l.maxDimension),!(n.width===Math.round(c*b)&&n.height===Math.round(d*b)&&i.width===n.width&&i.height===n.height&&!m)&&(n.width=i.width=Math.round(c*b),n.height=i.height=Math.round(d*b),m=!0)},L=y=>{y.preventDefault(),f=!0,s.current.onUnavailable()};n.addEventListener("webglcontextlost",L);const C=typeof ResizeObserver<"u"?new ResizeObserver(R):null;C==null||C.observe(n),window.addEventListener("resize",R),R();const z=y=>{var W,j,J,N,K;if(f)return;u=requestAnimationFrame(z);const E=s.current,Y=((j=(W=E.clock)==null?void 0:W.current)==null?void 0:j.cursor)??0,w=(N=(J=E.clock)==null?void 0:J.current)==null?void 0:N.frames;!E.clock&&y-h>260&&h>0&&y-h<3e3&&F++;const B=!!E.ambient&&!M.matches&&(!!E.clock||l.animatedCity&&F<3);if(!(document.hidden||y-h<(E.clock?30:120)||!B&&!m&&p===E.revision&&x===Y&&A===w)){B&&(T+=Math.min(90,Math.max(0,y-h))/1e3),h=y,m=!1,p=E.revision,x=Y,A=w;try{const _=E.frame({width:c,height:d,ambientTime:T,time:y/1e3}),X=ke(_.eye,_.target,c/d,_.fov),Q=new ze(X);l.draw(Q,E.world,((K=_.actors)==null?void 0:K.call(_,Q))??_.dynamic??null,V(lt[E.light]),E.light==="night"?.91:E.light==="dusk"?.98:1.05,T,_.cheer,_.home,_.away,d,E.light,_.eye),o.setTransform(b,0,0,b,0,0),o.clearRect(0,0,c,d),_.ball&&Ve(o,X,_.ball,c,d,_.fov,M.matches?void 0:_.trail);const S=_.labels.flatMap(v=>{const I=fe(X,v.at,c,d);return I?[{...I,...v}]:[]}).sort((v,I)=>I.depth-v.depth),k=[],P=[];o.textAlign="center",o.textBaseline="middle";for(const v of S){if(v.x<5||v.x>c-5||v.y<11||v.y>d-7)continue;if(!v.text){v.select&&k.push({key:v.key,x:v.x,y:v.y});continue}if(v.shirt){const H=v.y-11;H>8&&(o.font="900 11px system-ui",o.lineWidth=2.8,o.lineJoin="round",o.strokeStyle="#07121c",o.strokeText(v.text,v.x,H),o.fillStyle=v.tone??"#fff",o.fillText(v.text,v.x,H)),v.select&&k.push({key:v.key,x:v.x,y:v.y});continue}const I=E.cameraFocus!==void 0&&d<350,U=I?void 0:v.detail;o.font=I?"750 10px system-ui":"750 12px system-ui";const D=Math.max(o.measureText(v.text).width,U?48:0)+(I?12:18),q=U?33:I?18:16,G=Math.min(c-D/2-1,Math.max(D/2+1,v.x)),ie=I?[0,-22,22,-44,44,-66,66]:U?[0,-30,30,-51,51]:[0,-17,17,-34],ne=I?6:U?32:0,se=v.detail?39:0,O=ie.map(H=>v.y+H).find(H=>{const $=H-q/2,ee=H+q/2;return $>=ne&&ee<=d-se&&!P.some(Z=>Z.left<G+D/2+3&&Z.right>G-D/2-3&&Z.top<ee+3&&Z.bottom>$-3)});if(O===void 0){v.select&&k.push({key:v.key,x:v.x,y:v.y});continue}P.push({left:G-D/2,top:O-q/2,right:G+D/2,bottom:O+q/2}),v.select&&k.push({key:v.key,x:G,y:O}),Math.abs(O-v.y)>8&&v.detail&&(o.strokeStyle="#a4c9c1",o.lineWidth=.75,o.beginPath(),o.moveTo(v.x,v.y),o.lineTo(G,O),o.stroke()),o.fillStyle="#0a1922ed",o.beginPath(),typeof o.roundRect=="function"?o.roundRect(G-D/2,O-q/2,D,q,5):o.rect(G-D/2,O-q/2,D,q),o.fill(),o.strokeStyle=v.tone??"#6d9899",o.lineWidth=.8,o.stroke(),o.fillStyle="#fff",o.fillText(v.text,G,O-(U?6:0)),U&&(o.font="600 10px system-ui",o.fillStyle=v.tone??"#c8e4e2",o.fillText(U,G,O+7))}t.current=k}catch(_){console.error(_),f=!0,cancelAnimationFrame(u),s.current.onUnavailable()}}};return u=requestAnimationFrame(z),()=>{cancelAnimationFrame(u),C==null||C.disconnect(),window.removeEventListener("resize",R),n.removeEventListener("webglcontextlost",L),l.dispose()}},[e.ultra]),oe.jsxs(oe.Fragment,{children:[oe.jsx("canvas",{ref:a,className:"venue3d-world","aria-label":e.label,"data-camera-focus":e.cameraFocus,onClick:e.onSelect?n=>{var f;const i=n.currentTarget.getBoundingClientRect(),o=n.clientX-i.left,l=n.clientY-i.top;let u="",m=26;for(const h of t.current){const b=Math.hypot(h.x-o,h.y-l);b<m&&(m=b,u=h.key)}u&&((f=e.onSelect)==null||f.call(e,u))}:void 0}),oe.jsx("canvas",{ref:r,className:"venue3d-labels","aria-hidden":"true"})]})}function bt({ultra:e=!1,photo:a=!1,project:r,preview:t,plan:s,light:n,matchday:i,angle:o,zoom:l,selected:u,onSelect:m,onUnavailable:f}){const h=le.indexOf(r),b=t&&h>=0?le[h]:void 0,c=g.useMemo(()=>{try{return he(s,n,i?72:0,!1,{ghost:b})}catch(p){return console.error(p),null}},[s,n,i,b]),d=g.useMemo(()=>Ie(s),[s]);return g.useEffect(()=>{c||f()},[c,f]),c?oe.jsx(ve,{label:"Complexo esportivo em 3D",cameraFocus:u??"overview",light:n,world:c,ultra:e,ambient:!e&&!a&&!u,revision:`${s.id}/${c.length}/${n}/${i}/${o}/${l}/${u}/${r}/${t}/${a}/${JSON.stringify(s)}`,frame:({width:p,height:x,ambientTime:A})=>{const M=new ue;ge(M,A,n);const T=u||a?[]:d.map(w=>({key:w.key,at:w.at,text:{training:"CT",youthAcademy:"Base",hospital:"Médico",scoutingLab:"Olheiros"}[w.key]??w.name,detail:w.progress.remaining?"Em obra":`Nível ${w.progress.level}`,tone:w.progress.remaining?"#ffd58a":void 0,select:!0})),F=p/x,R=Ge(u),L=[-.25,.24,.69][o]??0,C=u==="stadium"?121:u?49:172,z=u?1.36:1.89,y=C*[1.19,1,.81][l]*Math.min(2.3,Math.max(1,z/F));if(!u&&(R[0]=42,R[1]=2,R[2]=-5.5,F<.9)){const w=182*[1.1,1,.86][l]*Math.max(1,.65/F),B=[1.48,1.73,2.02][o];return{eye:[42+Math.sin(B)*w,1.25*w,-5.5+Math.cos(B)*w],target:R,fov:Math.max(49,Math.min(75,32/F)),dynamic:M.floats(),home:s.primary,labels:T}}let E=[R[0]+Math.sin(L)*y,R[1]+y*(u&&u!=="stadium"?.7:.94),R[2]+Math.cos(L)*y],Y=u?46:40;if(u==="training"){const w=[.26,-.14,-.34][o],B=[52,42,28][l]*Math.max(1,1.34/F);R[0]=97.3,R[1]=3.35,R[2]=-60,E=[97.3+w*B,3.35+B*.28,-60-B],Y=40}if(h>=0){const w=[0,1,0,-1][h],B=[-1,0,1,0][h],W=[-.215,.03,.31][o],j=(h%2?58:74)*[1.13,1,.8][l],J=h%2?60:42;R[0]=w*J,R[1]=10.6,R[2]=B*J,E=[w*(J-j)-B*j*W,9.4+o*1.3,B*(J-j)+w*j*W],Y=Math.min(80,Math.max(39,70/F))}return{eye:E,target:R,fov:Y,dynamic:M.floats(),home:s.primary,labels:T}},onSelect:p=>m(p),onUnavailable:f},e?"4k":"auto"):null}function vt({celebration:e,match:a,plan:r,light:t,playback:s,view:n,selectedId:i,onSelect:o,onUnavailable:l}){var F;const u=g.useMemo(()=>new Ue,[]),m=g.useRef({at:0,level:0}),f=g.useRef(null),h=g.useRef({home:a.homeGoals,away:a.awayGoals,start:-10,side:0}),b=((F=a.matchConditions)==null?void 0:F.occupancy)??Math.round((a.attendance??0)/Math.max(1,r.capacity)*100),c=g.useMemo(()=>{try{return he(r,t,b,!0)}catch{return null}},[r,t,b]);g.useEffect(()=>{c||l()},[c,l]);const{homePlayers:d,awayPlayers:p}=a,x=g.useMemo(()=>we({homePlayers:d,awayPlayers:p}),[d,p]),A=V(a.homeColor),M=V(a.awayColor),T=g.useMemo(()=>({match:a,view:n,selectedId:i,world:c}),[a,n,i,c]);return c?oe.jsx(ve,{label:"Campo do jogo em 3D",world:c,light:t,ambient:!0,clock:s,revision:T,frame:({width:R,height:L,ambientTime:C,time:z})=>{const y=h.current;(a.homeGoals!==y.home||a.awayGoals!==y.away)&&(y.side=a.homeGoals>y.home?1:a.awayGoals>y.away?-1:0,y.start=C,y.home=a.homeGoals,y.away=a.awayGoals);const E=Se(a,s.current,x),Y=Ce(m.current.level,E.danger,C-m.current.at);m.current={at:C,level:Y};const w=C>0?y.side*Math.max(0,Math.min(1,(y.start+6-C)/2))||Y:0,B=e==null?void 0:e.current,W=B&&De(E,B,R/L);(W||n!=="tv")&&(f.current=null);const j=U=>{const D=new ue;return Be(D,C,w,r.primary,a.awayColor,b,U),W||Ne(D,E.ball,E.time,A,M,U,t),u.prepare(E,A,M,x,D,t,U,L)};if(W)return{...W,labels:[],actors:j,cheer:B.goal.teamSide==="home"?1:-1,home:r.primary,away:a.awayColor};const J=E.carrier||i,N=n==="tv"?Le(E.ball,R/L,z,f.current,E.danger):null;f.current=(N==null?void 0:N.state)??null;const K=n==="opposite",_=n!=="arena",X=n==="close"||K,Q=_?E.ball[0]*(X?1:.81):0,S=_?E.ball[2]*(X?1:.6):0,k=[Q,X?Math.max(.85,E.ball[1]*.65):0,S],P=Math.max(1,1.24/(R/L)),v=Math.min(13*P,40-(K?-S:S)),I=X?[Math.min(55,Q+6),Math.hypot(7.5*P,13*P-v),S+(K?-v:v)]:_?[Math.min(56,Q+17),26*P,Math.min(47,S+38*P)]:[15,70*P,78*P];return{target:(N==null?void 0:N.target)??k,eye:(N==null?void 0:N.eye)??I,ball:E.ball,trail:E.trail,fov:(N==null?void 0:N.fov)??(_&&!X?48:49),actors:j,cheer:w,home:r.primary,away:a.awayColor,labels:[...E.people.map(U=>{var D;return{key:U.id,at:[U.x,(((D=x.get(U.id))==null?void 0:D.stature)??1.8)+.18+(U.jump??0),U.z],shirt:!0,text:U.id===J&&U.number?String(U.number):"",tone:U.team==="official"?"#edef77":U.id===E.carrier?"#f9ce6a":"#a4dade",select:U.team!=="official"}}),{key:"var",at:[0,3.9,36.4],text:E.reviewing?"VAR · revisão":"VAR",tone:E.reviewing?"#ffcd67":"#8ba7af"}]}},onSelect:o,onUnavailable:l}):null}export{bt as C,vt as M};

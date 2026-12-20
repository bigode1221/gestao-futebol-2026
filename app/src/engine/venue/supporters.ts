import { Mesh, color, tint, type V3 } from './mesh';

const contrast=(hex:string)=>{
  const [r,g,b]=color(hex);
  return r*.3+g*.6+b*.1>.62?'#142030':'#fff9ed';
};

// A mesma textura reúne oito torcedores por clube, seis poses e as faixas.
export function supporterAtlas(home:string,away:string){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const ctx=atlas.getContext('2d')!;
  ctx.lineCap='round';
  function line(x:number,y:number,X:number,Y:number,w:number,c:string){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  }
  function oval(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
  }
  [home,away].forEach((team,side)=>{
    const trim=contrast(team);
    for(let k=0;k<8;k++)for(let pose=0;pose<6;pose++){
      ctx.save();ctx.translate((side*8+k)*64,pose*128);
      const skin=['#a6603e','#ffce9a','#713d2e','#cb8457','#efb685'][k%5];
      const shirt=k===1?trim:k===4?'#263247':k===7?'#dedcd3':team;
      const ink=k===1?team:trim;
      const top=(pose===0?62:pose===1?58:52)+k%3;
      // Pescoço, cotovelos e joelhos mudam de altura a cada pose.
      const shade='rgba(14,17,31,.25)';
      const hair=['#1b1820','#432920','#14121c','#342124','#49311d','#211a1d','#b59058','#383339'][k];
      const offset=pose===1?-2:pose>=3?2:0;
      for(const s of [-1,1]){
        const trouser=k%2?'#293244':'#18202b';
        line(32+s*6,top+30,32+s*10,98,12,trouser);
        line(32+s*10,98,32+s*9,116,9,k===5?skin:trouser);
        line(32+s*9,118,32+s*12,118,6,k%3?'#d2cbc0':'#14191e');
        const raised=pose>=3||(pose===2&&s===1);
        const x=32+s*(raised?23:pose===1?10:19),y=raised?(pose===5?13:pose===4?21:30):top+(pose===1?10:25);
        const elbow=32+s*(raised?25:18),bend=raised?top-8:top+16;
        line(elbow,bend,x,y,6,skin);oval(x,y,4,4,skin);
        line(32+s*8,top+6,elbow,bend,9,shirt);
        line(elbow,bend,elbow-s,bend+(raised?2:-2),8,ink);
        if(k%3===2)line(x-1,y+3,x+1,y+3,4,trim);
      }
      line(32,top+8,32,top+29,25,shirt);
      ctx.fillStyle=shirt;ctx.fillRect(20,top+8,24,30);
      if(k%3===0){ctx.fillStyle=ink;ctx.fillRect(27,top+4,6,34);}
      if(k%3===1)line(22,top+13,42,top+13,5,ink);
      const fabric=ctx.createLinearGradient(19,0,45,0);
      fabric.addColorStop(0,shade);fabric.addColorStop(.45,'rgba(255,255,255,.08)');fabric.addColorStop(1,'rgba(0,8,21,.36)');
      ctx.fillStyle=fabric;ctx.fillRect(20,top+6,24,32);
      line(26,top+1,32,top+6,3,ink);line(32,top+6,38,top+1,3,ink);
      oval(39,top+8,2,2.3,k%2?'#ffdf65':ink);
      if(k===1||k===5){
        line(21,top,42,top+4,6,team);line(24,top,25,top+25,5,team);
        for(const dy of [7,15,23])line(23,top+dy,27,top+dy,2,trim);
      }
      ctx.save();ctx.translate(32+offset,top-8);
      line(0,-2,0,8,10,skin);
      for(const s of [-1,1])oval(s*8,-.5,2,3,skin);
      oval(0,-1,8.6,10.4,skin);
      oval(-1,-6,8.5,k===2?3:5,hair);
      if(k===4||k===7)for(let i=0;i<4;i++)oval(-6+i*4,-9,3.8,4,hair);
      if(k%3===0){oval(0,-8,9,5,shirt);line(-8,-6,11,-6,3,ink);}
      if(k===3||k===5||k===7){line(-6,4,0,8,4,hair);line(0,8,6,4,4,hair);}
      for(const s of [-1,1]){
        line(s*2,-2,s*5,-3,1.3,hair);
        oval(s*3.3,0,1,1.35,'#24202a');
      }
      if(k===1||k===6)line(-6,0,6,0,4,'#242537');
      if(pose>=2){oval(0,5,2.8,2.4,'#491e19');line(-2,4,2,4,1,'#ffe6cb');}
      else line(-2,5,2,5,1.3,'#803f2d');
      line(-6,3,-5,3,2,team);line(5,3,6,3,2,trim);
      ctx.restore();
      if(pose>=4&&k%2===0){
        const y=pose===5?13:21;
        line(6,y,58,y,10,team);
        for(let i=8;i<=56;i+=12)line(i,y-4,i,y+4,4,trim);
      }
      ctx.restore();
    }
    ['ATÉ O FIM','VAMOS!','RAÇA','EU ACREDITO'].forEach((msg,i)=>{
      const x=i*256,y=768+128*side;
      ctx.fillStyle=i%2?trim:team;ctx.fillRect(x,y,256,128);
      ctx.fillStyle=i%2?team:trim;
      for(const dy of [7,112])ctx.fillRect(x,y+dy,256,8);
      ctx.save();ctx.translate(x+128,y+91);ctx.scale(1,1.7);
      ctx.font='1000 44px sans-serif';ctx.textAlign='center';ctx.fillText(msg,0,0,228);ctx.restore();
    });
  });
  return atlas;
}

// Os canais de cor negativos identificam os recortes animados no shader.
function card(m:Mesh,points:V3[],tag:number,u=0,v=0,w=1,h=1){
  for(const i of [0,1,2,0,2,3])m.vertices.push(...points[i],tag,u+(i===1||i===2?w:0),v+(i<2?h:0));
}
// Grupos próximos das câmeras têm volume real. O shader anima o salto sem reconstruir as fileiras.
function frontRow(m:Mesh,foot:V3,angle:number,team:string,away:boolean,seed:number){
  const start=m.vertices.length;
  const [x,y,z]=foot, cs=Math.cos(angle),sn=Math.sin(angle);
  const pt=(s:number,h:number,f=0):V3=>[x+cs*s-sn*f,y+h,z+sn*s+cs*f];
  const shirt=color(team),ink=color(contrast(team)),jeans=color('#222d43');
  const skin=color(['#7b4934','#e1a17a','#b7774d','#efbd88'][seed%4]);
  const hair=color(seed%3?'#261e1b':'#593627');
  const h=1.55+seed%5*.04;
  m.limb(pt(0,h-.81),pt(0,h-.27),.19,.25,shirt,6);
  m.ellipsoid(pt(0,h-.06,.06),[.16,.19,.16],skin,6,4);
  m.ellipsoid(pt(0,h+.04,.03),[.168,.115,.16],seed%2?shirt:hair,6,3);
  if(seed%2)m.beam(pt(0,h+.01,.08),pt(0,h+.01,.25),.074,ink,.03,4);
  for(const s of [-1,1]){
    m.limb(pt(.1*s,h-.81),pt(.14*s,.01,.09*s),.105,.068,jeans,5);
    const elbow=pt(.29*s,h-.09,.11);
    const hand=pt(.23*s,h+(s>0||seed%3?.21:-.11),.23);
    m.limb(pt(.19*s,h-.29),elbow,.092,.078,shirt,5);
    m.limb(elbow,hand,.078,.06,skin,5);
    m.beam(pt(.055*s,h-.04,.21),pt(.067*s,h-.04,.21),.021,hair,.017,4);
  }
  if(seed%3)m.beam(pt(-.31,h+.21,.24),pt(.31,h+.21,.24),.071,ink,.07,5);
  for(let j=start+3;j<m.vertices.length;j+=6)m.vertices[j]+=away?5:3;
}
export function fans(m:Mesh,a:V3,b:V3,occupancy:number,away:boolean,seed:number,nearTeam?:string){
  const count=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.69);
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<count;j++){
    const chance=rand(),f=(j+.3+rand()*.4)/count,r=rand();
    if(chance*100>=occupancy)continue;
    const foot:V3=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
    if(nearTeam && j%7===2)frontRow(m,foot,Math.atan2(b[2]-a[2],b[0]-a[0]),nearTeam,away,Math.floor(r*1000));
    else card(m,[foot,foot,foot,foot],-(away?3:1)-r);
  }
}
export function banners(m:Mesh){
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const point=(x:number,y:number):V3=>[s*(x-36+i*24),y,38.84*s];
      card(m,[point(6,.95),point(-6,.95),point(-6,2.58),point(6,2.58)],-5,i*.25+.003,.752,.244,.12);
    }
    for(let i=0;i<3;i++){
      const point=(z:number,y:number):V3=>[57.84*s,y,s*(z-19+i*19)];
      card(m,[point(-5,.95),point(5,.95),point(5,2.58),point(-5,2.58)],-5,i*.25+.003,s===1?.877:.752,.244,.12);
    }
  }
}

export function flags(m:Mesh,t:number,cheer:number,home:string,away:string,attendance:number){
  if(attendance<=0)return;
  for(let i=0;i<24;i++){
    const end=i>=14,s=i%2?1:-1,visitor=end&&s===1;
    if((i*37)%100>attendance+15)continue;
    const team=visitor?away:home,base=color(team),trim=color(contrast(team));
    const row=1+(i*7)%5,along=end?Math.floor((i-14)/2)*11-23:Math.floor(i/2)*14-43;
    const power=Math.max(0,visitor?-cheer:cheer);
    const phase=t*2.6+i*11,lean=Math.sin(phase)*(.47+power*.7);
    const length=i%3?3.35:4.45;
    const pt=(u:number,h:number):V3=>{
      const y=h+u*(.23*Math.sin(phase*1.6-5*u)-.32);
      const x=along+lean*h/4+u*length;
      const d=10.4+row*.91+u*.58*Math.sin(phase*2-7*u);
      const height=2.1+row*.6+y+power*.4*Math.abs(Math.sin(t*6+i));
      return end?[s*(48+d),height,x]:[x,height,s*(29+d)];
    };
    m.beam(pt(0,0),pt(0,4.1),.055,color('#d7d9cd'),.04,3);
    for(let j=0;j<12;j++)for(let k=0;k<4;k++){
      const u=j/12,v=u+1/12,y=1.8+k*.56;
      const alt=i%3===0?(Math.floor(j/3)+k)%2:i%3===1?k===2:j>=4&&j<8;
      m.quad(pt(u,y),pt(v,y),pt(v,y+.56),pt(u,y+.56),tint(alt?trim:base,.88+.12*Math.cos(phase*2-7*u)),true);
    }
  }
}

import type { Frustum } from './visibility';
import { Mesh, color, tint, type V3 } from './mesh';

const contrast=(hex:string)=>{
  const [r,g,b]=color(hex);
  return r*.3+g*.6+b*.1>.62?'#142030':'#fff9ed';
};

// O recorte e a malha próxima compartilham paleta e acessórios.
export function supporterColors(team:string,k:number){
  const trim=contrast(team);
  const skin=['#a6603e','#ffce9a','#713d2e','#cb8457','#efb685','#8b4b30','#db955d','#75402c'][k];
  const hair=['#1b1820','#432920','#14121c','#342124','#49311d','#211a1d','#b59058','#383339'][k];
  const shirt=k===1?trim:k===4?'#263247':k===7?'#dedcd3':team;
  return {trim,skin,hair,shirt,ink:k===1?team:trim};
}

// A mesma textura reúne oito torcedores por clube, seis poses e as faixas.
export function supporterAtlas(home:string,away:string,size:1024|2048=1024){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=size;
  const ctx=atlas.getContext('2d')!;
  ctx.scale(size/1024,size/1024);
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
      ctx.beginPath();ctx.rect(1,2,62,124);ctx.clip();
      const {skin,hair,shirt,ink}=supporterColors(team,k);
      const dark='#211927',white='#fffaf0';
      const dy=(pose===0?2:pose===5?-3:0)+k%3;
      const head=46+dy,top=64+dy,scarf=(k===0||k===4||k===6)&&pose>=4;
      const raised=(s:number)=>pose>=3||(pose===2&&s===(k%2?1:-1));
      const cuff=(s:number)=>32+s*(raised(s)?24:19);
      const palm=(s:number)=>32+s*(raised(s)?25:pose===1?4:21);
      const height=(s:number)=>raised(s)?(pose===5?12:pose===4?16:26)+(scarf?0:s*3):top+(pose===1?10:23);
      const pants=k%2?'#303c56':'#1f283c';
      for(const s of [-1,1]){
        line(32+s*6,top+24,32+s*8,115,13,pants);
        oval(32+s*9,117,7.6,4.7,dark);
        oval(32+s*9,116,6.8,3.9,k%3?white:dark);
        const elbow=raised(s)?top-11:top+13;
        line(32+s*11,top+3,cuff(s),elbow,10,dark);
        line(32+s*11,top+3,cuff(s),elbow,9,shirt);
        line(cuff(s),elbow,palm(s),height(s),7.5,dark);
        line(cuff(s),elbow,palm(s),height(s),6.6,skin);
        line(cuff(s)-2,elbow,cuff(s)+2,elbow,3,ink);
        oval(palm(s),height(s),4.9,5.3,dark);
        oval(palm(s),height(s),4.4,4.8,skin);
      }
      ctx.fillStyle=shirt;ctx.strokeStyle=dark;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(20,top-2);ctx.lineTo(44,top-2);
      ctx.lineTo(48,top+25);ctx.lineTo(16,top+25);ctx.closePath();ctx.fill();ctx.stroke();
      if(k%3===0)line(32,top+2,32,top+23,5,ink);
      if(k%3===1)line(20,top+11,44,top+11,4,ink);
      line(18,top+23,46,top+23,2,ink);
      oval(39,top+7,2,2.5,k%2?ink:'#ffda4b');
      if(k===2||k===5)for(const sign of [-1,1]){
        line(32+sign*7,top,32+sign*9,top+21,5,ink);
        for(let i=0;i<4;i++)line(30+sign*8,top+3+i*5,34+sign*8,top+3+i*5,2,team);
      }
      ctx.save();ctx.translate(32+(pose===1?-1:pose>=3?1:0),head);
      for(const s of [-1,1])oval(18.2*s,1,2.5,3.9,skin);
      oval(0,0,19.6,19.1,dark);oval(0,0,18.85,18.35,skin);
      ctx.save();ctx.beginPath();ctx.ellipse(0,0,19.1,18.7,0,0,Math.PI*2);ctx.clip();
      if(k===3||k===5||k===7){
        ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(-20,2);ctx.quadraticCurveTo(0,13,20,2);
        ctx.lineTo(20,20);ctx.lineTo(-20,20);ctx.fill();
        oval(0,9,6.1,3.7,skin);
      }
      oval(0,-18,20,8,hair);
      if(k===4||k===7)for(let j=-3;j<=3;j++)oval(j*5,-15+.51*j*j,4.4,5.6,hair);
      if(k===1||k===5)line(-16,-7,4,-14,6,hair);
      ctx.restore();
      if(k===2)for(let j=-2;j<=2;j++){
        ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(j*5-6,-11);
        ctx.lineTo(j*5-3,-22+j*j);ctx.lineTo(j*5+5,-11);ctx.fill();
      }
      if(k%3===0){oval(0,-13,16.5,7,shirt);line(-17,-9,17,-9,3.1,ink);}
      for(const s of [-1,1]){
        ctx.save();ctx.translate(s*5.1,.2);ctx.rotate(s*.26);
        oval(0,0,5.55,6.94,dark);oval(0,0,5.13,6.51,white);
        oval(-s*1.16,0,1.13,1.35,dark);
        ctx.restore();
        line(s*.7,-5.9,s*10,-8,1.37,dark);
        if(k%2===0)line(s*11,3,s*14,2,1.96,team);
      }
      if(pose>=2){oval(0,9,4.3,2.7,dark);line(-2.6,8,2.6,8,1.1,white);}
      else line(-3.5,9,3.5,9,1.45,dark);
      ctx.restore();
      if(pose===1)for(const s of [-1,1]){
        line(cuff(s),top+13,palm(s),height(s),6.6,skin);
        oval(palm(s),height(s),4.4,4.8,skin);
      }
      if(scarf){
        const y=height(1);
        line(7,y+5,7,y+11,4,trim);line(57,y+5,57,y+11,4,trim);
        line(7,y,57,y,10,team);
        for(let i=8;i<=56;i+=12)line(i,y-3,i,y+3,4,trim);
      }
      ctx.restore();
    }
    ['ATÉ O FIM','VAMOS!','RAÇA','EU ACREDITO'].forEach((msg,i)=>{
      const x=i*256,y=768+128*side;
      ctx.fillStyle=i%2?trim:team;ctx.fillRect(x,y,256,128);
      ctx.fillStyle=i%2?team:trim;
      for(const sign of [-1,1])for(let j=0;j<3;j++){
        const w=sign*6,origin=x+(sign===1?7:249);
        ctx.fillRect(origin+j*w,y+28+j*17,w,14);
        ctx.fillRect(origin+j*w,y+92-j*17,w,14);
      }
      for(const dy of [7,112])ctx.fillRect(x,y+dy,256,8);
      ctx.save();ctx.translate(x+128,y+91);ctx.scale(1,1.7);
      ctx.font='1000 44px sans-serif';ctx.textAlign='center';ctx.fillText(msg,0,0,202);ctx.restore();
    });
  });
  return atlas;
}

// Os canais de cor negativos identificam os recortes animados no shader.
function card(m:Mesh,points:V3[],tag:number,u=0,v=0,w=1,h=1){
  for(const i of [0,1,2,0,2,3])m.vertices.push(...points[i],tag,u+(i===1||i===2?w:0),v+(i<2?h:0));
}
export function fans(m:Mesh,a:V3,b:V3,occupancy:number,away:boolean,seed:number,front=false){
  const count=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.69);
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<count;j++){
    const chance=rand(),f=(j+.3+rand()*.4)/count,r=rand();
    if(chance*100>=occupancy)continue;
    const foot:V3=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
    // O sinal distingue a torcida dos demais materiais. O inteiro
    // identifica time e fileira, a fração escolhe o mesmo rosto à distância.
    card(m,[foot,foot,foot,foot],-(front?6:1)-(away?2:0)-Math.min(.99999,r));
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

export function flags(m:Mesh,t:number,cheer:number,home:string,away:string,attendance:number,view?:Frustum){
  if(attendance<=0)return;
  for(let i=0;i<24;i++){
    const end=i>=14,s=i%2?1:-1,visitor=end&&s===1;
    if((i*37)%100>attendance+15)continue;
    const team=visitor?away:home,base=color(team),trim=color(contrast(team));
    const row=1+(i*7)%5,along=end?Math.floor((i-14)/2)*11-23:Math.floor(i/2)*14-43;
    const depth=s*((end?48:29)+10.4+row*.91);
    if(view&&!view.intersects(end?depth:along+2,4.3+row*.6,end?along+2:depth,end?1:4,2.6,end?4:1))continue;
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

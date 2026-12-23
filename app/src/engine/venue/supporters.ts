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
      const top=(pose===0?54:pose===1?51:48)+k%4;
      const shade='rgba(14,17,31,.34)';
      const offset=pose===1?-2:pose>=3?2:0;
      for(const s of [-1,1]){
        const trouser=k%2?'#293244':'#18202b';
        line(32+s*6,top+30,32+s*10,98,12,trouser);
        line(32+s*10,98,32+s*9,116,9,k===5?skin:trouser);
        line(32+s*9,118,32+s*12,118,6,k%3?'#d2cbc0':'#14191e');
        const raised=pose>=3||(pose===2&&s===(k%2?1:-1));
        const clap=!raised&&pose===1;
        const x=32+s*(raised?21+k%5:clap?4:18);
        const y=raised?(pose===5?13:pose===4?21:26)+(k%2?s*5:0):top+(clap?10:27);
        const elbow=32+s*(raised?21:17),bend=raised?top-8:top+17;
        line(elbow,bend,x,y,6,skin);oval(x,y,3.8,4.7,skin);
        line(32+s*8,top+6,elbow,bend,9,shirt);
        line(elbow,bend,elbow-s,bend+(raised?2:-2),8,ink);
        if(raised)line(x,y-2,x+s,y-6,2.2,skin);
        if(k%3===2)line(x-1,y+3,x+1,y+3,4,trim);
      }
      line(32,top+8,32,top+29,25,shirt);
      ctx.fillStyle=shirt;ctx.fillRect(20,top+8,24,30);
      line(21,top+37,43,top+37,2,ink);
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
      if(k===4||k===7)oval(0,2,10,14,hair);
      oval(0,-1,8.6,10.4,skin);
      oval(1,1,2,2.1,'rgba(60,25,5,.22)');
      oval(-4,-2,3,4,'rgba(255,225,188,.18)');
      oval(-1,-6,8.5,k===2?3:5,hair);
      if(k===4||k===7)for(let i=0;i<4;i++)oval(-6+i*4,-9,3.8,4,hair);
      if(k%3===0){oval(0,-8,9,5,shirt);line(-8,-6,11,-6,3,ink);}
      if(k===3||k===5||k===7){line(-6,4,0,8,4,hair);line(0,8,6,4,4,hair);}
      for(const s of [-1,1]){
        line(s*2,-2,s*5,-3,1.3,hair);
        oval(s*3.3,0,1.8,1.34,'#eee3d8');
        oval(s*3.3,0,1.1,1.28,'#24202a');
      }
      if(k===1||k===6)line(-6,0,6,0,4,'#242537');
      if(pose>=2){oval(0,5,2.8,2.4,'#491e19');line(-2,4,2,4,1,'#ffe6cb');}
      else line(-2,5,2,5,1.3,'#803f2d');
      line(-6,3,-5,3,2,team);line(5,3,6,3,2,trim);
      ctx.restore();
      if(pose===1){
        for(const sign of [-1,1]){
          line(32+sign*16,top+17,32+sign*4,top+10,6,skin);
          oval(32+sign*4,top+10,4,5,skin);
        }
      }
      if(k===2||k===5){
        for(const sign of [-1,1])line(32+sign*7,top,32+sign*9,top+23,5,ink);
        for(let i=0;i<4;i++)for(const sign of [-1,1])line(30+sign*8,top+4+i*5,34+sign*8,top+4+i*5,2,team);
      }
      if(pose>=4&&(k===0||k===4||k===6)){
        const y=pose===5?13:21;
        line(7,y+6,7,y+12,4,trim);line(57,y+6,57,y+12,4,trim);
        line(6,y,58,y,10,team);
        for(let i=8;i<=56;i+=12)line(i,y-4,i,y+4,4,trim);
      }
      ctx.restore();
    }
    ['ATÉ O FIM','VAMOS!','RAÇA','EU ACREDITO'].forEach((msg,i)=>{
      const x=i*256,y=768+128*side;
      ctx.fillStyle=i%2?trim:team;ctx.fillRect(x,y,256,128);
      ctx.fillStyle=i%2?team:trim;
      for(const sign of [-1,1])for(let j=0;j<3;j++){
        const w=sign*6,origin=x+(sign===1?7:249);
        ctx.fillRect(origin+j*w,28+j*17,w,14);
        ctx.fillRect(origin+j*w,92-j*17,w,14);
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

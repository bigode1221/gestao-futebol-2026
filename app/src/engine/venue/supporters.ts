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
      const top=pose===0?65:pose===1?60:53;
      for(const s of [-1,1]){
        line(32+s*6,top+30,32+s*9,116,10,k%2?'#293244':'#18202b');
        line(32+s*9,118,32+s*12,118,6,k%3?'#d2cbc0':'#14191e');
        const raised=pose>=3||(pose===2&&s===1);
        const x=32+s*(raised?23:pose===1?10:19),y=raised?(pose===5?13:pose===4?21:30):top+(pose===1?10:25);
        const elbow=32+s*(raised?26:20),bend=raised?top-9:top+15;
        line(elbow,bend,x,y,6,skin);oval(x,y,4,4,skin);
        line(32+s*8,top+6,elbow,bend,10,shirt);
      }
      line(32,top+8,32,top+29,25,shirt);
      ctx.fillStyle=shirt;ctx.fillRect(20,top+8,24,30);
      if(k%3===0){ctx.fillStyle=ink;ctx.fillRect(27,top+4,6,34);}
      if(k%3===1)line(22,top+13,42,top+13,5,ink);
      oval(32,top-7,9,11,skin);
      oval(32,top-14,9,5,k===6?'#ba8245':'#251b19');
      if(k%3===0)line(23,top-13,42,top-13,5,shirt);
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
export function fans(m:Mesh,a:V3,b:V3,occupancy:number,away:boolean,seed:number){
  const count=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.69);
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<count;j++){
    const chance=rand(),f=(j+.3+rand()*.4)/count,r=rand();
    if(chance*100>=occupancy)continue;
    const foot:V3=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
    card(m,[foot,foot,foot,foot],-(away?3:1)-r);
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

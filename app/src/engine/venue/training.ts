import {Mesh,color,tint,type V3,type RGB} from './mesh'
import {drawAthlete,drawBall} from './actors'
import {fallback} from './athlete'
import {palm} from './details'
import {ovalPlot} from './city'
import type {VenuePlan} from './model'
import type {CampusLight} from '../fixtureTime'

const steel=color('#263342'), carbon=color('#171e29'), stone=color('#d8d5cb')
const redwood=color('#ce915d'),glass=color('#487389'),white=color('#f9fcfc'), amber:RGB=[1.63,1,.78]
const grass=color('#438142'),yellow=color('#ffcb16')
function practiceField(m:Mesh,x:number,w:number,plan:VenuePlan,light:CampusLight,main=true){
  const z=-102,d=43
  m.flat(x-1,z-1,w+2,d+2,-.008,color('#386c4a'))
  for(let i=0;i<12;i++)m.flat(x,z+i*d/12,w,d/12,.006,tint(grass,i%2?1:1.14))
  for(const end of [-1,1]){
    const g=z+d/2+end*(d/2-1.2)
    m.flat(x+1,g,w-2,.11,.027,white)
    m.flat(x+w/2+end*(w/2-1),z+1.2,.11,d-2.4,.027,white)
    for(const s of [-1,1]){
      const u=x+w*.5+s*2.54
      m.beam([u,0,g],[u,2,g],.064,white)
      m.beam([u,2,g],[u,1.62,g+end*1.04],.041,white)
      m.beam([u,0,g+end*1.04],[u,1.62,g+end*1.04],.041,white)
      m.flat(x+w/2+s*6,Math.min(g,g-end*5),.11,5,.027,white)
    }
    m.flat(x+w*.5-6,g-end*5,12,.11,.027,white)
    m.beam([x+w*.5-2.6,2,g],[x+w*.5+2.6,2,g],.068,white)
    for(let i=0;i<25;i++)m.beam([x+w*.5-2.48+.206*i,0,g+end*1.07],[x+w*.5-2.48+.206*i,1.62,g+end*1.05],.013,railGrey,.013,3)
    for(let i=0;i<10;i++)m.beam([x+w*.5-2.55,.18*i,g+end*1.05],[x+w*.5+2.55,.18*i,g+end*1.05],.012,railGrey,.012,3)
  }
  m.flat(x+1,z+d/2,w-2,.10,.024,white)
  for(let i=0;i<40;i++){
    const arc=(j:number,r:number):V3=>[x+w/2+r*Math.sin(j*Math.PI/20),.029,z+d/2+r*Math.cos(j*Math.PI/20)]
    m.quad(arc(i,3.98),arc(i+1,3.98),arc(i+1,4.09),arc(i,4.09),white,true)
  }
  for(const u of [x-.6,x+w+.6]){
    for(let i=0;i<=9;i++)m.beam([u,0,z+i*d/9],[u,3,z+i*d/9],.059,steel)
    for(const h of [1,2,3])m.beam([u,h,z],[u,h,z+d],.019,steel)
  }
  const center=x+w*.5
  for(let i=-3;i<=3;i++){
    const a=center+i*3.4,b=-69.4+Math.sin(i*3)*2
    m.beam([a,.06,b],[a,1.49,b],.035,yellow)
    m.ellipsoid([a,1.58,b],[.135,.14,.13],yellow)
    m.box(a-.23,.78,b-.05,.46,.61,.1,yellow)
    for(const s of [-1,1]){
      m.beam([a+.175*s,.1,b],[a+.175*s,.85,b],.026,yellow)
      m.beam([a-.2,.08,b+s*.15],[a+.2,.08,b+s*.15],.06,steel)
    }
    for(const zz of [-72,-77]){
      const xx=a+Math.cos(i)*.6
      m.beam([xx,.02,zz],[xx,.32,zz],.15,color('#ff6426'),.036,9)
      m.beam([xx,.14,zz],[xx,.21,zz],.112,white,.086,9)
    }
  }
  const drills=[[-10,-74.5,1,-.26],[-4.4,-72.6,.8,.7],[.5,-74.9,1,-.7],[5.5,-70.5,.4,-.8],[10.5,-73.8,.9,.4],[-1.7,-67.7,.15,-1],[8,-65,0,-1],[-8,-82,.5,.4],[10,-85,-1,.1]]
  drills.forEach(([dx,z,fx,fz],i)=>{
    const staff=i===6
    const athlete=new Mesh()
    drawAthlete(athlete,{id:'ct'+i,x:center+dx,z,dx:fx,dz:fz,team:'home',speed:staff?0:4.5,step:1+i*1.38,number:staff?undefined:i+6},staff?steel:color(plan.primary),
      {...fallback,stature:1.75+i%3*.075,skin:['#deaa89','#8c5843','#bd7953'][i%3],hairStyle:i%4,seed:i+6,boot:i%2?'#ff8335':'#eaf4fb'},light,main)
    // Sombras da transmissão usam outro plano. Aqui os próprios atletas entram no mapa de luz.
    for(let j=0;j<athlete.vertices.length;j+=6){
      const v=athlete.vertices
      if(v[j+4]>=0)m.vertices.push(v[j],v[j+1],v[j+2],v[j+3],v[j+4],v[j+5])
    }
    if(i%2===0&&!staff)drawBall(m,[center+dx+fx*.66,.12,z+fz*.66])
  })
  if(main)for(let i=0;i<8;i++)drawBall(m,[center+7.1+i%4*.32,.126,-65+Math.floor(i/4)*.32])
}
const railGrey=color('#c0cdd1')
export function academy(m:Mesh,plan:VenuePlan,light:CampusLight){
  const level=plan.facilities.training.level
  const red=color(plan.primary), second=color(plan.secondary)
  practiceField(m,77,39,plan,light)
  practiceField(m,129,35,plan,light,false)
  const floors=level>=3?2:1, high=4.15*floors
  // Fachada do CT voltada para o gramado de treino.
  m.flat(75.5,-58,42,31,.023,color('#bfb7a6'))
  m.box(77,.02,-54,38,.28,24,stone)
  m.box(77,0,-47,38,high,17,steel)
  m.box(77,.1,-54,1,high,10,redwood)
  m.box(108,0,-54.2,7,high,17,red)
  m.box(77,.08,-54,31,.24,8,railGrey)
  for(let i=0;i<floors;i++){
    const y=i*4.15
    m.box(76.6,y+3.92,-55.12,39,.39,26,steel,stone)
    m.box(76.76,y+3.84,-55.02,38.8,.09,8,redwood)
    m.box(78,y+.26,-47.1,30,3.56,.14,redwood)
    for(let j=0;j<10;j++){
      m.box(78+j*3,y+3.72,-53.1,2.66,.08,.105,amber)
      m.box(78+j*3,y+3.72,-49.4,2.66,.08,.105,amber)
      m.box(78+j*3,y+.3,-46.88,2.66,2.86,.14,glass)
    }
    for(let j=0;j<=12;j++)m.box(77.95+j*2.5,y+.18,-54.04,j%3===0?.18:.075,3.71,.19,steel)
    m.box(78,y+3.22,-54.08,30,.088,.12,steel)
    if(i===1){
      m.box(78,y+.24,-54,30,.07,7,redwood)
      // Tela de tática, mesas e poltronas.
      m.box(88,y+.58,-47.4,9,2.92,.28,carbon)
      m.box(88.25,y+.79,-47.44,8.5,2.48,.08,color('#389952'))
      for(const xx of [88.4,92.5,96.58])m.box(xx,y+.89,-47.5,.067,2.24,.06,white)
      for(const h of [.89,3.1])m.box(88.4,y+h,-47.5,8.2,.06,.06,white)
      for(let k=0;k<14;k++)m.ellipsoid([88.93+7.2*Math.abs(Math.sin(7*k)),y+1.15+1.65*Math.abs(Math.sin(17*k)),-47.55],[.09,.09,.04],k%2?white:red)
      for(let j=0;j<3;j++)for(let k=0;k<17;k++){
        const a=81+1.46*k,b=-52.9+1.45*j
        m.box(a,y+.34,b,.72,.99,.15,k%2?red:second)
        m.box(a,y+.78,b,.72,.19,.65,red)
      }
    }
  }
  // Dos pesos às esteiras, cada aparelho tem volume, barras e pés próprios.
  for(let j=0;j<11;j++){
    const x=79+j*2.63
    if(j<5){
      m.box(x,.38,-53,1.28,.19,2.65,carbon)
      for(const s of [0,1.17])m.beam([x+s,.39,-52.89],[x+s,1.78,-52.65],.071,railGrey)
      m.box(x,1.43,-52.73,1.27,.39,.19,steel)
      m.box(x+.37,1.47,-52.84,.56,.24,.12,glass)
    }else{
      for(const side of [-1,1]){
        m.box(x+.21+side*.84,.35,-52,.091,2.48,.11,steel)
        m.beam([x+.21+side*1.05,1.76,-52.2],[x+.21+side*.88,1.76,-52.2],.34,carbon,.34,12)
      }
      m.box(x-.68,2.78,-52,1.79,.095,.10,red)
      m.beam([x-.96,1.76,-52.2],[x+1.38,1.76,-52.2],.039,railGrey)
      m.box(x,.72,-53.03,.5,.21,1.72,red)
      m.box(x+.11,.28,-52.52,.17,.48,.26,steel)
    }
  }
  // Letras em relevo, lidas a partir da lateral norte.
  for(const h of [(high>6?5.29:1.31),(high>6?5.29:1.31)+1.56])m.box(112,h,-54.42,1.38,.29,.25,white)
  m.box(113.1,(high>6?5.29:1.31),-54.42,.32,1.81,.25,white)
  m.box(109.87,(high>6?5.29:1.31)+1.56,-54.42,1.68,.29,.25,white)
  m.box(110.55,(high>6?5.29:1.31),-54.42,.32,1.8,.25,white)
  for(let k=0;k<6;k++)m.box(107.1-.2*k,.21,-54.1,.11,high-.23,.28,redwood)
  for(let k=0;k<12;k++)m.box(114.99,.07,-54+2*k,.29,high,.26,second)
  for(let k=0;k<16;k++)m.box(78+k*2.34,1,-30,2.24,high-2.1,.17,glass)
  for(let k=0;k<2;k++)m.box(77,k*high*.5+.4,-30.15,38,.33,.48,red)
  if(level>=2){
    for(let j=0;j<3;j++)for(let i=0;i<6;i++){
      const x=79+4.12*i,z=-48+5.04*j
      m.box(x,high+.18,z,4,.21,4.8,steel,glass)
      for(let s=0;s<6;s++)m.flat(x+s*.67,z,.032,4.8,high+.41,railGrey)
    }
  }
  if(level>=4){
    m.box(104,high+.11,-48,10,3.05,15,glass)
    m.box(103.6,high+3.13,-48.5,10.8,.42,16,second,white)
    for(let k=0;k<9;k++)m.box(104+k*1.22,high+.16,-48.16,.12,3,.19,steel)
    for(const x of [103.6,114.2])m.box(x,high+.12,-54.4,.11,1.12,6,railGrey)
    for(let k=0;k<9;k++)m.box(103.6+k*1.32,high+.14,-54.42,.065,1.11,.08,railGrey)
    m.box(103.6,high+1.19,-54.42,10.65,.085,.10,railGrey)
    for(let k=0;k<3;k++){
      m.beam([105.1+k*3.6,high+.2,-51.7],[105.1+k*3.6,high+1.04,-51.7],.094,steel)
      ovalPlot(m,105.1+k*3.6,high+1.08,-51.7,1.1,1.1,redwood,14)
    }
  }
  if(level>=5)m.box(76.45,high+.24,-57.7,38.4,.34,3.12,red)
  for(const x of [78.5,114])palm(m,x,-56.5,9.46,Math.sin(x))
  for(const x of [77,106,115])for(let i=0;i<4;i++){
    m.ellipsoid([x+i*.44,.56,-55.42],[.67,.74,.64],color(i%2?'#689737':'#518041'),7,4)
  }
}

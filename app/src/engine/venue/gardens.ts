import {palm} from './details'
import {Mesh,color,tint,type V3} from './mesh'
import {ovalPlot} from './city'
import type {VenuePlan} from './model'
import type {CampusLight} from '../fixtureTime'

export function gardens(m:Mesh,plan:VenuePlan,light:CampusLight){
  const grey=color('#637079'),wood=color('#79593d'),night=light==='night'
  const leaf=(i:number)=>color(['#618939','#90ae46','#3a7651','#4f9347','#769840','#a0ae44'][i%6])
  let seed=74891
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function canopy(x:number,z:number,s:number,flower=false){
    const h=s*(3.4+rnd()*1.18)
    const base=flower?color(rnd()>.5?'#c771c6':'#b069c4'):leaf(Math.floor(rnd()*6))
    m.beam([x,0,z],[x,h,z],.22*s,wood,.11*s,5)
    for(let i=0;i<9;i++){
      const r=(i<6?1.5:.57)*s,u=x+Math.cos(2.4*i)*r,v=z+Math.sin(2.4*i)*r
      const y=h+s*(i<6?.35*rnd():1+rnd())
      if(i%2===0)m.beam([x,h*.57,z],[u,y,v],.11*s,wood,.052*s,4)
      m.ellipsoid([u,y,v],[(1.05+rnd()*.72)*s,(1.02+rnd()*.68)*s,1.52*s],tint(base,(.78+rnd()*.32)*(i<6?1:1.24)),6,3)
    }
  }
  function bush(x:number,z:number){
    for(let j=0;j<3;j++)m.ellipsoid([x+.57*Math.cos(2.1*j),.51,z+.5*Math.sin(2.1*j)],[.81,.43+rnd()*.5,.77],leaf((rnd()*6)|0),6,3)
  }
  // Corredores arborizados e ipês junto às entradas.
  for(let i=0;i<42;i++){
    const x=-92+6.24*i
    canopy(x,-105+rnd()*1.14,1.11+rnd()*.74,i%9===2)
    if(i<26)canopy(x,-82-rnd()*18,.98+rnd()*1.46,i%12===1)
  }
  for(let i=0;i<23;i++){
    const z=-99+i*6.94
    canopy(178+rnd()*2,z,1.2+rnd()*.6,i%7===1)
    canopy(-91+rnd()*3,z,1.31+rnd()*.65,i%10===0)
    if(i<8)canopy(120+rnd()*4,z,1+rnd()*.4,i%7===1)
  }
  for(let i=0;i<18;i++){
    const x=-80+14.8*i
    if(x>59 || x< -59)canopy(x,56.9,.96+rnd()*.55,i%3===1)
    if(i%4!==1)canopy(x+3,84.3,.94+rnd()*.46,i%8===2)
    if(i%2===1)canopy(121.4,-55+6.05*i,.86+rnd()*.46,i%4===3)
  }
  for(const x of [-80,-70,-58,-35,-22,-6,10,33,42,57,69,96,137,156]){
    ovalPlot(m,x,.095,58.98,4.12,1.56,color('#63934a'),15)
    if(Math.abs(x)>55||Math.abs(x)<29)canopy(x,59,1.25,x===-22||x===10||x===69)
    for(const d of [-2,0,2])bush(x+d,59)
  }
  for(const z of [-22,16,52])for(const x of [80,112,131,161]){
    for(let i=0;i<4;i++)bush(x-2+i*1.5,z)
    canopy(x,z,1.04,x===131||x===80)
  }
  for(const x of [-74,-52,-28,3,38,72,106,126,148,169])palm(m,x,59.7,8.15+rnd()*2,x)
  for(const z of [-88,-80,-65,-39,-20,3,24,47])palm(m,126,z,7.8+rnd()*1.6,z)
  for(let j=0;j<9;j++){
    const x=124,z=-50+12.8*j
    m.beam([x,.1,z],[x,4.32,z],.086,grey)
    m.beam([x,4.33,z],[x,4.51,z],.47,grey,.21)
    m.ellipsoid([x,4.22,z],[.34,.16,.34],night?[1.7,1,.65]:color('#efdfb0'),6,3)
  }
  // Ônibus do clube estacionado fora da faixa de trânsito.
  const x=23,z=62,team=color(plan.primary),ink=color('#202835'),glass=color('#304553')
  m.box(x,.52,z-1.28,12.7,2.94,2.56,team,ink)
  m.box(x-.03,1.67,z-1.32,12.77,1.51,2.65,glass)
  m.box(x+.2,3.45,z-.94,8,.28,1.89,grey)
  for(const sign of [-1,1]){
    const side=z+sign*1.326
    for(let j=0;j<=8;j++)m.box(x+.2+j*1.52,1.67,side-.04,.1,1.5,.1,ink)
    for(const dx of [2.1,9,10.55]){
      const center:V3=[x+dx,.52,side]
      m.beam([center[0],.52,z],center,.54,ink,.54,12)
      m.beam(center,[x+dx,.52,side+sign*.09],.29,grey,.29,10)
    }
    m.triangle([x,.65,side],[x+5,1.69,side],[x+8,1.69,side],ink)
    m.box(x+12.68,.96,z+sign*.86-.17,.1,.22,.36,[1.3,1,.7])
  }
}

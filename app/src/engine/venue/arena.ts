import {Mesh,color,tint,type V3,type RGB} from './mesh'
import type {VenuePlan} from './model'
import type {CampusLight} from '../fixtureTime'
import {fans} from './supporters'
export const sides=['north','east','south','west'] as const
export type Stand=typeof sides[number]
const mix=(a:V3,b:V3,t:number):V3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const dist=(a:V3,b:V3)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const concrete=color('#b5bbc0'), metal=color('#293643'), dark=color('#182636'), rail=color('#d4dce0')
const mint:RGB=[.1,.9,1.75], edge:RGB=[.3,1,2.8], lamp:RGB=[1.9,1,.68]

// Uma coordenada ao longo da fachada, um raio normal e a cota em metros.
// As curvas compartilham as extremidades com as retas.
export function arena(m:Mesh,plan:VenuePlan,light:CampusLight,ghost:Stand|undefined,crowd:number,live=false){
  const level=plan.facilities.stadium.level
  const red=color(plan.primary), black=color(plan.secondary)
  const glass=light==='day'?color('#5987a0'):color('#f6bb70')
  const lower=8+level*2, upper=Math.max(0,(level-2)*4)
  const top=1.35+lower*.46, deck=top+(upper?2.65:0), radius=10+lower*.705
  for(let side=0;side<4;side++){
    const key=sides[side],next=sides[(side+1)%4]
    const half=side%2?29:48, parts=side%2?6:10, arc=8
    const theta=(side-1)*Math.PI/2, nx=Math.cos(theta),nz=Math.sin(theta)
    for(let i=0;i<parts+arc;i++){
      const curve=i>=parts
      const end=(j:number)=>{
        const a=theta+Math.max(0,j-parts)/arc*Math.PI/2
        const u=half*(2*Math.min(j,parts)/parts-1)
        return (r:number,y:number):V3=>[48*nx-nz*u+r*Math.cos(a),y,29*nz+nx*u+r*Math.sin(a)]
      }
      const a=end(i), b=end(i+1)
      const pt=(t:number,r:number,h:number)=>mix(a(r,h),b(r,h),t)
      const strip=(r:number,y:number,s:number,h:number,c:RGB,u=0,v=1)=>m.quad(pt(u,r,y),pt(v,r,y),pt(v,s,h),pt(u,s,h),c,true)
      const rod=(p:V3,q:V3,w=.052,c=rail)=>m.beam(p,q,w,c,w,4)
      const flight=(r:number,y:number,n:number,second:boolean,preview=false)=>{
        const step=second?.665:.705,rise=second?.53:.46
        for(let j=0;j<n;j++){
          const d=r+j*step,h=y+j*rise
          const width=dist(a(d,h),b(d,h))
          const alley=curve?(i%4===0?.81/width:.01):1.1/width
          const tunnel=!curve && i%2===1 && j<4 && !preview
          if(!preview){
            strip(d,h,d+step,h,color('#59606a'))
            strip(d+step,h,d+step,h+rise,color('#535968'))
            if(alley>.02){
              strip(d,h+.018,d+step,h+.018,concrete,0,alley)
              strip(d+.34,h+.02,d+.34,h+.245,color('#787d86'),0,alley)
              strip(d+.34,h+.245,d+step,h+.245,rail,0,alley)
              strip(d+step-.01,h+.24,d+step-.01,h+rise,concrete,0,alley)
            }
          }else{
            rod(a(d,h),b(d,h),.035,mint)
            rod(a(d,h),a(d+step,h+rise),.071,edge)
          }
          const slots=Math.max(2,Math.round((1-alley)*width/.54))
          const f=(1-alley)/slots
          for(let k=0;k<slots;k++){
            const t=alley+f*k
            if(tunnel && t>.37 && t<.72)continue
            const shade=(i%3===1?j>n*.25&&j<n*.76:j===n-2||j===n-3)?black:red
            const c=tint(shade,.92+((k*19+j*13+i*7)%17)/80)
            const l=t+.04*f,rt=t+.95*f
            if(preview){
              const chair=(x:number,v:number)=>pt(x,d+.37+v*.14,h+.15+v*.38)
              for(const x of [l,rt])m.quad(chair(x,0),chair(x+.054*f,0),chair(x+.054*f,1),chair(x,1),mint,true)
              strip(d+.49,h+.49,d+.51,h+.55,edge,l,rt)
            }else{
              strip(d+.08,h+.21,d+.43,h+.21,c,l,rt)
              strip(d+.41,h+.2,d+.525,h+.54,tint(c,.88),l,rt)
              strip(d+.525,h+.54,d+.56,h+.565,tint(c,1.4),l+.045*f,rt-.045*f)
            }
          }
          if(crowd>0&&!preview){
            const visitor=live&&key==='east'&&!curve
            const front=live&&!second&&j<3
            const fill=(from:number,to:number,seed:number)=>fans(m,pt(from,d+.39,h+.05),pt(to,d+.39,h+.05),crowd,visitor,seed,front)
            const seed=(side*1000+i*19+j+31)*7919
            if(live&&tunnel){fill(alley,.36,seed);fill(.74,1,seed+1)}
            else fill(alley,1,seed)
          }
        }
        if(!curve){
          const c=preview?edge:rail
          for(const t of [.012,.11]){
            rod(pt(t,r,y+.9),pt(t,r+n*step,y+n*rise+.9),.043,c)
            for(let j=0;j<=n;j+=3)rod(pt(t,r+j*step,y+j*rise),pt(t,r+j*step,y+j*rise+.91),.04,c)
          }
          if(i%2===1&&!preview){
            strip(r-.02,y-.22,r-.02,y+2.12,dark,.36,.74)
            strip(r-.05,y+2.12,r+2.99,y+2.12,concrete,.34,.76)
            strip(r-.04,y+1.98,r-.04,y+2.35,concrete,.34,.76)
            for(const t of [.37,.74])rod(pt(t,r-.07,y+.07),pt(t,r-.07,y+1.92),.037,lamp)
            strip(r-.06,y+1.71,r-.06,y+1.95,color('#12aa81'),.50,.60)
            for(const u of [.36,.74]){
              m.triangle(pt(u,r,y),pt(u,r,y+2.12),pt(u,r+2.83,y+2.12),metal,true)
              rod(pt(u,r,y),pt(u,r,y+2.38),.10,concrete)
              rod(pt(u,r,y+2.34),pt(u,r+2.83,y+2.34))
            }
          }
        }
      }
      strip(9.9,0,9.9,1.38,concrete)
      strip(9.86,.5,9.86,1.06,black)
      rod(a(9.79,2.35),b(9.79,2.35),.041,rail)
      for(let j=0;j<6;j++)rod(pt(j/6,9.79,1.3),pt(j/6,9.79,2.35),.033,rail)
      for(const h of [1.55,1.78,2.01])rod(a(9.79,h),b(9.79,h),.018,rail)
      flight(10,1.35,lower,false)
      if(upper){
        strip(radius,top,radius,deck,metal)
        strip(radius-.01,top+.1,radius-.01,deck-.87,glass)
        for(let k=0;k<(curve?2:6);k++){
          const t=k/(curve?2:6)
          rod(pt(t,radius-.07,top),pt(t,radius-.07,deck-.84),.065,dark)
        }
        strip(radius-1,deck-.84,radius,deck-.84,concrete)
        strip(radius-1,deck-.84,radius-1,deck+.24,i%3===0?black:red)
        strip(radius-1,deck+.23,radius,deck+.23,rail)
        strip(radius-1,deck-.84,radius-1,deck-.73,light==='day'?rail:lamp)
        rod(a(radius-1,deck+.97),b(radius-1,deck+.97))
        for(const t of [0,.25,.5,.75])rod(pt(t,radius-1,deck),pt(t,radius-1,deck+.97),.034)
        flight(radius,deck,upper,true)
      }
      const baseR=radius+upper*.665,baseH=deck+upper*.53
      const built=(s:Stand)=>Math.max(0,plan.projects[s].level-(s===ghost?1:0))
      const count=curve?Math.min(built(key),built(next)):built(key)
      const rows=count>0?6+(count-1)*2:0
      const R=baseR+.665*rows,H=baseH+.53*rows
      const preview=key===ghost&&!curve
      if(rows)flight(baseR,baseH,rows,true)
      if(preview){
        const height=rows?2:6
        strip(R+.665*height,H-.15,R+.665*height,H+height*.53+.4,color('#106363'))
        strip(R,H-.12,R+.665*height,H+height*.53-.12,color('#126e72'))
      }
      if(preview)flight(baseR+.665*rows,baseH+.53*rows,rows?2:6,true,true)
      // Galerias, brises verticais, pilares e marquises nas entradas.
      strip(R,0,R,H+.65,dark)
      for(const h of [3.65,H*.61,H-.6]){
        if(h>H||h<3)continue
        strip(R+.04,h-1.82,R+.04,h,glass)
        strip(R+.04,h,R+1.15,h,concrete)
        strip(R+1.15,h,R+1.15,h+.37,rail)
        for(let j=0;j<4;j++)rod(pt(j/4,R+.1,h-1.85),pt(j/4,R+.1,h),.086,metal)
      }
      if(!curve){
        strip(R+.24,.09,R+.24,3.2,dark,.2,.81)
        strip(R+.1,3.3,R+2.15,3.4,red,.14,.86)
        strip(R+2.15,3.4,R+2.15,3.86,red,.14,.86)
        for(let k=0;k<5;k++)rod(pt(.25+.124*k,R+.36,.1),pt(.25+.124*k,R+.36,2.82),.066,rail)
      }
      rod(a(R+.75,0),a(R+1.55,H+1.46),.35,concrete)
      const louvres=curve?3:7
      for(let j=0;j<louvres;j++){
        const t=.15+.68*j/louvres,v=t+.56/louvres
        const bot=H*.45+.62*Math.cos(j/louvres*5)
        const c=i%4===0?black:red
        strip(R+1.42,bot,R+1.42,H+.79,c,t,v)
        m.quad(pt(v,R+1.42,bot),pt(v,R+.28,bot),pt(v,R+.28,H+.79),pt(v,R+1.42,H+.79),tint(c,.56),true)
      }
      if(!curve&&rows)for(const t of [0,1])m.triangle(pt(t,baseR,baseH),pt(t,R,H),pt(t,R,baseH),concrete)
      if(key==='north'&&i>=2&&i<8&&plan.projects.hospitality.level){
        const depth=plan.projects.hospitality.level*1.5
        strip(R+2.1+depth,4.25,R+2.1+depth,7.31,glass)
        for(const t of [0,.25,.5,.75])rod(pt(t,R+2.2+depth,4.25),pt(t,R+2.2+depth,7.3),.088,rail)
        for(const y of [4.25,7.31])strip(R,y,R+2.4+depth,y,rail)
        for(const t of [0,1])m.quad(pt(t,R,4.25),pt(t,R+2.1+depth,4.25),pt(t,R+2.1+depth,7.31),pt(t,R,7.31),glass)
      }
      const roofLevel=plan.projects.roof.level
      if(level<3&&!roofLevel)continue
      const extra=preview?(rows?2:6):0
      const r=R+extra*.665,h=H+extra*.53
      // Libera a linha de visão das câmeras do lado dos bancos, inclusive
      // quando o clube já ampliou o anel superior e a cobertura.
      const cover=level*2.95+roofLevel*1.75+extra*.45
      const roof=(t:number,f:number,offset=0)=>{
        const angle=theta+(curve?(i-parts+t)/arc*Math.PI/2:0)
        const clearance=live?Math.max(0,Math.sin(angle)):0
        const span=Math.min(Math.max(1,r-7-11.5*clearance),cover)
        const fold=(curve?.6:1.66)*Math.sin(t*Math.PI)*Math.sin((.24+.66*f)*Math.PI)
        return pt(t,r+2.1-f*span,h+2.1+2.35*f+fold+offset)
      }
      const white=color('#f3eee4')
      const truss=preview?edge:rail
      // Pórticos e diagonais de aço ligam o anel superior à cobertura.
      if(!curve){
        for(const q of [0,.5]){
          rod(roof(q,0,-.26),roof(q+.5,0,-1.56),.072,truss)
          rod(roof(q,0,-1.56),roof(q+.5,0,-.26),.068,truss)
        }
        rod(roof(0,0,-1.56),roof(1,0,-1.56),.077,truss)
        const post=roof(0,0,3.8)
        for(const x of [.29,.64,1.])rod(post,roof(x,.34,.29),.035,truss)
      }
      for(let j=0;j<5;j++){
        const u=j/5,v=(j+1)/5
        for(let k=0;k<4;k++){
          const s=k/4,w=(k+1)/4
          if(preview){
            rod(roof(u,s),roof(u,w),.069,mint)
            rod(roof(u,s),roof(v,s),.032,mint)
            if(j===0||j===4)rod(roof(u,s),roof(v,w),.042,edge)
          }
          else m.quad(roof(u,s),roof(v,s),roof(v,w),roof(u,w),k===3?color('#bbd6e0'):tint(white,.86+.1*Math.sin(v*4.4)),true)
        }
        for(const f of [0,1]){
          if(!preview)m.quad(roof(u,f),roof(v,f),roof(v,f,-.47),roof(u,f,-.47),f===1?metal:rail,true)
          rod(roof(u,f),roof(v,f),.095,truss)
          if(!preview&&f===1){
            for(const k of [.08,.31,.54,.77]){
              const u0=u+(v-u)*k
              rod(roof(u0,.983,-.65),roof(u0+.032,.983,-.65),.105,lamp)
            }
          }
          if(f===1)rod(roof(u,f,-.37),roof(v,f,-.37),.105,preview?mint:lamp)
        }
      }
      if(!preview){
        for(let j=0;j<11;j++){
          const f=.75+j*.025
          rod(roof(0,f,.035),roof(.5,f,.035),.014,rail)
          rod(roof(.5,f,.035),roof(1,f,.035),.014,rail)
        }
      }
      rod(a(r+1.42,h-.55),roof(0,0,3.8),.14,preview?edge:metal)
      rod(roof(0,0,3.8),roof(0,.82),.06,truss)
      rod(roof(0,0,.04),roof(0,1,.04),.095,truss)
      rod(roof(0,0,-1.38),roof(0,1,-.55),.09,truss)
      for(let j=0;j<10;j++){
        const roofPoint=(k:number)=>roof(0,k/10,k%2?0:-1.38+k*.083)
        rod(roofPoint(j),roofPoint(j+1),.048,truss)
      }
    }
  }
}

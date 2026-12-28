import {Mesh,color,tint,type V3} from './mesh'
import type {VenuePlan} from './model'

// Folhas curvas com duas faces, nervura e folíolos independentes.
export function palm(m:Mesh,x:number,z:number,h:number,seed:number){
  const bark=color('#936842'),green=color('#589540')
  const point=(t:number):V3=>[x+.52*t*t,h*t,z+.27*t*t]
  for(let j=0;j<19;j++){
    m.beam(point(j/19),point((j+1)/19),.215-j*.003,tint(bark,.89+(j%2)*.13),.232-j*.003,8)
  }
  const [X,,Z]=point(1)
  for(let i=0;i<19;i++){
    const theta=2.399*i+seed,dx=Math.cos(theta),dz=Math.sin(theta)
    const span=(2.86+Math.sin(i+seed)*.61)*h/8.8
    const rise=1.7+i*.077,hang=4.15-.147*i
    const stem=(t:number,w:number):V3=>[X+span*dx*t-dz*w,h+rise*t-hang*t*t-Math.abs(w)*.62,Z+span*dz*t+dx*w]
    const leaf=tint(green,.67+.022*i+.17*Math.sin(i*7))
    for(let j=0;j<11;j++){
      const t=j/11,s=(j+1)/11
      for(const k of [1,-1]){
        const w=k*.39*Math.sin((t+.045)*Math.PI)
        m.quad(stem(t,0),stem(s,0),stem(s+.063,w*.53),stem(t+.057,w*.54),tint(leaf,k===1?1.12:.89),true)
        const edge=(u:number):V3=>{
          const v=stem(u+.075,w*1.21)
          v[1]-=.07+.092*Math.sin(71*j+i+u)
          return v
        }
        m.quad(stem(t,0),stem(t+.06,0),edge(t+.05),edge(t),tint(leaf,.94+.11*Math.sin(j+i)),true)
      }
    }
  }
}
export function accents(m:Mesh,plan:VenuePlan){
  const red=color(plan.primary),black=color(plan.secondary),steel=color('#253749'),silver=color('#c0c9cf')
  const lamp:V3=[1.76,1,.56]
  const led=(x:number,y:number,z:number,w:number)=>m.box(x,y,z,w,.078,.085,lamp)
  const h=plan.facilities.training.level>=3?8.3:4.15
  // Guarda-corpos, grelhas, rodapés e perfis da pele de vidro.
  for(let j=0;j<h/4.16;j++){
    const y=j*4.15
    for(let k=0;k<14;k++){
      m.box(76.85,y+3.78,-54.97+.165*k,38.6,.069,.07,color('#91522d'))
    }
    for(let i=0;i<6;i++)led(77.9+i*5.16,y+3.735,-54.88,4.84)
    m.box(76.59,y+4.16,-55.18,38.99,.082,.16,black)
    m.box(76.59,y+3.88,-55.17,38.99,.087,.11,silver)
    for(const u of [.46,.68,3.32])m.box(78,y+u,-54.113,30,.041,.054,silver)
    for(let k=0;k<12;k++)m.box(79.19+2.5*k,y+.18,-54.02,.037,3.71,.086,steel)
    for(let k=0;k<19;k++){
      m.box(108.04+.366*k,y+.3,-54.24,.023,3.44,.043,tint(red,.55))
    }
    for(let k=0;k<6;k++){
      m.box(78.25+k*5,y+.54,-53.95,.64,.19,.64,steel)
      m.ellipsoid([78.58+k*5,y+1.03,-53.65],[.38,.58,.38],color('#477534'),7,4)
    }
  }
  for(const x of [78.5,114]){
    m.box(x-1.56,.045,-57.66,3.12,.39,2.35,color('#737573'),color('#c7c5b8'))
    for(let j=0;j<16;j++){
      const angle=j*2.4
      m.ellipsoid([x+Math.cos(angle)*1.05,.57,-56.5+.69*Math.sin(angle)],[.42,.22+.24*Math.abs(Math.sin(j)),.37],color(['#76a24e','#51844b','#b0bc53','#4d722f'][j%4]),7,3)
    }
  }
  // Banco, caixa de bolas e garrafas de treino junto ao campo.
  for(const x of [82,103]){
    m.box(x,.06,-58.46,4.2,.19,.97,steel)
    for(let j=0;j<6;j++){
      const u=x+.73*j
      m.box(u,.23,-58.44,.49,.26,.51,black)
      m.box(u,.48,-58.46,.52,.09,.49,red)
      m.box(u,.49,-57.97,.52,.71,.10,red)
    }
    m.box(x-.2,2.19,-59.11,4.55,.14,1.95,steel)
    led(x,2.11,-58.9,4.15)
    for(const dx of [0,4.04])m.beam([x+dx,.05,-57.76],[x+dx,2.26,-57.62],.044,silver)
  }
  const X=106,Z=-64.74
  for(const dx of [0,1.28])for(const dz of [0,.61]){
    m.beam([X+dx,.15,Z+dz],[X+dx,.15,Z+dz+.077],.128,black,.128,9)
    m.beam([X+dx,.14,Z+dz],[X+dx,1.05,Z+dz],.031,silver)
  }
  for(const y of [.23,.83])m.box(X-.06,y,Z-.04,1.4,.13,.71,steel)
  for(let i=0;i<7;i++){
    const u=X+.087+i*.166
    m.beam([u,.95,Z+.26],[u,1.29,Z+.26],.068,i%2?red:silver,.071,9)
    m.beam([u,1.28,Z+.26],[u,1.34,Z+.26],.054,black,.038)
  }
  m.box(X+.15,.36,Z+.06,.98,.4,.51,red)
  // Pórtico de acesso e sinalização de pista.
  for(const x of [-65,-46,44,63,83,111,138,165]){
    for(const s of [-1,1])m.box(x+s*2.7,.03,60.05,.16,2.98,.19,steel)
    m.box(x-2.98,2.84,59.88,5.98,.2,1.14,black)
    m.box(x-2.99,2.9,60.98,5.98,.15,.072,red)
    led(x-2.65,2.76,60.91,5.31)
    for(let j=0;j<6;j++)m.box(x-2.32+j*.91,.04,60.11,.14,1.02,.51,silver)
  }
  for(let i=0;i<49;i++)for(const z of [66.2,75.8]){
    const x=i*6.4-104
    if(Math.abs(x+35)>4 && Math.abs(x-55)>4 && Math.abs(x-161)>4)m.flat(x,z,3.1,.13,.021,silver)
  }
}

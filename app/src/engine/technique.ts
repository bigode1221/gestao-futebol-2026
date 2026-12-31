// A escolha acontece no motor. Nenhuma câmera ou replay sorteia outra técnica.
export type Feint='pedalada'|'dupla pedalada'|'elástico'|'lambreta'|'chapéu'|'caneta'|'corte seco'|'finta de corpo';
export type Finish='chapa'|'voleio'|'semivoleio'|'peixinho'|'bicicleta'|'meia-bicicleta'|'cabeça'|'testada no chão'|'desvio de cabeça';
export type Gesture={exitFoot?:1|-1;move:Feint|Finish;foot:1|-1;id:string;age:number;duration:number};
type Skill={overall:number;balance:number;energy:number;skill:number;wet:number};
function mastery(p:Skill){
  return .33*p.overall+.45*p.skill*5+.22*p.balance*5-Math.max(0,75-p.energy)*.32-p.wet*9;
}
export function trick(p:Skill,space:number,closing:boolean,roll:number,last?:Feint,openLegs=true):Feint{
  const grade=mastery(p);
  const choices:Feint[]=['corte seco','finta de corpo'];
  if(grade>=48)choices.push('pedalada');
  if(grade>=59&&openLegs)choices.push('caneta');
  if(grade>=59)choices.push('dupla pedalada');
  if(grade>=66)choices.push('elástico');
  if(closing&&space>=5&&grade>=68)choices.push('chapéu');
  if(closing&&space>=6&&grade>=75&&roll>.946&&last!=='lambreta')return 'lambreta';
  const fresh=choices.filter(v=>v!==last);
  return fresh[Math.min(fresh.length-1,Math.floor(roll*fresh.length))];
}
export function finishMove(p:Skill,height:number,space:number,facing:number,falling:boolean,roll:number):Finish{
  const grade=mastery(p);
  if(height<.35)return 'chapa';
  if(height<.63)return 'semivoleio';
  if(height<1.65 && height>.91 && space>2.1 && facing<.28 && grade>=69 &&
    roll<Math.min(.42,.09+(grade-69)*.014))return facing<-.28?'bicicleta':'meia-bicicleta';
  if(height<1.31&&space>1.55&&grade>51&&falling&&roll<.39)return 'peixinho';
  if(height<1.31)return 'voleio';
  return roll<.32&&grade>51?'testada no chão':roll>.78?'desvio de cabeça':'cabeça';
}
export const headed=(m?:string)=>m==='peixinho'||m==='cabeça'||m==='testada no chão'||m==='desvio de cabeça';
export const scissors=(m?:string)=>m==='bicicleta'||m==='meia-bicicleta';
export function feintOffset(move:Feint,t:number,foot:number){
  const phase=Math.PI*Math.min(1,Math.max(0,t)),arc=Math.sin(phase);
  switch(move){
    case 'pedalada':case 'dupla pedalada':return -.14*foot*arc;
    case 'elástico':return .42*foot*Math.sin(phase*2)*arc;
    case 'caneta':return .04*foot*arc;
    default:return .34*foot*arc;
  }
}

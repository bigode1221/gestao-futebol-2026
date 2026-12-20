import type {CareerScene} from './careerScenes';
import type {Club,GameSave} from './types';

// A ordem é a do plano. Os fogos do hotel são o prólogo.
export const catalogue={
  bus:'O último ônibus',airport:'Desembarque em casa',partner:'O campo emprestado',bag:'A mala que ficou',plaza:'A praça dividida',
  debut:'A camisa grande',freeKick:'Luz acesa no CT',lunch:'Um lugar à mesa',clearance:'Sem o colete',key:'A chave do armário',
  signed:'Assinou e ficou',photographer:'O fotógrafo espera',farewell:'A última volta',successor:'O mesmo número',oldShirt:'A camisa antiga',
  note:'A folha dobrada',bottle:'O goleiro estudou',routine:'A jogada ensaiada',band:'A braçadeira',radio:'O rádio no banco',
  opening:'O tapume caiu',gates:'Treino de portões abertos',banner:'A faixa costurada',rain:'Depois da chuva',mosaic:'O mosaico incompleto',
  door:'A outra porta',benches:'Dois bancos',photo:'A foto que faltava',generation:'Troca de geração',roof:'O teto da cidade',
  fireworks:'A madrugada dos fogos',gala:'Noite de gala',boots:'As últimas chuteiras',circle:'Entre quatro paredes',rematch:'Outra vez, nós dois'
} satisfies Record<CareerScene['kind'],string>;
export const groups=['Fora de casa','Gente do clube','Mercado e despedidas','Dentro das quatro linhas','O estádio conta a história','O que fica na carreira','A madrugada dos fogos','Vida de técnico','Laços e conquistas'];
export const order=Object.keys(catalogue) as CareerScene['kind'][];
export const groupOf=(kind:CareerScene['kind'])=>order.indexOf(kind)>30?8:Math.floor(order.indexOf(kind)/5);
export type Moment={key:string;clubId:string;clubName:string;day:string;event:CareerScene;result?:string;starred?:boolean};
export type FilmOptions={captions?:boolean;volume?:number;softLight?:boolean;highlights?:boolean};
export const requiresChoice=(e:CareerScene)=>e.kind==='airport'||e.kind==='fireworks';
const portrait=(p:CareerScene['player'])=>p&&({name:p.name,region:p.region,faceSeed:p.faceSeed,isNewgen:p.isNewgen,shirtNumber:p.shirtNumber});
export function compactScene(e:CareerScene):CareerScene{
  return {...e,player:portrait(e.player),partner:portrait(e.partner),keeper:portrait(e.keeper)};
}
export function rememberMoment(s:GameSave,event:CareerScene,result?:string){
  const c=s.clubs.find(c=>c.id===s.userClubId);
  if(!c)return;
  const key=[c.id,s.seasonYear,event.id].join('/');
  const entries=s.moments??[];
  const prior=entries.find(m=>m.key===key);
  if(prior){
    if(result)s.moments=entries.map(m=>m===prior?{...m,result}:m);
    return;
  }
  const entry:Moment={key,clubId:c.id,clubName:c.shortName,day:s.currentDateIso,event:compactScene(event),result};
  // Preservar favoritos sem deixar o histórico crescer sem limite.
  s.moments=trimMoments([entry,...entries]);
}
function trimMoments(items:Moment[]){
  let recent=0;
  return items.filter(m=>m.starred||++recent<=48);
}
export function shouldPlay(s:GameSave,e:CareerScene){
  if(requiresChoice(e))return true;
  if(s.cutsceneMode==='desligadas')return false;
  if(e.kind==='oldShirt'&&e.notes?.[1]&&e.notes[1]!=='visit')return true;
  if(!s.filmOptions?.highlights||['photo','roof','generation','debut','farewell','door','radio','bottle','gala','circle','boots','rematch'].includes(e.kind))return true;
  return !s.moments?.some(m=>m.clubId===s.userClubId&&m.event.kind===e.kind);
}
export function queueMoment(s:GameSave,e:CareerScene){
  const play=shouldPlay(s,e);
  rememberMoment(s,e);
  if(!play)return;
  if(!s.stories?.some(item=>item.id===e.id))s.stories=[...s.stories??[],compactScene(e)];
}
export function setFavorite(save:GameSave,key:string){
  const items=save.moments??[];
  if(items.filter(m=>m.starred).length>=12&&!items.find(m=>m.key===key)?.starred)return save;
  return {...save,moments:trimMoments(items.map(m=>m.key===key?{...m,starred:!m.starred}:m))};
}
export const shortTraining=(c:Club,date:string)=>c.restAfterPromotion===date||c.trainingGuests?.some(v=>v.date===date);
export const trainingGain=(c:Club,date:string)=>(shortTraining(c,date)?0.5:1)*(c.trainingFocus==='tatico'?0.86:0.34)*(.7+c.facilities.training.level*.11);
export function completeScene(save:GameSave,id:string,response?:'rest'|'train'){
  const event=save.stories?.[0];
  if(!event||event.id!==id||requiresChoice(event)&&!response)return save;
  const s=structuredClone(save);
  s.stories!.shift();
  const team=s.clubs.find(c=>c.id===s.userClubId)!;
  let result:string|undefined;
  if(event.kind==='airport'){
    if(response==='rest'){
      team.restAfterPromotion=event.returnDate;
      for(const p of team.players)p.stamina=Math.min(100,p.stamina+3);
      result='Reapresentação adiada · até +3 de energia e treino curto';
    }else result='Horário mantido · treino normal';
  }
  if(event.kind==='fireworks'&&s.trip&&!s.trip.response){
    s.trip.response=response;
    if(response==='train'){
      team.sleepLoss={date:event.date,ids:s.trip.disturbed??[]};
      const n=team.sleepLoss.ids.length;
      result='Ensaio mantido · −3 de energia para '+n+(n===1?' atleta':' atletas')+' neste jogo';
    }else{
      const gain=trainingGain(team,event.date);
      for(const plan of new Set([team.tactic,...team.savedTactics??[]]))plan.familiarity=Math.max(0,plan.familiarity-gain);
      result='Ensaio cancelado · descanso preservado';
    }
  }
  rememberMoment(s,event,result);
  return s;
}

import serieB from '../../../SERIE_B_2027_WORKSHOP.json';
import type { CommunityPackData } from './types';

const cities = [
  'Manaus','Belém','Fortaleza','Natal','Recife','Salvador','Maceió','Goiânia','Brasília','Cuiabá',
  'Vitória','Juiz de Fora','Campinas','Ribeirão Preto','Santos','Niterói','Curitiba','Londrina','Joinville','Pelotas',
];
const names = {
  C: ['Rio Negro do Norte','União Guajará','Fortaleza do Sol','Dunas Esporte','Capibaribe Verde',
    'Baía Dourada','Clube dos Corais','Atlético dos Ipês','Planaltina Azul','Cuiabá Oeste',
    'Vitória da Ilha','Real da Mata','Campinas Aurora','Ribeirão União','Marés do Sul',
    'Niterói Naval','Curitiba Ferroviário','Londrina Central','Joinville Industrial','Lagoa dos Patos'],
  D: ['Floresta Manauara','Estrela do Pará','Jangadeiros FC','Natal Leste','União dos Arrecifes',
    'Salvador Portuário','Pajuçara Atlético','Cerrado Verde','Brasília Capital','Araras do Pantanal',
    'Capixaba Serrano','Juiz de Fora Central','Guará Campineiro','Ribeirão Paulista','Santos Farol',
    'Niterói da Praia','Curitiba dos Pinhais','Café do Norte','Joinville Tricolor','Pelotas Fronteira'],
};
const colors = ['#007A59','#2452AC','#C72841','#5B369A','#17233B','#B44A0B'];
function fictional(series:'C'|'D'):CommunityPackData {
  const leagueName = 'Série '+series+' Nacional';
  return {
    meta: {id:'national-br-'+series, name:leagueName+' · Fictícia', leagueName, author:'Gestão de Futebol',
      version:'1.0.0',clubCount:20,description:'20 clubes fictícios para uma nova carreira.',sourceLabel:'Base do jogo'},
    clubs:names[series].map((name,i)=>{
      const rank=(i*7+(series==='C'?3:11))%20;
      return {
        id:'br-'+series.toLowerCase()+'-'+i,name,shortName:name.slice(0,3).toUpperCase(),
        city:cities[i],stadium:'Arena '+name,primaryColor:colors[rank%6],secondaryColor:'#FFFFFF',
        reputation:(series==='C'?70:63)-Math.floor(rank*.68),
        managerName:['André','César','João','Caio','Paulo'][i%5]+' '+['Ramos','Borges','Pontes','Duarte','Leal','Lira','Moreira','Viana'][Math.floor(i/5)+(series==='C'?0:4)],
        managerStars:rank<4?4:rank<14?3:2,
      };
    }),
  };
}
export const nationalPacks:CommunityPackData[] = [
  {...serieB,meta:{...serieB.meta,id:'national-br-B',leagueName:'Série B Nacional',name:'Série B · Workshop 2027 balanceado',
    description:'Elencos do Workshop 2027 com notas ajustadas para o jogo.'}} as CommunityPackData,
  fictional('C'),fictional('D'),
];

import type {Club,ManagerProfile,Player,TeamTactic} from './types';
import {matchAttributes} from './matchSkills';

type Style=ManagerProfile['style'];

// O treinador escolhe como organizar o time. A decisão de cada passe continua
// dependendo das posições no campo, mesmo quando há um pivô no onze inicial.
export function applyCoachStyle(t:TeamTactic,style:Style,players:Player[]){
    const ip=t.inPossession,tr=t.inTransition,op=t.outOfPossession;
    const backThree=t.slots.filter(s=>s.roleId.startsWith('cb_')).length===3;
    const target=t.slots.some(s=>{
        if(!s.roleId.startsWith('st_'))return false;
        const a=players.find(p=>p.id===s.playerId)?.attributes;
        return a && (a.impulsao+a.forca+matchAttributes(a).cabeceio)/3 >= (s.roleId==='st_target'?13:16);
    });
    const possession=style==='Posse de Bola',press=style==='Gegenpress';
    const counter=style==='Contra-Ataque',deep=style==='Retranca Organizada';

    ip.passingDirectness=possession?'curto':deep||counter?'direto':'normal';
    ip.playOutFromBack=!deep && !(counter && target);
    ip.tempo=press||counter?'elevado':'normal';
    ip.runPreference=possession?'aproximar':counter||press?'profundidade':'equilibrado';
    tr.whenBallWon=possession?'manter_posse':press||counter||deep?'contra_ataque':'equilibrado';
    tr.whenBallLost=press||possession?'contra_pressao':counter||deep?'reagrupar':'equilibrado';
    op.defensiveLine=press?'alta':deep?'baixa':'media';
    op.engagementBlock=press?'bloco_alto':deep?'bloco_baixo':'bloco_medio';
    op.pressingIntensity=press?'alta':deep?'menor':'normal';
    op.preventShortGK=press;
    if(possession)tr.gkDistribution=backThree?'laterais':'curto_zagueiros';
    else if(counter)tr.gkDistribution=target?'longo':'rapido';
    else if(deep)tr.gkDistribution='longo';
    else if(press)tr.gkDistribution='rapido';
    else tr.gkDistribution='adaptativa';
}

// Atualizar apenas o plano principal genérico de versões anteriores.
// Não tocar em táticas personalizadas, planos alternativos ou no técnico humano.
export function updateDefaultCoachPlan(club:Club){
    if(club.manager.id==='mgr-user' || (club.activeTacticIndex??0)!==0)return;
    for(const t of new Set([club.tactic,club.savedTactics?.[0]])){
        if(!t?.name?.startsWith('Principal ('))continue;
        const {inPossession:ip,inTransition:tr,outOfPossession:op}=t;
        if(tr?.gkDistribution==='curto_zagueiros' && tr.whenBallWon==='contra_ataque' &&
            tr.whenBallLost==='contra_pressao' && ip?.playOutFromBack && ip.passingDirectness==='normal' &&
            ip.tempo==='normal' && !ip.runPreference && op?.defensiveLine==='media' &&
            op.engagementBlock==='bloco_medio' && op.pressingIntensity==='normal' && op.preventShortGK==null){
            applyCoachStyle(t,club.manager.style,club.players);
        }
    }
}

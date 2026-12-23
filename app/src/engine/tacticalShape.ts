import type { TacticSlot, TeamTactic } from './types';
export const clampShape = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export type TacticalPhase = 'base' | 'com_bola' | 'sem_bola' | 'recuperacao' | 'perda';
export const mentalities = ['muito_defensiva', 'defensiva', 'equilibrada', 'positiva', 'ofensiva', 'muito_ofensiva'] as const;
// Coordinates in the team's own attacking frame, 0 at own goal, 100 at opponent goal.
export function phaseAnchor(slot: TacticSlot, t: TeamTactic, phase: TacticalPhase, ball = { x: 50, y: 50 }) {
    const c = clampShape, ip = t.inPossession, op = t.outOfPossession, tr = t.inTransition;
    const possession = phase === 'com_bola' || phase === 'recuperacao';
    let x = 100 - slot.y, y = slot.x;
    const lane = slot.x < 45 ? -1 : slot.x > 55 ? 1 : 0;
    if (phase === 'base')
        return { x, y };
    const m = mentalities.indexOf(t.mentality) - 2;
    if (slot.macroHint === 'GOL')
        return { x: slot.roleId === 'gk_sweeper' ? (possession ? c(7 + ball.x * .13, 7, 20) : c(3 + ball.x * .09, 3, 11)) : 2.8, y: c(50 + (ball.y - 50) * .23, 39, 61) };
    if (possession) {
        x += 7 + m * 2.0 + (ball.x - 50) * .34;
        y = 50 + (y - 50) * (ip.width === 'larga' ? 1.23 : ip.width === 'estreita' ? .73 : 1);
        const flank = lane !== 0 && (slot.x < 25 || slot.x > 75);
        switch (slot.roleId) {
            case 'cb_classic':
                x -= 5;
                break;
            case 'cb_stopper':
                x -= 3;
                break;
            case 'cb_ball_playing':
                x += 4;
                break;
            case 'fb_classic':
                x += 2;
                break;
            case 'wb_attack':
                x += 19;
                y = lane < 0 ? 9 : 91;
                break;
            case 'ifb_inverted':
                x += 12;
                y = lane < 0 ? 37 : 63;
                break;
            case 'dm_destroyer':
                x -= 7;
                y = 50 + (y - 50) * .6;
                break;
            case 'dm_regista':
                x -= 4;
                break;
            case 'cm_box_to_box':
                x += ball.x > 58 ? 9 : 2;
                break;
            case 'am_playmaker':
                x += 5;
                y = 50 + (y - 50) * .65;
                break;
            case 'cm_mezzala':
                x += 10;
                y = lane < 0 ? 28 : 72;
                break;
            case 'st_target':
                x += 5;
                y = 50 + (y - 50) * .4;
                break;
            case 'st_false9':
                x -= 17;
                y = 50 + (y - 50) * .45;
                break;
            case 'st_pressing':
                x += 8;
                break;
            case 'wg_classic':
                y = lane < 0 ? 8 : 92;
                break;
            case 'wg_inverted':
                x += 6;
                y = lane < 0 ? 30 : 70;
                break;
        }
        const overlap = lane < 0 ? ip.overlapLeft : ip.overlapRight;
        const fb = ['fb_classic', 'wb_attack', 'ifb_inverted'].includes(slot.roleId);
        if (fb && flank && slot.individualInstruction !== 'ficar_atras' && ball.x > 35) {
            if (overlap) {
                x = Math.max(x, Math.min(92, ball.x + 9));
                y = lane < 0 ? 7 : 93;
            }
            else if (ip.underlap) {
                x += 10;
                y = lane < 0 ? 29 : 71;
            }
        }
        if (overlap && ['wg_classic', 'wg_inverted'].includes(slot.roleId) && ball.x > 35)
            y = lane < 0 ? 27 : 73;
        if (ip.underlap && ['wg_classic', 'wg_inverted'].includes(slot.roleId))
            y = lane < 0 ? 10 : 90;
        if (ip.playOutFromBack && ball.x < 35) {
            if (slot.roleId.startsWith('cb_')) {
                x = Math.min(x, 29);
                y = 50 + (slot.x - 50) * 1.5;
            }
            if (slot.roleId.startsWith('dm_'))
                x = Math.min(x, 43);
        }
        if(ip.runPreference==='aproximar'&&slot.macroHint!=='DEF')x=x*.84+ball.x*.16;
        if(ip.runPreference==='profundidade'&&slot.macroHint==='ATA'&&slot.roleId!=='st_false9')x+=6;
        if(ip.restDefense==='protegida'&&(slot.roleId.startsWith('cb_')||slot.roleId==='dm_destroyer'||slot.roleId==='ifb_inverted'))x=Math.min(x,Math.max(24,ball.x-16));
        if(ip.restDefense==='agressiva'&&slot.macroHint==='MEI'&&slot.roleId!=='dm_destroyer')x+=4;
        if (slot.individualInstruction === 'subir_mais')
            x += 9;
        if (slot.individualInstruction === 'ficar_atras')
            x = Math.min(x - 9, 100 - slot.y + 5);
        if (phase === 'recuperacao' && tr.whenBallWon === 'contra_ataque' && slot.individualInstruction !== 'ficar_atras')
            x += slot.macroHint === 'ATA' ? 13 : slot.macroHint === 'MEI' ? 7 : 0;
        if (phase === 'recuperacao' && tr.whenBallWon === 'manter_posse')
            x -= slot.macroHint === 'ATA' ? 7 : 2;
        if (!overlap)
            y = 50 + (y - 50) * (ip.width === 'estreita' ? .88 : ip.width === 'larga' ? 1.06 : 1);
        y += (ball.y - y) * .12;
    }
    else {
        const line = op.defensiveLine === 'alta' ? 12 : op.defensiveLine === 'baixa' ? -11 : 0;
        const block = op.engagementBlock === 'bloco_alto' ? 12 : op.engagementBlock === 'bloco_baixo' ? -12 : 0;
        x += -7 + m * 1.2 + (ball.x - 50) * .34 + (slot.macroHint === 'DEF' ? line : slot.macroHint === 'MEI' ? (line + block) * .5 : block);
        y = 50 + (y - 50) * .78 + (ball.y - 50) * .23;
        if (slot.roleId === 'dm_destroyer')
            x -= 5;
        if (slot.roleId === 'st_pressing')
            x += 5;
        if (slot.roleId === 'cb_stopper')
            x += 2;
        if (slot.roleId === 'wg_inverted' || slot.roleId === 'wg_classic')
            x -= 5;
        if (phase === 'perda' && tr.whenBallLost === 'reagrupar')
            x -= 5;
    }
    // Match plans are applied only to the effective tactic, not the saved preset.
    return { x: c(x, 5, 96), y: c(y, 5, 95) };
}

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
            case 'cb_stopper':
            case 'cb_ball_playing':
                // A dupla dá opção na saída e acompanha o ataque até o meio-campo.
                x = c(11 + ball.x * .47, 14, 54) + (slot.roleId === 'cb_ball_playing' ? 2 : 0);
                x += ip.restDefense === 'agressiva' ? 3 : ip.restDefense === 'protegida' ? -3 : 0;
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
                x = 55 + ball.x * .42;
                y = 50 + (y - 50) * .62;
                break;
            case 'st_false9':
                x = 40 + ball.x * .43;
                y = 50 + (y - 50) * .45;
                break;
            case 'st_pressing':
                x = 56 + ball.x * .43;
                break;
            case 'wg_classic':
                x = 47 + ball.x * .43;
                y = lane < 0 ? 8 : 92;
                break;
            case 'wg_inverted':
                x = 49 + ball.x * .45;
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
        if (!overlap && ip.underlap && ['wg_classic', 'wg_inverted'].includes(slot.roleId))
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
        if(slot.duty==='defender')x=Math.min(x-5,Math.max(100-slot.y,ball.x-12));
        if(slot.duty==='apoiar'){
            x=x*.72+ball.x*.28;
            y=y*.87+ball.y*.13;
        }
        if(slot.duty==='atacar')x+=slot.roleId.startsWith('cb_')?4:8;
        if (slot.individualInstruction === 'subir_mais')
            x += 9;
        if (slot.individualInstruction === 'ficar_atras')
            x = Math.min(x - 9, 100 - slot.y + 5);
        if (phase === 'recuperacao' && tr.whenBallWon === 'contra_ataque' && slot.individualInstruction !== 'ficar_atras')
            x += slot.macroHint === 'ATA' ? 13 : slot.macroHint === 'MEI' ? 7 : 0;
        if (phase === 'recuperacao' && tr.whenBallWon === 'manter_posse')
            x -= slot.macroHint === 'ATA' ? 7 : 2;
        if (slot.roleId.startsWith('cb_')) x = Math.max(12, x);
        if (!overlap)
            y = 50 + (y - 50) * (ip.width === 'estreita' ? .88 : ip.width === 'larga' ? 1.06 : 1);
        y += (ball.y - y) * .12;
    }
    else {
        // Linha e comprimento do bloco em metros. A margem de manobra diminui perto do gol.
        const depth = ball.x * 1.05;
        const line = op.defensiveLine === 'alta' ? 7 : op.defensiveLine === 'baixa' ? -7 : 0;
        const block = op.engagementBlock === 'bloco_alto' ? 5 : op.engagementBlock === 'bloco_baixo' ? -5 : 0;
        const retreat = phase === 'perda' && tr.whenBallLost === 'reagrupar' ? 3 : 0;
        const back = c(2 + .61 * depth + (line + m * .65 - retreat) * c((depth - 10) / 28, 0, 1), 8, 48);
        const span = c(26 + block - line * .4 - Math.max(0, 30 - depth) * .23, 17, 33);
        const cb = slot.roleId.startsWith('cb_');
        if (slot.macroHint === 'DEF')
            x = back + (cb ? (slot.roleId === 'cb_stopper' ? 1.2 : 0) : 2.3);
        else if (slot.macroHint === 'ATA')
            x = back + span - (slot.roleId.startsWith('wg_') ? 5 : slot.roleId === 'st_pressing' ? -1 : 0);
        else
            x = back + span * (slot.roleId.startsWith('dm_') ? .3 : slot.roleId === 'am_playmaker' ? .72 : .52);
        x /= 1.05;
        if(slot.duty==='defender')x-=phase==='perda'?4:1.5;
        if(slot.duty==='atacar'&&slot.macroHint==='ATA'&&phase==='perda')x+=4;
        if(slot.duty==='apoiar'&&phase==='perda')y=y*.88+ball.y*.12;
        const width = cb ? .65 : .82;
        y = 50 + (y - 50) * width * c(.76 + depth * .005, .78, 1) + (ball.y - 50) * (cb ? .18 : .25);
    }
    // Match plans are applied only to the effective tactic, not the saved preset.
    return { x: c(x, 5, 96), y: c(y, 5, 95) };
}

import {promisedBonus} from './phase2Finance';
import type {Fixture,GameSave} from './types';

// Assistir, pular e simular um jogo do treinador partem da mesma preparação.
export function userMatchOptions(save:GameSave,fixture:Fixture){
  return {
    userClubId:save.userClubId,fanConfidence:save.fanConfidence,
    pressEffect:save.activePressEffect??null,showEngineAuditLog:save.showEngineAuditLog,
    bonusM:promisedBonus(save,fixture),leagueClubCount:save.clubs.length,save,
  };
}

import assert from 'node:assert/strict';
import {careerKey} from '../src/engine/careerKeys';
for(const key of ['gestao_futebol_save_v1','gestao_futebol_checkpoints_v1','gestao_futebol_match_audits_v1']){
  assert.equal(careerKey(key,'localhost'),key);
  assert.equal(careerKey(key,'127.0.0.1'),key);
  assert.notEqual(careerKey(key,'bigode1221.github.io'),key);
}
console.log('OK chaves de carreira separadas no GitHub Pages');

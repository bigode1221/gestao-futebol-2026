import { strict as assert } from 'node:assert';
import { createCommunityPackTemplate, buildClubsFromCommunityPack, packHasDivisions } from '../src/engine/database';
import { buildWorkshopCreatorGuide, createWorkshopCreatorTemplate, normalizeWorkshopPack, validVersion, WORKSHOP_MAX_BYTES } from '../src/engine/workshopPack';
import { boundedJson } from '../src/engine/workshopClient';
import { createNewGameSave } from '../src/engine/seasonEngine';

const base = createCommunityPackTemplate();
base.clubs = base.clubs.map(({ players, ...c }) => c);
const clone = () => structuredClone(base);
let tests = 0;
const check = (fn: () => void) => { fn(); tests++; };

check(() => {
  const tpl = createWorkshopCreatorTemplate();
  const norm = normalizeWorkshopPack(tpl);
  assert.equal(norm.clubs.length, 6);
  assert.equal(norm.clubs[0].players?.length, 18);
  assert.equal(new Set(norm.clubs[0].players?.map((p) => p.naturalRole)).size, 18);
  assert.equal(new Set(norm.clubs[0].players?.map((p) => p.region)).size, 6);
  assert(norm.clubs[0].customBadgeUrl?.startsWith('data:image/png;base64,'));
  assert(norm.clubs[0].players?.[0].customPhotoUrl?.startsWith('data:image/png;base64,'));
  assert.equal(buildClubsFromCommunityPack(norm).length, 6);
  assert(buildWorkshopCreatorGuide().includes('cb_ball_playing'));
});
check(() => { const p = normalizeWorkshopPack(base); assert.equal(p.clubs.length, 6); assert.equal(p.meta.clubCount, 6); assert.equal(buildClubsFromCommunityPack(p).length, 6); });
check(() => assert.throws(() => normalizeWorkshopPack(null)));
check(() => { const p = clone(); p.clubs.pop(); assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[1].id = p.clubs[0].id; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[0].reputation = 101; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[0].primaryColor = 'url(https://example.test)'; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[0].customBadgeUrl = 'https://example.test/logo.png'; assert.equal(normalizeWorkshopPack(p).clubs[0].customBadgeUrl, p.clubs[0].customBadgeUrl); });
for (const url of ['http://example.test/logo.png', 'https://localhost/p', 'https://127.0.0.1/p', 'https://abc.test@other.test/p', 'javascript:alert(1)']) {
  check(() => { const p = clone(); p.clubs[0].customBadgeUrl = url; assert.throws(() => normalizeWorkshopPack(p)); });
}
check(() => {
  const p = clone();
  p.clubs[0].players = Array.from({ length: 32 }, (_, i) => ({ name: 'Atleta ' + i, age: 27, nationality: 'Brasil', macroPosition: 'MEI', overall: 74, passe: 16, marketValue: 8.5 }));
  const club = buildClubsFromCommunityPack(normalizeWorkshopPack(p))[0];
  assert.equal(club.players[31].attributes.passe, 16);
  assert.equal(club.players[31].marketValue, 8.5);
  p.clubs[0].players.push(p.clubs[0].players[0]);
  assert.throws(() => normalizeWorkshopPack(p));
});
check(() => { const p = clone(); p.clubs[0].customBadgeUrl = 'data:image/svg+xml;base64,AAAA'; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.meta.version = '01.0.0'; assert.throws(() => normalizeWorkshopPack(p)); assert(validVersion('1.12.0')); });
check(() => { const p = clone(); p.meta.description = 'x'.repeat(WORKSHOP_MAX_BYTES + 1); assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[0].players = Array.from({ length: 11 }, () => ({ name: 'Jogador', age: 24, nationality: 'Brasil', macroPosition: 'GOL', overall: 70, naturalRole: 'st_pressing' })); assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone(); p.clubs[0].players = Array.from({ length: 11 }, (_, i) => ({ name: `Atleta ${i}`, age: 24, nationality: 'Brasil', macroPosition: i === 0 ? 'GOL' : 'DEF', overall: 70, naturalRole: i === 0 ? 'gk_classic' : 'cb_classic' })); const valid = normalizeWorkshopPack(p); assert.equal(buildClubsFromCommunityPack(valid)[0].players[0].name, 'Atleta 0'); });
check(() => { const p = clone(); p.clubs[0].players = createCommunityPackTemplate().clubs[0].players; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => { const p = clone() as any; p.meta.isOfficialDefault = true; p.clubs[0].code = 'script'; const safe = normalizeWorkshopPack(p); assert.equal(safe.meta.isOfficialDefault, undefined); assert.equal((safe.clubs[0] as any).code, undefined); });
check(() => { const p = clone(); p.meta.description = 'texto\u0000inválido'; assert.throws(() => normalizeWorkshopPack(p)); });
check(() => {
  // Multi-division pack test (Série A + Série B + CONMEBOL)
  const makeClub = (id: string, div: 'A' | 'B' | 'SEM_DIVISAO', country = 'Brasil') => ({
    id, name: `Clube ${id}`, shortName: id.slice(0, 3).toUpperCase(), city: 'São Paulo',
    country, division: div, confederation: 'CONMEBOL' as const,
    stadium: `Arena ${id}`, primaryColor: '#10B981', secondaryColor: '#FFFFFF',
    reputation: div === 'A' ? 80 : 70, managerName: `Tec ${id}`, managerStars: 3 as const,
    customBadgeUrl: 'https://tmssl.akamaized.net/images/wappen/head/1.png',
  });
  const multi = normalizeWorkshopPack({
    meta: { id: 'workshop-multi', name: 'Brasil Multi', author: 'Autor', version: '1.0.0', leagueName: 'Brasil', description: 'Pacote com divisões A, B e estrangeiros.' },
    clubs: [
      ...Array.from({ length: 20 }, (_, i) => makeClub(`a${i}`, 'A')),
      ...Array.from({ length: 20 }, (_, i) => makeClub(`b${i}`, 'B')),
      ...Array.from({ length: 12 }, (_, i) => makeClub(`ar${i}`, 'SEM_DIVISAO', 'Argentina')),
    ],
  });
  assert.equal(packHasDivisions(multi), true);
  const save = createNewGameSave({ managerName: 'Mister', managerNationality: 'Brasil', userClubId: 'b0', customPack: multi, startingDivision: 'B' });
  assert.equal(save.clubs.length, 20);
  assert.equal(save.world?.userDivision, 'B');
  assert.equal(save.world?.divisions.A.clubs.length, 20);
  assert.equal(save.world?.divisions.B.clubs.length, 20);
  const saForeign = save.world?.foreignClubs.filter((f) => f.marketRegion === 'América do Sul') ?? [];
  assert.equal(saForeign.length, 22);
  assert.equal(saForeign.filter((f) => f.id.startsWith('ar')).length, 12);
  assert.equal(save.clubs[0].customBadgeUrl, 'https://tmssl.akamaized.net/images/wappen/head/1.png');
});
await assert.rejects(() => boundedJson(new Response(JSON.stringify({ x: 'a'.repeat(1000) })), 100)); tests++;
assert.deepEqual(await boundedJson(new Response('{"ok":true}'), 100), { ok: true }); tests++;
console.log(`Workshop: ${tests} verificações passaram.`);

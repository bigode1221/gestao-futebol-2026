import assert from 'node:assert/strict'
import {createDefaultClubs} from '../src/engine/database'
import {venueMesh,venuePlan} from '../src/engine/venue/model'
import {sides} from '../src/engine/venue/arena'
import {buildCampusPreview} from '../src/components/ClubCampusView'
import {advanceCampusProjects,PROJECTS,stadiumCapacity,startCampusProject} from '../src/engine/clubCampus'
import {createNewGameSave} from '../src/engine/seasonEngine'
const club=createDefaultClubs()[0]
const capacity=stadiumCapacity(club)
for(const key of sides){
  const next=buildCampusPreview(club,'stadium',key)
  assert.equal(stadiumCapacity(next),capacity+(key==='north'||key==='south'?2000:2500))
  assert.equal(stadiumCapacity(club),capacity)
  const plan=venuePlan(next)
  for(const ghost of [key,undefined]){
    const data=venueMesh(plan,'day',0,false,{ghost})
    assert.ok(data.length%18===0 && data.every(Number.isFinite))
    assert.equal(data.some((v,i)=>i%6===5 && v>1.7),ghost!==undefined)
    console.log(key,ghost?'prévia':'concluída',data.length/18,'triângulos')
  }
}
const data=venueMesh(venuePlan(club),'day',0,false,{})
assert.ok(data.every(Number.isFinite))
console.log('Vista geral',data.length/18,'triângulos')

const save=createNewGameSave({managerName:'Teste',managerNationality:'Brasil',userClubId:club.id})
const before=save.clubs.find(c=>c.id===save.userClubId)!
const balance=before.budgetMillions
const preview=buildCampusPreview(before,'stadium','north')
const started=startCampusProject(save,before.id,'north')
assert.ok(started.ok,started.message)
const during=started.save.clubs.find(c=>c.id===before.id)!
assert.equal(before.budgetMillions,balance)
assert.equal(during.budgetMillions,balance-PROJECTS.north.cost[0])
assert.equal(stadiumCapacity(during),stadiumCapacity(before))
assert.equal(venuePlan(during).projects.north.remaining,PROJECTS.north.rounds)
const work=venueMesh(venuePlan(during),'day',0,false,{})
assert.ok(work.every(Number.isFinite))
assert.notEqual(work.length,data.length)
for(let i=0;i<PROJECTS.north.rounds;i++)advanceCampusProjects(during)
assert.equal(stadiumCapacity(during),stadiumCapacity(preview))
assert.deepEqual(venuePlan(during),venuePlan(preview))
console.log('Obra concluída com o custo, prazo e capacidade da prévia.')

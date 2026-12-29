import assert from 'node:assert/strict'
import {venueScale} from '../src/components/Venue3D'
import {createDefaultClubs} from '../src/engine/database'
import {venueMesh,venuePlan} from '../src/engine/venue/model'
import {frontSeats} from '../src/engine/venue/crowd'
import {broadcastCamera} from '../src/engine/venue/broadcast'
import {cameraMatrix} from '../src/engine/venue/mesh'
import {Frustum,partitionWorld,drawVisible} from '../src/engine/venue/visibility'

const club=createDefaultClubs()[0]
const plan=venuePlan(club)
const before=JSON.stringify(plan)
const full=venueMesh(plan,'day',100,true,{})
assert.ok(full.length%18===0 && full.every(Number.isFinite))
assert.ok(full.length>venueMesh(plan,'day',100,true).length)
const seats=frontSeats(full)
assert.ok(seats.some(s=>s.variant>=8 && s.x>57),'Visitantes atrás do gol')
assert.ok(seats.some(s=>s.variant<8 && s.z< -38),'Mandantes na lateral')
assert.equal(frontSeats(venueMesh(plan,'night',0,true,{})).length,0)
const expanded=structuredClone(plan)
expanded.projects.north.level++
assert.ok(venueMesh(expanded,'day',100,true,{}).length>full.length)
assert.equal(JSON.stringify(plan),before)

const {sectors}=partitionWorld(full)
const aspect=16/9
const tv=broadcastCamera([0,.15,0],aspect,0,null)
const view=new Frustum(cameraMatrix(tv.eye,tv.target,aspect,tv.fov))
let visible=0
drawVisible(sectors,view,(_,count)=>{visible+=count/3})
assert.ok(visible>0 && visible<full.length/18)
assert.equal(venueScale(1280,720,true,4096,1),3)
assert.equal(venueScale(1280,720,true,2048,1),1.6)
assert.equal(venueScale(1280,720,false,4096,3),1.5)
console.log('Arena ao vivo, lotação, ampliação, câmeras e resolução OK',
  {triangulos:full.length/18,visiveisTV:visible,primeirasFileiras:seats.length})

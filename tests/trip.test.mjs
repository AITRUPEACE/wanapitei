import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyCamp,canRest,newCamp} from '../src/trip.ts'

const pitch = id => ({kind:'pitch', id})
const collect = id => ({kind:'collect', id})
const rest = seat => ({kind:'rest', seat})
const ignite = {kind:'ignite'}, cook = {kind:'cook'}, cancel = {kind:'cancelRest'}
const fire = [collect(0),collect(1),ignite]
const tents = [pitch(0),pitch(1)]
const trace = (events, camp = newCamp()) => events.reduce((state,e) => applyCamp(state,e,1).camp, camp)
const ready = () => trace([...fire,cook,...tents])

function ignored(state,e,n=1) {
  const result = applyCamp(state,e,n)
  assert.equal(result.camp,state)
  assert.equal(result.consumeFish,0)
}

test('Camp starts empty and each trip owns its flags', () => {
  const a = newCamp(), b = newCamp()
  assert.deepEqual(a,{phase:'evening',tents:[false,false],wood:[false,false],
    fireLit:false,supper:false,restVotes:[false,false]})
  for (const key of ['tents','wood','restVotes']) assert.notEqual(a[key],b[key])
  assert.equal(canRest(a),false)
})

test('Two distinct pickups and footprints are required even for simultaneous actions', () => {
  for (const id of [0,1]) {
    const c = trace([pitch(id),collect(id)])
    ignored(c,collect(id))
    ignored(c,pitch(id))
    ignored(c,ignite)
    ignored(c,rest(1))
    assert.equal(c.tents[1-id], false)
    assert.equal(c.wood[1-id], false)
    assert.equal(trace([collect(1-id),ignite], c).fireLit,true)
  }
  const a = newCamp()
  for (const e of [collect(-1),pitch(2),ignite,cook,rest(0),cancel,{kind:'bad'}]) ignored(a,e)
})

test('Cooking in seat order spends exactly one shared fish and cannot repeat', () => {
  const hot = trace(fire)
  ignored(hot,ignite)
  for (const n of [0,-1,.5,NaN,Infinity,'1']) ignored(hot,cook,n)
  for (const count of [1,2]) {
    const first = applyCamp(hot,cook,count)
    assert.equal(first.consumeFish,1)
    assert.equal(first.camp.supper,true)
    ignored(first.camp,cook,count-first.consumeFish)
    ignored(first.camp,rest(1))
  }
  ignored(trace([...tents,...fire]),rest(0))
})

test('Either order works with immutable input and no duplicate votes', () => {
  for (const events of [[...fire,cook,...tents],[...tents.toReversed(),...fire,cook]]) {
    let camp = newCamp()
    for (const e of events) {
      for (const key of ['wood','tents','restVotes']) Object.freeze(camp[key])
      const result = applyCamp(Object.freeze(camp),e,1)
      assert.notEqual(result.camp,camp)
      camp = result.camp
    }
    assert.ok(canRest(camp))
    for (const seat of [0,1]) {
      const first = trace([rest(seat)],camp)
      assert.equal(first.phase,'evening')
      ignored(first,rest(seat))
      const awake = trace([rest(1-seat)],first)
      assert.deepEqual(awake,{...camp,phase:'morning',fireLit:false})
      assert.equal(canRest(awake),false)
      for (const e of [...events,rest(0),rest(1),cancel]) ignored(awake,e)
    }
  }
})

test('Either seat may back out, two new approvals are then needed', () => {
  const camp = ready()
  ignored(camp,rest(8))
  const cancelled = trace([rest(0),cancel],camp)
  assert.deepEqual(cancelled,camp)
  const invited = trace([rest(1)],cancelled)
  assert.deepEqual(invited.restVotes,[false,true])
  assert.equal(trace([rest(0)],invited).phase,'morning')
})

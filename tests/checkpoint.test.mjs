import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campSaves,checkpoint,readCheckpoint,resume,saveKey} from '../src/checkpoint.ts'
import {World,valid,empty,newCast} from '../src/sim.ts'
import {safeSpots} from '../src/river/layout.ts'

function storage(){
 let value=null,writes=0
 const store={
  getItem(key){assert.equal(key,saveKey);return value},
  setItem(key,text){assert.equal(key,saveKey);value=text;writes++},
  removeItem(key){assert.equal(key,saveKey);value=null}
 }
 return {store,get writes(){return writes},get value(){return value}}
}
function supper(){
 const w=new World()
 w.startTrip(false) // v0.5 save compatibility
 w.shot=null
 w.camp={...w.camp,supper:true,fireLit:true,tents:[true,false],wood:[true,true]}
 w.ps[0].caught=3;w.ps[0].kept=2;w.cooked=1
 return w
}

test('supper with a tent still to pitch safely resumes without a live line, work or votes',()=>{
 const w=supper()
 w.ps[1].f={...newCast(w.ps[0]),phase:'land'}
 w.ps[1].caught=1
 w.ps[1].z=99
 w.ps[0].work={kind:'pitch',id:1,total:48,ticks:37}
 const data=checkpoint(w)
 assert.deepEqual(data,{version:1,spawn:'hearth',tents:[true,false],creels:[{caught:3,kept:2},{caught:0,kept:0}]})
 resume(w,readCheckpoint(JSON.stringify(data)))
 assert.deepEqual(w.camp,{phase:'evening',tents:[true,false],wood:[true,true],supper:true,fireLit:true,restVotes:[false,false]})
 assert.equal(w.stock,1)
 assert.equal(w.shot,null)
 for(const p of w.ps){
  assert.deepEqual([p.x,p.z],safeSpots.hearth[p.index])
  assert.ok(valid(p.x,p.z,true)&&p.river)
  assert.deepEqual([p.work,p.f,p.vx,p.vz],[null,null,0,0])
 }
 assert.deepEqual(checkpoint(w),data)
})

test('one write per stable change, no writes for free play, pending invites or night camera',()=>{
 const db=storage(),saves=campSaves(()=>db.store)
 const other=new World()
 saves.track(other)
 other.startTrip()
 saves.track(other)
 assert.equal(db.writes,0)
 const w=supper()
 for(let i=0;i<120;i++)saves.track(w)
 assert.equal(db.writes,1)
 assert.equal(saves.status(w),'Supper saved')
 w.camp.tents[1]=true
 saves.track(w)
 w.camp.restVotes[0]=true
 saves.track(w)
 assert.equal(db.writes,2)
 assert.deepEqual(readCheckpoint(db.value).tents,[true,true])
 w.camp.phase='morning'
 w.shot='sleep'
 saves.track(w)
 assert.equal(db.writes,2)
 w.shot='dawn'
 saves.track(w)
 assert.equal(db.writes,3)
 assert.equal(saves.status(w),'Morning saved')
 const reload=campSaves(()=>db.store)
 resume(other,reload.saved)
 assert.equal(other.shot,'dawn')
 assert.equal(other.camp.phase,'morning')
 assert.ok(!other.camp.fireLit&&!other.invited)
 assert.deepEqual(other.ps.map(p=>[p.x,p.z]),safeSpots.bank)
 other.step([{...empty(),pressed:true},empty()])
 assert.equal(other.shot,null)
 reload.track(other)
 assert.equal(db.writes,3)
 other.ps[1].caught++
 reload.track(other)
 assert.equal(db.writes,4)
 assert.equal(readCheckpoint(db.value).creels[1].caught,1)
 reload.erase()
 assert.equal(db.value,null)
 assert.equal(reload.saved,null)
})

test('ignore truncated, unrecognised, inconsistent and oversized camp data',()=>{
 const data=checkpoint(supper())
 const bad=[
  {version:2},{version:'1'},{spawn:'toString'},{spawn:'boat'},{spawn:'bank'},
  {tents:[]},{tents:[1,false]},{tents:[true,false,true]},{creels:null},{creels:[]},
  ...[null,{caught:1,kept:2},{caught:0,kept:0},{caught:1,kept:-1},{caught:1.3,kept:1},
      {caught:1e9,kept:1},{caught:'2',kept:1}].map(c=>({creels:[c,data.creels[1]]}))
 ]
 for(const text of [null,'{','null','x'.repeat(1200),...bad.map(o=>JSON.stringify({...data,...o}))])
  assert.equal(readCheckpoint(text),null)
})

test('unavailable storage never stops the evening or a restart',()=>{
 const w=supper()
 const deny=()=>{throw Error('blocked')}
 for(const prop of ['access','getItem','setItem','removeItem']){
  const store=storage().store
  store[prop]=deny
  const s=campSaves(prop==='access'?deny:()=>store)
  s.track(w)
  s.erase()
  assert.equal(s.saved,null)
  assert.equal(s.available,false)
  assert.equal(s.status(w),'This trip is in memory only')
  assert.equal(w.camp.supper,true)
 }
})

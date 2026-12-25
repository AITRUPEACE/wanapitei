import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import * as T from 'three'
import {createCat} from '../src/cat/index.ts'
import {companion} from '../src/companion.ts'
import {haunts,hideout,nooks,offLane,path,room,stepAside} from '../src/cat/places.ts'
import {arrivals,bankHeight,chairs,crossing,FIRE,obstacles,riverEdge,safeSpots,trees} from '../src/river/layout.ts'
import {CY,empty,newCast,SY,valid,World} from '../src/sim.ts'

const at = (x,z,rod=null,kept=0) => ({x,z,rod,kept})
const apart = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
const fire = {x:FIRE[0],z:FIRE[1]}
const home = arrivals.map(([x,z]) => at(x,z)), bank = [at(-3.4,-.35),at(-1.2,-.4)], tips = [at(.95,5.05),at(2.95,4.3)]
// How far a is to the side of b, and in front of it, as the shared camera sees them.
const seen = (a,b) => ({side:Math.abs(CY*(a.x-b.x)-SY*(a.z-b.z)),front:SY*(a.x-b.x)+CY*(a.z-b.z)})

// Drives the cat the way the scene does, with fresh values for every frame.
function stage(cues={}) {
  const root = new T.Group(), update = createCat(root), cat = root.getObjectByName('tuxedo cat')
  const now = {seconds:0,phase:'evening',fireLit:false,supper:false,campers:home,...cues}
  const bone = name => cat.getObjectByName(name)
  const show = () => update({...now,campers:now.campers.map(p => ({...p}))})
  show()
  return {
    root, cat, bone, now, show,
    run(seconds, next={}, each=()=>{}) {
      Object.assign(now,next)
      for (let n=Math.round(seconds*60);n>0;n--) { now.seconds += 1/60; show(); each() }
    },
    // Where the face points, in world space.
    look() {
      root.updateMatrixWorld(true)
      return new T.Vector3(0,0,1).transformDirection(bone('head').matrixWorld)
    },
    // The catchlights vanish when the lids come down.
    get asleep() { return bone('sparkL').scale.x<.1 && bone('sparkR').scale.x<.1 },
    get hips() { return bone('spine0').position.y },
    get tall() { return bone('head').position.y },
    paws() {
      root.updateMatrixWorld(true)
      return ['pawL','pawR','toeL','toeR'].map(name => bone(name).getWorldPosition(new T.Vector3()))
    },
    pose() { return bones(cat).flatMap(b => [...b.position,...b.quaternion,...b.scale]) }
  }
}
const bones = cat => { const list = [cat]; cat.traverse(o => o.isBone && list.push(o)); return list }
const meshes = root => { const list = []; root.traverse(o => o.isMesh && list.push(o)); return list }

// Dry, off the stepping stones and clear of everything the campers bump into. Checked against the river, not the cat's own map.
function safe({x,z}) {
  return z<riverEdge(x)-.3 && !crossing(x,z) && Math.hypot(x-FIRE[0],z-FIRE[1])>1
    && obstacles.every(([a,b,r]) => Math.hypot(x-a,z-b)>r+.05)
}

test('It hides by the pine, peeks out and then keeps to quiet corners of the camp', () => {
  const s = stage(), start = s.cat.position.clone(), rests = []
  const behind = t => apart(s.cat.position,t)<.9 && seen(s.cat.position,t).front<0, aside = t => seen(s.cat.position,t).side
  const pine = trees.map(([x,z,r]) => ({x,z,r})).find(t => behind(t) && aside(t)<t.r)
  assert.ok(pine,'starts behind a trunk')
  s.run(6)
  assert.ok(aside(pine)>pine.r+.1,'has edged out')
  assert.ok(behind(pine),'without leaving cover')
  let still = 0, last = s.cat.position.clone()
  s.run(240,{},() => {
    const p = s.cat.position
    assert.ok(safe(p),`strayed to ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`)
    assert.ok(apart(p,last)<.045,'never jumps along the ground')
    still = apart(p,last)<1e-6 ? still+1 : 0
    if (still===90) rests.push(p.clone())
    last.copy(p)
  })
  const places = rests.filter((p,i) => rests.findIndex(q => apart(p,q)<.6)===i)
  assert.ok(places.length>=4,`only rested in ${places.length} places`)
  for (const p of rests) assert.ok(offLane(p.x,p.z)>.35,'rests off the walking routes')
})

test('Either angler gets company, and a bent rod gets all of its attention', () => {
  // On the bank below the fire, and out on the two tips of the point.
  for (const spots of [bank,tips]) for (const seat of [0,1]) {
    const s = stage(), angler = spots[seat], {bearing} = newCast({...angler,index:seat,river:true,casts:0})
    const cue = rod => ({campers:spots.map((p,i) => i===seat ? {...p,rod} : p)})
    for (const p of spots) assert.ok(valid(p.x,p.z,true))
    s.run(30)
    s.run(12,cue('drift'))
    assert.ok(apart(s.cat.position,angler)<2.4,'sits near the angler')
    assert.ok(seen(s.cat.position,angler).side>.6,'and beside them on screen, clear of the rod')
    assert.ok(safe(s.cat.position))
    // Land a few fish at different moments. It never takes long to notice.
    for (const fight of [5,3.3,3.7,4.1]) {
      s.run(fight,cue('reel'))
      const line = new T.Vector3(angler.x+3.5*Math.sin(bearing)-s.cat.position.x,0,angler.z+3.5*Math.cos(bearing)-s.cat.position.z).normalize()
      assert.ok(s.look().setY(0).normalize().dot(line)>.8,'watches the line')
      const low = s.tall
      s.run(1.3,cue('land'))
      const up = new T.Vector3(angler.x-s.cat.position.x,0,angler.z-s.cat.position.z).normalize()
      assert.ok(s.tall>low+.1,'stands up for a look at the catch')
      assert.ok(s.look().setY(0).normalize().dot(up)>.8,'and looks at whoever caught it')
    }
  }
})

test('A bite brings it out of hiding', () => {
  const s = stage()
  s.run(3)
  s.run(9,{campers:[at(-1.2,-.4,'bite'),home[1]]})
  assert.ok(apart(s.cat.position,{x:-1.2,z:-.4})<2.4)
})

test('It walks on four feet that stay where they are put', () => {
  const s = stage(), steps = [0,0,0,0], still = [0,0,0,0]
  let was = s.paws(), last = s.cat.position.clone(), ticks = 0, planted = 0, adrift = 0
  s.run(90,{},() => {
    const paws = s.paws(), pace = apart(s.cat.position,last)*60, walking = pace>.35 && pace<.7
    let down = 0
    paws.forEach((p,i) => {
      if (p.distanceTo(was[i])<.004) { still[i]++; down++; return }
      if (walking && still[i]>3) steps[i]++
      still[i] = 0
    })
    if (walking) { ticks++; planted += down; if (!down) adrift++ }
    was = paws; last.copy(s.cat.position)
  })
  assert.ok(ticks>300 && planted/ticks>2.2,`${(planted/ticks).toFixed(2)} paws down on average`)
  assert.ok(adrift/ticks<.02,`${adrift} of ${ticks} ticks with nothing on the ground`)
  assert.ok(Math.min(...steps)>12 && Math.min(...steps)>.75*Math.max(...steps),`steps taken ${steps}`)
})

test('Paws rest on the rock, however it slopes', () => {
  // From camp over the steep side of the shelf and back, then out on the point.
  const s = stage(), shelf = at(-11.4,3.2), lifted = []
  const slope = ({x,z}) => Math.hypot(bankHeight(x+.1,z)-bankHeight(x-.1,z),bankHeight(x,z+.1)-bankHeight(x,z-.1))/.2
  let was = s.paws(), planted = 0, steepest = 0
  const measure = () => {
    const paws = s.paws(), shade = s.cat.getObjectByName('shadow').getWorldPosition(new T.Vector3())
    paws.forEach((p,i) => {
      if (p.distanceTo(was[i])>.0015) return
      planted++; steepest = Math.max(steepest,slope(p))
      // Half the thickness of a paw, and the soles of everyone's boots.
      if (Math.abs(p.y-bankHeight(p.x,p.z)-.056)>.012) lifted.push(p)
    })
    assert.ok(Math.abs(shade.y-bankHeight(shade.x,shade.z)-.044)<.035,'the shadow lies on the ground')
    was = paws
  }
  s.run(20)
  s.run(30,{campers:[{...shelf,rod:'drift'},at(-9.6,1.4)]},measure)
  assert.ok(apart(s.cat.position,shelf)<2.4)
  s.run(30,{campers:[{...tips[0],rod:'reel'},home[1]]},measure)
  assert.ok(planted>5000 && steepest>.3,`${planted} paws down, slopes up to ${steepest.toFixed(2)}`)
  // It may hold one up for a wash or a hop.
  assert.ok(lifted.length/planted<.04,`${lifted.length} of ${planted} in the air`)
})

test('A catch let go while it is still running over ends in a sit, not in legs walking on the spot', () => {
  const s = stage(), far = [at(-1.2,-.4),home[1]]
  s.run(30)
  const start = s.cat.position.clone(), rod = phase => ({campers:[{...far[0],rod:phase},far[1]]})
  for (let n=0;n<400 && apart(s.cat.position,start)<.8;n++) s.run(1/60,rod('reel'))
  s.run(.1,rod('land'))
  s.run(1,{campers:far})
  const still = s.paws()
  s.run(.5)
  s.paws().forEach((p,i) => assert.ok(p.distanceTo(still[i])<.01))
})

test('Supper means begging, one look at the stars and a nap beside a chair', () => {
  const kept = [at(-1.2,-1.5,null,1),at(.2,-1.6)], s = stage()
  s.run(30)
  s.run(14,{fireLit:true,campers:kept})
  assert.ok(apart(s.cat.position,fire)<2.6,'waits by the fire')
  const pan = new T.Vector3(fire.x-s.cat.position.x,0,fire.z-s.cat.position.z).normalize()
  assert.ok(new T.Vector3(Math.sin(s.cat.rotation.y),0,Math.cos(s.cat.rotation.y)).dot(pan)>0,'turned towards it')
  let glances = 0, up = false, shut = 0, slept = false
  s.run(75,{supper:true},() => {
    const high = s.look().y>.6
    if (high && !up && !slept) glances++
    up = high
    // Three seconds with the eyes shut is no blink.
    shut = s.asleep ? shut+1 : 0
    if (shut===180) slept = true
  })
  assert.equal(glances,1,'looks up once')
  assert.ok(slept && s.hips<.1,'then curls up and falls asleep')
  assert.ok(chairs.some(([x,z]) => Math.hypot(s.cat.position.x-x,s.cat.position.z-z)<1.1),'next to a chair')
  assert.ok(safe(s.cat.position) && offLane(s.cat.position.x,s.cat.position.z)>.35)
  // A late fish lifts its head. Then it goes back to sleep where it was.
  const bed = s.cat.position.clone()
  let peeking = 0
  s.run(3,{campers:[at(2.06,1.9,'reel',1),kept[1]]},() => { if (!s.asleep) peeking++ })
  assert.ok(peeking>60,'opens its eyes')
  s.run(6,{campers:kept})
  assert.equal(s.asleep,true)
  assert.ok(apart(s.cat.position,bed)<.01)
})

test('It finds a bed it can reach when two people stand side by side at the fire', () => {
  const s = stage()
  s.run(30)
  s.run(14,{fireLit:true,campers:[at(-1.7,-.5,null,1),at(-.7,-.5)]})
  let naps = 0
  s.run(45,{supper:true},() => { if (s.asleep && s.hips<.1) naps++ })
  assert.ok(naps>15*60,`slept ${(naps/60).toFixed(1)} s`)
  assert.ok(nooks.some(n => apart(n,s.cat.position)<.25))
})

test('Continue after supper finds it in bed. It lifts its head, and that is all', () => {
  const s = stage({fireLit:true,supper:true,campers:safeSpots.hearth.map(([x,z]) => at(x,z,null,1))}), bed = s.cat.position.clone()
  assert.ok(nooks.some(n => apart(n,bed)<.01))
  let hello = 0, naps = 0
  s.run(6,{},() => { if (!s.asleep) hello++ })
  assert.ok(hello>120,'opens its eyes for them')
  s.run(40,{},() => {
    if (s.asleep) naps++
    assert.ok(s.hips<.1 && apart(s.cat.position,bed)<.01,'without a second supper')
  })
  assert.ok(naps>25*60)
})

test('Morning finds it asleep by the fire. It stretches and gets on with the day', () => {
  const s = stage({phase:'morning',supper:true})
  s.run(1)
  assert.equal(s.asleep,true)
  assert.ok(nooks.some(n => apart(n,s.cat.position)<.01))
  for (const p of home) assert.ok(seen(p,s.cat.position).side>.6,'with nobody in front of it')
  const bed = s.cat.position.clone()
  let awake = 0, far = 0, bow = 9, chin = 9
  s.run(60,{},() => {
    if (!s.asleep) awake++
    far = Math.max(far,apart(s.cat.position,bed))
    bow = Math.min(bow,s.bone('spine4').position.y-s.bone('spine0').position.y)
    if (s.hips>.2) chin = Math.min(chin,s.tall)
  })
  assert.ok(bow<-.06,'elbows down, tail end up')
  assert.ok(chin>.12,'without pressing its chin into the ground')
  assert.ok(awake>40*60)
  assert.ok(far>1.5,'and off it goes')
})

test('Simulation time is the only clock. A pause freezes every bone', () => {
  const s = stage()
  s.run(47.5)
  const before = s.pose()
  // Whatever else changes, no time has passed.
  Object.assign(s.now,{fireLit:true,campers:[at(-2,-1,'reel'),at(3,0,'bite')]})
  for (let i=0;i<120;i++) s.show()
  assert.deepEqual(s.pose(),before)
  s.run(.2)
  assert.notDeepEqual(s.pose(),before)
})

test('Slow and fast screens show the same cat, and a new evening starts over', () => {
  const [a,b,c] = [stage(),stage(),stage()]
  for (const [seconds,cues] of [[25,{}],[9,{campers:[at(3.7,.3,'reel'),home[1]]}],[21,{campers:home,fireLit:true}]]) {
    for (const s of [a,b,c]) Object.assign(s.now,cues)
    const from = a.now.seconds
    for (let n=1;n<=seconds*60;n++) {
      a.now.seconds = b.now.seconds = c.now.seconds = from+n/60
      a.show()
      if (n%2===0) b.show()
      c.show(); c.show()
    }
  }
  assert.deepEqual(b.pose(),a.pose())
  assert.deepEqual(c.pose(),a.pose())
  Object.assign(a.now,{seconds:0,fireLit:false,campers:home}); a.show()
  assert.ok(apart(a.cat.position,hideout.behind)<.01)
})

test('Three meshes for the whole trip, and the scene keeps its group', () => {
  const s = stage(), all = meshes(s.root)
  const parts = () => all.flatMap(m => [m.geometry,m.material,m.geometry.attributes.position.array])
  const before = parts(), triangles = all.reduce((n,m) => n+(m.geometry.index??m.geometry.attributes.position).count/3,0)
  assert.equal(all.length,3)
  assert.ok(triangles<16000,`${triangles} triangles`)
  assert.ok(all.every(m => !m.castShadow),'the baked shadow map stays baked')
  s.root.visible = false
  s.run(40); s.run(8,{campers:[at(-1.2,-.4,'reel'),home[1]]}); s.run(40,{campers:home,fireLit:true,supper:true}); s.run(12,{phase:'morning'})
  assert.deepEqual(meshes(s.root),all)
  parts().forEach((part,i) => assert.equal(part,before[i]))
  assert.equal(s.root.visible,false,'visibility belongs to the scene')
  assert.deepEqual([...s.root.position,...s.root.scale],[0,0,0,1,1,1])
  let lights = 0
  s.root.traverse(o => o.isLight && lights++)
  assert.equal(lights,0)
})

test('It waits for someone to clear a narrow gap instead of pacing', () => {
  // Between the fire and the water is the only way to the other half of camp.
  const s = stage(), angler = at(-4.6,-.3,'drift'), friend = at(-2.2,-.4)
  s.run(16)
  s.run(24,{campers:[angler,friend]})
  const stop = s.cat.position.clone()
  assert.ok(apart(stop,friend)<2 && apart(stop,angler)>3,'stops short of them')
  s.run(30,{},() => assert.ok(apart(s.cat.position,stop)<.01,'and sits tight'))
  s.run(25,{campers:[angler,at(1,-1)]})
  assert.ok(apart(s.cat.position,angler)<2.4,'then carries on')
})

test('Nobody gets followed onto the stepping stones', () => {
  const s = stage(), dry = () => assert.ok(safe(s.cat.position))
  s.run(16)
  s.run(40,{campers:[at(-9.2,4.9),at(-9.47,3.7)]},dry)
  s.run(40,{campers:[at(-5.5,10.5),at(-9.2,4.9)]},dry)
  s.run(40,{campers:[at(1.2,22.4),at(.6,20.8)]},dry)
})

test('Wherever its own map is open, the river agrees', () => {
  let open = 0
  for (let x=-20;x<11.5;x+=.1) for (let z=-6.5;z<6.3;z+=.1) {
    if (room(x,z)<.1) continue
    open++
    assert.ok(safe({x,z}),`${x.toFixed(1)}, ${z.toFixed(1)}`)
  }
  assert.ok(open>15000,`${open} points`)
})

test('Every resting place is safe, off the routes and within reach', () => {
  for (const p of [...haunts,...nooks,hideout.out]) {
    assert.ok(safe(p) && offLane(p.x,p.z)>.35,`${p.x}, ${p.z}`)
    for (const from of [hideout.out,...nooks]) {
      let here = from
      for (const next of path(from,p,[])) {
        for (let k=0;k<=1;k+=.05) assert.ok(safe({x:here.x+(next.x-here.x)*k,z:here.z+(next.z-here.z)*k}))
        here = next
      }
      assert.ok(apart(here,p)<.01,'arrives')
    }
  }
  for (const n of nooks) assert.ok(chairs.some(([x,z]) => Math.hypot(n.x-x,n.z-z)<1.1),'by a chair')
})

test('The route planner always answers', () => {
  // Rounding once sent it round in circles on long open walks like these two. A stuck planner would freeze the game,
  // so it runs in a process of its own with a deadline.
  const long = [[[-16.53,-1.41],[10.44,-3.4],[-5.86,-.5],[-12.26,-5.51]],[[-14.1,2.52],[7.2,-5.77],[-16.91,.9],[-4.11,-.73]]]
  const code = `
    const {path,room} = await import(${JSON.stringify(new URL('../src/cat/places.ts',import.meta.url).href)})
    let s = 7, legs = 0
    const rnd = () => { s = Math.imul(s^s>>>15,0x2c1b3c6d)+0x6d2b79f5|0; return ((s^s>>>14)>>>0)/4294967296 }
    const spot = () => { for (;;) { const x = rnd()*30-19, z = rnd()*11.6-6; if (room(x,z)>.1) return {x,z} } }
    const go = (from,to,a,b) => { legs += path(from,to,[a,b]).length }
    for (const spots of ${JSON.stringify(long)}) go(...spots.map(([x,z]) => ({x,z})))
    for (let i=0;i<2500;i++) go(spot(),spot(),spot(),spot())
    if (!(legs>=2502)) process.exit(2)`
  const run = spawnSync(process.execPath,['--input-type=module','-e',code],{timeout:15000,encoding:'utf8'})
  assert.equal(run.status,0,run.error?.message ?? run.stderr)
})

test('It gets out from underfoot', () => {
  const s = stage(), p = s.cat.position, away = at(10,-2.5), near = []
  s.run(30)
  for (let n=0;n<60;n++) {
    // Let it settle wherever it likes, then walk straight at it from a side that a camper can come from.
    s.run(4,{campers:[away,away]})
    const sx = Math.sin(n*Math.PI/4), sz = Math.cos(n*Math.PI/4), {x,z} = p
    if (!Array.from({length:35},(_,i) => valid(x+sx*i/10,z+sz*i/10,true)).every(Boolean)) continue
    let far = 3.4, closest = far
    s.run(2,{},() => {
      far -= 3.22/60
      s.now.campers = [at(x+sx*far,z+sz*far),away]
      closest = Math.min(closest,apart(p,s.now.campers[0]))
      assert.ok(safe(p),'and stays on safe ground')
    })
    near.push(closest)
  }
  near.sort((a,b) => a-b)
  assert.ok(near.length>15,`${near.length} walks`)
  // People can go anywhere they like, so a rare close shave is fine.
  assert.ok(near[Math.floor(near.length/10)]>.45 && near[near.length>>1]>.75,near.map(d => d.toFixed(2)).join(' '))
})

test('It steps aside without crossing in front of anyone', () => {
  let walks = 0
  for (const spot of [at(-1,-.6),at(1.2,.2),at(1.4,1.4),at(-4,-.7),at(-9.3,1)]) for (let k=0;k<8;k++) for (const side of [-.4,-.12,.12,.4]) {
    // Someone two metres away walks at the spot. The cat is a little to one side of it.
    const dx = Math.sin(k*Math.PI/4), dz = Math.cos(k*Math.PI/4), who = at(spot.x-dx*2,spot.z-dz*2)
    const from = at(spot.x+dz*side,spot.z-dx*side)
    if (!valid(who.x,who.z,true) || room(from.x,from.z)<.3) continue
    const to = stepAside(from,[who,at(10,-2.5)],who,{x:dx*3.22,z:dz*3.22})
    walks++
    assert.ok((dz*(to.x-who.x)-dx*(to.z-who.z))*side>0,`${JSON.stringify(from)} went to ${JSON.stringify(to)}`)
  }
  assert.ok(walks>80,`${walks} walks`)
})

test('Two restless campers never push it into anything, and their trip is the same without it', () => {
  // The real simulation, with sticks and buttons all over the place.
  const play = watched => {
    const w = new World(), root = new T.Group(), update = watched && companion(root,w)
    const cat = root.getObjectByName('tuxedo cat'), sticks = [empty(),empty()], frames = {shown:0,hidden:0}
    let s = 5, last = null
    const rnd = () => { s = Math.imul(s^s>>>15,0x2c1b3c6d)+0x6d2b79f5|0; return ((s^s>>>14)>>>0)/4294967296 }
    w.startTrip()
    for (let n=0;n<60*150;n++) {
      sticks.forEach((c,i) => {
        const f = w.ps[i].f, was = c.act
        if (rnd()<.02) { const a = rnd()*7, on = rnd()<.8 ? 1 : 0; c.x = Math.sin(a)*on; c.z = Math.cos(a)*on }
        c.act = f?.phase==='charge' ? f.power<.4 : f?.phase==='reel' ? f.tension<.6 : rnd()<.04
        c.pressed = c.act && !was
      })
      w.step(sticks)
      if (!watched) continue
      update()
      assert.equal(root.visible,!w.shot,'only cinematics hide it')
      frames[w.shot ? 'hidden' : 'shown']++
      if (w.shot) { last = null; continue }
      assert.ok(safe(cat.position),`strayed to ${cat.position.x.toFixed(2)}, ${cat.position.z.toFixed(2)}`)
      if (last) assert.ok(apart(cat.position,last)<.045,'never jumps along the ground')
      last = cat.position.clone()
    }
    if (watched) assert.ok(frames.shown>60*60 && frames.hidden)
    assert.ok(w.ps[0].casts && w.ps[1].casts,'both of them fished')
    return JSON.stringify([w.time,w.camp,w.stock,w.ps])
  }
  assert.equal(play(true),play(false))
  const w = new World(), root = new T.Group(), update = companion(root,w)
  w.step([empty(),empty()]); update()
  assert.equal(root.visible,false,'and free fishing has no cat')
})

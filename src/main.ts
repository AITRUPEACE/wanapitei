import {aimPoint} from './journey/darts.ts'
import {effects} from './foley.ts'
import {campSaves,resume,saveNames,morningStart} from './checkpoint.ts'
import {scenesAt} from './river/views.ts'
import {journeyHUD,campNotice,campPrompt,storyHUD,toggleJournal} from './tripHUD.ts'
import {createShow} from './places/show.ts'
import {Devices,deviceKeys} from './input.ts'
import {World,species,canNet,waterHere,actionHere,clamp} from './sim.ts'
import {fixedLoop,aiming,cue,range,WARN} from './feel.ts'
import {makeView} from './scene.ts'
declare const __TEST__:boolean
const $=(n:string)=>document.getElementById(n)!
function txt(n:string,s:string){const el=$(n);if(el.textContent!==s)el.textContent=s}
function html(n:string,s:string){const el=$(n);if(el.dataset.v!==s){el.innerHTML=s;el.dataset.v=s}}
const world=new World(),devices=new Devices(),names=['Mish','Cris']
const lake=$('lake') as HTMLAudioElement
const foley=effects()
let lastEffect=0,sound=true
lake.volume=.36
function startSound(){
 if(sound&&!document.hidden)foley.wake()
 if(sound&&!document.hidden&&lake.paused)lake.play().then(()=>$('sound').classList.remove('muted')).catch(()=>$('sound').classList.add('muted'))
}
function audioToggle(){sound=lake.paused;if(sound)startSound();else{foley.mute();lake.pause();$('sound').classList.add('muted')}}
function fullscreen(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
let show:ReturnType<typeof createShow>
let quality=1,statsOn=false,boot=false,mode:'title'|'play'|'pause'='title',guide=false
const saves=campSaves(()=>window.localStorage)
let confirming=false
let overlook=-1
let fromHelp=false,snap=false,lost='',ticks=0,elapsed=0,frames=0,avg=0,last=0
let resize:(q?:number)=>void=()=>{}
const clock=fixedLoop(()=>{world.step(devices.edges);saves.track(world);devices.consume();ticks++})
function menuUI(){
 if(show?.active)return
 $('bubble').hidden=true
 $('confirmTrip').hidden=!confirming
 $('panel').hidden=mode==='play';$('menu').hidden=guide||confirming;$('help').hidden=!guide
 $('voyage').hidden=mode!=='play'||world.journey.stage!=='ride'
 $('ending').hidden=mode!=='play'||world.journey.stage!=='gift'&&!world.tackle?.showing
 $('story').hidden=mode!=='play'||!world.shot
 $('hud').hidden=mode!=='play'||!!world.shot;$('pauseGame').hidden=mode!=='play'
 txt('title',mode==='title'?'Wanapitei':'Paused')
 const saved=saves.saved
 txt('subtitle',mode==='title'?(saved?'Saved trip  ·  '+saveNames[saved.spawn]:'Down the river  ·  v0.6'):'Take your time')
 txt('resolution',['Pixel','Classic','Sharp'][quality])
 const padCount=devices.slots.filter(k=>k!==null).length
 html('places','Our places <span>'+(padCount?'View':'T')+'</span>')
 $('free').hidden=mode!=='title'
 html('free','Free fishing <span>'+(padCount?'RB':'Q')+'</span>')
 $('quick').hidden=!(mode==='title'&&!saved||mode==='pause'&&world.journey.stage==='ride')
 html('quick',(mode==='title'?'Start at dawn':'Guide to the dock')+' <span>'+(padCount?'LT':'J')+'</span>')
 $('restart').hidden=!(mode==='title'?saved:world.camp)
 txt('restart',(mode==='title'?'New trip':'Restart trip')+' · '+(padCount?'LB':'N'))
 txt('confirmYes',padCount?'Start over · A':'Start over · Enter')
 txt('confirmNo',padCount?'Back · B':'Back · Esc')
 html('start',(mode==='title'?(saved?'Continue':'Our trip'):'Resume')+' <span>'+(padCount===2?'A':padCount===1?'Menu':'Enter')+'</span>')
 html('guide','Controls <span>'+(padCount?'X':'H')+'</span>')
 $('swap').hidden=padCount===0
 txt('swap',padCount===1?'Move controller to '+names[devices.slots.indexOf(null)]+' · Y':'Swap controllers · Y')
 txt('tip',lost||(devices.apiError?'Gamepads unavailable. Use the keyboard or open on localhost.':padCount===0?'Press A on each controller. Mish joins first.':padCount===1?'Press A on another controller or use a keyboard.':devices.sticks.every(Boolean)?'Both sticks checked. Press A to play.':'Move both sticks to test, then press A to play.'))
 const info=[]
 for(const i of [0,1]){
  const paired=devices.slots[i]!==null
  $('seat'+i).classList.toggle('paired',paired)
  txt('device'+i,paired?(devices.sticks[i]?'Stick OK':'Move stick'):(i?'WASD + F':'Arrows + X'))
  const a=devices.axes[i]
  $('nub'+i).style.transform='translate('+a.x*.59+'em,'+a.y*.59+'em)'
  if(paired)info.push(names[i]+' · '+devices.names[i].slice(0,34)+(devices.ready[i]?'':' (unmapped)'))
 }
 txt('devices',info.join('    /    ')||'Press A on each Xbox controller to join. Keyboard always works.')
}
function change(next:typeof mode,free=false,quick=false){
 if(!boot)return
 if(mode==='title'&&next==='play'){
  snap=true
  if(quick)morningStart(world)
  else if(!free){if(saves.saved)resume(world,saves.saved);else world.startTrip()}
 }
 if(next==='pause'){world.pause();overlook=-1}
 mode=next;guide=false;devices.clear();clock(0,true)
 if(mode==='play'){lost='';devices.armPlay();startSound()}
 menuUI()
}
function confirmTrip(open:boolean){
 if(open&&(guide||mode==='play'||(mode==='title'?!saves.saved:!world.camp)))return
 confirming=open
 devices.clear()
 menuUI()
}
function restartTrip(){
 if(!confirming)return
 confirming=false
 saves.erase()
 if(mode==='pause')world.startTrip()
 snap=true
 change('play')
}
function shortcut(){
 if(guide||confirming||!boot)return
 if(mode==='title'&&!saves.saved)change('play',false,true)
 else if(mode==='pause'&&world.journey.stage==='ride'){
  world.journey.boat.assist=true
  change('play')
 }
}
$('quick').onclick=shortcut
$('return').onclick=()=>{if(mode==='play'&&(world.journey.stage==='gift'||world.tackle?.showing))devices.tapped.add('KeyX')}
$('restart').onclick=()=>confirmTrip(true)
$('confirmYes').onclick=restartTrip
$('confirmNo').onclick=()=>confirmTrip(false)
function controls(){
 if(guide){guide=false;if(fromHelp){fromHelp=false;change('play')}}
 else{fromHelp=mode==='play';if(fromHelp)change('pause');guide=true}
 menuUI()
}
function swap(){devices.swap();lost='';menuUI()}
function detail(){quality=(quality+1)%3;resize(quality);menuUI()}
function pause(){if(mode==='play'){change('pause')}else if(guide)controls();else if(mode==='pause')change('play')}
$('guide').onclick=$('close').onclick=controls
$('start').onclick=()=>change('play')
$('free').onclick=()=>change('play',true)
$('journal').onclick=toggleJournal
function forward(){
 if(mode==='play'&&world.shot)devices.tapped.add('KeyX')
}
$('forward').onclick=forward
$('swap').onclick=swap
$('pauseGame').onclick=pause
$('sound').onclick=audioToggle
$('fullscreen').onclick=fullscreen
$('resolution').onclick=detail
$('resetPads').onclick=()=>{devices.reset();lost='';guide=false;menuUI()}
for(const i of [0,1]){
 $('seats').insertAdjacentHTML('beforeend','<div class="seat p'+i+'" id="seat'+i+'"><div class="stick"><svg><use href="#controller"/></svg><span class="nub" id="nub'+i+'"></span></div><div><b>'+names[i]+'</b><small id="device'+i+'"></small></div></div>')
 $('tags').insertAdjacentHTML('beforeend','<div class="tag p'+i+'" id="tag'+i+'">'+names[i]+'</div><div class="bite" hidden id="bite'+i+'"></div>')
 $('cards').insertAdjacentHTML('beforeend','<div class="card p'+i+'" id="card'+i+'"><div class="top"><b>'+names[i]+'</b><small id="keys'+i+'"></small><span class="count"><svg><use href="#fish"/></svg><span id="count'+i+'">0</span></span></div><div class="dartboard" id="dart'+i+'" hidden><i></i></div><div class="action" id="act'+i+'"></div><div id="work'+i+'" class="work" hidden><i></i></div><div class="meter" id="meter'+i+'" hidden><div class="stat"><span id="detail'+i+'" hidden>Tension</span><div class="track" id="bar'+i+'"><i id="fill'+i+'"></i></div></div><div class="stat" id="fight'+i+'" hidden><span>Fish energy</span><div class="track"><i id="line'+i+'"></i></div></div></div></div>')
}
const views=()=>scenesAt(world.journey.stage)
function lookAt(i:number){
 if(!world.camp||mode!=='play'||world.shot||world.tackle?.showing||!views().length)return
 if(i>=0&&overlook<0)world.pause()
 overlook=i
 devices.clear();devices.armPlay()
 clock(0,true);snap=true
}
$('look').onclick=()=>lookAt(0)
$('previousView').onclick=()=>lookAt((overlook+views().length-1)%views().length)
$('nextView').onclick=()=>lookAt((overlook+1)%views().length)
$('closeView').onclick=()=>lookAt(-1)
const gameKeys=new Set(deviceKeys.flat())
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 const k=e.code
 if(show?.active&&k!=='KeyM'&&k!=='KeyV'){
  if(k==='Tab'||e.target instanceof HTMLButtonElement&&k==='Enter')return
  e.preventDefault()
  if(!e.repeat)show.key(k)
  return
 }
 if(confirming){
  if(k==='Tab'||e.target instanceof HTMLButtonElement&&k==='Enter')return
  e.preventDefault()
  if(e.repeat)return
  if(k==='Escape')confirmTrip(false)
  else if(k==='Enter')restartTrip()
  return
 }
 if(k==='KeyJ'&&!e.repeat){shortcut();return}
 if(k==='KeyN'&&!e.repeat){confirmTrip(true);return}
 if(overlook>=0&&k!=='KeyM'&&k!=='KeyV'){
  if(k==='Tab'||e.target instanceof HTMLButtonElement&&k==='Enter')return
  e.preventDefault()
  if(e.repeat)return
  if(k==='ArrowLeft'||k==='ArrowRight')lookAt((overlook+(k==='ArrowLeft'?-1:1)+views().length)%views().length)
  else if(k==='KeyI'||k==='Escape'||k==='Space'||k==='Enter')lookAt(-1)
  return
 }
 if(k==='KeyI'&&!e.repeat){lookAt(0);return}
 if(k==='KeyT'&&boot&&mode!=='play'&&!guide&&!e.repeat){startSound();show.open();return}
 if(!gameKeys.has(k)&&!['Enter','Space','Escape','KeyQ','KeyL','KeyM','KeyV','KeyH','KeyU','F2','KeyP','Digit1','Digit2','Digit3'].includes(k))return
 if((k==='Space'||k==='Enter')&&document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible'))return
 e.preventDefault()
 if(e.repeat||!boot)return
 if(k!=='KeyM')startSound()
 if(k==='KeyM')audioToggle()
 else if(k==='KeyV')fullscreen()
 else if(k==='KeyQ'&&mode==='title'&&!guide)change('play',true)
 else if(k==='KeyL'&&mode==='play'&&world.camp&&!world.shot&&!world.tackle?.showing)toggleJournal()
 else if((k==='Space'||k==='Enter')&&mode==='play'&&world.shot)forward()
 else if(k==='KeyH')controls()
 else if(k==='KeyP'||k==='Escape')pause()
 else if(k==='F2'){$('stats').hidden=!(statsOn=!statsOn)}
 else if(k.startsWith('Digit')){quality=Number(k.slice(-1))-1;resize(quality);menuUI()}
 else if(k==='KeyU'&&mode!=='play')swap()
 else if((k==='Enter'||k==='Space')&&mode!=='play'){if(guide)controls();else change('play')}
 else if(mode==='play'){devices.tapped.add(k);devices.held.add(k)}
})
addEventListener('keyup',e=>devices.held.delete(e.code))
addEventListener('pointerdown',e=>{if(!(e.target as Element).closest('#sound'))startSound()})
addEventListener('pointerup',()=>{if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()})
function suspend(){
 if(show?.active)show.stop()
 devices.clear();if(mode==='play')change('pause')
 if(document.hidden){foley.mute();lake.pause();$('sound').classList.add('muted')}
}
addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
function dropped(i:number){
 if(i<0)return
 lost=names[i]+' disconnected. Press A to rejoin or use keys.'
 if(mode==='play')change('pause')
 menuUI()
}
addEventListener('gamepaddisconnected',e=>dropped(devices.disconnect(e.gamepad.index)))
function poll(){
 let gamepads:ReturnType<Navigator['getGamepads']>=[]
 try{gamepads=navigator.getGamepads()}catch{devices.apiError=true}
 const {menu,ok,swap:flip,lost:i,joined,help,back,view,skip,free,restart,quick}=devices.scan(gamepads)
 if(i>=0){dropped(i);return}
 if(joined)lost=''
 if(show?.active){
  if(back||view)show.exit()
  else if(ok||menu)show.play()
  else if(skip)show.next(skip)
  devices.consume()
  return
 }
 if(confirming){
  if(back||menu)confirmTrip(false)
  else if(ok)restartTrip()
  devices.consume()
  return
 }
 if(quick&&mode!=='play'&&!guide){shortcut();return}
 if(restart&&mode!=='play'&&!guide){confirmTrip(true);return}
 if(boot&&view&&mode!=='play'&&!guide){show.open();return}
 if(guide){
  if(menu||back||help)controls()
 }else if(mode==='play'){
  if(menu)pause()
  else if(overlook>=0){
   if(back||ok||view)lookAt(-1)
   else if(skip)lookAt((overlook+skip+views().length)%views().length)
   devices.consume()
  }else if(view&&world.camp&&!world.shot)lookAt(0)
  else if(flip&&world.camp&&!world.shot&&!world.tackle?.showing)toggleJournal()
 }else if(help){controls()}else{
  if(flip)swap()
  if(free&&mode==='title')change('play',true)
  else if(menu||ok&&devices.slots.every(k=>k!==null))change('play')
 }
 if(mode!=='play')menuUI()
}
function speech(heads:{x:number,y:number}[]){
 const bubble=$('bubble'),line=world.chat.speaking(world)
 bubble.hidden=!line||!heads.length||!$('list').hidden&&world.journey.stage!=='ride'
 if(!line||bubble.hidden)return
 const [seat,words]=line
 const head=heads[seat],peer=heads[1-seat]
 const raft=world.journey.stage==='ride'
 txt('speaker',names[seat]);txt('words',words)
 bubble.className='p'+seat
 const width=bubble.offsetWidth,high=bubble.offsetHeight
 const gap=raft?innerHeight*.012:innerHeight*.055
 const sign=head.x<peer.x?-1:1
 const x=clamp(head.x+sign*width*.21,width/2+12,innerWidth-width/2-12)
 let y=head.y-gap
 if(!raft&&Math.abs(x-peer.x)<width*.5+innerHeight*.05&&peer.y<head.y&&head.y-peer.y<high)y=peer.y-gap
 const below=y-high<innerHeight*.132
 bubble.classList.toggle('below',below)
 bubble.style.setProperty('--tail',clamp(head.x-x+width*.5,21,width-21)+'px')
 bubble.style.left=x+'px'
 bubble.style.top=(below?Math.min(innerHeight*.75-high,head.y+innerHeight*.174):y-high)+'px'
}
function paintHUD(data:ReturnType<Awaited<ReturnType<typeof makeView>>['draw']>){
 const anyPad=devices.slots.some(slot=>slot!==null)
 speech(data.heads)
 if(storyHUD(world,anyPad)||journeyHUD(world,anyPad))return
 const ps=world.ps
 const joined=Math.abs(data.heads[0].x-data.heads[1].x)<innerWidth*.058&&Math.abs(data.heads[0].y-data.heads[1].y)<innerHeight*.049
 for(let i=0;i<2;i++){
  const p=ps[i],q=ps[1-i],pad=devices.slots[i]!==null
  const k=(s:string)=>'<kbd>'+s+'</kbd>'
  const use=k(pad?'A':i?'F':'X'),back=k(pad?'B':i?'G':'Z'),net=k(pad?'X':i?'R':'C')
  const f=p.f, head=data.heads[i]
  const tag=$('tag'+i)
  tag.style.left=(head.x+(joined?(i===0?-1:1)*innerWidth*.032:0))+'px'
  tag.style.top=(head.y-(f?.phase==='land'?innerHeight*.066:0))+'px'
  const bite=$('bite'+i),fl=data.floats[i]
  const meter=$('meter'+i),line=$('line'+i),detail=$('detail'+i)
  const bar=$('bar'+i),fill=$('fill'+i),fight=$('fight'+i)
  const atRod=!!f&&aiming(f),reel=f?.phase==='reel'
  const special=i===0&&world.tackle?.special
  const direction=f&&!special?cue(f):0,mark=!!(f&&(atRod||f.phase==='bite'||reel&&direction))
  bite.hidden=!mark
  if(mark&&f){
   const other=data.floats[1-i]
   const close=q.f&&Math.abs(fl.x-other.x)<innerHeight*.115&&Math.abs(fl.y-other.y)<innerHeight*.082
   const dx=close?(i?1:-1)*innerHeight*.062:0
   bite.style.left=clamp(fl.x+dx,innerWidth*.049,innerWidth*.951)+'px'
   if(atRod){
    bite.className='bite p'+i+' range'
    bite.style.top=Math.min(innerHeight*.765,fl.y+innerHeight*.038)+'px'
    delete bite.dataset.v;txt('bite'+i,range(f).toFixed(1)+' m')
   }else if(reel){
    bite.className='bite p'+i+' arrow'+(f.pressure>.55?' correct':'')
    bite.style.top=(fl.y-innerHeight*.012)+'px'
    const code=direction===1?'right':'left'
    html('bite'+i,'<svg class="'+code+'"><use href="#lean"/></svg>')
   }else{
    bite.className='bite p'+i
    bite.style.top=fl.y+'px'
    if(bite.textContent!=='!'){bite.textContent='!';delete bite.dataset.v}
   }
  }else if(bite.dataset.v)delete bite.dataset.v
  txt('count'+i,String(p.caught))
  txt('keys'+i,world.tackle&&!f&&world.journey.stage!=='room'?(world.tackle.state.bait[i]?'· Hook baited':'· No bait'):f&&!atRod&&f.phase!=='land'?'·  '+f.distance.toFixed(1)+' m out':pad?'• Xbox':i?'• WASD':'• Arrows')
  const card=$('card'+i)
  card.classList.toggle('pad',pad);card.classList.toggle('active',atRod||reel)
  meter.hidden=!atRod&&!reel;fight.hidden=!reel;detail.hidden=!reel
  const sight=$('dart'+i),aim=world.journey.darts.aim[i]
  sight.hidden=!aim
  if(aim){
   const pos=aimPoint(aim)
   const dart=sight.firstElementChild as HTMLElement
   dart.style.left=(50+pos.x*103)+'%';dart.style.top=(50-pos.y*103)+'%'
  }
  const work=$('work'+i)
  work.hidden=!p.work
  if(p.work)(work.firstElementChild as HTMLElement).style.width=(100*p.work.ticks/p.work.total)+'%'
  let action=''
  if(f){
   if(atRod){
    const aim=pad?'Aim with stick':i?'Aim with A / D':'Aim with ← / →'
    action=(f.phase==='charge'?'Release '+use+' to cast':aim+' · Hold '+use)+'<span class="back">'+back+' Back</span>'
    bar.classList.remove('strain')
    fill.style.width=f.power*100+'%';fill.style.background='var(--color)'
   }else if(special&&(f.phase==='bite'||reel)){
    action='Hold '+use+(reel?' Reel it in…':' Something’s glinting!')
    fight.hidden=true
    if(reel){
     txt('detail'+i,'Line in')
     fill.style.width=(1-f.stamina)*100+'%';fill.style.background='var(--gold)'
    }
   }else if(f.phase==='flight')action='Casting…'
   else if(f.phase==='drift')action='Watch for the splash '+back+' Back'
   else if(f.phase==='bite')action=use+(world.journey.hooked===i?' Reel in the float!':' Bite! Hook it!')
   else if(reel){
    txt('detail'+i,'Tension')
    const ease=f.ease||f.recovery>0
    let steer=direction?(direction<0?'← Lean left':'Lean right →'):'↑ Lift rod'
    if(f.recovery>0)steer='↓ Lower rod'
    else if(ease&&!direction)steer='↓ Lower rod'
    if(f.assisted&&direction===0)steer='Net ready!'
    const reelPrompt=f.recovery?'Drag slipping!':ease?'Release '+use:'Hold '+use+' to reel'
    action='<span class="'+(ease?'danger':'')+'">'+reelPrompt+'</span><strong class="steer">'+steer+'</strong>'
    bar.classList.add('strain')
    fill.style.background=ease?'#ff8869':f.tension>WARN-.14?'#ffd979':'#98e2ba'
    fill.style.width=f.tension*100+'%'
    line.style.width=f.stamina*100+'%'
   }else action=species[p.which]+' · '+p.cm+' cm '+use+' Keep '+back+' Release'
  }else if(world.camp&&!p.help){
   action=campPrompt(world,p,use,back,names[1-i],net)
   if(canNet(p,q)&&!world.invited)action+=' · '+net+' Net'
  }else if(p.ttl>0)action=p.toast
  else if(canNet(p,q))action=p.help?'Net ready!':net+' Hold net'+(waterHere(p)?' '+use+' Fish':'')
  else if(actionHere(p)==='fire')action=use+' Cook a fish'
  else if(waterHere(p))action=use+' Aim  ·  Hold to cast'
  else action=p.limited?'Wait for '+names[1-i]:'Walk to the dock or bank'
  html('act'+i,action)
 }
 txt('notice',campNotice(world,anyPad))
 const note=saves.status(world)
 txt('saveLine',note)
 txt('saveNote',world.camp&&(!saves.available||note.endsWith(' saved'))?note:'')
}
async function launch(){
 const canvas=$('game') as HTMLCanvasElement
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();$('load').hidden=false;txt('status','Graphics paused. Waiting for Chrome to restore the scene.')})
 canvas.addEventListener('webglcontextrestored',()=>{$('load').hidden=true;snap=true})
 const view=await makeView(canvas,world)
 show=createShow(view.renderer,()=>{devices.clear();snap=true;clock(0,true);$('stats').hidden=!statsOn;menuUI()},view.riverSet)
 $('places').onclick=()=>{startSound();show.open()}
 resize=view.resize
 addEventListener('resize',()=>{resize();snap=true})
 let ambient=0
 function loop(ms:number){
  const t=ms/1000,dt=last?clamp(t-last,.00001,.12):1/60;last=t
  poll()
  if(show.active){show.draw(dt);requestAnimationFrame(loop);return}
  const playing=mode==='play'&&overlook<0
  $('sights').hidden=overlook<0
  $('look').hidden=!playing||!world.camp||!!world.shot||!!world.tackle?.showing||!views().length
  if(overlook>=0){
   $('hud').hidden=true
   txt('sight',views()[overlook].name)
   txt('closeView',devices.slots.some(i=>i!==null)?'Back · B':'Back · I')
  }
  const lastShot=world.shot
  const {alpha}=clock(t,!playing)
  if(lastEffect!==world.effectCount){
   lastEffect=world.effectCount
   if(sound&&playing&&world.effect&&!lake.paused)foley.play(world.effect)
  }
  if(lastShot!==world.shot)snap=true
  if(mode!=='pause')ambient+=dt
  const out=view.draw(dt,ambient,playing?alpha:1,mode==='title',snap,overlook)
  snap=false
  if(playing)paintHUD(out)
  else $('bubble').hidden=true
  if(__TEST__)(globalThis as any).wan={world,devices,mode,out,guide,ticks,shot:show.seek,look:lookAt}
  elapsed+=dt;frames++
  if(elapsed>.5){
   avg=Math.round(frames/elapsed)
   txt('stats',avg+' fps · '+out.calls+' calls · '+Math.round(out.triangles/1000)+'k tris · '+out.height.toFixed(1)+' m · '+canvas.width+' × '+canvas.height)
   frames=elapsed=0
  }
  if(!boot){
   boot=true;$('load').hidden=true;$('tools').hidden=false
   change('title')
  }
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
launch().catch(e=>{console.error(e);txt('status','Open in Chrome with WebGL 2 graphics enabled. If needed, turn on graphics acceleration and relaunch. '+e.message)})

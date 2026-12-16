import {Vector3} from 'three'
import skyUrl from '../assets/sky.png'
import faceUrl from '../assets/face.png'
import {makeWorld,stations} from './world'
import {terminal,records,outcomes} from './story'
import {audioOn,volumes,ambient,fx,voice,stopVoice} from './audio'

const $=id=>document.getElementById(id)
const icon=n=>'<svg><use href="#'+n+'"/></svg>'
const limit=(n,min,max)=>Math.max(min,Math.min(max,n))
let options={music:48,effects:80,sensitivity:45,quality:90,rain:true,mute:false}
const key='memory2084.1'
function read(k){try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}}
function store(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{notify('浏览器未允许存档，进度仅本次有效')}}
Object.assign(options,read('options')||{})
let state=read('save'),ends=read('ends')||[],world=null,mode='menu',time=0
let keys={},pos,step=0,alarm=0,beep=0,cool=0,toastUntil=0,closest=-1,mouseDrag=false,lockPending=false
const layer=$('layer'),home=$('home'),hud=$('hud'),points=$('waypoints')
const markers=stations.map(()=>{
  let el=document.createElement('div');el.className='wp';el.innerHTML='<i></i><span></span>';points.append(el);return el
})
function soundPrefs(){
  $('audio').innerHTML=icon(options.mute?'mute':'sound')
  volumes(options);store('options',options)
}
soundPrefs()
document.addEventListener('pointerdown',audioOn,{once:true})
document.addEventListener('pointerover',e=>{if(e.target.closest('button')&&!e.target.closest('#grid'))fx('hover')})
document.addEventListener('click',e=>{if(e.target.closest('button'))fx('click')})
$('audio').onclick=()=>{options.mute=!options.mute;soundPrefs();audioOn()}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
const weather=$('weather'),ctx=weather.getContext('2d')
let streaks=Array.from({length:250},()=>[Math.random(),Math.random(),Math.random()])
function resize(){
  world?.resize(options.quality/100)
  weather.width=innerWidth;weather.height=innerHeight
}
resize();window.addEventListener('resize',resize)
function rain(dt){
  const w=weather.width,h=weather.height
  ctx.clearRect(0,0,w,h)
  if(!options.rain)return
  ctx.lineWidth=.85
  for(const s of streaks){
    const len=5+s[2]*28
    s[1]=(s[1]+dt*(s[2]*.74+.45))%1.1;s[0]=(s[0]+1-dt*.043)%1
    ctx.strokeStyle='rgba(179,231,247,'+(.065+.23*s[2])+')'
    ctx.beginPath();ctx.moveTo(s[0]*w,s[1]*h);ctx.lineTo(s[0]*w+len*.09,s[1]*h-len);ctx.stroke()
  }
}
function notify(text,secs=4){$('toast').textContent=text;toastUntil=time+secs}
function switchMode(next){
  mode=next;keys={};mouseDrag=false
  if(next!=='walk'){
    if(document.pointerLockElement)document.exitPointerLock()
    ambient()
  }
  home.hidden=next!=='menu'
  $('cover').hidden=$('shade').hidden=weather.hidden=!['menu','menuPage'].includes(next)
  $('world').hidden=!$('cover').hidden
  hud.hidden=next!=='walk'
  layer.hidden=['menu','walk'].includes(next)
  layer.className='';layer.innerHTML=''
}
function menu(){
  switchMode('menu');stopVoice()
  const items=[
    ...(state?[['play','继续游戏',()=>start(false)]]:[]),
    [state?'arrow':'play','新游戏',()=>state?confirmNew():start(true)],
    ['book','档案库',()=>journal(true)],
    ['gear','设置',()=>settings(true)]
  ]
  items.forEach(([ic,title,action],i)=>{
    const b=document.createElement('button')
    b.innerHTML=icon(ic)+title+(i===0?'<span class="arr">'+icon('arrow')+'</span>':'')
    b.onclick=action
    if(i===0)$('actions').replaceChildren()
    $('actions').append(b)
  })
}
function confirmNew(){
  panel('NEW GAME','开始新的调查？','<p>本章的检查点将被替换。已发现的结局仍会保留。</p><div class="row"><button id="restart" class="gold">重新开始</button><button id="back">取消</button></div>',true)
  $('restart').onclick=()=>start(true);$('back').onclick=menu
}
function panel(tag,title,body,fromMenu=false,back=fromMenu?menu:resume){
  switchMode(fromMenu?'menuPage':'page')
  layer.innerHTML='<div class="panel"><div class="eyebrow">'+tag+'<button aria-label="关闭" class="close">×</button></div><h2>'+title+'</h2>'+body+'</div>'
  layer.querySelector('.close').onclick=back
}
function cinema(bg,tag,title,body,cta,go){
  switchMode('cinema')
  const image={sky:skyUrl,face:faceUrl,memory:globalThis.embedded?.memory||'assets/memory.png'}[bg]
  layer.className='cine'
  layer.innerHTML='<article><div class="eyebrow">'+tag+'</div><h2>'+title+'</h2><p>'+body+'</p><div class="row"><button id="next" class="gold">'+cta+'　→</button></div></article>'
  const still=new Image()
  still.alt='';still.src=image;layer.prepend(still)
  $('next').onclick=go
}
function settings(fromMenu){
  const sliders=[['music','背景音乐'],['effects','音效与广播'],['sensitivity','视角灵敏度'],['quality','渲染比例']]
  panel('SYSTEM　 /　 PREFERENCES','设置',sliders.map(([k,label])=>`<div class="line"><label for="${k}">${label}</label><input id="${k}" type="range" min="${k==='quality'?50:0}" max="100" value="${options[k]}"><output>${options[k]}</output></div>`).join('')+
    ['rain','mute'].map((k,j)=>'<div class="line"><label for="'+k+'">'+(j?'静音':'动态雨幕')+'</label><input type="checkbox" id="'+k+'" '+(options[k]?'checked':'')+'></div>').join('')+
    '<p>键鼠操作　/　点击场景捕获鼠标，或拖动转向。方向键也可以转动视角。按 F 切换全屏。</p><button class="gold" id="back">完成　→</button>',fromMenu,fromMenu?menu:pause)
  layer.querySelectorAll('input').forEach(el=>el.oninput=()=>{
    if(el.type==='checkbox')options[el.id]=el.checked
    else{options[el.id]=+el.value;el.nextElementSibling.textContent=el.value}
    if(el.id==='quality')resize()
    soundPrefs()
  })
  $('back').onclick=fromMenu?menu:pause
}
function journal(fromMenu){
  const got=state?.got||[]
  panel('ARCHIVES　 /　 04.04.2084',fromMenu?'档案库':'调查记录',
    '<p><b>一九八四年之后的一百年</b><br>过去，真理部每天重印报纸。如今，电屏在午夜向每个人的海马体写入一次更正。新话词典删掉的最后一个动词是“记得”。</p>'+
    '<p>你是夜班校订员林岑。今晚，带着“空车”标签的七号线，发来了一段人声。</p>'+
    records.map(([k,desc],i)=>got[i]?'<p><b>'+k+'</b><br>'+desc.replace('\n','<br>')+'</p>':'<div class="line">'+k.split('　')[0]+'　/　未归档</div>').join('')+
    '<p><b>已发现结局　'+ends.length+' / 3</b>　'+outcomes.map(([k],i)=>ends.includes(i)?k:'□□□').join('　')+'</p><button class="gold" id="back">返回　→</button>',fromMenu)
  $('back').onclick=fromMenu?menu:resume
}
function pause(){
  panel('SUSPENDED　 /　 2084','已暂停','<p>避开红色光锥，或按 <b>Q</b> 干扰巡逻 4 秒。靠近目标后按 <b>E</b>。各终端调查完成时会自动保存。</p><button class="choice" id="resume">继续调查</button><button class="choice" id="preferences">设置</button><button class="choice" id="quit">保存并返回主菜单</button>')
  $('resume').onclick=resume;$('preferences').onclick=()=>settings(false)
  $('quit').onclick=()=>{save();menu()}
}
function save(){
  state.pos={...pos};store('save',state)
}
function start(fresh){
  audioOn()
  try{
    if(!world){world=makeWorld($('world'));resize()}
  }catch(err){
    console.error(err);panel('WEBGL 2','无法启动三维场景','<p>请使用开启了硬件加速的 Chrome 或 Edge 打开游戏。</p>',true);return
  }
  if(fresh){
    state={pos:{x:0,z:20,yaw:0,pitch:0},got:[false,false,false,false],caught:0}
    store('save',state)
  }
  pos={...state.pos};time=0;alarm=0;cool=0;toastUntil=0;closest=-1;step=0
  for(let i=0;i<4;i++)world.monitors[i].color.setHex(state.got[i]?0x65fe99:0xffffff)
  if(fresh){
    voice(0)
    cinema('sky','新伦敦　 /　 2084.04.04　　 23:47','末班车','一百年前，真理部改写报纸。现在，他们在午夜改写每个人的记忆。<br>你叫林岑。今晚，你要证明七号线昨夜没有乘客。<br>可那趟空车上，有人叫了你的小名。','进入校订站',()=>{resume();notify('WASD 移动　·　接近黄色终端后按 E　·　J 查阅记录',7)})
  }else resume()
}
function lock(){
  if(!document.pointerLockElement&&!lockPending&&world){
    lockPending=true
    try{const p=world.renderer.domElement.requestPointerLock();p?.catch(()=>{lockPending=false})}catch{lockPending=false}
  }
}
function resume(){
  switchMode('walk');lock();updateTask()
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
document.addEventListener('pointerlockerror',()=>{lockPending=false})
document.addEventListener('pointerlockchange',()=>{
  lockPending=false
  if(document.pointerLockElement&&mode!=='walk')document.exitPointerLock()
  else if(!document.pointerLockElement&&mode==='walk')pause()
})
$('world').addEventListener('pointerdown',()=>{if(mode==='walk'){mouseDrag=true;lock()}})
window.addEventListener('pointerup',()=>mouseDrag=false)
window.addEventListener('mousemove',e=>{
  if(mode==='walk'&&(document.pointerLockElement||mouseDrag)){
    const k=.00075+.000031*options.sensitivity
    pos.yaw-=e.movementX*k;pos.pitch=limit(pos.pitch-e.movementY*k,-1.23,1.23)
  }
})
window.addEventListener('blur',()=>{keys={};if(mode==='walk')pause()})
function updateTask(){
  const [a,b,c,d]=state.got
  $('task').innerHTML='<small>01　 /　 末班车</small><div>'+(a?b&&c?'在同步塔签发校订结果':'核对称重轨和调度台　'+(+b + +c)+'/2':'读取值班室的异常留言')+'</div><span>'+(a?(d?'已保存纸票复写联':'可选　/　调查西北角的废票箱'):'天台　·　记忆校订站 07')+'</span>'
}
function complete(i){
  state.got[i]=true;world.monitors[i].color.setHex(0x65fe99);save()
  notify(i===0?'按 Q 可暂时干扰红色光锥　·　右上角地图标有各终端':'档案已保存　·　按 J 回看',6)
}
function finish(n){
  if(!ends.includes(n))ends.push(n)
  store('ends',ends);save();voice(3+n)
  const [title,one,two,bg]=outcomes[n]
  cinema(bg,'结局　0'+(n+1)+'　 /　03　　　调查记录　'+state.got.filter(Boolean).length+' / 4　　　记忆重置　'+state.caught,title,one+'<br>'+two,'返回主菜单',menu)
  const again=document.createElement('button')
  again.textContent='回到签字前';again.onclick=()=>{stopVoice();resume()}
  layer.querySelector('.row').append(again)
}
function usable(i){
  const [a,b,c]=state.got
  return i===0||a&&(i!==4||b&&c)
}
function objective(i){
  return usable(i)&&!state.got[i]
}
function interact(){
  if(closest<0)return notify('靠近终端后按 E',1.8)
  if(!usable(closest))return notify(state.got[0]?'先收集称重轨和调度台的证据':'先去值班室读取留言')
  if(closest===3&&!state.got[3])return startReplay()
  terminal(closest,state,{panel,resume,cinema,complete,finish})
}
let tape=0, car=-1, aligned=false, taken=[], replayMsg=0
function startReplay(){
  panel('07　/　西北废票箱','一张没烧干净的车票',
    '<p>票根连着一段站台录像。画面里，司机把一只红纸鹤塞进了废票箱的夹层。你得先还原她停车的位置。</p><p>当车厢上的<b>黄色菱形</b>经过屏幕中间的青色取景框时按 <b>E</b>。锁定三节不同的车厢。录像会循环播放。</p><div class="row"><button id="replay" class="gold">重放昨夜　→</button></div>')
  $('replay').onclick=()=>{
    switchMode('replay');tape=0;car=-1;taken=[];aligned=false;replayMsg=0
    layer.className='replay'
    layer.innerHTML='<div class="rec"><small>●　REC　 /　23:11:07</small><h2>七号线　·　月台回放</h2><p id="count"></p></div><div class="gate"></div><div id="target">◇</div><div id="capture"></div><button class="close" aria-label="退出回放">×</button>'
    layer.querySelector('.close').onclick=resume
    $('capture').onclick=capture
    fx('jam')
  }
}
function replay(dt){
  tape+=dt
  const z=(tape*6.5)%72-31
  world.camera.position.set(-7,1.9,-13)
  world.camera.rotation.set(Math.atan2(1.55,7.54),Math.PI/2,0,'YXZ')
  world.update(time+tape,dt,true,options.rain,z)
  world.draw(.94);ambient(100,Math.max(4,Math.abs(z-6.5)-19.5),limit((6.5-z)/26,-1,1))
  car=Math.round((z+13)/13)
  const valid=car>=0&&car<4&&!taken.includes(car)
  const v=new Vector3(-14.54,3.45,z-13*car).project(world.camera)
  $('target').hidden=!valid
  $('target').style.left=50+v.x*50+'%'
  const locked=valid&&Math.abs(v.x)<.16
  if(locked&&!aligned)fx('key',9)
  aligned=locked
  $('count').textContent='已复原　'+taken.length+' / 3　　录像循环中'
  $('capture').classList.toggle('ready',aligned)
  $('capture').textContent=aligned?'[ E ]　现在锁定':tape<replayMsg?'未对齐，再试一次':'等菱形进入框内，按 E 锁定　 /　Esc 退出'
}
function capture(){
  if(!aligned){replayMsg=tape+.65;return}
  taken.push(car);aligned=false;fx('found')
  if(taken.length===3)terminal(3,state,{panel,resume,cinema,complete,finish})
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  const k=e.code
  if(k==='KeyF')return $('full').click()
  if(k==='Escape'){
    if(mode==='walk')pause()
    else layer.querySelector('.close')?.click()
    return
  }
  if(k==='Enter'&&document.activeElement===document.body){
    if(mode==='menu')return $('actions').firstElementChild.click()
    if(mode==='cinema')return $('next').click()
  }
  if(k==='KeyJ'&&mode==='page'&&$('back')&&!$('music'))return $('back').click()
  if(mode==='replay'&&k==='KeyE')return capture()
  if(mode!=='walk')return
  keys[k]=true
  if(k==='KeyJ')journal(false)
  if(k==='KeyE')interact()
  if(k==='KeyQ'&&cool<=0){
    cool=11;alarm=0;fx('jam')
    $('pulse').className='';void $('pulse').offsetWidth;$('pulse').className='firing'
  }
})
window.addEventListener('keyup',e=>keys[e.code]=false)
function fail(){
  fx('fail');voice(2)
  state.caught++
  pos={x:0,z:20,yaw:0,pitch:0};alarm=0;cool=0;save()
  cinema('face','真理部　 /　偏差报告 '+String(state.caught).padStart(3,'0'),'人格已恢复','巡逻机覆盖了你最近的记忆。纸上的调查记录还在。<br>避开地图上的红圈，或按 Q 干扰巡逻机，再按住 Shift 穿过。','从南端重新进入',resume)
}
const down=k=>keys[k]?1:0
function walk(dt){
  time+=dt;cool=Math.max(0,cool-dt)
  const jam=cool>7
  pos.yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*1.95
  pos.pitch=limit(pos.pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.45,-1.23,1.23)
  const f=down('KeyW')-down('KeyS'),s=down('KeyD')-down('KeyA'),run=keys.ShiftLeft||keys.ShiftRight
  const speed=(run?6.6:3.85)/Math.max(1,Math.hypot(f,s))
  const sn=Math.sin(pos.yaw),cs=Math.cos(pos.yaw)
  const x=pos.x+(s*cs-f*sn)*speed*dt,z=pos.z-(f*cs+s*sn)*speed*dt
  const before=pos.x,prevZ=pos.z
  if(world.walkable(x,pos.z))pos.x=x
  if(world.walkable(pos.x,z))pos.z=z
  const dist=Math.hypot(pos.x-before,pos.z-prevZ)
  const next=step+dist
  if(Math.floor(step/1.53)!==Math.floor(next/1.53))fx('walk',Math.floor(next/1.53)%2?.24:-.24)
  step=next
  world.camera.position.set(pos.x,1.67+.037*Math.sin(step*4.1),pos.z)
  world.camera.rotation.set(pos.pitch,pos.yaw,0,'YXZ')
  world.update(time,dt,jam,options.rain)
  const near=Math.min(...world.drones.map(d=>Math.hypot(d.x-pos.x,d.g.position.z-pos.z)))
  const trainZ=(time*12+113)%240-120-19.5
  ambient(near,Math.hypot(pos.x+16,Math.max(0,Math.abs(trainZ-pos.z)-26)),-cs*.86)
  const seen=!jam&&near<3.35
  alarm=limit(alarm+dt*(seen?.82:-.52),0,1)
  if(seen&&beep<time){fx('danger');beep=time+.43}
  $('alert').textContent=alarm?'◉　记忆暴露　'+Math.round(alarm*100)+' %':''
  if(alarm>=1)return fail()
  world.draw()
  let min=2.7
  closest=-1
  stations.forEach(([X,Z,label,id],i)=>{
    const d=Math.hypot(X-pos.x,Z-pos.z)
    if(d<min){closest=i;min=d}
    const v=new Vector3(X,2.77,Z).project(world.camera)
    const el=markers[i]
    el.hidden=!objective(i)||v.z>1||v.z<-1||Math.abs(v.x)>.95||Math.abs(v.y)>.86||d<2
    if(!el.hidden){
      el.style.left=50+v.x*50+'%';el.style.top=50-v.y*50+'%'
      el.style.color=i===3?'var(--aqua)':''
      el.lastElementChild.textContent=id+' '+label+'　'+Math.ceil(d)+'m'
    }
  })
  $('hint').innerHTML=closest<0?'':'<kbd>E</kbd> '+(state.got[closest]?'回看':'接入')+'　'+stations[closest][2]
  $('skill').innerHTML='<kbd>Q</kbd> '+(jam?'干扰中　'+(cool-7).toFixed(1)+'s':cool>0?'冷却　'+Math.ceil(cool)+'s':'脉冲干扰　就绪')
  if(time>toastUntil)$('toast').textContent=''
  map(jam)
}
function map(jam){
  const c=$('map').getContext('2d')
  c.clearRect(0,0,360,360);c.save();c.translate(180,180)
  c.beginPath();c.arc(0,0,175,0,Math.PI*2);c.fillStyle='#03171fd9';c.fill()
  c.lineWidth=2;c.strokeStyle='#54909a';c.stroke()
  c.scale(6.5,6.5);c.lineWidth=.18;c.strokeStyle='#31606d'
  for(let i=-12;i<=12;i+=4)c.strokeRect(i,-23,0,46)
  c.strokeRect(-12,-23,24,46);c.fillStyle='#42616a'
  for(const {x,z,w,d} of world.blocks)c.fillRect(x-w/2,z-d/2,w,d)
  const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  for(const d of world.drones){
    circle(d.x,d.g.position.z,3.35,jam?'#5affff66':'#ff203780')
    circle(d.x,d.g.position.z,.56,jam?'cyan':'#ff3855')
  }
  c.textAlign='center';c.font='bold 3.5px Consolas';c.fillStyle='#a5dbe8';c.fillText('N',-17,-14)
  stations.forEach(([x,z,,id],i)=>{
    if(!usable(i))return
    const col=state.got[i]?'#61af9d':i===3?'#57f6ff':'#ffe02d'
    circle(x,z,.85,col);c.fillStyle=col;c.fillText(id,x+(x<0?-3:3),z+1)
  })
  c.translate(pos.x,pos.z);c.rotate(-pos.yaw)
  c.beginPath();c.moveTo(0,-2);c.lineTo(1.38,1.4);c.lineTo(0,.84);c.lineTo(-1.38,1.4);c.fillStyle='white';c.fill()
  c.restore()
}
let last=performance.now()
function frame(now){
  const dt=limit((now-last)/1000,0,.085)
  last=now
  if(!weather.hidden)rain(dt)
  if(mode==='walk')walk(dt)
  else if(mode==='replay')replay(dt)
  requestAnimationFrame(frame)
}
menu();requestAnimationFrame(frame)

const clip=name=>globalThis.embedded?.[name]||'assets/'+name+'.mp3'
const score=new Audio(clip('last'))
score.loop=true
let ctx,out,hiss,noise,radio,drone,filter,master,rail,pan,enabled=false
export function volumes(options){
  master=options
  const factor=options.mute?0:.01
  score.volume=options.music*factor*(radio&&!radio.ended ? .16 : .58)
  if(out)out.gain.setTargetAtTime(options.effects*factor,ctx.currentTime,.05)
  if(radio)radio.volume=options.effects*factor
}
export function audioOn(){
  if(!ctx){
    ctx=new AudioContext()
    out=ctx.createGain();out.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    let buf=noise.getChannelData(0)
    for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
    hiss=ctx.createBufferSource();hiss.buffer=noise;hiss.loop=true
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1700
    const rain=ctx.createGain();rain.gain.value=.087;hiss.connect(filter).connect(rain).connect(out);hiss.start()
    drone=ctx.createGain();drone.gain.value=0;drone.connect(out)
    rail=ctx.createGain();rail.gain.value=0
    pan=ctx.createStereoPanner();rail.connect(pan).connect(out)
    for (const [cutoff,gain] of [[115,.92],[1500,.15],[4500,.056]]){
      const source=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),amp=ctx.createGain()
      source.buffer=noise;source.loop=true;bp.type='bandpass'
      bp.frequency.value=cutoff;bp.Q.value=1.5; amp.gain.value=gain
      source.connect(bp).connect(amp).connect(rail);source.start()
    }
    for(const f of [73,76,148]){
      const motor=ctx.createOscillator();motor.frequency.value=f;motor.type='triangle';motor.connect(drone);motor.start()
    }
    volumes(master)
  }
  ctx.resume()
  if(score.paused)score.play().catch(()=>{})
  enabled=true
}
export function ambient(distance=100,trainDistance=100,left=0){
  if(!ctx)return
  drone.gain.setTargetAtTime(.045*Math.max(0,1-distance/12),ctx.currentTime,.12)
  rail.gain.setTargetAtTime(Math.max(0,1-trainDistance/28)*(.74+.26*Math.cos(ctx.currentTime*19)),ctx.currentTime,.09)
  pan.pan.setTargetAtTime(left,ctx.currentTime,.12)
}
export function voice(n){
  stopVoice()
  const clipPlayer=radio=new Audio(clip('v'+n))
  radio.onended=()=>volumes(master)
  volumes(master)
  radio.play().catch(()=>{if(radio===clipPlayer)radio=null;volumes(master)})
}
export function stopVoice(){if(radio)radio.pause();radio=null;volumes(master)}
function tone(f,to,d,v,delay=0,wave='sine',pan=0){
  if(!enabled)return
  const t=ctx.currentTime+delay,amp=ctx.createGain(),lr=ctx.createStereoPanner()
  lr.pan.value=pan
  let src,osc
  if(wave==='noise'){
    src=ctx.createBufferSource();src.buffer=noise
    osc=ctx.createBiquadFilter();osc.type='bandpass';osc.Q.value=.7;src.connect(osc)
  }else{
    osc=src=ctx.createOscillator();osc.type=wave
  }
  osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d)
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(v,t+.006)
  amp.gain.exponentialRampToValueAtTime(.0001,t+d)
  osc.connect(amp).connect(lr).connect(out)
  src.start(t);src.stop(t+d+.03)
}
export function fx(name,p=0){
  switch(name){
    case 'hover':tone(850,1220,.065,.044);break
    case 'click':tone(490,900,.11,.14);tone(2400,600,.08,.15,0,'noise');break
    case 'walk':tone(150,50,.18,.19,0,'sine',p);tone(2300,260,.27,.25,.016,'noise',p);break
    case 'jam':tone(54,130,.9,.42);tone(5100,50,1.3,.28,0,'noise');tone(1880,76,1.2,.12,.02,'triangle');break
    case 'danger':tone(355,550,.34,.14,0,'sawtooth');tone(500,410,.18,.12,.15);break
    case 'found':for(let i=0;i<4;i++)tone([440,659,880,1109][i],1108,.62,.18,i*.105,'sine',i*.3-.4);break
    case 'fail':tone(177,32,.8,.25,0,'sawtooth');tone(8500,44,.95,.42,0,'noise');break
    case 'key':tone(260+p*45,260+p*45,.21,.17,0,'triangle');break
  }
}

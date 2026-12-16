import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import wallUrl from '../assets/wall.png'
import skyUrl from '../assets/sky.png'
import faceUrl from '../assets/face.png'
import cargoUrl from '../assets/crate.png'
import trainUrl from '../assets/train.png'
export const stations=[
  [0,14,'值班室','A'],[-9,2,'称重轨','B'],[9,-6,'调度台','C'],[-9,-16,'废票箱','?'],[0,-21,'同步塔','Ω']
]
const pi=Math.PI,cyan=0x40faff,red=0xff2035,gold=0xffd12a
export function makeWorld(container){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  container.append(renderer.domElement)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.045,300)
  scene.fog=new T.FogExp2(0x134153,.017)
  const blocks=[],batches=new Map(),cube=new T.BoxGeometry(),quad=new T.PlaneGeometry()
  const lit=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
  const metal=new T.MeshStandardMaterial({color:0x344653,metalness:.45,roughness:.48})
  const trim=new T.MeshStandardMaterial({color:0x152635,metalness:.35,roughness:.62})
  const mats=new Map()
  function material(m){
    if(typeof m!=='number')return m
    if(!mats.has(m))mats.set(m,lit(m))
    return mats.get(m)
  }
  function obj(geo,m,x,y,z,w,h,d,parent=scene){
    const o=new T.Mesh(geo,material(m))
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
  }
  function box(x,y,z,w,h,d,m=metal,parent=scene){
    const o=obj(cube,m,x,y,z,w,h,d,parent)
    if(parent===scene){if(!batches.has(o.material))batches.set(o.material,[])
      batches.get(o.material).push(o)}
    return o
  }
  function plane(x,y,z,w,h,m,angle=0){
    const o=obj(quad,m,x,y,z,w,h,1)
    o.rotation.y=angle;return o
  }
  function light(x,y,z,color,power,range,parent=scene){
    const l=new T.PointLight(color,power,range,1.7)
    l.position.set(x,y,z);parent.add(l);return l
  }
  function canvasMap(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h
    draw(c.getContext('2d'),w,h)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
  }
  const halo=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [a,b] of [[0,1],[.08,.56],[.24,.23],[.5,.07],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  function glow(x,y,z,w,h,color,alpha=.55,parent=scene){
    const o=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity:alpha,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    o.scale.set(w,h,1);o.position.set(x,y,z);parent.add(o);return o
  }
  function banner(text,color,bg='#041016',w=1024,h=256){
    const map=canvasMap(w,h,(c)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=color;c.strokeStyle=color;c.lineWidth=4
      c.strokeRect(10,10,w-20,h-20);c.font='900 '+h*.62+'px Microsoft YaHei';c.textAlign='center'
      c.textBaseline='middle';c.shadowColor=color;c.shadowBlur=10;c.fillText(text,w/2,h*.49,w*.88)
      for(let y=0;y<h;y+=5){c.fillStyle='#0003';c.fillRect(0,y,w,1)}
    })
    return lit(0xffffff,{map})
  }
  const loader=new T.TextureLoader()
  function texture(url){let t=loader.load(url);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
  const wall=lit(0xffffff,{map:texture(wallUrl)}),face=lit(0xffffff,{map:texture(faceUrl)})
  const cargo=lit(0xc5d5da,{map:texture(cargoUrl)})
  const sky=texture(skyUrl)
  sky.wrapS=T.MirroredRepeatWrapping;sky.repeat.set(4,1)
  const city=obj(new T.CylinderGeometry(106,106,135,128,1,true),lit(0xdce9ee,{map:sky,side:T.BackSide,fog:false}),0,14,0,1,1,1)
  city.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     diffuseColor.rgb=mix(vec3(.0012,.0075,.015),diffuseColor.rgb,smoothstep(.0,.13,1.-vMapUv.y)*smoothstep(.0,.12,vMapUv.y));`)
  }
  city.rotation.y=.56
  scene.background=new T.Color(0x041521)
  scene.add(new T.HemisphereLight(0x8feaff,0x35688a,1.34))
  const sun=new T.DirectionalLight(0xbde9ff,1.6);sun.position.set(-6,12,-5);scene.add(sun)
  // Project the scene onto a rough sheet of rainwater. The seams stay in world space.
  const sh=Reflector.ReflectorShader
  const floor=new Reflector(new T.PlaneGeometry(25,47),{textureWidth:1024,textureHeight:576,multisample:0,clipBias:.001,
    shader:{...sh,uniforms:{...sh.uniforms,time:{value:0}},vertexShader:'varying vec2 world;\n'+sh.vertexShader.replace('vUv =','world=position.xy; vUv ='),
    fragmentShader:`
    varying vec2 world;
    varying vec4 vUv;
    uniform sampler2D tDiffuse;
    uniform float time;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
    }
    void main(){
      vec2 p=world;
      float grain=noise(p*125.);
      float wet=smoothstep(.22,.83,noise(p*1.1)*.84+grain*.16);
      float n=noise(p*vec2(35.,70.)+time*.38)+.54*noise(p*14.)+.22*grain-.88;
      vec2 uv=vUv.xy/vUv.w;
      uv+=vec2(n*.009,n*.037)*(.55+wet);
      vec3 r=texture2D(tDiffuse,uv).rgb*.5;
      r+=texture2D(tDiffuse,uv+vec2(.002,.006)).rgb*.25+texture2D(tDiffuse,uv-vec2(.002,.006)).rgb*.25;
      vec2 tile=fract((p+vec2(1.,.0))/vec2(2.,3.));
      vec2 edge=min(tile,1.-tile);
      float join=min(edge.x,edge.y);
      vec3 base=vec3(.011,.026,.035)*(.4+.6*grain);
      float fres=1.-1.55/max(1.6,length(vec3(p.x,0.,-p.y)-cameraPosition));
      vec3 col=base+r*(.08+.54*wet)*(.18+.82*fres);
      if(join<.005)col*=.13;
      else if(join<.008)col+=vec3(.033,.06,.065);
      if(abs(abs(p.x)-2.76)<.052 && grain>.28)col+=vec3(.45,.235,.025)*(.3+grain);
      if(abs(abs(p.x)-3.02)<.12 && fract(p.y*6.)<.6)col*=.3;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`}})
  floor.rotation.x=-pi/2;scene.add(floor)
  function obstacle(x,z,w,d){blocks.push({x,z,w,d})}
  function booth(x,z,w,h,d){
    box(x,h/2,z,w,h,d,wall);obstacle(x,z,w,d)
    box(x,h+.1,z,w+.36,.22,d+.36,trim)
    box(x,h+.22,z,w,.04,d,cyan)
    for(const s of [-1,1]){
      box(x+s*w/2,h/2,z,.17,h,d+.08,wall)
      box(x+s*(w/2+.1),h*.74,z,.05,.06,d,red)
      for(let i=0;i<5;i++)box(x+s*(w/2+.11),h-.33-i*.12,z,.11,.08,d*.81,trim)
    }
  }
  const slogan=banner('过去由你校订　明天由我保管','#ffefcc','#a50a19',1536,166)
  // A central sightline framed by elevated infrastructure and suspended cables.
  for(const s of [-1,1]){
    for(let i=-23;i<=23;i+=2){
      box(12*s,.6,i,.095,1.24,.11);box(12*s,1.26,i,.13,.06,.13,cyan)
      if(i%4===1)glow(12*s,1.3,i,1.2,1.2,cyan)
    }
    for(let h of [.12,.52,1.1]){
      box(12*s,h,0,.1,.095,46);box(0,h,23*s,24,.095,.1)
    }
    for(let i=-12;i<=12;i+=2)box(i,.55,23*s,.08,1.15,.09)
    for(let z=-20;z<=22;z+=4){
      box(s*3.4,.02,z,.045,.02,2.4,cyan)
      for(let j=0;j<4;j++)box(s*3.67,.022,z+j*.21,.19,.015,.07,gold)
    }
    for(const z of [-11,8,21]){
      box(s*5,3.8,z,.42,7.6,.65,trim);obstacle(s*5,z,.42,.65)
      box(s*4.77,4.6,z,.055,5.3,.16,red)
      box(s*5,1.2,z,.58,2.4,.73)
      for(let k=0;k<4;k++)box(s*5,1.3+k*.18,z,.6,.07,.75,gold)
      box(s*4.46,6.42,z,.3,2.6,.4).rotation.z=-s*.48
      glow(s*4.7,4.7,z+.25,2,8,red)
      if(s===1){
        box(0,7.5,z,10.6,.8,.7,wall)
        box(0,7,z,8,.06,.5,cyan)
        plane(0,7.53,z+.36,9.3,.78,slogan)
      }
    }
    for(let i=0;i<7;i++){
      const z=24-i*8
      const cable=new T.CatmullRomCurve3([new T.Vector3(s*5,7.25,8),new T.Vector3(s*(6+i*.28),4.7+i*.36,-.5),new T.Vector3(s*5,7.5,-11)])
      obj(new T.TubeGeometry(cable,24,.03+i*.006,5,false),trim,0,0,0,1,1,1)
      box(16*s,-3,z,3.5,8,7.8,wall)
      box(16*s,1.04,z,3.55,.09,7.96,i%2?red:cyan)
    }
    booth(10*s,s*10+4,4,4.3,6)
    booth(-10*s,s===1?6:-16,4,3.5,5)
    const ad=banner(s===1?'记 忆 租 赁':'回 收 昨 日','#88ffff')
    plane(s*7.93,2.7,s*10+4,5.8,1.38,ad,-s*pi/2)
    box(s*11,8,s*10+4,.4,8,.4)
    for(let i=0;i<5;i++)box(s*11,7+i*.85,s*10+4,1.5-i*.2,.04,.05)
    glow(s*11,12,s*10+4,3,3,red,1)
  }
  booth(0,23.5,9,4,2)
  booth(0,-23.5,10,4,2)
  const screen=plane(0,8.35,-24,14.4,8.1,face)
  plane(0,3.73,-22.37,10,1.04,slogan)
  box(0,8.35,-24.4,14.8,8.5,.7,trim)
  for(const s of [-1,1]){
    box(s*7.3,8.35,-23.97,.1,8.6,.06,red)
    glow(s*7.3,8,-23.8,5,12,red)
    for(let i=0;i<7;i++)box(s*(6.4+.46*i),5,-25,.32,13+i*2,.3)
  }
  for(const [x,z] of [[-5,13],[6,4],[-5,-5],[5,-16],[-6,-18],[6,18],[-7,6],[4,-3]]){
    box(x,.74,z,2.5,1.48,1.7,cargo);obstacle(x,z,2.5,1.7)
    for(const s of [-1,1])box(x+s*1.17,.76,z,.06,1.52,1.74,trim)
    box(x,1.49,z,2.52,.02,1.72,trim)
    box(x,1.39,z,1.18,.026,1.71,gold)
  }
  const monitors=[]
  stations.forEach(([x,z,label,id],i)=>{
    const col=i===3?red:gold
    const a= i===3?'#ff5252':'#ffdf40'
    box(x,.18,z,1.8,.36,1.2,trim);obstacle(x,z,1.72,1.1)
    box(x,.68,z,1.15,.69,.75,cargo)
    box(x,1.58,z,1.62,1.08,.68,trim)
    box(x,2.15,z,1.62,.06,.68,col)
    box(x,1.02,z+.47,1.46,.11,.48).rotation.x=.26
    for(let j=0;j<11;j++)box(x-.6+.12*j,1.1,z+.49,.084,.013,.085,j%3?cyan:col)
    const m=banner(id+'  '+label,a,'#101317',768,354)
    for(const s of [-1,1]){
      plane(x,1.58,z+s*.348,1.47,.8,m,s===1?0:pi)
      box(x+s*.76,.69,z,.044,.88,.57,col)
    }
    glow(x,2.2,z,3,1.8,col,.52)
    light(x,2.5,z+.75,col,5,4)
    monitors.push(m)
  })
  const drones=[8,-11].map((z,i)=>{
    const g=new T.Group();scene.add(g)
    box(0,0,0,1.13,.53,.88,metal,g);box(0,.15,0,2.45,.17,.5,trim,g)
    for(let s of [-1,1]){
      obj(new T.CylinderGeometry(.56,.49,.25,24),metal,s*1.13,.15,0,1,1,1,g)
      obj(new T.TorusGeometry(.48,.044,6,24),red,s*1.13,.02,0,1,1,1,g).rotation.x=pi/2
      box(0,0,.45*s,.68,.085,.03,red,g)
    }
    const beam=lit(red,{opacity:.145,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
    obj(new T.ConeGeometry(3.35,4,48,1,true),beam,0,-2,0,1,1,1,g)
    obj(new T.RingGeometry(3.29,3.35,64),beam,0,-3.96,0,1,1,1,g).rotation.x=-pi/2
    const lamp=glow(0,-.3,0,4,4,red,1,g)
    const l=light(0,-1.2,0,red,31,6,g)
    return {g,z,i,beam,lamp,l,x:0}
  })
  // The train also serves as a moving time reference in the ticket replay.
  const train=new T.Group()
  scene.add(train)
  const carSkin=lit(0xffffff,{map:texture(trainUrl)})
  for(let i=0;i<4;i++){
    const z=-i*13
    box(0,0,z,2.9,3.35,12.86,trim,train)
    const windows=obj(quad,carSkin,1.46,0,z,12.8,3.32,1,train)
    windows.rotation.y=pi/2
    box(0,-1.8,z,2.42,.24,11,metal,train)
    box(1.48,1.54,z,.04,.027,12,red,train)
    for(const side of [-1,1]){
      box(side*.98,-.9,z+6.46,.65,.26,.09,i?red:0xffe6af,train)
      if(!i)glow(side*.98,-.9,z+6.51,6,6,0xffce8c,1,train)
    }
  }
  for(const s of [-1,1])box(-16+s,1.21,0,.12,.27,132,metal)
  box(-16,.78,0,3.7,.67,132,trim)
  train.position.set(-16,3.45,0)
  // Batch nonmoving architecture by material.
  for(const [m,list] of batches){
    const mesh=new T.InstancedMesh(cube,m,list.length)
    list.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);scene.remove(o)})
    scene.add(mesh)
  }
  const rain=new Float32Array(5400*6),rg=new T.BufferGeometry()
  for(let i=0;i<rain.length;i+=6){
    rain[i]=rain[i+3]=Math.random()*38-19
    rain[i+1]=Math.random()*19;rain[i+4]=rain[i+1]+.12+Math.random()*.22
    rain[i+2]=rain[i+5]=Math.random()*64-32
  }
  rg.setAttribute('position',new T.BufferAttribute(rain,3))
  const drops=new T.LineSegments(rg,new T.LineBasicMaterial({color:0x95dce9,transparent:true,depthWrite:false,opacity:.26}))
  scene.add(drops)
  const lights=Array.from({length:20},(_,i)=>glow(0,Math.random()*25+1,i%2? -34:36,1.8,.38,i%3?cyan:red,1))
  function update(t,dt,jam,raining,replay=null){
    train.position.z=replay===null?(t*12+113)%240-120:replay
    city.position.x=camera.position.x;city.position.z=camera.position.z
    floor.material.uniforms.time.value=t
    screen.material.color.setScalar(.87+.09*Math.sin(t*23))
    lights.forEach((o,i)=>o.position.x=((t*(i%2?6:9)+13*i)%120-60)*(i%3?-1:1))
    for(const d of drones){
      d.x=Math.sin(t*.68+d.i*2.7)*7.6
      d.g.position.set(d.x,4,d.z+Math.sin(t*1.2)*.75)
      d.beam.color.setHex(jam?cyan:red);d.lamp.material.color.copy(d.beam.color);d.l.color.copy(d.beam.color)
      d.beam.opacity=jam?.035:.16
    }
    drops.visible=raining
    if(raining){
      for(let i=1;i<rain.length;i+=6){
        let dy=dt*15;if(rain[i]<0)dy-=19
        rain[i]-=dy;rain[i+3]-=dy
      }
      rg.attributes.position.needsUpdate=true
    }
  }
  const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,samples:2})
  const post=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const grade=new T.ShaderMaterial({
    uniforms:{frame:{value:target.texture},echo:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D frame;
      uniform float echo;
      void main(){
        vec2 shift=(v-.5)*(.001+.006*echo);
        vec3 raw=textureLod(frame,v,0.).rgb;
        raw.r=textureLod(frame,v+shift,0.).r;
        raw.b=textureLod(frame,v-shift,0.).b;
        vec3 bloom=.31*textureLod(frame,v,3.).rgb+.48*textureLod(frame,v,4.7).rgb+.32*textureLod(frame,v,6.2).rgb;
        vec3 col=max(vec3(.0),raw*1.12-.004)+max(vec3(.0),bloom-.038)*.62;
        col*=vec3(1.04,1.,1.02);
        col=mix(col,col*vec3(.83,1.07,1.22)+.028*vec3(.1,.45,.72),echo);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),grade))
  function draw(echo=0){
    grade.uniforms.echo.value=echo
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    renderer.setRenderTarget(null);renderer.render(post,eye)
  }
  function resize(quality){
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio)*quality)
    renderer.setSize(innerWidth,innerHeight)
    target.setSize(renderer.domElement.width,renderer.domElement.height)
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  }
  function walkable(x,z){
    return Math.abs(x)<11.57 && Math.abs(z)<22.57 &&
      !blocks.some(b=>Math.abs(x-b.x)<b.w/2+.32&&Math.abs(z-b.z)<b.d/2+.32)
  }
  return {renderer,camera,resize,update,walkable,blocks,drones,monitors,draw}
}



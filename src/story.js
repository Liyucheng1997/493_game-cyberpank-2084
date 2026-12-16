import {fx, voice} from './audio'
export const records=[
 ['A　来自空车的留言','昨夜 23:11，司机林雁在七号线发来录像。她身后坐满了夜班工人。她叫我小岑，还拿着我小时候折的红纸鹤。我的档案里，母亲一栏却是空白。'],
 ['B　称重轨的底稿','列车空重 312 吨，末班出站时重 390 吨。货运栏写着零。\n我把两张纸摞在灯下。上面那张印着我的签名，下面那张多出七十八吨。我究竟签过什么？'],
 ['C　提前签发的讣告','昨夜 22:40，配给局按夜班通勤名册冻结了 1,206 个身份。理由栏只有一行数字，明年可节省 440,190 份日粮。\n23:11 发车。23:19 我签了空车初审。零点，系统先抹去初审员对涉事亲属的记忆。今晚我再签一次，全城都会忘掉他们。'],
 ['?　红纸鹤里的复写联','纸鹤藏在票箱底部。右边的翅膀里，母亲塞了一张老规程的复写联。她在第九条下面划了两遍。\n“为防止冒名纠错，每批只接受一次申诉。须由初审员提交本联，以自身户籍作永久置换。”\n最下面还有一行铅笔字。“小岑，你也可以不签。妈认得回家的路。”']
]
export const outcomes=[
 ['一张空座','空车证明通过了。次日早晨，配给处的队伍短了许多。你收到一份双人早餐，系统说那是独生子女津贴。','你在窗边吃完自己的那份。另一碗粥放凉了。你想不起来，是在等谁。','face'],
 ['全城失眠','你把原始记录插进了午夜广播。全城看到了车厢里的一千二百零六张脸。人们喊出了亲人的名字，却仍然刷不开他们的房门。','凌晨四点，有人撬开第一扇门。又有人把广播抄在纸上。直到天亮，街上都是铅笔划过纸面的声音。','sky'],
 ['无名担保人','复核通过。七号线的乘客重新领到了口粮和钥匙。零点整，林岑这个名字从每个人的记忆里消失了。','母亲回到家，发现门外站着一个陌生姑娘。她接过姑娘递来的红纸鹤，挪开了门口的鞋。<br>“外面下雨呢。先进来吧。”','memory']
]
const $=id=>document.getElementById(id)
export function terminal(i,state,api){
  const {panel,resume,cinema,complete,finish}=api
  if(i===4)return decision()
  if(state.got[i])return read(i)
  if(i===0)return tune()
  if(i===1)return link()
  if(i===2)return sort()
  complete(3)
  read(3)
  function read(k){
    panel('纸质备忘　 /　LOG '+(k+1),records[k][0],'<p>'+records[k][1].replace('\n','<br>')+'</p><div class="row"><button id="leave" class="gold">返回天台　→</button></div>')
    $('leave').onclick=resume
  }
  function solved(k){
    fx('found');complete(k)
    if(k===0)cinema('memory','07　/　昨夜 23:11　 ·　离线影像','“小岑，你还认得它吗？”','“你六岁时折的。你说，纸上的东西，他们改不了。<br>刚才全车人的门禁都变红了。去看看称重轨和调度台。还有，别忘了北边的废票箱。妈在那里给你留了东西。”','保存影像　/　前往调查',()=>{voice(1);resume()})
    else read(k)
  }
  function tune(){
    panel('A　/　值班室　 ·　01','还原车厢信号',`<p>空车档案里有一段被盖住的声音。调节三个参数，让<b>黄色波形</b>与青色参考线吻合。</p>
    <canvas id="wave" width="1000" height="220"></canvas>`+
    ['频率','振幅','相位'].map((x,j)=>`<div class="line"><label for="r${j}">${x}</label><input id="r${j}" type="range" min="1" max="9" value="${[2,3,7][j]}"><output id="o${j}"></output></div>`).join('')+
    '<div class="row"><button disabled id="decode" class="gold">提取影像　→</button><b id="match"></b></div>')
    const ref=[5,7,3]
    function draw(){
      const ctx=$('wave').getContext('2d')
      ctx.clearRect(0,0,1000,220)
      ctx.fillStyle='#153341'
      for(let x=0;x<1000;x+=25)ctx.fillRect(x,0,1,220)
      for(let y=10;y<220;y+=25)ctx.fillRect(0,y,1000,1)
      const now=ref.map((_,j)=>+$('r'+j).value)
      for(const [layer,[a,b,c]] of [ref,now].entries()){
        ctx.beginPath();ctx.strokeStyle=layer?'#ffde23':'#5cf5ff';ctx.lineWidth=layer?4:9
        for(let x=0;x<=1000;x++)ctx.lineTo(x,110+10*b*Math.sin(x*.006283*a+c*.54)*(.74+.26*Math.cos(x*.01256)))
        ctx.stroke()
      }
      let good=0
      now.forEach((v,j)=>{let ok=v===ref[j];$('o'+j).textContent=v+(ok?' ✓':'');if(ok)good++})
      $('match').textContent='锁定　'+good+' / 3'
      $('decode').disabled=good!==3
    }
    for(let j=0;j<3;j++)$('r'+j).oninput=e=>{draw();fx('key',+e.target.value)}
    draw();$('decode').onclick=()=>solved(0)
  }
  function link(){
    panel('B　/　称重轨　 ·　02','接通机械记录仪','<p>点击转动导线。从<b>左上入口</b>接到<b>右下出口</b>，点亮一条连续线路。无需使用全部导线。</p><div id="grid"></div><div class="row"><button disabled id="decode" class="gold">读取轴重　→</button><button id="reset">重置</button><button id="tip">提示</button></div><div class="feedback" id="msg"></div>')
    // Clockwise ports: right, down, left, up
    const base=[[2,0],[2,1],[0,1],[2,3],[2,1],[3,0],[2,1],[1,3],[0,3],[2,0],[3,0],[2,0]]
    let turns
    const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
    const cells=base.map((_,j)=>{
      const el=document.createElement('button');el.setAttribute('aria-label','旋转导线 '+(j+1));$('grid').append(el)
      el.onclick=()=>{turns[j]++;draw();fx('key',j%6)}
      return el
    })
    function draw(){
      const ports=base.map((pair,j)=>pair.map(x=>(x+turns[j])%4))
      const live=new Set()
      function follow(j,from){
        if(!ports[j].includes(from)||live.has(j))return
        live.add(j)
        for(const k of ports[j]){
          const x=j%4+dirs[k][0],y=Math.floor(j/4)+dirs[k][1]
          if(x>=0&&x<4&&y>=0&&y<3)follow(x+4*y,(k+2)%4)
        }
      }
      follow(0,2)
      cells.forEach((cell,j)=>{
        const [a,b]=ports[j].map(k=>dirs[k].map(p=>12+12*p).join(' '))
        cell.classList.toggle('live',live.has(j))
        cell.innerHTML='<svg viewBox="0 0 24 24"><path d="M'+a+'L12 12 '+b+'"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>'
      })
      const ok=live.has(11)&&ports[11].includes(0)
      $('decode').disabled=!ok
      $('msg').textContent=ok?'连接稳定　/　记录仪在线':''
    }
    $('reset').onclick=()=>{turns=[1,2,1,2,3,1,3,0,1,0,2,1];draw()}
    $('reset').onclick()
    $('tip').onclick=()=>$('msg').textContent='从入口先向右，接着向下、向右、向下，再一路向右。'
    $('decode').onclick=()=>solved(1)
  }
  function sort(){
    const choices=['注销名单已盖章　/　配给局','检票后封闭车门　/　站务','载客驶离月台　/　司机','改写为无人列车　/　真理部']
    panel('C　/　调度台　 ·　03','谁先写好了结局？','<p>按真实时间从早到晚点击四条记录。<b>盖章时检票口还没开</b>，真理部只在列车出站后接收档案。</p><div id="events"></div><div class="row"><button class="gold" disabled id="decode">校验顺序　→</button><button id="reset">清空顺序</button></div><div id="msg" class="feedback"></div>')
    let order=[]
    function draw(){
      $('events').innerHTML=[2,0,3,1].map(n=>'<button class="choice" data-n="'+n+'"><b>'+(order.includes(n)?'0'+(order.indexOf(n)+1):'--')+'</b>　　 '+choices[n]+'</button>').join('')
      for(const el of $('events').children)el.onclick=()=>{
        let n=+el.dataset.n;order=order.includes(n)?order.filter(x=>x!==n):[...order,n];fx('key',order.length);draw()
      }
      $('decode').disabled=order.length!==4;$('msg').textContent=''
    }
    $('reset').onclick=()=>{order=[];draw()}
    $('decode').onclick=()=>{
      if(order.join('')==='0123')return solved(2)
      fx('fail');$('msg').textContent='顺序冲突。列车必须先关门才能出站。再次点击可取消编号。'
    }
    draw()
  }
  function decision(){
    voice(6)
    panel('Ω　/　真理部　 ·　午夜同步','末班车上有多少人？','<p>这次签字会覆盖全城的睡眠记忆。你的上一次回答是<b>零人</b>。</p>'+
      ['再次签发空车证明','向全城插播原始档案','用我的身份担保纠错'].map((n,j)=>'<button class="choice" '+(j===2&&!state.got[3]?'disabled':'')+'><b>0'+(j+1)+'　'+n+'</b><span>'+['保住工作。让 1,206 人永远从家人的记忆里消失。','让所有人记住他们。身份和配给仍然冻结。',state.got[3]?'恢复所有乘客的身份。注销林岑。':'缺少复写联。按 Esc 返回，去西北角的废票箱找纸鹤。'][j]+'</span></button>').join(''))
    document.querySelectorAll('.choice').forEach((el,j)=>el.onclick=()=>finish(j))
  }
}

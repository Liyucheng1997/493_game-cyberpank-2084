// End-to-end traversal by keyboard. Use a fixed 80 ms frame for repeatable travel distances.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:800,height:540}})
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    let t=performance.now(),frame=null
    window.requestAnimationFrame=callback=>{
      if(!frame)frame=callback
      if(callback!==frame)return raf(callback)
      return raf(()=>{
        if(window.trip?.frames>0&&!--window.trip.frames){
          dispatchEvent(new KeyboardEvent('keyup',{code:window.trip.code}))
          window.trip=null
        }
        callback(t+=80)
      })
    }
  })
  await page.goto(pathToFileURL(resolve('index.html')).href)
  page.setDefaultTimeout(15000)
  const click=s=>page.click(s)
  const press=k=>page.keyboard.press(k)
  const move=async (code,frames)=>page.evaluate(async ([code,frames])=>{
    tripStart()
    function tripStart(){window.trip={code,frames:frames+1};dispatchEvent(new KeyboardEvent('keydown',{code}))}
    await new Promise(resolve=>{const check=()=>window.trip?requestAnimationFrame(check):resolve();check()})
  },[code,frames])
  const interact=async label=>{
    await page.waitForSelector('#hint:not(:empty)')
    const text=await page.locator('#hint').textContent()
    console.log(text)
    assert.ok(text.includes(label))
    await press('e')
  }
  await click('nav button:first-child');await click('#next')
  await move('KeyW',13)
  await interact('值班室')
  for(const [i,n] of [5,7,3].entries())await page.locator('#r'+i).fill(String(n))
  await click('#decode');await click('#next')
  await move('KeyA',7)
  await press('q')
  await move('KeyW',45)
  await move('KeyA',17)
  await interact('称重轨')
  for(const [i,n] of [[0,1],[1,2],[5,3],[6,1],[10,2],[11,1]])for(let turn=0;turn<n;turn++)await click('#grid button:nth-child('+(i+1)+')')
  await click('#decode');await click('#leave')
  await move('KeyD',30);await move('KeyW',26);await move('KeyD',17)
  await interact('调度台')
  for(let n=0;n<4;n++)await click('[data-n="'+n+'"]')
  await click('#decode');await click('#leave')
  await move('KeyA',30)
  await page.waitForFunction(()=>document.querySelector('#skill').textContent.includes('就绪'))
  await press('q');await move('KeyW',32);await move('KeyA',17)
  await interact('废票箱')
  await click('#replay')
  for(let i=0;i<3;i++){
    await page.waitForSelector('#capture.ready');await press('e')
    await page.waitForSelector('#capture.ready',{state:'hidden'})
  }
  await click('#leave')
  await move('KeyD',24);await move('KeyW',11)
  await interact('同步塔')
  await page.locator('.choice').nth(2).click()
  assert.equal(await page.locator('.cine h2').textContent(),'无名担保人')
  console.log('PASS: full keyboard traversal from the original spawn to hidden ending')
}finally{await browser.close()}

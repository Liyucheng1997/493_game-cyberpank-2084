import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-gpu-sandbox']})
try{
const page=await browser.newPage({viewport:{width:1440,height:810}})
page.on('pageerror',e=>console.log(e))
page.on('console',e=>console.log(e.type(),e.text().slice(0,2000)))
page.setDefaultTimeout(7500)
await page.goto(pathToFileURL(resolve('index.html')).href)
const shot=async n=>{await page.waitForTimeout(650);await page.screenshot({path:'tools/'+n+'.jpg',quality:90})}
await shot('home')
await page.locator('nav button').first().click()
await shot('intro')
await page.click('#next')
await page.waitForTimeout(1800)
await shot('world')
console.log(await page.evaluate(()=>[document.pointerLockElement?.tagName,document.body.innerText]))
await page.keyboard.down('w');await page.waitForTimeout(1700);await page.keyboard.up('w')
await shot('kiosk')
await page.keyboard.press('e')
await shot('terminal')
} finally {await browser.close()}

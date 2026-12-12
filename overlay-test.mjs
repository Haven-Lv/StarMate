import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/dist'
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
try{
 const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
 const url='chrome-extension://'+new URL(w.url()).host+'/index.html'
 const p=await ctx.newPage(),native=await ctx.newPage()
 ctx.setDefaultTimeout(10000)
 p.on('pageerror',e=>console.log(e.message))
 p.on('console',m=>console.log(m.text().slice(0,180)))
 await ctx.route('https://api.github.com/users/**',r=>r.fulfill({json:[{starred_at:'2026-01-01',repo:{id:1,full_name:'demo/alpha',language:'Go',stargazers_count:12}}]}))
 await p.route('https://github.com/**',r=>r.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':"frame-src 'self'"},body:'<main style="width:90%;margin:auto;height:1800px">GitHub fixture</main>'}))
 await native.goto(url)
 await native.getByPlaceholder('octocat').waitFor()
 await p.goto('https://github.com/demo')
 const host=p.locator('starmate-assistant')
 const box=()=>p.locator('main').boundingBox()
 const start=await box()
 const nav=path=>p.evaluate(path=>history.pushState({},'',path),path)
 async function frame(){
  await host.waitFor()
  for(let i=0;i<80;i++){
   const f=p.frames().find(x=>x.url().startsWith(url))
   if(f)return f
   await p.waitForTimeout(100)
  }
  throw Error('Missing extension frame')
 }
 await nav('/demo?tab=stars')
 const f=await frame()
 await f.getByPlaceholder('octocat').fill('demo')
 assert.deepEqual(start,await box())
 await f.getByText('同步公开 Stars').click()
 await native.getByText('查看我的列表').click()
 await f.getByText('demo/alpha').waitFor()
 await f.locator('textarea').fill('最近收藏的5个仓库')
 await f.locator('textarea').press('Enter')
 await native.getByText('最近收藏的5个仓库',{exact:true}).waitFor()
 await p.screenshot({path:'overlay.png'})
 const b=await host.boundingBox()
 assert.equal(b.width,386)
 await p.mouse.click(b.x+b.width-22,b.y+17)
 await p.waitForFunction(()=>document.querySelector('starmate-assistant').offsetWidth===44)
 await host.click()
 await p.waitForFunction(()=>document.querySelector('starmate-assistant').offsetWidth===386)
 await nav('/demo/alpha')
 await host.waitFor({state:'detached'})
 await p.goto('https://github.com/stars/demo')
 await (await frame()).getByText('最近收藏的5个仓库',{exact:true}).waitFor()
 await native.evaluate(()=>chrome.storage.local.set({overlay:{mode:'off'}}))
 await host.waitFor({state:'detached'})
 console.log('Overlay passed: SPA navigation, unchanged layout, two-way history, collapse, direct entry, disable')
}finally{await ctx.close()}

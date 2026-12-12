import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/dist'
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
const p=await ctx.newPage()
p.setDefaultTimeout(12000)
p.on('console',m=>console.log(m.type(),m.text().slice(0,150)))
p.on('pageerror',e=>console.log(e.message))
try{
 const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
 const id=new URL(w.url()).host
 await p.setViewportSize({width:360,height:740})
 await p.route('https://api.github.com/**',r=>r.fulfill({json:[{starred_at:'2026-01-01',repo:{id:1,full_name:'demo/alpha',language:'Go',stargazers_count:12}}]}))
 await p.route('http://127.0.0.1:3425/**',r=>r.fulfill({json:{choices:[{message:{content:'示例回答'}}]}}))
 p.on('dialog',d=>d.accept())
 await p.goto('chrome-extension://'+id+'/index.html')
 await p.getByPlaceholder('octocat').fill('demo')
 await p.getByText('同步公开 Stars').click()
 await p.getByText('想找哪个项目？').waitFor()
 await p.screenshot({path:'home.png'})
 await p.getByText('查看我的列表').click()
 await p.getByText('demo/alpha').waitFor()
 await p.locator('textarea').fill('分析我的项目')
 await p.locator('textarea').press('Enter')
 await p.getByText('示例回答').waitFor()
 await p.reload()
 await p.getByText('示例回答').waitFor()
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
}finally{await p.screenshot({path:'panel.png'});await ctx.close()}
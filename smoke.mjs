import {createServer} from 'node:http'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const dir=process.cwd()+'/dist'
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
const p=await ctx.newPage()
p.setDefaultTimeout(12000)
p.on('console',m=>console.log(m.type(),m.text().slice(0,150)))
p.on('pageerror',e=>console.log(e.message))
let calls=0,live,body
const server=createServer(async(req,res)=>{
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'});return res.end()}
 let raw=''
 for await(const chunk of req)raw+=chunk
 body=JSON.parse(raw)
 calls++
 if(calls===1){
  live=res
  res.writeHead(200,{'Content-Type':'text/event-stream','Access-Control-Allow-Origin':'*'})
  res.flushHeaders()
 }else if(calls===2){res.writeHead(429);res.end()}
 else{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({choices:[{message:{content:'已恢复对话。'}}]}))}
})
await new Promise(resolve=>server.listen(3425,'127.0.0.1',resolve))
try{
 const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
 const id=new URL(w.url()).host
 await p.setViewportSize({width:360,height:740})
 await p.route('https://api.github.com/**',r=>r.fulfill({json:[{starred_at:'2026-01-01',repo:{id:1,full_name:'demo/alpha',homepage:'https://example.org/project',language:'Go',stargazers_count:12}}]}))
 p.on('dialog',d=>d.accept())
 await p.goto('chrome-extension://'+id+'/index.html')
 await p.getByPlaceholder('octocat').fill('demo')
 await p.getByText('同步公开 Stars').click()
 await p.getByText('想找哪个项目？').waitFor()
 await p.screenshot({path:'home.png'})
 await p.getByText('查看我的列表').click()
 await p.getByText('demo/alpha').waitFor()
 assert.equal(calls,0)
 await p.locator('textarea').fill('分析我的项目')
 await p.locator('textarea').press('Enter')
 await p.getByText('分析我的项目',{exact:true}).waitFor()
 await p.getByText('记住此账号和网关，不再提示').click()
 await p.waitForFunction(async()=>!!(await chrome.storage.local.get('approval')).approval)
 for(let i=0;!live&&i<100;i++)await new Promise(r=>setTimeout(r,50))
 assert(live)
 assert.equal(body.stream,true)
 assert.equal(body.tools,undefined)
 assert.equal(body.max_tokens,8192)
 assert.equal(await p.locator('.site').getAttribute('href'),'https://example.org/project')
 const send=delta=>live.write('data: '+JSON.stringify({choices:[{delta}]})+'\n\n')
 send({reasoning_content:'核对项目语言'})
 await p.getByText('核对项目语言').waitFor()
 send({content:'**demo/alpha** 是一个 Go 项目。'})
 await p.getByText('是一个 Go 项目。',{exact:false}).waitFor()
 assert.equal(await p.locator('article.live').count(),1)
 send({content:'\n\n[项目主页](https://example.org/project) 和 https://example.com/docs'})
 live.end('data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"total_tokens":50}}\n\ndata: [DONE]\n\n')
 await p.locator('article.live').waitFor({state:'detached'})
 await p.locator('summary').click()
 await p.getByText('核对项目语言').waitFor()
 assert.equal(await p.getByText('项目主页',{exact:false}).getAttribute('target'),'_blank')
 assert.equal(await p.locator('a[href="https://example.com/docs"]').count(),1)
 await p.reload()
 await p.getByText('是一个 Go 项目。',{exact:false}).waitFor()
 await p.mouse.move(1,1)
 await p.screenshot({path:'panel.png'})
 await p.emulateMedia({colorScheme:'dark'})
 await p.screenshot({path:'dark.png'})
 await p.locator('textarea').fill('继续介绍')
 await p.locator('textarea').press('Enter')
 await p.getByText(/HTTP 429/).waitFor()
 await p.locator('textarea').fill('再试一次')
 await p.locator('textarea').press('Enter')
 await p.getByText('已恢复对话。').waitFor()
 assert.equal(calls,3)
 assert(!JSON.stringify(body).includes('核对项目语言'))
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
}finally{server.close();server.closeAllConnections();await p.screenshot({path:'end.png'});await ctx.close()}
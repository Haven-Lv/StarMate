import {chromium} from 'playwright'
import {newer} from './public/versions.js'
import {readFile,mkdtemp,cp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
assert(newer('v1.10.0','1.2.0'))
assert(!newer('v1.2.0','1.2.0'))
assert(!newer('v1.2.1-beta','1.2.0'))
assert(!newer('v1.1.99','1.2.0'))
const root=await mkdtemp(join(tmpdir(),'sm-'))
const stable='jbighmjcklpmiafecbkdbhlfmheomplh'
async function open(dir,profile,fn){
 const ctx=await chromium.launchPersistentContext(join(root,profile),{channel:'chromium',headless:false,args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
 try{
  const w=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000})
  const id=new URL(w.url()).host
  const p=await ctx.newPage()
  p.setDefaultTimeout(10000)
  await p.setViewportSize({width:380,height:760})
  await p.goto('chrome-extension://'+id+'/index.html')
  await p.getByTitle('设置',{exact:true}).waitFor()
  await fn(p,id,w)
 }finally{await ctx.close()}
}
let json
const legacy=process.cwd()+'/migration'
await open(legacy,'old',async(p,id)=>{
 assert.notEqual(id,stable)
 await p.evaluate(async()=>{
  const db=await new Promise(resolve=>{const r=indexedDB.open('StarMate');r.onsuccess=()=>resolve(r.result)})
  const tx=db.transaction('cache','readwrite')
  tx.objectStore('cache').put({id:1,lib:{user:'demo',items:[],time:1},lang:false,cfg:{api:'chat',model:'old-model',base:'http://127.0.0.1:3425/v1',mode:'auto',limit:8192},threads:[{id:'old',msgs:[{role:'user',content:'previous question'},{role:'assistant',content:'legacy reply'}]}]})
  await new Promise(resolve=>tx.oncomplete=resolve)
  db.close()
  await chrome.storage.session.set({secret:'test-secret',origin:'http://127.0.0.1:3425/v1'})
 })
 await p.reload()
 await p.getByText('legacy reply').waitFor()
 await p.getByText('前往备份与迁移').click()
 const [download]=await Promise.all([
  p.waitForEvent('download'),
  p.getByRole('button',{name:'导出备份',exact:true}).click()
 ])
 json=await readFile(await download.path())
 assert(!json.toString().includes('test-secret'))
})
await open(process.cwd()+'/dist','new',async(p,id,w)=>{
 assert.equal(id,stable)
 await p.getByTitle('设置',{exact:true}).click()
 await p.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:json})
 await p.getByLabel(/同时导入/).check()
 await p.getByText('确认合并').click()
 await p.getByText('legacy reply').waitFor()
 await p.getByText('old-model').waitFor()
 await p.locator('textarea').fill('AI test')
 await p.locator('textarea').press('Enter')
 await p.getByText('记住此账号和网关，不再提示').waitFor()
 await p.screenshot({path:'consent.png'})
 await p.locator('#consent').getByText('取消',{exact:true}).click()
 await p.getByTitle('设置',{exact:true}).click()
 await w.evaluate(()=>{
  globalThis.fetch=async url=>{
   if(url!=='https://api.github.com/repos/Haven-Lv/StarMate/releases/latest')throw Error('unexpected URL')
   return Response.json({tag_name:'v'+(Number(chrome.runtime.getManifest().version.split('.')[0])+1)+'.0.0'})
  }
 })
 await p.getByText('立即检查').click()
 await p.locator('a.release').waitFor()
 assert.equal(await p.locator('a.release').getAttribute('href'),'https://github.com/Haven-Lv/StarMate/releases/latest')
 await p.waitForFunction(async()=>Boolean(await chrome.alarms.get('release-check')))
 await p.getByLabel('每天检查 GitHub 新版本').uncheck()
 await p.waitForFunction(async()=>!(await chrome.alarms.get('release-check')))
 await p.getByLabel('每天检查 GitHub 新版本').check()
 await p.waitForFunction(async()=>Boolean(await chrome.alarms.get('release-check')))
 await p.evaluate(()=>chrome.storage.local.set({approval:'remembered'}))
 await p.getByText('已记住授权').waitFor()
 await p.getByText('撤销授权').click()
 await p.waitForFunction(async()=>!(await chrome.storage.local.get('approval')).approval)
 await p.getByText('已撤销授权').waitFor()
 await p.screenshot({path:'backup.png'})
})
await cp('dist',join(root,'relocated'),{recursive:true})
await open(join(root,'relocated'),'independent',async(p,id)=>assert.equal(id,stable))
console.log('PASS: version checks, legacy export, import, permission reset and path-independent ID')


import {newer} from './versions.js'
const manifest=chrome.runtime.getManifest()
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true}).catch(console.error)
chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const alarm='release-check'
let running
async function check(){
 const r=await fetch('https://api.github.com/repos/Haven-Lv/StarMate/releases/latest',{
  credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)
 })
 if(!r.ok)throw Error('GitHub HTTP '+r.status)
 const x=await r.json()
 if(x.draft||x.prerelease||!/^v?\d+\.\d+\.\d+$/.test(x.tag_name))throw Error('Invalid release')
 const latest=newer(x.tag_name,manifest.version)?x.tag_name:''
 await chrome.storage.local.set({latest,checked:Date.now()})
 await chrome.action.setBadgeText({text:latest?'↑':''})
 return {latest}
}
function refresh(){
 return running??=check().catch(e=>({error:e.message})).finally(()=>{running=null})
}
async function schedule(immediate){
 if(!manifest.key)return
 const {automatic,checked}=await chrome.storage.local.get(['automatic','checked'])
 if(automatic===false){await chrome.alarms.clear(alarm);return}
 if(!await chrome.alarms.get(alarm))await chrome.alarms.create(alarm,{periodInMinutes:1440})
 if(immediate&&(!checked||Date.now()-checked>=86400000))await refresh()
}
chrome.runtime.onInstalled.addListener(async()=>{
 await chrome.storage.local.remove(['latest','checked'])
 await schedule(true)
})
chrome.runtime.onStartup.addListener(()=>schedule(true))
chrome.alarms.onAlarm.addListener(async a=>{
 if(a.name===alarm&&(await chrome.storage.local.get('automatic')).automatic!==false)await refresh()
})
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes.automatic)schedule(false)
})
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||m?.type!=='check-update')return
 refresh().then(reply)
 return true
})

const githubTab=s=>s.id===chrome.runtime.id&&s.frameId===0&&s.tab?.id!=null&&s.url?.startsWith('https://github.com/')
const tokenKey=id=>'embed:'+id
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 if(!manifest.key||s.id!==chrome.runtime.id)return
 if(m?.type==='overlay-verify'&&s.tab?.id!=null&&s.frameId>0&&s.url?.startsWith(chrome.runtime.getURL('index.html'))){
  const k=tokenKey(s.tab.id)
  chrome.storage.session.get(k).then(async state=>{
   const valid=state[k]?.token===m.token&&state[k]?.expires>Date.now()
   if(valid)await chrome.storage.session.remove(k)
   reply(valid)
  })
  return true
 }
 if(!githubTab(s))return
 switch(m?.type){
  case 'overlay-init':
   chrome.storage.local.get('overlay').then(x=>reply(x.overlay||{}))
   return true
  case 'overlay-token':{
   const token=crypto.randomUUID()
   chrome.storage.session.set({[tokenKey(s.tab.id)]:{token,expires:Date.now()+60000}}).then(()=>reply(token))
   return true
  }
  case 'overlay-native':
   chrome.sidePanel.open({tabId:s.tab.id}).then(()=>reply(true),()=>reply(false))
   return true
  case 'overlay-save':
   chrome.storage.local.get('overlay').then(async x=>{
    const next={...x.overlay}
    for(const k of ['width','side','y','open'])if(k in m.patch)next[k]=m.patch[k]
    await chrome.storage.local.set({overlay:next})
    reply(true)
   })
   return true
 }
})
chrome.storage.onChanged.addListener(async(changes,area)=>{
 if(area!=='local'||!changes.overlay)return
 const prefs=changes.overlay.newValue||{}
 for(const t of await chrome.tabs.query({}))if(t.id!=null)
  chrome.tabs.sendMessage(t.id,{type:'overlay-changed',prefs},{frameId:0}).catch(()=>{})
})
chrome.commands.onCommand.addListener(async cmd=>{
 if(cmd!=='toggle-panel')return
 const [t]=await chrome.tabs.query({active:true,lastFocusedWindow:true})
 if(t?.id!=null)chrome.tabs.sendMessage(t.id,{type:'overlay-toggle'},{frameId:0}).catch(()=>{})
})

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

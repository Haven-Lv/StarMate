import React,{useEffect,useRef,useState} from 'react'
import {combine,decode,serialize,type Data} from './backup'
import {Download,Upload,RefreshCw,ShieldCheck} from 'lucide-react'
import {endpoint} from './core'

const manifest=chrome.runtime.getManifest()
export const legacy=!manifest.key
export async function revoke(){
 await Promise.all([chrome.storage.local.remove('approval'),chrome.storage.session.remove(['approval','consent'])])
}
export async function permission(base:string,user:string){
 const scope=JSON.stringify([1,user.toLowerCase(),endpoint(base)])
 const areas=[chrome.storage.local,chrome.storage.session]
 for(const a of areas)if((await a.get('approval')).approval===scope)return true
 const dialog=document.querySelector<HTMLDialogElement>('#consent')!
 dialog.returnValue=''
 const answer=await new Promise<string>(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true})
  dialog.showModal()
 })
 if(!['session','always'].includes(answer))return false
 await revoke()
 await areas[answer==='always'?0:1].set({approval:scope})
 return true
}
export function Consent({data}:{data:Data}){
 const en=data.lang
 return <dialog id="consent"><form method="dialog">
 <ShieldCheck/><h2>{en?'Allow AI conversation?':'允许向此网关发送消息？'}</h2>
 <code>{data.cfg.base}</code>
 <p>{en?'Your question, up to 6 recent messages and 100 public repository summaries may reach the upstream AI.':'会发送你的问题、最近最多 6 条有效消息和最多 100 条公开仓库摘要。网关可能转发给上游模型。'}</p>
 <small>@{data.lib?.user} · {en?'Revoke in Settings at any time.':'可随时在设置中撤销。'}</small>
 <button value="session" className="primary">{en?'Allow this session':'仅本次浏览器会话'}</button>
 <button value="always">{en?'Remember for this account and URL':'记住此账号和网关，不再提示'}</button>
 <button value="cancel">{en?'Cancel':'取消'}</button>
 </form></dialog>
}
export function exportFile(data:Data){
 const a=document.createElement('a')
 a.download='StarMate-'+(data.lib?.user||'backup')+'-'+chrome.runtime.id.slice(0,6)+'-'+Date.now()+'.json'
 a.href=URL.createObjectURL(new Blob([serialize(data)],{type:'application/json'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function Tools({data,restore,notify}:{data:Data,restore:(v:Data)=>Promise<void>,notify:(s:string)=>void}){
 const en=data.lang
 const [pending,preview]=useState<Data>(),[settings,include]=useState(false),[loading,wait]=useState(false)
 const input=useRef<HTMLInputElement>(null)
 const [state,set]=useState<Record<string,any>>({})
 useEffect(()=>{
  const read=async()=>set({...await chrome.storage.local.get(['checked','automatic','latest','approval']),session:(await chrome.storage.session.get('approval')).approval})
  void read()
  chrome.storage.onChanged.addListener(read)
  return ()=>chrome.storage.onChanged.removeListener(read)
 },[])
 async function action(task:()=>Promise<void>){
  wait(true);notify('')
  try{await task()}catch(e){notify(e instanceof SyntaxError?'JSON 文件损坏':String(e))}
  finally{wait(false)}
 }
 return <fieldset className="tools" disabled={loading}>
 <h2>{en?'Backup and migration':'备份与迁移'}</h2>
 <small>{en?'Plaintext history, thoughts, stars and saved preferences. Excludes API keys and permission grants.':'明文保存对话、思考、仓库和已保存设置。请妥善保管，不含密钥和授权。'}</small>
 <div><button onClick={()=>action(async()=>exportFile(data))}><Download/>{en?'Export':'导出备份'}</button>
 <button onClick={()=>input.current?.click()}><Upload/>{en?'Import':'导入备份'}</button></div>
 <input hidden type="file" accept=".json,application/json" ref={input} onChange={e=>{
  const file=e.target.files?.[0];e.target.value=''
  if(file)action(async()=>{
   preview(undefined)
   if(file.size>100*1024*1024)throw Error('文件超过 100 MB')
   const next=decode(await file.text())
   combine(data,next,false)
   include(false);preview(next)
  })
 }}/>
 {pending&&<section className="preview">
 <strong>@{pending.lib?.user||'—'} · {pending.lib?.items.length||0} Stars · {pending.threads.filter(t=>t.msgs.length).length} {en?'chats':'个对话'}</strong>
 <p>{en?'Keep the latest snapshot and merge chats. AI permission and session key will reset.':'合并对话并保留较新的仓库快照。会清除会话密钥和 AI 授权。'}</p>
 <code>{pending.cfg.base} · {pending.cfg.model}</code>
 <label><input type="checkbox" checked={settings} onChange={e=>include(e.target.checked)}/>{en?'Also import gateway and language':'同时导入上方网关配置和语言'}</label>
 <button className="primary" onClick={()=>action(async()=>{await restore(combine(data,pending,settings))})}>{en?'Merge':'确认合并'}</button>
 <button onClick={()=>preview(undefined)}>{en?'Cancel':'取消'}</button></section>}
 <h2>{en?'AI data sharing':'AI 数据授权'}</h2>
 <small>{state.approval?(en?'Remembered':'已记住授权'):state.session?(en?'Session only':'已允许本次会话'):(en?'Ask before sending':'发送前询问')}</small>
 <button onClick={()=>action(async()=>{await revoke();notify(en?'Revoked':'已撤销授权')})}>{en?'Revoke':'撤销授权'}</button>
 {!legacy&&<><h2>StarMate {manifest.version}</h2>
 <label><input type="checkbox" checked={state.automatic!==false} onChange={e=>{
  const automatic=e.target.checked
  set(prev=>({...prev,automatic}))
  chrome.storage.local.set({automatic}).catch(()=>{
   set(prev=>({...prev,automatic:!automatic}))
   notify(en?'Could not save preference':'无法保存更新偏好')
  })
 }}/>{en?'Check GitHub daily':'每天检查 GitHub 新版本'}</label>
 <small>{state.checked?new Date(state.checked).toLocaleString():'—'}</small>
 <button onClick={()=>action(async()=>{
  const r=await chrome.runtime.sendMessage({type:'check-update'})
  notify(r.error||(r.latest?'↑ '+r.latest:en?'Up to date':'当前已是最新版'))
 })}><RefreshCw/>{en?'Check now':'立即检查'}</button></>}
 </fieldset>
}
export function ReleaseLink(){
 const [tag,set]=useState('')
 useEffect(()=>{
  const read=async()=>set((await chrome.storage.local.get('latest')).latest||'')
  void read()
  chrome.storage.onChanged.addListener(read)
  return ()=>chrome.storage.onChanged.removeListener(read)
 },[])
 return !legacy&&tag?<a className="release" href="https://github.com/Haven-Lv/StarMate/releases/latest" target="_blank" rel="noopener noreferrer">↑ StarMate {tag} ↗</a>:null
}

import {endpoint,webURL,type Config,type Library,type Msg} from './core'
export type Thread={id:string,msgs:Msg[]}
export type Data={lib?:Library,threads:Thread[],cfg:Config,lang:boolean}

function check(ok:unknown):asserts ok {
 if(!ok)throw Error('StarMate 备份格式不正确或版本不受支持')
}
function str(v:unknown){check(typeof v==='string');return v}
function num(v:unknown){check(typeof v==='number'&&Number.isFinite(v)&&v>=0);return v}
function list(v:unknown):unknown[]{check(Array.isArray(v));return v}
function obj(v:unknown){check(v&&typeof v==='object'&&!Array.isArray(v));return v as Record<string,unknown>}

function parseData(value:unknown):Data{
 const d=obj(value), c=obj(d.cfg)
 const cfg={base:endpoint(str(c.base)),model:str(c.model),api:str(c.api),mode:str(c.mode),limit:num(c.limit)}
 check(cfg.model.trim()&&['responses','chat'].includes(cfg.api)&&['auto','json','stream'].includes(cfg.mode)
  && Number.isInteger(cfg.limit)&&cfg.limit>=64&&cfg.limit<=65536&&typeof d.lang==='boolean')
 const threads=list(d.threads).map(entry=>{
  const t=obj(entry)
  const msgs=list(t.msgs).map((v,i):Msg=>{
   const m=obj(v),role=i%2?'assistant':'user'
   check(m.role===role)
   return {role,content:str(m.content),
    ...(m.names===undefined?{}:{names:list(m.names).map(str)}),
    ...(m.thought===undefined?{}:{thought:str(m.thought)}),
    ...(m.error===true?{error:true}:{}),...(m.local===true?{local:true}:{})}
  })
  check(msgs.length%2===0&&str(t.id))
  return {id:str(t.id),msgs}
 })
 check(threads.length&&new Set(threads.map(t=>t.id)).size===threads.length)
 const data:Data={threads,cfg,lang:d.lang}
 if(d.lib){
  const lib=obj(d.lib),user=str(lib.user)
  check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(user))
  data.lib={user,time:num(lib.time),items:list(lib.items).map(v=>{
   const r=obj(v),name=str(r.name)
   check(/^[\w.-]+\/[\w.-]+$/.test(name))
   return {name,desc:str(r.desc),lang:str(r.lang),topics:list(r.topics).map(str),date:str(r.date),stars:num(r.stars),
    homepage:r.homepage?webURL(str(r.homepage)):undefined}
  })}
 }
 return data
}
export function serialize(data:Data){
 return JSON.stringify({format:'StarMate',schema:1,exportedAt:new Date().toISOString(),data:parseData(data)})
}
export function decode(raw:string){
 const b=obj(JSON.parse(raw))
 check(b.format==='StarMate'&&b.schema===1)
 return parseData(b.data)
}
export function combine(current:Data,incoming:Data,settings:boolean):Data{
 if(current.lib&&incoming.lib&&current.lib.user.toLowerCase()!==incoming.lib.user.toLowerCase())
  throw Error('GitHub 用户不同，请先导出本机数据，切换到同一账户后再合并。')
 const lib=!current.lib||(incoming.lib&&incoming.lib.time>current.lib.time)?incoming.lib:current.lib
 const threads=current.threads.filter(t=>t.msgs.length)
 const seen=new Set(threads.map(t=>JSON.stringify(t.msgs)))
 for(const t of incoming.threads){
  const key=JSON.stringify(t.msgs)
  if(!t.msgs.length||seen.has(key))continue
  seen.add(key)
  threads.push(threads.some(a=>a.id===t.id)?{...t,id:crypto.randomUUID()}:t)
 }
 const {cfg,lang}=settings?incoming:current
 return {cfg,lang,lib,threads:threads.length?threads:[current.threads[0]]}
}


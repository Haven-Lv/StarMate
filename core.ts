export type Repo={name:string,homepage?:string,desc:string,lang:string,topics:string[],date:string,stars:number}
export type Library={user:string,items:Repo[],time:number}
export type Config={base:string,model:string,api:string,mode:string,limit:number}
export type Msg={role:'user'|'assistant',content:string,names?:string[],error?:boolean,local?:boolean,thought?:string}
export const defaults:Config={base:'http://127.0.0.1:3425/v1',model:'auto/glm-5.3-flash',api:'chat',mode:'auto',limit:8192}
export function endpoint(base:string){
 const u=new URL(base.trim())
 if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname))))throw Error('只接受 HTTPS 或本机 HTTP 的基础地址')
 return u.href.replace(/\/+$/,'')
}
export async function syncStars(user:string,signal:AbortSignal):Promise<Library>{
 user=user.trim()
 if(!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(user))throw Error('请输入 GitHub 用户名，例如 octocat')
 const map=new Map<number,Repo>()
 for(let p=1;;p++){
  const res=await fetch('https://api.github.com/users/'+user+'/starred?sort=created&direction=desc&per_page=100&page='+p,{signal,credentials:'omit',headers:{Accept:'application/vnd.github.star+json'}})
  if(!res.ok)throw Error(res.status===404?'找不到该用户':res.status===403||res.status===429?'GitHub 限流，请稍后同步':'GitHub HTTP '+res.status)
  const rows=await res.json()
  if(!Array.isArray(rows)) throw Error('GitHub 数据异常')
  for(const {repo:r,starred_at} of rows){
   if(!r||!starred_at||!r.full_name)throw Error('仓库数据不完整')
   if(!r.private)map.set(r.id,{name:r.full_name,homepage:webURL(r.homepage),desc:r.description||'',lang:r.language||'',topics:r.topics||[],date:starred_at,stars:r.stargazers_count})
  }
  if(rows.length<100)break
 }
 return {user,items:[...map.values()].sort((a,b)=>b.date.localeCompare(a.date)),time:Date.now()}
}
export function search(items:Repo[],q:string){
 const words=q.toLowerCase().trim().split(/\s+/)
 return items.filter(r=>words.every(w=>[r.name,r.lang,r.desc,...r.topics].join(' ').toLowerCase().includes(w)))
}
export function local(items:Repo[],q:string):Msg|null{
 const answer=(content:string,rows?:Repo[]):Msg=>({role:'assistant',content,local:true,names:rows?.map(r=>r.name)})
 if(/^(?:how many (?:stars|repositories)|star count)\??$/i.test(q))return answer(items.length+" public stars")
 if(/(仓库|收藏|星标|stars?)/i.test(q)&&/(总数|多少|总计)/.test(q)&&!/(相关|语言|最近|哪些|分类|分析|推荐|包含|关于|今年|上月|本月|归档|开源|中文|前端|后端|[a-z]{2,})/i.test(q.replace(/stars?/ig,'')))return answer('当前同步了 **'+items.length+'** 个公开星标仓库。')
 if(/^(?:show )?my stars$/i.test(q))return answer('Public stars · '+items.length,items)
 if(/^(查看|展示|列出|打开)?(我的)?(全部)?(星标|收藏|仓库|Stars?)?(列表|清单)$/.test(q))return answer('公开星标 · '+items.length+' 个',items)
 if(/^(查看|列出|显示|看看)?(我的|我)?(最近|最新)(收藏|星标|加星|star|的|了|仓库|[0-9]|个|条|\s|[？?。])*$/i.test(q)){
  const n=Math.min(100,Number(q.match(/\d+/)?.[0]||10))
  return answer('按收藏时间从新到旧',items.slice(0,n))
 }
 if(/^(搜索|查找|搜一下|\/find)\s*.+/.test(q)){
  const matches=search(items,q.replace(/^(搜索|查找|搜一下|\/find)/,''))
  return answer('本地匹配到 '+matches.length+' 个仓库',matches)
 }
 return null
}
export function context(items:Repo[],q:string,history:Msg[]){
 const keys=q.toLowerCase().match(/[a-z0-9+#_.-]{2,}|[\u4e00-\u9fff]{2}/g)||[]
 const requested=q.match(/(?:最近|前|分析|查看|选出|挑出|推荐|只看|找出)\s*(?:我的|收藏的)?\s*(\d+)/)?.[1]
 const prev=history.at(-1)?.names
 const pool=prev?.length&&/这|刚才|上述|其中|它们/.test(q)?items.filter(r=>prev.includes(r.name)):items
 const rank=pool.map(r=>({r,n:keys.filter(k=>search([r],k).length).length}))
 if(!/最近|最新/.test(q))rank.sort((a,b)=>b.n-a.n)
 return rank.slice(0,Math.min(Number(requested)||100,100)).map(({r})=>({...r,desc:r.desc.slice(0,150),topics:r.topics.slice(0,8)}))
}
const textOf=(v:any):string=>typeof v==='string'?v:Array.isArray(v)?v.map(x=>x?.text||'').join(''):''
export function unpack(x:any):string{
 const ch=x?.choices?.[0]
 if(ch?.finish_reason==='length'||x?.status==='incomplete')throw Error('输出被截断，请缩小范围或增加输出上限')
 if(x?.error||x?.status==='failed')throw Error('模型返回错误，请检查模型名称和额度')
 return (textOf(ch?.message?.content)||textOf(x?.output_text)||x?.output?.filter((a:any)=>a.type==='message').map((a:any)=>textOf(a.content)).join('\n')||'').trim()
}
export function webURL(raw?:string):string|undefined {
 if(!raw || !/^https?:\/\//i.test(raw))return
 try{
  const url=new URL(raw)
  if(!url.hostname||url.username||url.password)return
  return url.href
 }catch{return}
}

function reasoning(x:any):string{
 const m=x?.choices?.[0]?.message
 return textOf(m?.reasoning_content)||textOf(m?.reasoning)||
  (Array.isArray(x?.output)?x.output.filter((a:any)=>a?.type==='reasoning')
    .map((a:any)=>textOf(a.summary)||textOf(a.content)).join('\n'):'')
}

// Several local models put a leading <think> block inside the text channel.
export function separate(raw:string,thought:string){
 const start=raw.trimStart()
 if(!start||'<think>'.startsWith(start))return {answer:'',thought}
 if(!start.startsWith('<think>'))return {answer:raw,thought}
 const end=start.indexOf('</think>')
 const inner=end<0?start.slice(7).replace(/<\/?t?h?i?n?k?$/,''):start.slice(7,end)
 return {answer:end<0?'':start.slice(end+8).trimStart(),thought:thought||inner.trim()}
}

type Observe=(answer:string,thought:string)=>void
class FormatError extends Error{}
async function parse(res:Response,onText:Observe){
 if(!res.ok)throw Error('HTTP '+res.status+' · '+({401:'请检查 API 密钥',403:'访问受限',404:'检查基础地址与协议',429:'请求过多，请稍后重试'}[res.status]||'网关未能完成请求'))
 if(!res.headers.get('content-type')?.includes('event-stream')){
  const raw=await res.text()
  let x
  try{x=JSON.parse(raw)}catch{throw new FormatError('网关没有返回 JSON')}
  const part=separate(unpack(x),reasoning(x))
  onText(part.answer,part.thought)
  return part.answer.trim()
 }
 let buf='',out='',thought='',done=false
 const reader=res.body!.pipeThrough(new TextDecoderStream()).getReader()
 try{
  while(!done){
   const chunk=await reader.read()
   buf+=(chunk.value||'')+(chunk.done?'\n':'')
   const lines=buf.split(/\r?\n/);buf=lines.pop()!
   for(const line of lines){
    if(!line.startsWith('data:'))continue
    const s=line.slice(5).trim()
    if(!s)continue
    if(s==='[DONE]'){done=true;break}
    let x
    try{x=JSON.parse(s)}catch{throw new FormatError('流式数据损坏')}
    if(x.error||['error','response.failed','response.incomplete'].includes(x.type))throw Error('模型响应中断，请缩小范围后重试')
    if(x.choices?.[0]?.finish_reason==='length')throw Error('输出被截断，请减少仓库数量')
    const delta=x.choices?.[0]?.delta
    thought+=textOf(delta?.reasoning_content)||textOf(delta?.reasoning)
      ||(['response.reasoning_summary_text.delta','response.reasoning_text.delta'].includes(x.type)?textOf(x.delta):'')
    if(x.type==='response.reasoning_summary_text.done'&&!thought)thought=textOf(x.text)
    out+=textOf(delta?.content)||(x.type==='response.output_text.delta'?textOf(x.delta):'')
    if(x.type==='response.completed'){out=unpack(x.response)||out;thought=reasoning(x.response)||thought;done=true}
    if(x.choices?.[0]?.finish_reason==='stop')done=true
    if(out||thought){
     const part=separate(out,thought)
     onText(part.answer,part.thought)
    }
   }
   if(chunk.done)break
  }
 }finally{await reader.cancel().catch(()=>{})}
 if(!done)throw new FormatError('流式响应未正常结束')
 return separate(out,thought).answer.trim()
}
export async function request(c:Config,key:string,signal:AbortSignal,messages:{role:string,content:string}[]|null,onText:Observe=()=>{}):Promise<string>{
 const base=endpoint(c.base)
 const headers:Record<string,string>={'Content-Type':'application/json'}
 if(key)headers.Authorization='Bearer '+key
 const opts={headers,signal:AbortSignal.any([signal,AbortSignal.timeout(180000)]),redirect:'error' as const,credentials:'omit' as const}
 if(!messages){
  const r=await fetch(base+'/models',opts)
  if(!r.ok)throw Error('模型列表 HTTP '+r.status)
  return (await r.json()).data.map((m:any)=>m.id).join('\n')
 }
 const chat=c.api==='chat'
 const modes=c.mode==='auto'?[true,false]:[c.mode==='stream']
 for(const stream of modes){
  const payload={model:c.model,stream,...(chat?{messages,max_tokens:c.limit}:{input:messages,max_output_tokens:c.limit,store:false})}
  const res=await fetch(base+(chat?'/chat/completions':'/responses'),{...opts,method:'POST',body:JSON.stringify(payload)})
  if([400,422].includes(res.status)&&stream===modes[0]&&modes.length===2)continue
  let started=false
  try{
   const s=await parse(res,(answer,thought)=>{
    if(answer.trim())started=true
    onText(answer,thought)
   })
   if(s)return s
   throw new FormatError('模型没有返回正文，请换模型或提高输出上限')
  }catch(e){if(started||!(e instanceof FormatError)||stream===modes.at(-1))throw e;onText('','')}
 }
 throw Error('未收到可用响应')
}

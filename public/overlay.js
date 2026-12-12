// Runs in the isolated content-script world. No GitHub DOM data enters the chat.
;(()=>{
 if(!chrome.runtime.getManifest().key)return
 let page='',prefs={},host,frame,rail,pill,handle,open=false,ready=false
 const send=(type,extra={})=>chrome.runtime.sendMessage({type,...extra})
 const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
 function route(){
  const p=location.pathname.split('/').filter(Boolean)
  if(p[0]==='stars'||(p.length===1&&new URLSearchParams(location.search).get('tab')==='stars'))return 'stars'
  if(prefs.repos&&p.length===2&&!/^(settings|orgs|users|topics|marketplace|features|account|notifications|collections|apps|sponsors|site|search|issues|pulls|explore|codespaces|enterprise|organizations|login|security|about|new|customer-stories|discussions|resources|actions|copilot|trending|events|readme)$/.test(p[0]))return 'repo:'+p.join('/')
  return ''
 }
 function layout(){
  if(!host)return
  const left=prefs.side==='left'
  host.style.setProperty('left',left?'10px':'auto','important')
  host.style.setProperty('right',left?'auto':'10px','important')
  host.style.setProperty('top',open?'10px':clamp(prefs.y??innerHeight*.55,4,innerHeight-50)+'px','important')
  host.style.setProperty('width',open?'min('+clamp(prefs.width||386,320,680)+'px,calc(100vw - 20px))':'44px','important')
  host.style.setProperty('height',open?'calc(100dvh - 20px)':'44px','important')
  rail.hidden=!open;pill.hidden=open
  handle.style.left=left?'auto':'0';handle.style.right=left?'0':'auto'
 }
 async function toggle(value){
  if(!host)return
  open=value
  layout()
  if(open&&!frame.src){
   const current=frame
   const token=await send('overlay-token')
   if(current===frame&&token)frame.src=chrome.runtime.getURL('index.html#'+token)
  }
  if(prefs.mode==='remember'&&prefs.open!==open)send('overlay-save',{patch:{open}})
 }
 function create(){
  host=document.createElement('starmate-assistant')
  host.style.cssText='all:initial!important;position:fixed!important;display:block!important;z-index:2147483600!important;isolation:isolate!important;color-scheme:light dark!important;'
  const root=host.attachShadow({mode:'closed'})
  const make=(tag,parent,label)=>{
   const el=document.createElement(tag)
   if(label){el.title=label;el.setAttribute('aria-label',label)}
   parent.append(el)
   return el
  }
  make('style',root).textContent=[
   '*{box-sizing:border-box}[hidden]{display:none!important}',
   'section{height:100%;background:#f8f9f6;border:1px solid #193c352c;box-shadow:0 12px 42px #061c2336;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}',
   'header{padding:3px 7px 3px 13px;display:flex;align-items:center;gap:4px;color:#355952;background:#e6f2eb;font:12px system-ui}',
   'span{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}',
   'button{cursor:pointer;background:none;color:inherit;border:0;border-radius:7px;font:18px system-ui;min-width:29px;height:28px}',
   'button:hover{background:#7ab19d42}iframe{border:0;width:100%;flex:1;min-height:0}',
   '.pill{border-radius:16px;background:#103632;color:#8bf0c4;font-size:28px;box-shadow:0 4px 14px #0003;height:44px;width:44px;touch-action:none}',
   'div{position:absolute;top:10%;height:80%;width:6px;cursor:ew-resize;touch-action:none}div:hover{background:#3aa87e66}',
   '@media(prefers-color-scheme:dark){header{background:#203e36;color:#ceebdf}section{background:#121a1b;border-color:#45645a}}'
  ].join('')
  pill=make('button',root,'展开 StarMate · 拖动调整位置')
  pill.className='pill';pill.textContent='✦'
  rail=make('section',root)
  const bar=make('header',rail)
  make('span',bar).textContent=page==='stars'?'GitHub Stars':page.slice(5)
  const btn=(text,title,fn)=>{const b=make('button',bar,title);b.textContent=text;b.onclick=fn;return b}
  btn('⇄','切换左右位置',()=>send('overlay-save',{patch:{side:prefs.side==='left'?'right':'left'}}))
  const native=btn('◧','在原生侧栏中打开',async()=>{
   if(await send('overlay-native'))toggle(false)
   else native.textContent='请点工具栏图标'
  })
  btn('−','收起 StarMate',()=>toggle(false))
  frame=make('iframe',rail,'StarMate')
  frame.referrerPolicy='no-referrer'
  handle=make('div',rail,'拖动调整宽度')
  let dragged=false
  pill.onclick=()=>{if(!dragged)toggle(true);dragged=false}
  for(const el of [pill,handle]){
   el.onpointerdown=e=>{
    if(e.button!==0)return
    const resize=el===handle
    const start=host.getBoundingClientRect()
    dragged=false
    el.setPointerCapture(e.pointerId)
    el.onpointermove=ev=>{
     if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<4&&!dragged)return
     dragged=true
     if(resize)prefs.width=clamp(start.width+(prefs.side==='left'?1:-1)*(ev.clientX-e.clientX),320,680)
     else prefs.y=clamp(start.top+ev.clientY-e.clientY,4,innerHeight-50)
     layout()
    }
    el.onlostpointercapture=()=>{
     el.onpointermove=null
     if(dragged)send('overlay-save',{patch:resize?{width:prefs.width}:{y:prefs.y}})
     if(resize)dragged=false
    }
   }
  }
  document.documentElement.append(host)
 }
 function refresh(reset=false){
  if(!ready)return
  const next=prefs.mode==='off'?'':route()
  if(next===page&&host?.isConnected&&!reset){layout();return}
  if(next===page&&!host&&!next)return
  host?.remove();host=frame=null;page=next
  if(!page)return
  create()
  toggle(prefs.mode==='remember'?prefs.open!==false:prefs.mode!=='button')
 }
 chrome.runtime.onMessage.addListener(m=>{
  if(m.type==='overlay-toggle'&&host)toggle(!open)
  if(m.type==='overlay-changed'){
   const reset=prefs.mode!==m.prefs.mode
   prefs=m.prefs;refresh(reset)
  }
 })
 window.addEventListener('resize',layout)
 window.addEventListener('pageshow',()=>refresh())
 document.addEventListener('turbo:load',()=>refresh())
 let last=location.href
 const timer=setInterval(()=>{
  if(!chrome.runtime?.id){clearInterval(timer);host?.remove();return}
  if(last!==location.href||(host&&!host.isConnected)){last=location.href;refresh()}
 },400)
 send('overlay-init').then(x=>{prefs=x||{};ready=true;refresh()})
})()

import React,{useState,useEffect} from 'react'
import {legacy} from './controls'

type Prefs={mode?:string,side?:string,width?:number,repos?:boolean}

export function OverlaySettings({en}:{en:boolean}){
 const [prefs,set]=useState<Prefs>({})
 useEffect(()=>{
  const read=async()=>set((await chrome.storage.local.get('overlay')).overlay||{})
  void read()
  chrome.storage.onChanged.addListener(read)
  return ()=>chrome.storage.onChanged.removeListener(read)
 },[])
 if(legacy)return null
 function change(patch:Prefs){
  const next={...prefs,...patch}
  set(next)
  void chrome.storage.local.set({overlay:next})
 }
 return <div className="web-prefs">
  <h2>{en?'GitHub overlay':'GitHub 网页助手'}</h2>
  <label>{en?'On Stars pages':'进入 Stars 页面时'}
   <select value={prefs.mode||'auto'} onChange={e=>change({mode:e.target.value})}>
    <option value="auto">{en?'Expand automatically':'自动展开'}</option>
    <option value="button">{en?'Floating button':'仅显示悬浮按钮'}</option>
    <option value="remember">{en?'Remember last state':'记住上次展开状态'}</option>
    <option value="off">{en?'Native sidebar only':'关闭网页助手，仅用原生侧栏'}</option>
   </select>
  </label>
  {prefs.mode!=='off'&&<>
   <label>{en?'Position':'停靠位置'}
    <select value={prefs.side||'right'} onChange={e=>change({side:e.target.value})}>
     <option value="right">{en?'Right':'右侧'}</option>
     <option value="left">{en?'Left':'左侧'}</option>
    </select>
   </label>
   <label>{en?'Width':'面板宽度'} · {prefs.width||386} px
    <input type="range" min="320" max="680" value={prefs.width||386} onChange={e=>change({width:+e.target.value})}/>
   </label>
   <label><input type="checkbox" checked={!!prefs.repos} onChange={e=>change({repos:e.target.checked})}/>{en?'Also show on repository homepages':'也在仓库首页显示'}</label>
   <small>Alt + Shift + S · {en?'Toggle on supported pages':'在匹配页面展开或收起'}</small>
  </>}
 </div>
}

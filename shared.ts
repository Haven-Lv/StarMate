import type {Data,Thread} from './backup'

// A late answer must not replace edits made by another surface.
export function mergeUpdate(current:Data,base:Data,patch:Partial<Data>):Data{
 if(current.lib?.user!==base.lib?.user)throw Error('账号已切换，请重新打开对话')
 if(patch.lib&&current.lib?.user.toLowerCase()===patch.lib.user.toLowerCase())return {...current,...patch,threads:current.threads}
 if(!patch.threads||patch.lib)return {...current,...patch}
 const [edited]=patch.threads
 const original=base.threads.find(t=>t.id===edited.id)
 const latest=current.threads.find(t=>t.id===edited.id)
 let chosen:Thread=edited
 if(original&&latest&&original.msgs===edited.msgs)chosen=latest
 else if(original&&latest&&JSON.stringify(original.msgs)!==JSON.stringify(latest.msgs)){
  if(JSON.stringify(edited.msgs)===JSON.stringify(latest.msgs))return current
  chosen={...edited,id:crypto.randomUUID()}
 }
 return {...current,...patch,threads:[chosen,...current.threads.filter(t=>t.id!==chosen.id&&t.msgs.length)]}
}


import {expect,it} from 'vitest'
import {mergeUpdate} from './shared'
import {defaults} from './core'
const thread=(content:string)=>({id:'a',msgs:[{role:'user' as const,content}]})
const base={lib:{user:'demo',items:[],time:1},cfg:defaults,threads:[thread('start')],lang:false}
const latest={...base,threads:[thread('side')]}
it('preserves parallel changes and refuses stale account writes',()=>{
 const merged=mergeUpdate(latest,base,{threads:[thread('web')]})
 expect(merged.threads.map(x=>x.msgs[0].content)).toEqual(['web','side'])
 expect(merged.threads[0].id).not.toBe('a')
 expect(mergeUpdate(latest,base,{lib:base.lib,threads:base.threads}).threads).toEqual(latest.threads)
 expect(()=>mergeUpdate({...latest,lib:undefined},base,{lang:true})).toThrow()
})

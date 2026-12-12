import {expect,it} from 'vitest'
import {combine,decode,serialize,type Data} from './backup'
import {defaults} from './core'
const sample:Data={cfg:defaults,lang:false,lib:{user:'test',time:1,items:[
 {name:'a/b',lang:'JS',date:'2020',topics:[],desc:'example',stars:1}
]},threads:[{id:'session',msgs:[{role:'user',content:'hello'},{role:'assistant',content:'ok',thought:'trace'}]}]}
it('round trips old data and omits secrets & approvals',()=>{
 const raw=serialize(Object.assign({},sample,{cfg:{...defaults,key:'secret-value'},approval:'secret-value'}))
 expect(raw).not.toContain('secret-value')
 expect(decode(raw)).toEqual(sample)
})
it('deduplicates and keeps conflicting histories with the same ID',()=>{
 const other=decode(serialize(sample))
 other.threads[0].msgs[1].content='second'
 other.cfg.model='different'
 other.lib!.time=10
 const result=combine(sample,other,false)
 expect(result.cfg).toEqual(defaults)
 expect(result.lib?.time).toBe(10)
 expect(result.threads[0].id).not.toEqual(result.threads[1].id)
 expect(combine(result,other,true).threads.length).toBe(2)
 expect(combine(result,other,true).cfg.model).toBe('different')
})
it('rejects unknown schema, broken messages and cross-account merges',()=>{
 const b=JSON.parse(serialize(sample))
 expect(()=>decode(JSON.stringify({...b,schema:100}))).toThrow()
 b.data.lib.user='someone'
 expect(()=>combine(sample,b.data,false)).toThrow()
 b.data.threads[0].msgs[0].role='system'
 expect(()=>decode(JSON.stringify(b))).toThrow()
})


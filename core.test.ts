import {expect,it,vi} from 'vitest'
import {local,context,request,defaults,endpoint,unpack,syncStars} from './core'
const items=Array.from({length:83},(_,i)=>({name:'demo/r'+i,lang:'Go',date:'2026',stars:i,topics:[],desc:'demo'}))
it('answers offline and scopes context',()=>{
 expect(local(items,'查询我收藏的仓库总数，不要修改任何数据。')?.content).toContain('83')
 expect(local(items,'最近收藏的5个仓库')?.names).toHaveLength(5)
 expect(context(items,'只分析我的 3 个未标注仓库',[])).toHaveLength(3)
 expect(()=>endpoint('http://example.com')).toThrow()
})
it('accepts both reply shapes, never hidden reasoning',()=>{
 expect(unpack({choices:[{message:{content:'OK',reasoning_content:'hidden'}}]})).toBe('OK')
 expect(unpack({output:[{type:'message',content:[{text:'ok'}]}]})).toBe('ok')
 expect(()=>unpack({choices:[{finish_reason:'length'}]})).toThrow()
})
it('recovers from empty JSON using SSE and accepts inline usage',async()=>{
 const fetch=vi.fn().mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(new Response('data: {"choices":[{"delta":{"content":"OK"},"finish_reason":"stop"}],"usage":{}}\n\ndata: [DONE]\n',{headers:{'content-type':'text/event-stream'}}))
 vi.stubGlobal('fetch',fetch)
 expect(await request(defaults,'',new AbortController().signal,[])).toBe('OK')
 expect(fetch).toHaveBeenCalledTimes(2)
})
it('paginates public stars and filters private data',async()=>{
 const row=(id:number)=>({repo:{id,full_name:'demo/'+id,private:id===1},starred_at:'2026'})
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json(Array.from({length:100},(_,i)=>row(i)))).mockResolvedValueOnce(Response.json([row(100)])))
 expect((await syncStars('demo',new AbortController().signal)).items).toHaveLength(100)
})
it('supports Responses SSE with multiple deltas',async()=>{
 const body=['a','b'].map(delta=>'data: '+JSON.stringify({type:'response.output_text.delta',delta})).join('\n\n')+'\n\ndata: {"type":"response.completed","response":{}}\n\n'
 const fn=vi.fn().mockResolvedValue(new Response(body,{headers:{'Content-Type':'text/event-stream'}}))
 vi.stubGlobal('fetch',fn)
 expect(await request({...defaults,api:'responses',mode:'stream'},'',new AbortController().signal,[])).toBe('ab')
 expect(fn.mock.calls[0][0]).toMatch(/responses$/)
})
it('does not retry a rate limit or send credentials on redirects',async()=>{
 const fn=vi.fn().mockResolvedValue(new Response('limited',{status:429}))
 vi.stubGlobal('fetch',fn)
 await expect(request(defaults,'test',new AbortController().signal,[])).rejects.toThrow('429')
 expect(fn).toHaveBeenCalledTimes(1)
 expect(fn.mock.calls[0][1].redirect).toBe('error')
})
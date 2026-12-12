import {expect,it,vi} from 'vitest'
import {webURL,separate,local,context,request,defaults,endpoint,unpack,syncStars} from './core'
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
it('falls back to JSON when SSE is unavailable',async()=>{
 const fetch=vi.fn().mockResolvedValueOnce(new Response('unsupported',{status:400})).mockResolvedValueOnce(Response.json({choices:[{message:{content:'OK'}}]}))
 vi.stubGlobal('fetch',fetch)
 expect(await request(defaults,'',new AbortController().signal,[])).toBe('OK')
 expect(fetch).toHaveBeenCalledTimes(2)
 expect(fetch.mock.calls.map(c=>JSON.parse(c[1].body).stream)).toEqual([true,false])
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
it('filters unsafe links and handles split think tags',()=>{
 expect(webURL('https://example.org/doc')).toBe('https://example.org/doc')
 for(const v of ['javascript:alert(1)','data:text/html,x','https://u:p@example.org','//example.org'])expect(webURL(v)).toBeUndefined()
 expect(separate('<thi','').answer).toBe('')
 expect(separate('<think>计划</th','')).toEqual({answer:'',thought:'计划'})
 expect(separate('<think>计划</think>结果','')).toEqual({answer:'结果',thought:'计划'})
})
it('receives JSON reasoning separately from chat text',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({choices:[{message:{reasoning_content:'trace',content:'body'}}]})))
 const notify=vi.fn()
 expect(await request({...defaults,mode:'json'},'',new AbortController().signal,[],notify)).toBe('body')
 expect(notify).toHaveBeenCalledWith('body','trace')
})
it('streams Responses summaries and UTF-8 text across network boundaries',async()=>{
 const data=[{type:'response.reasoning_summary_text.delta',delta:'摘要'},{type:'response.output_text.delta',delta:'结果'},{type:'response.completed',response:{}}]
 const bytes=new TextEncoder().encode(data.map(x=>'data:'+JSON.stringify(x)+'\r\n\r\n').join(''))
 const body=new ReadableStream({start(c){for(const b of bytes)c.enqueue(Uint8Array.of(b));c.close()}})
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(body,{headers:{'Content-Type':'text/event-stream'}})))
 const notify=vi.fn()
 expect(await request({...defaults,api:'responses'},'',new AbortController().signal,[],notify)).toBe('结果')
 expect(notify).toHaveBeenCalledWith('','摘要')
 expect(notify).toHaveBeenCalledWith('结果','摘要')
})
it('never replays a partially delivered answer',async()=>{
 const fn=vi.fn().mockResolvedValue(new Response('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n',{headers:{'Content-Type':'text/event-stream'}}))
 vi.stubGlobal('fetch',fn)
 await expect(request(defaults,'',new AbortController().signal,[])).rejects.toThrow('未正常结束')
 expect(fn).toHaveBeenCalledTimes(1)
})

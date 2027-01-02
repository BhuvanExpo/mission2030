import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recordSleep} from '../lib/sleep.js'
import {runInNewContext} from 'node:vm'
import app from '../lib/dashboard.js'
const html=await (await app.fetch(new Request('https://example.com',{headers:{'oai-authenticated-user-id':'test'}}),{})).text()
const night=Date.parse('2027-01-01T21:00:00+05:30')
const morning=night+10*3600000
function store(days={}){
 let state={rev:3,data:{days}}
 return async ({op,state:next})=>{
  if(op==='get')return structuredClone(state)
  assert.equal(next.rev,state.rev+1)
  state=next
  return {saved:true}
 }
}
test('Sign out to next sign in records one interval and ignores duplicate calls',async()=>{
 const query=store()
 for(const t of [night,night+1000])await recordSleep(query,'start',t)
 for(const t of [morning,morning+1000])await recordSleep(query,'stop',t)
 const {rev,data}=await query({op:'get'})
 assert.equal(rev,5)
 assert.deepEqual(data.sleepLog.sessions,[{start:night,end:morning,date:'2027-01-02'}])
 const ctx={s:data,day:'2027-01-02',shift:()=> '2027-01-01',newTask:(name,category,kind)=>({name,category,kind}),save(){}}
 data.days['2027-01-01']={tomorrow:['Walk','Code','Read']}
 runInNewContext(html.slice(html.indexOf('function evening('),html.indexOf('function showSleep()')),ctx)
 assert.equal(ctx.evening(night-1),false)
 assert.equal(ctx.evening(night),true)
 assert.equal(ctx.evening(morning),false)
 const day={tasks:[],metrics:{}}
 ctx.applyMorning(day);ctx.applyMorning(day)
 assert.equal(day.metrics.sleep,10)
 assert.deepEqual(day.tasks.map(t=>t.name),['Walk','Code','Read'])
})
test('Manual sleep survives, automatic sleep accumulates across multiple sessions',async()=>{
 for(const manual of [true,false]){
  const query=store({'2027-01-02':{metrics:manual?{sleep:7}:{}}})
  await recordSleep(query,'start',night)
  await recordSleep(query,'stop',morning)
  await recordSleep(query,'start',morning+3600000)
  await recordSleep(query,'stop',morning+5400000)
  const {data}=await query({op:'get'})
  assert.equal(data.days['2027-01-02'].metrics.sleep,manual?7:10.5)
  assert.equal(data.sleepLog.sessions.length,2)
 }
})

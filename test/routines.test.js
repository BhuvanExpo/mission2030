import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summarize} from '../lib/review.js'
import {checklist,applyChecklist,offlinePage} from '../lib/offline.js'
import app from '../lib/dashboard.js'
const date='2027-01-02'
const record=()=>({rev:8,data:{days:{[date]:{tasks:[{name:'Build',done:false,id:'one',kind:'core'},{name:'Test',done:true,id:'two',kind:'core'}],metrics:{sleep:8,revenue:44},notes:'private note'}}}})
test('Review honors mission wins, unfinished tasks and excludes missing sleep',()=>{
 const state=record(),d=state.data.days
 const r=summarize(['2027-01-01',date],d,[],8)
 assert.equal(r.logged,1);assert.equal(r.done,1);assert.equal(r.earned,0)
 assert.equal(r.open[0][1],'Build');assert.equal(r.wins[0][1],'Test')
 assert.deepEqual(r.sleep,[8]);assert.equal(r.met,1)
 d[date].tasks[0].done=true
 assert.equal(summarize([date],d,[],9).earned,1)
})
test('Sleep estimates count overnight intervals and do not double count manual data',()=>{
 const start=Date.parse('2027-01-01T23:30:00+05:30')
 const session={date,start,end:start+7*3600000}
 const r=summarize([date],{},[session],8)
 assert.deepEqual(r.sleep,[7]);assert.deepEqual(r.beds,[690])
 assert.deepEqual(summarize([date],record().data.days,[session],8).sleep,[8])
})
test('Offline sync sends tasks only, preserves other changes and rejects renamed or expired edits',()=>{
 const state=record(),view=checklist(state,date)
 assert.doesNotMatch(JSON.stringify(view),/revenue|notes|sleep/)
 const patch={date,changes:[{...view.tasks[0],before:false,done:true}]}
 assert.equal(applyChecklist(state,patch,'2027-01-03'),423)
 state.data.days[date].tasks[0].name='Changed'
 assert.equal(applyChecklist(state,patch,date),409)
 state.data.days[date].tasks[0].name='Build'
 state.data.days[date].tasks[1].done=false
 assert.equal(applyChecklist(state,patch,date),200)
 assert.deepEqual(state.data.days[date].tasks.map(t=>t.done),[true,false])
 assert.equal(state.data.days[date].metrics.revenue,44)
})
test('Review, backup controls, smart alert and offline shell are wired',async()=>{
 const get=async path=>(await app.fetch(new Request('https://example.com/'+path,{headers:{'oai-authenticated-user-id':'test'}}),{})).text()
 const html=await get('')
 for(const id of ['weekly','sleepGoal','snapList','planningOn'])assert.equal(html.split('id="'+id+'"').length,2)
 const sw=await get('sw.js')
 new Function(sw);assert.match(sw,/caches.match\('\/offline'\)/)
 new Function(offlinePage().match(/<script>(.*?)<\/script>/s)[1])
})

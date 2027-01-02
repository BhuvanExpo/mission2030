import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import app from '../lib/dashboard.js'
const html=await (await app.fetch(new Request('https://example.com',{headers:{'oai-authenticated-user-id':'test'}}),{})).text()
function block(start,end){
 const i=html.indexOf(start),j=html.indexOf(end,i)
 assert.ok(i>=0&&j>i,start)
 return html.slice(i,j)
}
test('Dashboard scripts compile',()=>{
 for(const [,code] of html.matchAll(/<script>(.*?)<\/script>/gs))new Function(code)
})
test('Streaks respect core tasks, 80 percent, gaps, undo and future dates',()=>{
 const days={}
 const ctx={s:{days},dateKey:()=> '2027-01-02',shift:(k,n)=>new Date(Date.parse(k)+86400000*n).toISOString().slice(0,10)}
 runInNewContext(block('function score(k)','function totals')+block('function qualifies','const metricList'),ctx)
 const row=(n,k=6)=>({tasks:Array.from({length:k},(_,i)=>({kind:i<2?'core':'habit',done:i<n}))})
 days['2026-12-31']=row(2)
 days['2027-01-01']=row(4,5)
 days['2027-01-01'].tasks[0].done=false;days['2027-01-01'].tasks[4].done=true
 days['2027-01-03']=row(6)
 assert.equal(ctx.streaks().current,2)
 days['2027-01-02']=row(2)
 assert.equal(ctx.streaks().best,3)
 days['2027-01-01'].tasks[0].done=false
 days['2027-01-01'].tasks[1].done=false
 assert.equal(ctx.streaks().current,1)
 days['2027-01-02']=row(1)
 assert.equal(ctx.streaks().current,0)
})
test('Custom duration, pause, resume, expiry, mute and reset',()=>{
 let time=1000,tones=0,start,end
 const ramps=[]
 const nodes={},$=key=>nodes[key]??={dataset:{},style:{setProperty(){}},children:[]}
 $('length').value=12
 $('sound').checked=true
 const noop=()=>{}
 class Sound{
  currentTime=12
  resume(){return Promise.resolve()}
  createOscillator(){return {frequency:{},connect:noop,start(t){tones++;start=t},stop(t){end=t}}}
  createGain(){return {gain:{setValueAtTime:noop,linearRampToValueAtTime:(v,t)=>ramps.push([v,t]),exponentialRampToValueAtTime:noop},connect:noop}}
 }
 const ctx={$,window:{AudioContext:Sound},Date:{now:()=>time},document:{addEventListener:noop},pickFocus:noop}
 runInNewContext(block('let deadline=','function pickFocus'),ctx)
 const toggle=$('toggleClock').onclick
 ctx.resetFocus()
 assert.equal($('clockText').textContent,'12:00')
 toggle()
 assert.equal($('focusView').dataset.running,'true')
 assert.equal($('toggleClock').textContent,'Stop')
 time+=3000;toggle()
 assert.equal($('focusView').dataset.running,'false')
 assert.equal($('toggleClock').textContent,'Resume')
 time+=9000;toggle()
 assert.equal($('clockText').textContent,'11:57')
 time+=717000;ctx.tickFocus();ctx.tickFocus()
 assert.equal(tones,1)
 assert.equal($('focusView').dataset.running,'false')
 assert.equal(end-start,5)
 assert.equal(ramps.filter(([v])=>v===.55).length,10)
 assert.deepEqual(ramps.at(-1),[0,end])
 assert.equal($('clockText').textContent,'00:00')
 $('sound').checked=false
 toggle();time+=720000;ctx.tickFocus()
 assert.equal(tones,1)
 $('length').value=500;ctx.resetFocus()
 assert.equal($('clockText').textContent,'180:00')
 toggle();ctx.resetFocus();time+=11000000;ctx.tickFocus()
 assert.equal(tones,1)
})
test('Home consistency preview works on pointer and keyboard and stays in view',()=>{
 const handlers={},tip={style:{},offsetWidth:210,offsetHeight:40},cell={getAttribute:()=> '2027-01-01 · 2/6 tasks · 33% · Streak earned',getBoundingClientRect:()=>({left:305,width:12,top:30,bottom:42})}
 const target={addEventListener:(k,v)=>handlers[k]=v}
 runInNewContext(block('const heatTip=', 'let deadline='),{$:id=>id==='heatTip'?tip:target,window:target,document:target,innerWidth:320})
 for(const key of ['pointerover','focusin']){
  handlers[key]({target:{closest:()=>cell}})
  assert.equal(tip.hidden,false)
  assert.match(tip.textContent,/Streak earned/)
  assert.equal(tip.style.left,'102px')
  handlers.keydown({key:'Escape'})
  assert.equal(tip.hidden,true)
 }
})

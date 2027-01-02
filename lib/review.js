export function summarize(days,records,sessions,goal){
 const result={done:0,total:0,logged:0,earned:0,met:0,sleep:[],wins:[],open:[],beds:[],rows:[]}
 for(const date of days){
  const entry=records[date],tasks=entry?.tasks||[],completed=tasks.filter(t=>t.done).length
  if(entry)result.logged++
  result.total+=tasks.length
  result.done+=completed
  const core=tasks.filter(t=>t.kind==='core')
  if((core.length>=2&&core.every(t=>t.done))||(tasks.length&&completed/tasks.length>=.8))result.earned++
  for(const task of tasks){
   if(task.done&&task.kind!=='habit')result.wins.push([date,task.name])
   if(!task.done)result.open.push([date,task.name])
  }
  const intervals=sessions.filter(x=>x.date===date).sort((a,b)=>b.end-b.start-(a.end-a.start))
  const hours=entry?.metrics?.sleep??(intervals.length?intervals.reduce((n,x)=>n+(x.end-x.start)/3600000,0):null)
  if(hours!=null&&hours!==''&&Number.isFinite(+hours)&&hours>=0&&hours<=24){
   result.sleep.push(+hours)
   if(hours>=goal)result.met++
  }
  const bed=intervals[0]?.start
  if(bed){
   const t=new Date(bed+19800000)
   result.beds.push((t.getUTCHours()*60+t.getUTCMinutes()+720)%1440)
  }
  result.rows.push({date,completed,total:tasks.length,hours,bed})
 }
 return result
}
export const reviewHTML=`<section class="panel" id="weekly">
<div class="reviewHead"><strong>Weekly review</strong><select aria-label="Review period" id="period"><option value="0">Last 7 days</option><option value="1">Previous 7 days</option><option value="2">2 weeks ago</option><option value="3">3 weeks ago</option></select></div>
<p class="muted" id="range"></p><div id="weekStats" class="weekStats"></div>
<details><summary id="winCount"></summary><ul id="weekWins"></ul></details>
<details><summary id="openCount"></summary><ul id="weekOpen"></ul></details>
<div class="reviewHead"><strong>Sleep trends</strong><label>Goal (hours) <input id="sleepGoal" type="number" min="1" max="24" step="0.5" value="8"></label></div>
<p id="sleepStats"></p><div id="sleepBars"></div><p class="muted" id="sleepDetail"></p>
</section>`
export const toolsHTML=`<section class="panel" id="dataTools"><strong>Backups &amp; offline access</strong>
<p class="muted">Private daily backups at 11:55 PM IST, retained for 30 days. Download a copy for independent storage. Import preserves locked dates.</p>
<div class="formrow"><button id="snapList">View backups</button><select hidden aria-label="Saved backup" id="snapDates"></select><a id="getSnap" hidden download>Download backup</a></div><p id="snapMsg" role="status"></p>
<p>Save today’s tasks on this device with an offline passphrase. Reconnect before midnight IST to sync changes.</p><a href="/offline">Open offline checklist ↗</a></section>`
export const reviewCSS=`
#weekly,#dataTools{margin:18px 0;scroll-margin-top:150px}
#dataTools a{color:inherit;text-decoration:underline;text-underline-offset:4px}
#weekly .reviewHead{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin:12px 0}
#weekly .reviewHead strong,#dataTools>strong{font-size:24px;letter-spacing:-.04em}
#weekly input{width:78px}#weekly select,#dataTools select{width:auto;max-width:100%}
.weekStats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
.weekStats div{padding:14px;background:#8881;border-radius:15px;font-size:14px}
.weekStats b{display:block;font-size:26px;letter-spacing:-.04em}
#weekly details{border-bottom:1px solid #8884;padding:14px 0}
#weekly summary{cursor:pointer}#weekly ul{padding-left:20px;overflow-wrap:anywhere}
#sleepBars{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
#sleepBars div{display:flex;flex-direction:column;align-items:center;font-size:12px;gap:5px}
#sleepBars span{display:flex;align-items:flex-end;width:65%;height:86px;border-radius:5px;background:#8882;overflow:hidden}
#sleepBars i{display:block;background:currentColor;width:100%}
#dataTools [hidden]{display:none!important}
`
export function reviewClient(){
 const period=$('period'),goal=$('sleepGoal')
 const short=k=>new Date(k+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})
 const average=a=>a.reduce((x,y)=>x+y,0)/a.length
 function paint(){
  const end=shift(todayIST(),-7*Number(period.value))
  const dates=Array.from({length:7},(_,i)=>shift(end,i-6))
  const hours=Number(s.sleepGoal)||8
  goal.value=hours
  const r=summarize(dates,s.days,s.sleepLog?.sessions||[],hours)
  $('range').textContent=short(dates[0])+' – '+short(end)+' · '+r.logged+' of 7 days logged · India time'
  $('weekStats').replaceChildren(...[[r.done+' / '+r.total,'Tasks done'],[r.earned+' / 7','Streak days'],[r.total?Math.round(100*r.done/r.total)+'%':'—','Completion'],[r.open.length,'Unfinished']].map(([v,k])=>{
   const node=el('div');node.append(el('b',v),k);return node
  }))
  for(const [id,items,label] of [['win',r.wins,'Completed missions & personal tasks'],['open',r.open,'Unfinished tasks & habits']]){
   $(id+'Count').textContent=label+' · '+items.length
   $(id==='win'?'weekWins':'weekOpen').replaceChildren(...items.map(([k,name])=>el('li',short(k)+' · '+name)))
  }
  $('sleepStats').textContent=r.sleep.length?average(r.sleep).toFixed(1)+' h average · Goal met on '+r.met+' of '+r.sleep.length+' recorded days':'No sleep recorded for this period.'
  $('sleepBars').replaceChildren(...r.rows.map(row=>{
   const box=el('div'),bar=el('span'),fill=el('i')
   const valid=row.hours!=null&&row.hours!==''&&row.hours>=0&&row.hours<=24
   fill.style.height=valid?100*row.hours/Math.max(hours,...r.sleep)+'%':'0%'
   bar.append(fill)
   box.append(valid?Number(row.hours).toFixed(1)+'h':'—',bar,new Date(row.date+'T12:00:00').toLocaleDateString('en',{weekday:'short'}))
   return box
  }))
  const minutes=(Math.round(average(r.beds))+720)%1440
  $('sleepDetail').textContent=(r.beds.length?'Average bedtime '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+' IST, based on the longest sign-out interval each day. ':'')+'Sleep uses logged hours or sign-out estimates. Missing days are excluded.'
 }
 period.onchange=paint
 goal.onchange=()=>{if(goal.value&&goal.checkValidity()){s.sleepGoal=Number(goal.value);save()}paint()}
 $('snapList').onclick=async()=>{
  const menu=$('snapDates'),link=$('getSnap')
  try{
   const res=await fetch('/backups')
   if(!res.ok)throw Error()
   const rows=await res.json()
   menu.replaceChildren(...rows.map(x=>new Option(x.day,x.day)))
   menu.hidden=link.hidden=!rows.length
   menu.onchange=()=>{link.href='/backups?day='+menu.value}
   menu.onchange()
   $('snapMsg').textContent=rows.length?'Choose a date to download.':'No backups yet.'
  }catch{$('snapMsg').textContent='Could not load backups. Reconnect and retry.'}
 }
 return paint
}

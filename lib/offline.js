export function checklist(state,date){
 return {date,rev:state.rev,tasks:(state.data?.days?.[date]?.tasks||[]).map(({id,name,done})=>({id,name,done:!!done}))}
}
export function applyChecklist(state,patch,date){
 if(!patch||patch.date!==date)return 423
 const tasks=state.data?.days?.[date]?.tasks
 if(!tasks||!Array.isArray(patch.changes)||!patch.changes.length)return 400
 for(const change of patch.changes){
  if(!change||typeof change.done!=='boolean')return 400
  if(typeof change.id!=='string'||!change.id)return 400
  const task=tasks.find(t=>t.id===change.id)
  if(!task||task.name!==change.name||!!task.done!==change.before&&!!task.done!==change.done)return 409
 }
 for(const change of patch.changes)tasks.find(t=>t.id===change.id).done=change.done
 return 200
}
export async function syncChecklist(query,patch){
 const date=new Date(Date.now()+19800000).toISOString().slice(0,10)
 const state=await query({op:'get'})
 if(patch){
  const status=applyChecklist(state,patch,date)
  if(status!==200)return {status}
  state.rev++
  if(!(await query({op:'put',state})).saved)return {status:409}
 }
 return {status:200,result:checklist(state,date)}
}
function offlineUI(){
 const $=id=>document.getElementById(id),keyName='mission.offline.1',enc=new TextEncoder()
 const say=text=>$('msg').textContent=text
 const exists=()=>!!localStorage.getItem(keyName)
 let key,salt,copy,busy=false,stale=false
 const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
 const changes=()=>copy.tasks.filter(t=>t.done!==t.before)
 const controls=()=>{for(const el of document.querySelectorAll('#list input,#retry,#erase,#unlock'))el.disabled=busy||stale||(el.type==='checkbox'&&copy?.date!==today())}
 function draw(){
  $('access').hidden=true;$('session').hidden=false
  $('date').textContent=copy.date+' · IST'
  $('list').replaceChildren(...copy.tasks.map(task=>{
   const line=document.createElement('label'),box=document.createElement('input')
   box.type='checkbox';box.checked=task.done
   box.onchange=async()=>{
    const old=task.done
    task.done=box.checked
    busy=true;controls()
    try{await persist();say('Saved on device.');busy=false;controls();sync()}
    catch{task.done=box.checked=old;busy=false;controls();say('Could not save locally. Check device storage.')}
   }
   line.append(box,task.name);return line
  }))
  controls()
 }
 async function derive(password){
  const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function persist(){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(copy)))
  if(stale)throw Error()
  localStorage.setItem(keyName,JSON.stringify({iv:[...iv],salt:[...salt],data:[...new Uint8Array(bytes)]}))
 }
 async function sync(){
  if(busy||stale||!key)return
  if(copy?.date!==today()&&copy&&changes().length){controls();say('Midnight passed. Locked edits stay here for reference. Export before removing this copy.');return}
  if(!navigator.onLine){say('Offline · Saved on this device. Reconnect here before midnight IST.');controls();return}
  busy=true;controls()
  try{
   const pending=copy?changes():[]
   const response=await fetch('/checklist', {signal:AbortSignal.timeout(9000),...(pending.length?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({date:copy.date,changes:pending})}:{})})
   if(response.status===401){say('Sign in to Mission 2030, then reopen this checklist.');return}
   if([409,423].includes(response.status)){say('Task changed or date locked. Local edits kept. Export a copy before resetting.');return}
   if(!response.ok)throw Error()
   const next=await response.json()
   if(!next.tasks.length){say('Open the online dashboard for today first, then return.');return}
   if(stale)return
   copy=next
   for(const t of copy.tasks)t.before=t.done
   await persist();draw();say('Synced · Encrypted checklist saved for offline use.')
   if(pending.length)fetch('/delivery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'syncPlan'})}).catch(()=>{})
  }catch{say(exists()?'Sync pending. Keep this page open or reopen and unlock to retry.':'Setup failed. Check your connection and browser storage.')}
  finally{busy=false;controls()}
 }
 $('unlock').textContent=exists()?'Unlock checklist':'Enable offline access'
 $('access').onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  busy=true;controls()
  try{
   if(!exists()&&'serviceWorker' in navigator&&navigator.onLine){
    await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    const cache=await caches.open('mission-shell-1')
    await cache.add('/offline')
   }else if(!exists())throw Error()
   const stored=JSON.parse(localStorage.getItem(keyName))
   salt=stored?new Uint8Array(stored.salt):crypto.getRandomValues(new Uint8Array(16))
   key=await derive($('secret').value)
   $('secret').value=''
   if(stored){
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(stored.iv)},key,new Uint8Array(stored.data))
    copy=JSON.parse(new TextDecoder().decode(plain));draw()
   }
   busy=false;controls();await sync()
  }catch{key=null;say(exists()?'Could not unlock. Check the offline passphrase.':'Offline setup requires a supported browser and internet.')}
  finally{busy=false;controls()}
 }
 $('retry').onclick=sync
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&copy)sync()})
 $('lock').onclick=()=>location.reload()
 $('erase').onclick=()=>{if(confirm('Remove this device’s offline copy including any unsynced edits?')){localStorage.removeItem(keyName);location.reload()}}
 $('exportLocal').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}))
  link.download='offline-tasks-'+copy.date+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 window.addEventListener('storage',e=>{if(e.key===keyName){stale=true;controls();say('Checklist changed in another tab. Reload to unlock the latest copy.')}})
 window.addEventListener('online',sync)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 setInterval(()=>{if(copy&&(!document.hidden&&changes().length||copy.date!==today()))sync()},30000)
}
export function offlinePage(){
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline checklist · Mission 2030</title>
<style>html{color-scheme:light dark;font:16px/1.5 system-ui}body{max-width:580px;margin:6vh auto;padding:18px}a{color:inherit}button,input{font:inherit;padding:12px;border:1px solid #8888;border-radius:14px}input[type=password]{box-sizing:border-box;width:100%;margin:12px 0}button{cursor:pointer;margin:4px 0}label{display:flex;gap:12px;padding:14px 0;border-bottom:1px solid #8885;overflow-wrap:anywhere}input[type=checkbox]{width:21px;height:21px;flex:none;accent-color:#888}#msg{font-weight:600}</style>
<a href="/">← Mission 2030</a><h1>Offline checklist</h1>
<form id="access">Use a separate offline passphrase of at least 12 characters. This device keeps an encrypted checklist after sign-out until you remove it. Unlock here to sync before midnight IST.
<input id="secret" required type="password" autocomplete="off" minlength="12" aria-label="Offline passphrase" placeholder="Offline passphrase"><button id="unlock">Unlock</button></form>
<p id="msg" role="status"></p><section hidden id="session"><strong id="date"></strong><div id="list"></div><button id="retry">Sync now</button> <button id="lock">Lock</button> <button id="exportLocal">Export tasks</button></section>
<details><summary>Device storage</summary><button id="erase">Remove offline copy</button></details>
<script>(${offlineUI.toString()})()</script></html>`
}

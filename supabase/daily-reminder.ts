import {createClient} from 'npm:@supabase/supabase-js@2'
import wp from 'npm:web-push@3.6.7'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const ok=(v:any)=>Response.json(v)
Deno.serve(async req=>{
 try{
 if(req.method!=='POST'||!req.headers.has('x-reminder'))return new Response(null,{status:403})
 const {data:k}=await db.from('delivery_keys').select('*').eq('id',1).single().throwOnError()
 const token=req.headers.get('x-reminder')
 const {action,owner,sub,zone,alarm,endpoint,plan,revision}=await req.json()
 if(token!==(action==='tick'?k.scheduler:k.site))return new Response(null,{status:403})
 if(!k.vapid){
 await db.from('delivery_keys').update({vapid:wp.generateVAPIDKeys()}).eq('id',1).is('vapid',null).throwOnError()
 k.vapid=(await db.from('delivery_keys').select('vapid').eq('id',1).single().throwOnError()).data.vapid
 }
 async function send(s:any,payload:any=null){
 const details=wp.generateRequestDetails(s,payload?JSON.stringify(payload):null,{TTL:600,vapidDetails:{subject:'https://mission2030-bgm.brinylatte8.chatgpt.site',...k.vapid}})
 const r=await fetch(s.endpoint,{method:'POST',headers:details.headers,body:details.body||undefined,redirect:'error'})
 await r.body?.cancel()
 return r.status
 }
 if(action==='tick'){
 const {data:alerts}=await db.from('mission_alerts').select('*').throwOnError()
 let count=0
 for(const a of alerts){
 const {kind,tag,progress:p,endpoint}=a
 const event=kind.startsWith('event:')
 const body=a.planning?(kind==='evening'?'Evening review · ':'')+'Choose your three priorities for tomorrow.':event?'Calendar event at '+kind.slice(-5)+' · starts in about 15 minutes.':
 kind==='pending'?(p.left?p.left+' unfinished task'+(p.left===1?'':'s')+'. Pick one for the next 10 minutes.':'Open your daily mission and check what’s left.'):
 kind==='morning'?'Plan your day. Choose a time for your first task.'+(p.allDay?' You have an all-day event.':''):
 p.left===0?'All tasks done. Write one win and choose tomorrow’s priority.':'Evening review. Check unfinished tasks and write one thing you learned.'
 const {data:row}=await db.from('devices').select('delivered').eq('endpoint',endpoint).maybeSingle()
 if(!row||row.delivered[tag])continue
 const status=await send(a.sub,{body,tag,event,date:event?kind.slice(6,16):a.daykey,planning:a.planning,review:kind==='evening'}).catch(()=>503)
 if([404,410].includes(status))await db.from('devices').delete().eq('endpoint',endpoint)
 else if(status>=200&&status<300){
 const recent=Object.fromEntries(Object.entries(row.delivered).filter(([k])=>k.slice(0,10)>=new Date(Date.now()-172800000).toISOString().slice(0,10)))
 if(a.planning)recent[a.daykey+':planning']=true
 await db.from('devices').update({delivered:{...recent,[tag]:true}}).eq('endpoint',endpoint).throwOnError();count++
 }
 }
 return ok({count})
 }
 if(action==='plan'&&owner&&plan&&Number.isSafeInteger(revision)){
 await db.from('devices').update({plan,revision}).eq('owner_id',owner).lte('revision',revision).throwOnError()
 return ok({done:true})
 }
 if(!owner)return new Response(null,{status:400})
 if(action==='key')return ok({key:k.vapid.publicKey})
 if(action==='remove'){await db.from('devices').delete().eq('owner_id',owner).eq('endpoint',endpoint).throwOnError();return ok({done:true})}
 if(action==='status'){
 const {data}=await db.from('devices').select('alarm,zone').eq('owner_id',owner).eq('endpoint',endpoint).maybeSingle().throwOnError()
 return ok(data||{})
 }
 if(action!=='register'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(alarm))return new Response(null,{status:400})
 const u=new URL(sub.endpoint)
 if(u.protocol!=='https:'||u.port||!/(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname))return new Response(null,{status:400})
 new Intl.DateTimeFormat('en',{timeZone:zone})
 const status=await send(sub)
 if(status<200||status>=300)return new Response(null,{status:502})
 await db.from('devices').upsert({endpoint:sub.endpoint,owner_id:owner,sub,zone,alarm}).throwOnError()
 return ok({done:true})
 }catch{return new Response(null,{status:500})}
})

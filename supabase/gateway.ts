import {createClient} from 'npm:@supabase/supabase-js@2'
import {createHash} from 'node:crypto'
const url=Deno.env.get('SUPABASE_URL')!
const db=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
Deno.serve(async req=>{
 const key=req.headers.get('x-dashboard')
 if(!key||req.method!=='POST')return new Response(null,{status:403})
 const hash=createHash('sha256').update(key).digest('hex')
 const {data:valid}=await db.from('vercel_dashboard').select('id').eq('id',1).eq('auth_digest',hash).maybeSingle()
 if(!valid)return new Response(null,{status:403})
 const {op,state,body}=await req.json()
 if(op==='snapshots'){
 const {data}=await db.from('mission_snapshots').select('day,saved_at,revision').order('day',{ascending:false}).throwOnError()
 return Response.json(data)
 }
 if(op==='snapshot'&&/^\d{4}-\d{2}-\d{2}$/.test(body?.day)){
 const {data}=await db.from('mission_snapshots').select('payload').eq('day',body.day).maybeSingle().throwOnError()
 return Response.json(data?.payload??null)
 }
 if(op==='pass-list'){
 const {data}=await db.from('owner_passkeys').select('*').order('created').throwOnError()
 return Response.json(data)
 }
 if(op==='pass-remove'){
 await db.from('owner_passkeys').delete().eq('id',body.id).throwOnError()
 return Response.json({ok:true})
 }
 if(op==='pass-create'||op==='pass-use'){
 await db.from('used_challenges').delete().lt('created',new Date(Date.now()-600000).toISOString()).throwOnError()
 const {error}=await db.from('used_challenges').insert({id:body.challenge})
 if(error)return Response.json({ok:false})
 if(op==='pass-create'){
 await db.from('owner_passkeys').insert({id:body.id,pub:body.pub,counter:body.counter}).throwOnError()
 }else{
 const {data}=await db.from('owner_passkeys').update({counter:body.counter}).eq('id',body.id).eq('counter',body.old).select('id').maybeSingle().throwOnError()
 if(!data)return Response.json({ok:false})
 }
 return Response.json({ok:true})
 }
 if(op==='get'){
 const {data}=await db.from('vercel_dashboard').select('rev,data').eq('id',1).single().throwOnError()
 return Response.json(data)
 }
 if(op==='put'){
 const {data}=await db.from('vercel_dashboard').update({rev:state.rev,data:state.data}).eq('id',1).eq('rev',state.rev-1).select('rev').maybeSingle().throwOnError()
 return Response.json({saved:!!data})
 }
 if(op!=='delivery'||!['register','status','remove','key','plan'].includes(body.action))return new Response(null,{status:400})
 const {data}=await db.from('delivery_keys').select('site').eq('id',1).single().throwOnError()
 const r=await fetch(url+'/functions/v1/daily-reminder',{method:'POST',headers:{'x-reminder':data.site,'content-type':'application/json'},body:JSON.stringify({...body,owner:'vercel-owner'})})
 return new Response(r.body,{status:r.status,headers:{'content-type':'application/json'}})
})

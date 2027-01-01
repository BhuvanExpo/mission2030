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

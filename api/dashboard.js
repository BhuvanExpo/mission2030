import {offlinePage,syncChecklist} from '../lib/offline.js'
import {recordSleep} from '../lib/sleep.js'
import {contributions} from "../lib/contributions.js"
import {withGithub,githubPage} from "../lib/github.js"
import {themed} from '../lib/theme.js'
import {createHmac} from 'node:crypto'
import app from '../lib/dashboard.js'
const sign=(key,msg)=>createHmac('sha256',key).update(msg).digest('hex')
import {access} from '../lib/access.js'
import {passkey,passwordOK} from '../lib/passkeys.js'
import {readFileSync} from 'node:fs'
export default async function handler(req,res){
 const key=process.env.MISSION_SECRET
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Robots-Tag','noindex')
 if(!key)return res.status(503).end()
 const url=new URL(req.url,'https://'+req.headers.host)
 const path=url.pathname
 const cookie='__Host-mission'
 if(req.method==='POST'&&req.headers.origin&&req.headers.origin!==url.origin)return res.status(403).end()
 const [until,mac]=(req.cookies?.[cookie]||'').split('.')
 const valid=Number(until)>Date.now()&&mac===sign(key,'session:'+until)
 if(path==='/offline'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(offlinePage())
 }
 if(path==='/webauthn.js'){res.setHeader('Content-Type','application/javascript');return res.end(readFileSync(process.cwd()+'/public/webauthn.js'))}
 const gateway=(data)=>fetch('https://vyseilvejapsqhslakmi.supabase.co/functions/v1/dashboard-gateway',{method:'POST',headers:{'content-type':'application/json','x-dashboard':sign(key,'storage')},body:JSON.stringify(data)})
 const query=async data=>{const r=await gateway(data);if(!r.ok)throw Error('Storage unavailable');return r.json()}
 if(path==='/logout'&&req.method==='POST'){
 res.setHeader('Set-Cookie',cookie+'=; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=0')
 const recorded=valid&&await recordSleep(query,'start').catch(()=>false)
 return res.status(recorded?204:202).end()
 }
 const issue=async()=>{
 const recorded=await recordSleep(query,'stop').catch(()=>false)
 if(!recorded)res.setHeader('X-Sleep-Status','unavailable')
 const expires=Date.now()+30*86400000
 res.setHeader('Set-Cookie',cookie+'='+expires+'.'+sign(key,'session:'+expires)+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000')
 }
 if(path==='/login'&&req.method==='POST'){
 const password=typeof req.body==='string'?new URLSearchParams(req.body).get('password'):req.body?.password
 if(!passwordOK(key,password)){res.statusCode=401;res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(themed(access(false,true)))}
 await issue()
 res.setHeader('Location','/')
 return res.status(303).end()
 }
 if(path==='/passkey')return passkey(req,res,{valid,key,query,issue})
 if(path==='/passkeys'){
 if(!valid){res.statusCode=303;res.setHeader('Location','/');return res.end()}
 res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(themed(access(true)))
 }
 if(!valid&&!['/sw.js','/icon.png','/icon192.png','/app.webmanifest'].includes(path)){
 if(path!=='/')return res.status(401).end()
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(themed(access()))
 }
 if(path==='/checklist'){
 if(!['GET','POST'].includes(req.method))return res.status(405).end()
 if(req.method==='POST'&&(!req.body||!req.headers['content-type']?.startsWith('application/json')))return res.status(400).end()
 const {status,result}=await syncChecklist(query,req.method==='POST'?req.body:null)
 res.setHeader('Content-Type','application/json')
 return res.status(status).end(JSON.stringify(result))
 }
 if(path==='/backups'){
 const day=url.searchParams.get('day')
 if(day&&!/^\d{4}-\d{2}-\d{2}$/.test(day))return res.status(400).end()
 const data=await query(day?{op:'snapshot',body:{day}}:{op:'snapshots'})
 if(!data)return res.status(404).end()
 res.setHeader('Content-Type','application/json')
 if(day)res.setHeader('Content-Disposition','attachment; filename="mission2030-'+day+'.json"')
 return res.end(JSON.stringify(data))
 }
 if(path==="/github-calendar")return contributions(res)
 if(path==='/github'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(githubPage())
 }
 const env={BUCKET:{async get(){const state=await query({op:'get'});return state.rev?{json:()=>state,etag:String(state.rev)}:null},put:async(_,body)=>(await query({op:'put',state:JSON.parse(body)})).saved},deliver:({body})=>gateway({op:'delivery',body:JSON.parse(body)})}
 const request=new Request(url,{method:req.method,headers:{'oai-authenticated-user-id':'vercel-owner','content-type':req.headers['content-type']||''},body:req.method==='POST'?JSON.stringify(req.body):undefined})
 const r=await app.fetch(request,env)
 res.statusCode=r.status
 r.headers.forEach((v,k)=>res.setHeader(k,v))
 if(path==='/'&&r.ok)return res.end(withGithub(themed(await r.text())))
 res.end(Buffer.from(await r.arrayBuffer()))
}

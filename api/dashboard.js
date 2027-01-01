import {createHmac,timingSafeEqual} from 'node:crypto'
import app from '../lib/dashboard.js'
const sign=(key,msg)=>createHmac('sha256',key).update(msg).digest('hex')
function login(error=false){
return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mission 2030 · Sign in</title>
<style>body{margin:0;background:#101011;color:#fff;font:16px system-ui;display:grid;place-items:center;min-height:100dvh}form{width:min(80vw,360px)}h1{letter-spacing:-2px;font-size:42px;margin:12px 0 38px}small{letter-spacing:3px;color:#ccc}input,button{display:block;box-sizing:border-box;width:100%;padding:15px;border:0;border-radius:14px;font:inherit;margin:10px 0 16px}input{background:#262628;color:white}button{cursor:pointer;font-weight:600}</style>
<form method="post" action="/login"><small>PRIVATE DASHBOARD</small><h1>Mission 2030</h1><input hidden autocomplete="username" name="user" value="owner"><label>Dashboard password<input type="password" name="password" required autocomplete="current-password"></label>${error?'<p>Incorrect password. Try again.</p>':''}<button>Sign in</button></form>`
}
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
 if(path==='/logout'&&req.method==='POST'){
 res.setHeader('Set-Cookie',cookie+'=; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=0')
 return res.status(204).end()
 }
 if(path==='/login'&&req.method==='POST'){
 const password=typeof req.body==='string'?new URLSearchParams(req.body).get('password'):req.body?.password
 const expected=createHmac('sha256',key).update('login').digest('base64url').slice(0,24)
 if(!timingSafeEqual(Buffer.from(sign(key,String(password))),Buffer.from(sign(key,expected))))return res.status(401).setHeader('Content-Type','text/html; charset=utf-8').end(login(true))
 const expires=Date.now()+30*86400000
 res.setHeader('Set-Cookie',cookie+'='+expires+'.'+sign(key,'session:'+expires)+'; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000')
 res.setHeader('Location','/')
 return res.status(303).end()
 }
 const [until,mac]=(req.cookies?.[cookie]||'').split('.')
 const valid=Number(until)>Date.now()&&mac===sign(key,'session:'+until)
 if(!valid&&!['/sw.js','/icon.png','/icon192.png','/app.webmanifest'].includes(path)){
 if(path!=='/')return res.status(401).end()
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(login())
 }
 const gateway=(data)=>fetch('https://vyseilvejapsqhslakmi.supabase.co/functions/v1/dashboard-gateway',{method:'POST',headers:{'content-type':'application/json','x-dashboard':sign(key,'storage')},body:JSON.stringify(data)})
 const query=async data=>{const r=await gateway(data);if(!r.ok)throw Error('Storage unavailable');return r.json()}
 const env={BUCKET:{async get(){const state=await query({op:'get'});return state.rev?{json:()=>state,etag:String(state.rev)}:null},put:async(_,body)=>(await query({op:'put',state:JSON.parse(body)})).saved},deliver:({body})=>gateway({op:'delivery',body:JSON.parse(body)})}
 const request=new Request(url,{method:req.method,headers:{'oai-authenticated-user-id':'vercel-owner','content-type':req.headers['content-type']||''},body:req.method==='POST'?JSON.stringify(req.body):undefined})
 const r=await app.fetch(request,env)
 res.statusCode=r.status
 r.headers.forEach((v,k)=>res.setHeader(k,v))
 res.end(Buffer.from(await r.arrayBuffer()))
}

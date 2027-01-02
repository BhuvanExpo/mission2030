import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import {createHmac,timingSafeEqual} from 'node:crypto'
const rpID='mission2030.vercel.app'
const origin='https://'+rpID
const cookie='__Host-challenge'
const mac=(key,s)=>createHmac('sha256',key).update(s).digest('base64url')
export function passwordOK(key,password){
 return typeof password==='string'&&timingSafeEqual(Buffer.from(mac(key,password)),Buffer.from(mac(key,mac(key,'login').slice(0,24))))
}
export async function passkey(req,res,{valid,key,query,issue}){
 const fail=()=>res.status(403).end()
 if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return fail()
 const {action,password,response,id}=req.body||{}
 const enrolling=action==='create'||action==='save'
 if(action!=='start'&&action!=='verify'&&!valid)return fail()
 if(['create','remove'].includes(action)&&!passwordOK(key,password))return fail()
 const reply=data=>{res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(data))}
 try{
 if(action==='remove')return reply(await query({op:'pass-remove',body:{id}}))
 const keys=await query({op:'pass-list'})
 if(action==='list')return reply(keys.map(({id,created})=>({id,created})))
 if(action==='create'||action==='start'){
 const options=enrolling?await generateRegistrationOptions({
 rpName:'Mission 2030',rpID,userName:'Mission 2030 owner',userID:Buffer.from(mac(key,'passkey-owner')),
 attestationType:'none',excludeCredentials:keys.map(({id})=>({id})),
 authenticatorSelection:{residentKey:'required',userVerification:'required'}
 }):await generateAuthenticationOptions({rpID,userVerification:'required'})
 const token=[action,Date.now()+180000,options.challenge].join('.')
 res.setHeader('Set-Cookie',cookie+'='+token+'.'+mac(key,token)+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=180')
 return reply(options)
 }
 if(!['save','verify'].includes(action))return fail()
 const [kind,expires,challenge,sig]=(req.cookies?.[cookie]||'').split('.')
 if(kind!==(enrolling?'create':'start')||!(Number(expires)>Date.now())||sig!==mac(key,[kind,expires,challenge].join('.')))return fail()
 const opts={response,expectedChallenge:challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true}
 if(enrolling){
 const result=await verifyRegistrationResponse(opts)
 if(!result.verified)return fail()
 const c=result.registrationInfo.credential
 const saved=await query({op:'pass-create',body:{id:c.id,pub:Buffer.from(c.publicKey).toString('base64url'),counter:c.counter,challenge}})
 return saved.ok?reply(saved):fail()
 }
 const c=keys.find(k=>k.id===response.id)
 if(!c)return fail()
 const result=await verifyAuthenticationResponse({...opts,credential:{id:c.id,publicKey:new Uint8Array(Buffer.from(c.pub,'base64url')),counter:Number(c.counter)}})
 if(!result.verified)return fail()
 const used=await query({op:'pass-use',body:{id:c.id,old:c.counter,counter:result.authenticationInfo.newCounter,challenge}})
 if(!used.ok)return fail()
 await issue()
 return reply({ok:true})
 }catch{return fail()}
}

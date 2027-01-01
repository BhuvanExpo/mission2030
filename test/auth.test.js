import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHmac} from 'node:crypto'
import run from '../api/dashboard.js'
process.env.MISSION_SECRET=randomBytes(24).toString('hex')
async function check(url,body,cookies){
 const res={headers:{},setHeader(k,v){this.headers[k]=v;return this},status(n){this.statusCode=n;return this},end(v){this.data=String(v)}}
 await run({url,method:body?'POST':'GET',headers:{host:'example.com','oai-authenticated-user-id':'fake'},body,cookies},res)
 return res
}
test('Access boundary and PWA',async()=>{
 assert.equal((await check('/state')).statusCode,401)
 assert.equal((await check('/delivery',{})).statusCode,401)
 assert.equal((await check('/login',{password:'wrong'})).statusCode,401)
 const password=createHmac('sha256',process.env.MISSION_SECRET).update('login').digest('base64url').slice(0,24)
 const r=await check('/login',{password})
 assert.equal(r.statusCode,303)
 const session=r.headers['Set-Cookie'].split(';')[0].split('=')[1]
 const html=(await check('/',null,{'__Host-mission':session})).data
 assert.match(html,/href="\/github"/)
 assert.doesNotMatch(html,/api\.github\.com|id="githubActivity"/)
 assert.equal((await check('/github')).statusCode,401)
 const page=(await check('/github',null,{'__Host-mission':session})).data
 assert.match(page,/id="githubActivity"/)
 assert.match(page,/api\.github\.com/)
 assert.match(html,/weekStrip/);assert.match(html,/Sign out/)
 assert.equal(JSON.parse((await check('/app.webmanifest')).data).display,'standalone')
})
test('Passkey access control and challenge',async()=>{
 const {passkey}=await import('../lib/passkeys.js')
 const req={method:'POST',headers:{origin:'https://mission2030.vercel.app','content-type':'application/json'},body:{action:'create'}}
 const res={status(n){this.code=n;return this},end(t){this.text=t},setHeader(){}}
 const ctx={key:process.env.MISSION_SECRET,query:async()=>[],valid:false}
 await passkey(req,res,ctx);assert.equal(res.code,403)
 ctx.valid=true;req.body.password='wrong';res.code=0
 await passkey(req,res,ctx);assert.equal(res.code,403)
 req.body.password=createHmac('sha256',ctx.key).update('login').digest('base64url').slice(0,24)
 await passkey(req,res,ctx)
 assert.equal(JSON.parse(res.text).authenticatorSelection.userVerification,'required')
 req.body={action:'start'};ctx.valid=false;await passkey(req,res,ctx)
 assert.equal(JSON.parse(res.text).rpId,'mission2030.vercel.app')
 req.body={action:'verify'};res.code=0;await passkey(req,res,ctx);assert.equal(res.code,403)
})

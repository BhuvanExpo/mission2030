export function access(manage=false,error=false){
return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mission 2030 · Access</title>
<style>body{margin:0;background:#101011;color:#fff;font:16px/1.5 system-ui;display:grid;place-items:center;min-height:100dvh}main{width:min(85vw,380px);padding:32px 0}h1{letter-spacing:-2px;font-size:42px;margin:12px 0 22px}small{letter-spacing:3px;color:#ccc}input,button{display:block;box-sizing:border-box;width:100%;padding:14px;border:0;border-radius:14px;font:inherit;margin:10px 0 16px}input{background:#262628;color:white}button,summary{cursor:pointer;font-weight:600}summary,a{color:#ddd}section{border-bottom:1px solid #444;padding:10px 0}section button{font-size:14px;padding:6px;background:#333;color:white}p{color:#ccc}</style>
<main><small>PRIVATE DASHBOARD</small><h1>${manage?'Passkeys':'Mission 2030'}</h1>
${manage?'<a href="/">Back to dashboard</a><p>Confirm your dashboard password to add or remove a passkey. Your password will still work for sign-in.</p><label>Dashboard password<input type="password" id="pw" autocomplete="current-password"></label>':''}
<button id="go">${manage?'Add passkey':'Sign in with a passkey'}</button>
<p role="status" id="status">${error?'Incorrect password. Try again.':''}</p>
${manage?'<div id="keys"></div>':'<details '+(error?'open':'')+'><summary>Use password instead</summary><form method="post" action="/login"><input hidden autocomplete="username" name="user" value="owner"><label>Dashboard password<input type="password" name="password" required autocomplete="current-password"></label><button>Sign in</button></form></details><p>First time? Sign in with your password, then open Settings → Passkeys.</p>'}
</main><script src="/webauthn.js"></script><script>
const manage=${manage},get=id=>document.getElementById(id),msg=t=>get('status').textContent=t
async function call(action,extra={}){
 const r=await fetch('/passkey',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra})})
 if(!r.ok)throw Error('Request failed')
 return r.json()
}
async function list(){
 const rows=await call('list')
 get('keys').replaceChildren()
 if(!rows.length)get('keys').textContent='No passkeys registered yet.'
 for(const row of rows){
 const item=document.createElement('section'),btn=document.createElement('button')
 item.textContent='Added '+new Date(row.created).toLocaleString()+' · '+row.id.slice(-6)
 btn.textContent='Remove'
 btn.onclick=async()=>{
 if(!get('pw').value)return msg('Enter your dashboard password first.')
 if(!confirm('Remove this passkey from Mission 2030?'))return
 try{await call('remove',{id:row.id,password:get('pw').value});get('pw').value='';msg('Passkey removed.');await list()}catch{msg('Check the password and try again.')}
 }
 item.append(btn);get('keys').append(item)
 }
}
if(manage)list().catch(()=>msg('Could not load your passkeys. Sign in again.'))
get('go').onclick=async()=>{
 if(!window.PublicKeyCredential||!window.SimpleWebAuthnBrowser)return msg('Open this site in Chrome or Safari to use passkeys.')
 if(manage&&!get('pw').value)return msg('Enter your dashboard password first.')
 get('go').disabled=true
 try{
 msg('Waiting for your device…')
 const optionsJSON=await call(manage?'create':'start',manage?{password:get('pw').value}:{})
 const response=await (manage?SimpleWebAuthnBrowser.startRegistration:SimpleWebAuthnBrowser.startAuthentication)({optionsJSON})
 await call(manage?'save':'verify',{response})
 if(!manage)return location.replace('/')
 get('pw').value='';msg('Passkey added. You can now sign in with it.');await list()
 }catch{msg(manage?'Passkey setup didn’t finish. Check your password or try another device.':'Passkey sign-in didn’t finish. Try again or use your password.')}
 finally{get('go').disabled=false}
}
</script></html>`
}

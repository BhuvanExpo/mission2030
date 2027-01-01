const repo='BhuvanExpo/mission2030'
function loadActivity(repo){
 const box=document.querySelector('#githubActivity')
 const refresh=box.querySelector('button'),status=box.querySelector('[role=status]'),list=box.querySelector('ol')
 async function read(path){
  const response=await fetch('https://api.github.com/repos/'+repo+'/'+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('GitHub unavailable')
  return response.json()
 }
 async function update(){
  if(refresh.disabled)return
  refresh.disabled=true
  status.textContent='Checking GitHub…'
  try{
   const [commits,items]=await Promise.all([read('commits?per_page=5'),read('issues?state=open&per_page=30')])
   const fragment=document.createDocumentFragment()
   for(const row of commits){
    if(!/^[a-f0-9]{40}$/.test(row.sha))continue
    const li=document.createElement('li'),link=document.createElement('a'),date=document.createElement('time')
    link.href='https://github.com/'+repo+'/commit/'+row.sha
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=row.commit.message.split('\n')[0]
    date.dateTime=row.commit.committer.date
    date.textContent=new Date(date.dateTime).toLocaleDateString(undefined,{month:'short',day:'numeric'})
    li.append(link,date)
    fragment.append(li)
   }
   list.replaceChildren(fragment)
   const prs=items.filter(i=>i.pull_request).length
   const issues=items.length-prs
   status.textContent=(items.length===30?'First 30 open items · ':'')+issues+' open issue'+(issues===1?'':'s')+' · '+prs+' pull request'+(prs===1?'':'s')+' · Updated '+new Date().toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})
  }catch{
   status.textContent='Couldn’t refresh GitHub. Try again later or open the repository.'
  }finally{refresh.disabled=false}
 }
 refresh.addEventListener('click',update)
 update()
}
import {setupAppearance} from './theme.js'
export function withGithub(html){
 const settings='<button aria-expanded="false" aria-controls="flySettings">'
 return html.replace(settings,'<a id="githubLink" href="/github"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/></svg>GitHub</a>'+settings)
 .replace('</style>',`#topbar nav>#githubLink{display:flex;align-items:center;gap:6px;color:inherit;font-size:14px;font-weight:550;letter-spacing:-.02em;text-decoration:none;min-height:44px}
 #topbar nav>#githubLink:hover{text-decoration:underline;text-underline-offset:5px}
 html[data-theme=light] #topbar nav>#githubLink{color:#151515}
 @media(max-width:760px){#topbar nav>#githubLink{flex-direction:column;justify-content:center;font-size:12px;gap:4px}}
 @media(max-width:380px){#topbar nav>button,#topbar nav>#githubLink{font-size:10px}}
 </style>`)
}
export function githubPage(){
 const url='https://github.com/'+repo
 const panel=`<section class="panel" id="githubActivity" aria-label="GitHub activity">
 <div><h1>GitHub</h1><button type="button" aria-label="Refresh GitHub activity">Refresh</button></div>
 <a href="${url}" target="_blank" rel="noreferrer">${repo} ↗</a>
 <p role="status"></p><strong>Recent commits</strong><ol></ol>
 <a href="${url}/issues" target="_blank" rel="noreferrer">Issues ↗</a> &nbsp; <a href="${url}/pulls" target="_blank" rel="noreferrer">Pull requests ↗</a>
 </section><script>(${loadActivity.toString()})(${JSON.stringify(repo)})</script>`
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GitHub · Mission 2030</title>
 <script>(${setupAppearance.toString()})()</script><style>
 *{box-sizing:border-box}
 html{background:#f5f5f7;color:#161618;--card:white;font:16px/1.5 system-ui}
 html[data-theme=dark]{color-scheme:dark;background:#101011;color:#fafafa;--card:#1c1c1e}
 main{max-width:780px;margin:auto;padding:clamp(20px,6vw,64px) 16px}
 a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
 section{background:var(--card);padding:clamp(18px,4vw,40px);border-radius:24px;border:1px solid #8883}
 h1{margin:0;letter-spacing:-.05em;font-size:clamp(32px,5vw,48px)}
 button{font:inherit;border:none;background:#171717;color:white;padding:10px 18px;border-radius:30px;cursor:pointer}
 html[data-theme=dark] button{background:white;color:black}
 button:disabled{opacity:.7}
  #githubActivity{margin:18px 0;scroll-margin-top:135px;overflow-wrap:anywhere}
 #githubActivity div,#githubActivity li{display:flex;align-items:center;justify-content:space-between;gap:14px}
 #githubActivity h2{margin:0}
 #githubActivity a{color:inherit;text-underline-offset:4px;font-size:14px}
 #githubActivity a:hover,#githubActivity a:focus-visible{text-decoration:underline}
 #githubActivity ol{list-style:none;padding:0;margin:8px 0 16px}
 #githubActivity li{border-bottom:1px solid #8885;padding:12px 0}
 #githubActivity time,#githubActivity p{font-size:13px;opacity:.85}
 #githubActivity time{white-space:nowrap}
 </style></head><body><main><a href="/">← Mission 2030</a>${panel}</main></body></html>`
}

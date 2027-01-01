const repo='BhuvanExpo/mission2030'
function loadActivity(repo){
 const $=id=>document.getElementById(id)
 const refresh=$('refresh'),status=$('sync'),grid=$('dots')
 let last=0,retry=0
 async function read(url){
  const response=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
  if(!response.ok){
   if([403,429].includes(response.status))retry=Date.now()+600000
   throw Error()
  }
  const data=await response.json()
  if(data.incomplete_results)throw Error()
  return data
 }
 const tip=$('dayTip')
 const hide=()=>{tip.hidden=true}
 grid.addEventListener('pointerleave',hide)
 grid.addEventListener('focusout',hide)
 window.addEventListener('scroll',hide,true)
 window.addEventListener('resize',hide)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
 function preview(b){
  tip.textContent=b.dataset.summary.replace(' · ','\n').replace(' · ','\n').replace(' · ','\n')
  tip.hidden=false
  const r=b.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
  tip.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+(r.width-w)/2))+'px'
  tip.style.top=(r.top>h+12?r.top-h-9:r.bottom+9)+'px'
 }
 function graph(data,commits){
  hide()
  const byDate=new Map()
  for(const item of commits?.items||[]){
   const date=item.commit.author.date.slice(0,10)
   byDate.set(date,(byDate.get(date)||0)+1)
  }
  let streak=0
  const days=data.days
  for(const key of ['total','current','best','active'])$(key).textContent=data[key]
  const old=grid.querySelector('[aria-pressed=true]')?.dataset.date
  const selected=days.find(d=>d.date===old)||days.at(-1)
  const atEnd=!grid.children.length||grid.scrollWidth-grid.clientWidth-grid.scrollLeft<12
  const fragment=document.createDocumentFragment()
  function select(day,b){
   grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
   b.setAttribute('aria-pressed','true')
   $('detail').textContent=b.dataset.summary
   $('detail').href='https://github.com/BhuvanExpo?tab=overview&from='+day.date+'&to='+day.date
  }
  days.forEach((day,i)=>{
   const b=document.createElement('button')
   b.dataset.date=day.date
   b.dataset.level=day.level
   b.dataset.summary=new Date(day.date+'T12:00:00Z').toLocaleDateString('en-GB',{dateStyle:'medium',timeZone:'UTC'})+' · '+day.count+' contribution'+(day.count===1?'':'s')
   streak=day.count?streak+1:0
   const n=byDate.get(day.date)||0
   const count=commits?(commits.total_count>commits.items.length?'At least ':'')+n+' public commit'+(n===1?'':'s'):'Commits unavailable'
   b.dataset.summary+=' · '+count+' · '+streak+'-day streak'
   b.onpointerenter=e=>{if(e.pointerType!=='touch')preview(b)}
   b.onfocus=()=>preview(b)
   b.setAttribute('aria-label',b.dataset.summary)
   b.tabIndex=day===selected?0:-1
   b.onclick=()=>{grid.querySelector('[tabindex="0"]').tabIndex=-1;b.tabIndex=0;select(day,b);preview(b)}
   b.onkeydown=e=>{
    const offset={ArrowDown:1,ArrowUp:-1,ArrowLeft:-7,ArrowRight:7}[e.key]
    if(!offset)return
    e.preventDefault()
    const next=grid.children[i+offset]
    if(next){next.click();next.focus()}
   }
   if(day===selected)select(day,b)
   fragment.append(b)
  })
  const focus=grid.contains(document.activeElement)
  grid.replaceChildren(fragment)
  if(atEnd)grid.scrollLeft=grid.scrollWidth
  if(focus)grid.querySelector('[tabindex="0"]').focus()
 }
 function work(data,id,type){
  $(id+'Count').textContent=data.total_count
  const rows=data.items.map(item=>{
   const li=document.createElement('li'),link=document.createElement('a'),date=document.createElement('time')
   const commit=item.commit
   link.href=item.html_url
   link.target='_blank'
   link.rel='noopener noreferrer'
   link.textContent=commit?item.repository.name+' · '+commit.message.split('\n')[0]:(item.pull_request.merged_at?'Merged':item.state)+' · '+item.title
   date.dateTime=commit?commit.author.date:item.created_at
   date.textContent=new Date(date.dateTime).toLocaleDateString(undefined,{month:'short',day:'numeric'})
   li.append(link,date)
   return li
  })
  $(id).replaceChildren(...rows)
  if(!rows.length)$(id).textContent='No public '+type+' found.'
 }
 async function update(){
  if(refresh.disabled||document.hidden)return
  if(Date.now()<retry){status.textContent='GitHub rate limit reached. Retry later.';return}
  refresh.disabled=true
  last=Date.now()
  status.textContent='Checking GitHub…'
  const api='https://api.github.com/search/'
  const history=read(api+'commits?q=author:BhuvanExpo&sort=author-date&order=desc&per_page=100')
  const results=await Promise.allSettled([
   Promise.all([read('/github-calendar'),history.catch(()=>null)]).then(([data,commits])=>graph(data,commits)),
   history.then(d=>work({...d,items:d.items.slice(0,8)},'commits','commits')),
   read(api+'issues?q=author:BhuvanExpo+type:pr&sort=created&order=desc&per_page=5').then(d=>work(d,'pulls','pull requests')),
   read('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=30').then(items=>{
    const prs=items.filter(i=>i.pull_request).length
    $('project').textContent=(items.length===30?'First 30 · ':'')+(items.length-prs)+' open issues · '+prs+' open pull requests'
   })
  ])
  const failed=['calendar','commits','pull requests','repository'].filter((_,i)=>results[i].status==='rejected')
  status.textContent=(failed.length?'Unavailable or stale: '+failed.join(', ')+' · Checked ':'Synced ')+new Date().toLocaleTimeString()
  refresh.disabled=false
 }
 refresh.onclick=update
 const check=()=>{if(Date.now()-last>=300000)update()}
 document.addEventListener('visibilitychange',check)
 setInterval(check,10000)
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
 <div><h1>GitHub</h1><button id="refresh" type="button" aria-label="Refresh GitHub activity">Refresh</button></div>
 <a href="https://github.com/BhuvanExpo" target="_blank" rel="noreferrer">@BhuvanExpo ↗</a>
 <p><span id="sync" role="status"></span> · Checks every 5 minutes while visible</p>
 <h2>Contribution year</h2>
 <dl>${[['total','Contributions'],['active','Active days'],['current','Current streak'],['best','Best streak']].map(([key,label])=>'<div><dt>'+label+'</dt><dd id="'+key+'">—</dd></div>').join('')}</dl>
 <aside hidden id="dayTip" aria-hidden="true"></aside><article id="dots" aria-label="GitHub contribution calendar"></article>
 <a id="detail" target="_blank" rel="noreferrer"></a>
 <p>Hover, tap or use arrow keys for daily details. Public commits use GitHub author dates. Streaks count consecutive active days on GitHub’s graph, ending on the last date shown for the current streak.</p>
 <h2>Public work</h2>
 <p>All-time GitHub search totals across projects. Latest entries shown below.</p>
 <strong>Pull requests opened · <span id="pullsCount">—</span></strong><ol id="pulls"></ol>
 <strong>Commits · <span id="commitsCount">—</span></strong><ol id="commits"></ol>
 <h2>Mission 2030</h2><p id="project"></p>
 <a href="${url}/issues" target="_blank" rel="noreferrer">Issues ↗</a> &nbsp; <a href="${url}/pulls" target="_blank" rel="noreferrer">Pull requests ↗</a>
 </section><script>(${loadActivity.toString()})(${JSON.stringify(repo)})</script>`
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GitHub · Mission 2030</title>
 <script>(${setupAppearance.toString()})()</script><style>
 *{box-sizing:border-box}
 html{background:#f5f5f7;color:#161618;--card:white;font:16px/1.5 system-ui}
 html[data-theme=dark]{color-scheme:dark;background:#101011;color:#fafafa;--card:#1c1c1e;--ring:#fff}
 main{max-width:1070px;margin:auto;padding:clamp(20px,6vw,64px) 16px}
 a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
 section{background:var(--card);padding:clamp(18px,4vw,40px);border-radius:24px;border:1px solid #8883}
 h1{margin:0;letter-spacing:-.05em;font-size:clamp(32px,5vw,48px)}
 button{font:inherit;border:none;background:#171717;color:white;padding:10px 18px;border-radius:30px;cursor:pointer}
 html[data-theme=dark] button{background:white;color:black}
 button:disabled{opacity:.7}
  #githubActivity{margin:18px 0;scroll-margin-top:135px;overflow-wrap:anywhere}
 #githubActivity div,#githubActivity li{display:flex;align-items:center;justify-content:space-between;gap:14px}
 #githubActivity h2{margin:30px 0 12px;letter-spacing:-.04em}
 dl{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
 #githubActivity dl div{display:block;padding:14px;background:#8881;border-radius:14px}
 dt{font-size:13px}dd{margin:4px 0 0;font-size:32px;letter-spacing:-.05em;font-weight:650}
 #dayTip{position:fixed;z-index:20;pointer-events:none;white-space:pre-line;max-width:calc(100vw - 12px);padding:12px 16px;background:#171719;color:white;border-radius:14px;box-shadow:0 8px 26px #0003;font-size:13px;line-height:1.55;font-variant-numeric:tabular-nums}
 #dayTip::first-line{font-weight:700;font-size:15px}
 html[data-theme=dark] #dayTip{background:#fafafa;color:#111}
 #dots{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,14px);grid-auto-columns:14px;gap:3px;overflow-x:auto;padding:6px 4px 12px;margin-bottom:8px}
 #dots button{background:#8883;padding:0;border-radius:3px}
 #dots [data-level="1"]{background:#bcbcc1}
 #dots [data-level="2"]{background:#85858b}
 #dots [data-level="3"]{background:#505055}
 #dots [data-level="4"]{background:#151516}
 html[data-theme=dark] #dots [data-level="1"]{background:#606066}
 html[data-theme=dark] #dots [data-level="2"]{background:#909096}
 html[data-theme=dark] #dots [data-level="3"]{background:#c4c4ca}
 html[data-theme=dark] #dots [data-level="4"]{background:#fafafa}
 #dots button:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid var(--ring,#111);outline-offset:1px;box-shadow:0 0 0 1px var(--card)}
 #githubActivity #detail{font-weight:600}
 @media(max-width:660px){dl{grid-template-columns:1fr 1fr}#dots{grid-template-rows:repeat(7,22px);grid-auto-columns:22px;gap:4px}}
 #githubActivity a{color:inherit;text-underline-offset:4px;font-size:14px}
 #githubActivity a:hover,#githubActivity a:focus-visible{text-decoration:underline}
 #githubActivity ol{list-style:none;padding:0;margin:8px 0 16px}
 #githubActivity li{border-bottom:1px solid #8885;padding:12px 0}
 #githubActivity time,#githubActivity p{font-size:13px;opacity:.85}
 #githubActivity time{white-space:nowrap}
 </style></head><body><main><a href="/">← Mission 2030</a>${panel}</main></body></html>`
}

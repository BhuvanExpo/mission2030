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
export function withGithub(html){
 const url='https://github.com/'+repo
 const panel=`<section class="panel" id="githubActivity" aria-label="GitHub activity">
 <div><h2>GitHub</h2><button type="button" aria-label="Refresh GitHub activity">Refresh</button></div>
 <a href="${url}" target="_blank" rel="noreferrer">${repo} ↗</a>
 <p role="status"></p><strong>Recent commits</strong><ol></ol>
 <a href="${url}/issues" target="_blank" rel="noreferrer">Issues ↗</a> &nbsp; <a href="${url}/pulls" target="_blank" rel="noreferrer">Pull requests ↗</a>
 </section><script>(${loadActivity.toString()})(${JSON.stringify(repo)})</script>`
 return html.replace('<small>Explore progress</small>','$&<a href="#githubActivity">GitHub activity</a>')
 .replace('<div class="grid" id="cards"></div>','$&'+panel)
 .replace('</style>',`
 #githubActivity{margin:18px 0;scroll-margin-top:135px;overflow-wrap:anywhere}
 #githubActivity div,#githubActivity li{display:flex;align-items:center;justify-content:space-between;gap:14px}
 #githubActivity h2{margin:0}
 #githubActivity a{color:inherit;text-underline-offset:4px;font-size:14px}
 #githubActivity a:hover,#githubActivity a:focus-visible{text-decoration:underline}
 #githubActivity ol{list-style:none;padding:0;margin:8px 0 16px}
 #githubActivity li{border-bottom:1px solid #8885;padding:12px 0}
 #githubActivity time,#githubActivity p{font-size:13px;opacity:.85}
 #githubActivity time{white-space:nowrap}
 </style>`)
}

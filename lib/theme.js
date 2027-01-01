// Run in the head before the first paint, including on the sign-in page.
export function setupAppearance(){
 const root=document.documentElement
 const key='mission2030.appearance'
 const system=window.matchMedia?.('(prefers-color-scheme: dark)')
 function read(){
  try{return localStorage.getItem(key)}catch{return null}
 }
 function apply(value){
  const mode=['light','dark'].includes(value)?value:'auto'
  const dark=mode==='dark'||(mode==='auto'&&system?.matches)
  root.dataset.mode=mode
  root.dataset.theme=dark?'dark':'light'
  const color=document.querySelector('meta[name="theme-color"]')
  if(color)color.content=dark?'#101011':'#f5f5f7'
  const menu=document.getElementById('appearance')
  if(menu)menu.value=mode
 }
 apply(read())
 const sync=()=>{if(root.dataset.mode==='auto')apply('auto')}
 if(system?.addEventListener)system.addEventListener('change',sync)
 else system?.addListener(sync)
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read())})
 document.addEventListener('DOMContentLoaded',()=>{
  const menu=document.getElementById('appearance')
  if(!menu)return
  apply(root.dataset.mode)
  menu.onchange=()=>{
   apply(menu.value)
   try{localStorage.setItem(key,menu.value)}catch{document.getElementById('appearanceNote').textContent='This choice applies only to this tab.'}
  }
 })
}
const selector=`<div class="appearance"><label for="appearance">Appearance</label><select id="appearance"><option value="auto">Automatic</option><option value="light">Light</option><option value="dark">Dark</option></select><small id="appearanceNote"></small></div>`
const css=`
.appearance{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0 18px;font-size:16px;font-weight:500}
#appearance{color:inherit;background:transparent!important;border:1px solid #888!important;padding:9px 12px;border-radius:12px;font:inherit;cursor:pointer}
#appearanceNote:empty{display:none}
#topbar .backup{flex-wrap:wrap}
html[data-theme=light]{color-scheme:light}
html[data-theme=light] body.account{color:#161617;background:#f5f5f7}
html[data-theme=light] .account :is(summary,a,p,small){color:#444}
html[data-theme=light] .account input{background:#fff;color:#111;border:1px solid #999}
html[data-theme=light] .account button{background:#121212;color:white}
html[data-theme=dark]{color-scheme:dark;--bg:#101011;--panel:#1c1c1e;--text:#f5f5f7;--muted:#b7b7bf;--accent:#fff;--line:#424247;--rule:#35353a;--soft:#29292d;background:#101011;color:#f5f5f7}
html[data-theme=dark] body{background:var(--bg);color:var(--text)}
html[data-theme=dark] :is(#topbar,#topbar .fly,.panel,.grid .panel,.grid .panel:first-child,#calendar,#finder,#focusView,#focusView header,#agenda article,#sidePane #eventForm,#installPanel){background:#1c1c1e;color:#f5f5f7;border-color:#303034}
html[data-theme=dark] :is(#topbar>a,#topbar nav>button,#topbar .fly a,#cards small a,#categories,#streaks,#outline p,#schedule span,#alertPreview span,#calMonth,#calWeek,#dateBlock,#sidePane,#focusView header b){color:#f5f5f7}
html[data-theme=dark] #topbar nav>button[aria-expanded=true]{box-shadow:inset 0 -2px #fff}
html[data-theme=dark] :is(#topbar .fly small,#cards small,#cards .panel small:first-child,#weekStrip small,#sync,#monthCount,.muted,.metrics label,#copy,#agenda article small){color:#bdbdc5}
html[data-theme=dark] :is(#alertPreview,#missionInfo,#adaptive .notice,#sidePane,#outline details[open],#focusRing strong,td:first-child,th,tr.picked td){background:#29292d;color:#f5f5f7}
html[data-theme=dark] :is(button:not(#topbar nav>button):not(#weekStrip button),input,textarea,select,#notes,#findOpen,#calendar #dates button,#focusView header button,.metrics input:focus,#notes:focus){background:#2b2b30!important;color:#f7f7fa!important;border-color:#515157!important}
html[data-theme=dark] :is(button:hover:not(#topbar nav>button),#calendar #dates button:hover,#results button:hover,#results button:focus-visible,#weekStrip button:hover){background:#414147!important;color:white!important;--surface:#414147}
html[data-theme=dark] :is(button.primary,#today,#go,#calendar #dates button[aria-pressed=true],#weekStrip button[aria-pressed=true]){background:#f5f5f7!important;color:#101011!important;--surface:#f5f5f7}
html[data-theme=dark] #weekStrip button[aria-pressed=true] :is(small,strong){color:#171717!important}
html[data-theme=dark] #weekStrip button:not([aria-pressed=true]) strong{color:#fafafa!important}
html[data-theme=dark] #findOpen kbd{color:#d2d2da}
html[data-theme=light] #flySettings .appearance,html[data-theme=light] #flySettings .appearance :is(label,select,small){color:#19191c!important}
html[data-theme=dark] :is(input,textarea)::placeholder{color:#c6c6ce;opacity:1}
html[data-theme=dark] #weekStrip button:not([aria-pressed=true]):not(:hover){--surface:#101011;background:transparent!important}
html[data-theme=dark] #calendar #dates button[aria-current]{box-shadow:inset 0 0 0 2px #ccc}
html[data-theme=dark] #calendar #dates button span{background:#444;color:#fff}
html[data-theme=dark] #tasks input:checked{background:#fff!important}
html[data-theme=dark] #tasks input:checked:after{border-color:#111}
html[data-theme=dark] :is(#heat,.legend i,.chart,#annual span,#categories p i,#focusRing){filter:invert(1)}
html[data-theme=dark] #focusRing strong{filter:invert(1)}
html[data-theme=dark] :focus-visible{outline-color:#fff}
html[data-theme=dark] #sync.problem{color:#ffaba3}
html[data-theme=dark] #topbar #appearance{background:#29292d!important;color:white!important}
html[data-theme=dark] #topbar>a svg{fill:currentColor}
html[data-theme=dark] #topbar nav>button[aria-expanded][aria-controls]{background:transparent!important;color:#f5f5f7!important}
#dayPreview{position:fixed;z-index:90;pointer-events:none;background:#19191b;color:white;border:1px solid #555;border-radius:12px;padding:10px 14px;font:500 13px/1.4 system-ui;max-width:calc(100vw - 16px);box-sizing:border-box;box-shadow:0 6px 24px #0002}
html[data-theme=dark] #dayPreview{background:#f5f5f7;color:#171719}
@keyframes mReveal{from{opacity:0;translate:0 7px}}
@keyframes mRise{from{translate:0 32px;opacity:.25}}
@keyframes mDraw{from{scale:1 0}}
@keyframes mCheck{50%{scale:1.16}}
@media(prefers-reduced-motion:no-preference){
 #hero svg circle{animation:mRise 1.2s ease-out}
 #hero h1,#actionRow,#dayPreview:not([hidden]),#topbar .fly:not([hidden]),dialog[open],#agenda article{animation:mReveal .24s ease-out}
 #annual b{transform-origin:bottom;animation:mDraw .5s ease-out}
 #tasks input:checked,#weekStrip button[aria-pressed=true] strong{animation:mCheck .28s ease-out}
 #cards .panel,#weekStrip button,#topbar nav>button,#go,#schedule,button{transition:translate .2s ease,scale .15s ease,box-shadow .2s ease}
 button:active,#go:active{scale:.97}
}
@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
 #hero svg{translate:var(--mx,0px) 0;transition:translate .45s ease-out}
 #hero svg circle{translate:calc(2 * var(--mx,0px)) var(--my,0px);transition:translate .32s ease-out}
 #cards .panel:hover,#weekStrip button:hover,#go:hover,#schedule:hover{translate:0 -3px;box-shadow:0 8px 20px #0002}
 #topbar nav>button:hover{translate:0 -1px}
}
html[data-theme=dark] #hero{border:1px solid #35353a}
html[data-theme=dark] #actionRow{background:#1c1c1e;color:#fff;border-color:#35353a}
html[data-theme=dark] #actionRow #go{color:#111}
`
function interactions(){
 document.addEventListener('DOMContentLoaded',()=>{
  const hero=document.getElementById('hero'),strip=document.getElementById('weekStrip')
  if(!hero||!strip||!hero.style)return
  const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
  hero.addEventListener('pointermove',e=>{
   if(!motion.matches||e.pointerType==='touch')return
   const r=hero.getBoundingClientRect()
   hero.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5)*14+'px')
   hero.style.setProperty('--my',((e.clientY-r.top)/r.height-.5)*8+'px')
  })
  hero.addEventListener('pointerleave',()=>{hero.style.removeProperty('--mx');hero.style.removeProperty('--my')})
  const tip=document.createElement('div')
  tip.id='dayPreview'
  tip.hidden=true
  tip.setAttribute('aria-hidden','true')
  document.body.append(tip)
  function hide(){tip.hidden=true}
  function show(e){
   const b=e.target.closest('button')
   if(!b||e.pointerType==='touch'||(e.type==='focusin'&&!b.matches(':focus-visible')))return
   tip.textContent=b.getAttribute('aria-label')
   tip.hidden=false
   const r=b.getBoundingClientRect(),w=tip.offsetWidth
   tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px'
   tip.style.top=r.bottom+7+'px'
  }
  strip.addEventListener('pointerover',show)
  strip.addEventListener('focusin',show)
  for(const event of ['pointerleave','focusout','click'])strip.addEventListener(event,hide)
  window.addEventListener('scroll',hide,{passive:true})
  window.addEventListener('resize',hide)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
  new MutationObserver(hide).observe(strip,{childList:true})
 })
}
export function themed(html){
 const account=!html.includes('id="flySettings"')
 const head='<script>('+setupAppearance.toString()+')()</script>'
 if(account)return html.replace('<style>',head+'<style>').replace('<main>','<style>'+css+'</style><body class="account"><main>').replace('</main>',selector+'</main>')
 return html.replace('<meta charset',head+'<script>('+interactions.toString()+')()</script>'+'<meta charset').replace('</style>','</style><style>'+css+'</style>').replace('<small>Explore settings</small>',selector)
}

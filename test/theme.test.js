import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {themed} from '../lib/theme.js'
import {access} from '../lib/access.js'
import app from '../lib/dashboard.js'
test('Appearance persists, tracks system only on auto and works before login',async()=>{
 const pages=[access(),access(true),await (await app.fetch(new Request('https://example.com',{headers:{'oai-authenticated-user-id':'test'}}),{})).text()]
 for(const page of pages){
 const html=themed(page)
 assert.equal(html.match(/id="appearance"/g).length,1)
 const script=html.match(/<script>(.*?)<\/script>/s)[1]
 const root={dataset:{}},menu={},listeners={},media={matches:true,addEventListener:(k,fn)=>listeners[k]=fn}
 let saved=null
 const context={document:{documentElement:root,getElementById:()=>menu,querySelector:()=>null,addEventListener:(k,fn)=>listeners[k]=fn},window:{matchMedia:()=>media,addEventListener:()=>{}},localStorage:{getItem:()=>saved,setItem:(_,v)=>saved=v}}
 runInNewContext(script,context);listeners.DOMContentLoaded()
 assert.equal(root.dataset.theme,'dark')
 media.matches=false;listeners.change();assert.equal(root.dataset.theme,'light')
 menu.value='dark';menu.onchange();runInNewContext(script,context);assert.equal(root.dataset.theme,'dark')
 menu.value='light';menu.onchange();media.matches=true;listeners.change();assert.equal(root.dataset.theme,'light')
 menu.value='auto';menu.onchange();assert.equal(root.dataset.theme,'dark')
 }
})

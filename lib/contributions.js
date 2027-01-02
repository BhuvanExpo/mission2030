export function calendar(html){
 const counts=new Map()
 for(const [,id,n] of html.matchAll(/<tool-tip[^>]* for="(contribution-day-component-[^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /g))
  counts.set(id,n==='No'?0:Number(n.replaceAll(',','')))
 const days=[]
 for(const [tag,date] of html.matchAll(/<td[^>]* data-date="(\d{4}-\d\d-\d\d)"[^>]*>/g)){
  const count=counts.get(tag.match(/ id="([^"]+)"/)?.[1])
  const level=Number(tag.match(/ data-level="([0-4])"/)?.[1])
  if(!Number.isInteger(count)||!Number.isInteger(level))throw Error('Invalid calendar')
  days.push({date,count,level})
 }
 days.sort((a,b)=>a.date.localeCompare(b.date))
 let current=0,best=0,total=0,active=0
 days.forEach(({date,count},i)=>{
  if(i&&Date.parse(date)-Date.parse(days[i-1].date)!==86400000)throw Error('Missing date')
  total+=count
  if(count)active++
  if(count)current++
  else if(i!==days.length-1)current=0
  best=Math.max(best,current)
 })
 return {days,current,best,total,active}
}
export async function contributions(res){
 try{
  const r=await fetch('https://github.com/users/BhuvanExpo/contributions',{headers:{'Accept-Language':'en'},signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
  const data=calendar(await r.text())
  if(data.days.length<350)throw Error()
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify(data))
 }catch{res.status(502).end()}
}

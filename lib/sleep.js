// Only explicit authenticated logout and successful login change this clock.
export async function recordSleep(query,action,now=Date.now()){
 for(let attempt=0;attempt<3;attempt++){
  const {data,rev}=await query({op:'get'})
  if(!data?.days)return false
  const sleep=data.sleepLog??={sessions:[]}
  if(action==='start'){
   if(sleep.start)return true
   sleep.start=now
  }else{
   if(!sleep.start)return true
   const start=sleep.start
   if(start>now)return false
   const date=new Date(now+19800000).toISOString().slice(0,10)
   const session={start,end:now,date}
   sleep.sessions.push(session)
   delete sleep.start
   // Preserve manually recorded sleep. Repeated intervals on one date are summed.
   const day=data.days[date]
   if(day){
    day.metrics??={}
    if(day.metrics.sleep==null||day.metrics.sleep===day.autoSleep){
     const ms=sleep.sessions.filter(x=>x.date===date).reduce((sum,x)=>sum+x.end-x.start,0)
     day.metrics.sleep=day.autoSleep=Number((ms/3600000).toFixed(2))
    }
   }
  }
  if((await query({op:'put',state:{rev:rev+1,data}})).saved)return true
 }
 return false
}

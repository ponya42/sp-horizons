(function(global){
const host='sponya.exaroton.me'
const url='https://api.mcsrvstat.us/3/'+host
function sample(data,official=false){
 if(!official && typeof data.online!=='boolean') throw Error('Нет данных')
 const state=official?data.status:/sleeping/i.test(JSON.stringify(data.version))?'sleep':data.online?1:0
 const p=data.players||{}
 const count=state===1?p.online??p.count??null:0
 const names=count?[...new Set((p.list||[]).map(x=>x?.name||x).filter(n=>typeof n==='string'&&/^[a-zA-Z0-9_]{1,16}$/.test(n)))].slice(0,count):[]
 return {state,count,max:p.max||null,names,source:official?'exaroton':'Minecraft',time:Date.now()}
}
function record(db,s){
 const dt=s.time-db.last
 db.peak=Math.max(db.peak||0,s.count||0)
 db.players??={}
 for(const name of s.names){
  const key='@'+name.toLowerCase()
  const row=db.players[key]??={name,ms:0}
  if(row.last===db.last && dt>0 && dt<95000) row.ms+=dt
  row.last=s.time
 }
 db.last=s.time
 return {...s,peak:db.peak,rows:Object.values(db.players).sort((a,b)=>b.ms-a.ms||b.last-a.last)}
}
global.monitor={host,url,sample,record}
})(globalThis)

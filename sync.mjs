import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const token=process.env.EXAROTON_TOKEN
if(!token)throw Error('Missing Actions secret EXAROTON_TOKEN')
const previous=JSON.parse(readFileSync(existsSync('previous.json')?'previous.json':'players.json','utf8'))
const get=async path=>{
 const r=await fetch('https://api.exaroton.com/v1/servers/'+path,{
  headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12000),redirect:'error'
 })
 if(!r.ok)throw Error('exaroton HTTP '+r.status)
 const result=await r.json()
 if(result?.success===false)throw Error('exaroton denied request')
 return result
}
const server=(await get('')).data.find(s=>s.address?.toLowerCase()==='sponya.exaroton.me')
if(!server||!Number.isInteger(server.status))throw Error('Server unavailable to this key')
const valid=n=>typeof n==='string'&&/^\w{1,16}$/.test(n)
const number=n=>Number.isSafeInteger(n)&&n>=0?n:0
const p=server.players||{}, time=Date.now(),state=server.status
const count=state===1?number(p.count):0
const names=(p.list||[]).map(x=>x?.name??x).filter(valid).slice(0,count)
const live={time,state,count,max:number(p.max)||previous.live?.max||null,names,source:'exaroton'}
const rows=new Map(previous.rows.filter(r=>valid(r.name)).map(r=>[r.name.toLowerCase(),r]))
const read=path=>get(encodeURIComponent(server.id)+'/files/data/'+path+'/')
let updated=0
try{
 const users=await read('usercache.json')
 const players=users.filter(u=>valid(u.name)&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(u.uuid))
 players.sort((a,b)=>(rows.get(a.name.toLowerCase())?.saved||0)-(rows.get(b.name.toLowerCase())?.saved||0))
 for(const {name,uuid} of players.slice(0,12)){
  try{
   const {stats}=await read('ponya/players/stats/'+uuid+'.json')
   const custom=stats?.['minecraft:custom']
   if(!custom)continue
   const id=name.toLowerCase()
   rows.set(id,{...rows.get(id),name,saved:Date.now(),
    gameMs:number(custom['minecraft:play_time']??custom['minecraft:play_one_minute'])*50,
    blocks:Object.values(stats['minecraft:mined']||{}).reduce((a,b)=>a+number(b),0),
    deaths:number(custom['minecraft:deaths']),mobs:number(custom['minecraft:mob_kills'])})
   updated++
  }catch{ console.warn('Skipped unreadable world file') }
 }
}catch{console.warn('Keeping the previous world statistics')}
for(const name of names){
 const id=name.toLowerCase()
 rows.set(id,{...rows.get(id),name,last:time})
}
if(!updated)throw Error('World statistics unavailable. Check usercache.json and world access')
const result={date:updated?new Date().toISOString():previous.date,live,peak:Math.max(previous.peak||0,count),rows:[...rows.values()]}
writeFileSync('live.json',JSON.stringify(result))
console.log('Online:',count,'World files updated:',updated)

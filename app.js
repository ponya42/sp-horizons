const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
let toastTimer
function notify(message){
 $('#toast').textContent=message
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('#toast').textContent='',2500)
}
for(const button of all('.copy'))button.onclick=async()=>{
 try{await navigator.clipboard.writeText(monitor.host);notify('IP скопирован!')}
 catch{prompt('Скопируй адрес сервера',monitor.host)}
}
const hero=$('.hero'), pause=$('#pause'), motion=matchMedia('(prefers-reduced-motion: reduce)')
let slide=0,stopped=motion.matches,timer,startPoint
function schedule(){
 clearTimeout(timer)
 pause.setAttribute('aria-label',stopped?'Включить смену фона':'Приостановить смену фона')
 $('#pause path').setAttribute('d',stopped?'M7 5l11 7-11 7z':'M8 6v12M16 6v12')
 if(!stopped&&!document.hidden)timer=setTimeout(()=>{
  if(!hero.matches(':hover,:focus-within'))show(slide+1)
  else schedule()
 },7000)
}
function show(index){
 slide=(index+3)%3
 all('.scene').forEach((el,i)=>el.classList.toggle('show',i===slide))
 all('.dots button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===slide)))
 schedule()
}
pause.onclick=()=>{stopped=!stopped; pause.blur();schedule()}
all('.slides > button:not(#pause)').forEach((b,i)=>b.onclick=()=>show(slide+(i?1:-1)))
all('.dots button').forEach((b,i)=>b.onclick=()=>show(i))
hero.addEventListener('keydown',e=>{
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(slide+(e.key==='ArrowRight'?1:-1))}
})
hero.addEventListener('touchstart',e=>{startPoint=e.touches[0]},{passive:true})
hero.addEventListener('touchend',e=>{
 if(!startPoint)return
 const dx=e.changedTouches[0].clientX-startPoint.clientX,dy=e.changedTouches[0].clientY-startPoint.clientY
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)show(slide+(dx<0?1:-1))
 startPoint=null
},{passive:true})
document.addEventListener('visibilitychange',schedule)
motion.addEventListener('change',()=>{stopped=motion.matches;schedule()})
schedule()

const music=$('audio'), panel=$('#soundPanel'), opener=$('#music')
const level=$('#volume'), playTrack=$('#playTrack'), muteTrack=$('#muteTrack')
let waiting=true,failed=false
try{
 const saved=localStorage.getItem('sp.volume')
 if(saved!==null&&Number.isFinite(+saved))level.value=saved
 music.muted=localStorage.getItem('sp.muted')==='true'
}catch{}
music.volume=Number(level.value)/100
function soundUI(){
 const silent=music.muted||level.value==='0'
 const playing=!music.paused&&!failed
 opener.classList.toggle('audible',playing&&!silent)
 opener.title=playing&&!silent?'Микшер · '+level.value+'%':'Микшер музыки'
 $('#audioState').textContent=failed?'Трек недоступен':playing?(silent?'Без звука':music.readyState<3?'Загрузка…':'Играет'):waiting?'Нажми для запуска':'На паузе'
 playTrack.setAttribute('aria-label',playing?'Пауза':'Воспроизвести')
 $('#playTrack path').setAttribute('d',playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4L20 12 7 20Z')
 muteTrack.setAttribute('aria-label',silent?'Включить звук':'Выключить звук')
 $('#waves').setAttribute('d',silent?'M16 9l6 6m0-6-6 6':'M16 9q3 3 0 6M19 5q6 7 0 14')
 $('#percent').textContent=(silent?0:level.value)+'%'
 level.setAttribute('aria-valuetext',level.value+'%'+(music.muted?', звук выключен':''))
 level.style.opacity=music.muted?'.5':'1'
}
function saveAudio(){
 try{
  localStorage.setItem('sp.volume',level.value)
  localStorage.setItem('sp.muted',String(music.muted))
 }catch{}
 soundUI()
}
async function startMusic(){
 waiting=false
 failed=false
 try{await music.play()}
 catch(error){
  if(error.name==='NotAllowedError')waiting=true
  else if(error.name!=='AbortError')failed=true
 }
 soundUI()
}
function togglePanel(open){
 panel.hidden=!open
 opener.setAttribute('aria-expanded',String(open))
}
opener.onclick=()=>togglePanel(panel.hidden)
playTrack.onclick=()=>{
 waiting=false
 if(music.paused)startMusic()
 else music.pause()
 soundUI()
}
muteTrack.onclick=()=>{
 if(level.value==='0'){
  level.value='25'
  music.volume=.25
  music.muted=false
 }else music.muted=!music.muted
 saveAudio()
 if(waiting&&!music.muted)startMusic()
}
level.oninput=()=>{
 music.muted=false
 music.volume=Number(level.value)/100
 saveAudio()
 if(waiting&&music.volume>0)startMusic()
}
document.addEventListener('click',e=>{
 if(!e.target.closest('.mixer'))togglePanel(false)
 if(waiting&&!panel.contains(e.target))startMusic()
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){togglePanel(false);opener.focus();return}
 if(waiting&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('button,a,input')&&e.key.length===1)startMusic()
})
$('.mixer').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!$('.mixer').contains(e.relatedTarget))togglePanel(false)
})
for(const event of ['playing','pause','waiting','volumechange'])music.addEventListener(event,soundUI)
music.addEventListener('error',()=>{failed=true;soundUI()})
soundUI()
startMusic()
function nav(){
 const section=scrollY+innerHeight>=document.documentElement.scrollHeight-4?2:$('#stats').getBoundingClientRect().top<innerHeight*.35?1:0
 all('nav a').forEach((a,i)=>a.classList.toggle('active',section===i))
}
addEventListener('scroll',nav)
let data,onlineOnly=false,local=false,db={}
try{db=JSON.parse(localStorage.spHistory||'{}')}catch{}
function render(){
 const s=data
 if(world){
  let stamp=$('#exportDate')
  if(!stamp){stamp=document.createElement('span');stamp.id='exportDate';$('#players').after(stamp)}
  stamp.textContent=(Date.now()-Date.parse(world.date)>7200000?'Обновление задерживается. Последние данные на ':'Статистика мира из exaroton на ')+new Date(world.date).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})
 }
 const label=['Выключен','Включён','Запускается','Остановка','Перезапуск','Сохранение','Загрузка','Сбой','Ожидание','Перенос','Подготовка']
 $('#status').textContent=s.state==='sleep'?'Спит':label[s.state]||'Уточняем…'
 $('#status').style.color=s.state===1?'#58eab4':[0,7].includes(s.state)?'#ff9898':''
 $('#count').textContent=s.count??'—'
 $('#max').textContent=s.max?'/ '+s.max:''
 $('#peak').textContent=s.peak??'—'
 $('#refresh span').textContent=s.time?'Данные на '+new Date(s.time).toLocaleTimeString('ru-RU'):'Повторить проверку'
 $('#source').textContent=s.source||'Повторная проверка'
 let note=$('#statusNote')
 if(!note){note=document.createElement('p');note.id='statusNote';$('#stats .cards').after(note)}
 note.hidden=!s.previous
 if(s.previous){
  const prev=s.previous
  note.textContent='Свежего ответа пока нет. Последняя проверка '+new Date(prev.time).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})+' · '+(prev.state==='sleep'?'Сервер спал':label[prev.state]||'Состояние неизвестно')+' · Онлайн '+(prev.count??'—')+(prev.max?' из '+prev.max:'')+'.'
 }
 $('#method').textContent=(s.source==='exaroton'?'Источник — exaroton. ':'Публичный статус Minecraft может запаздывать до 5 минут. Сервер может скрывать ники. ')+(local?'Сайт сверяет данные GitHub Actions с публичными ответами Minecraft. При задержке источников онлайн может отставать на несколько минут. ':'История обновляется, пока работает сайт на Node.js. ')+'Пик и последний визит считаются с начала наблюдений. Знак ≈ означает оценку времени по видимым никам. Игровое время, добытые блоки, убийства мобов и смерти загружаются из файлов мира при наличии доступа. Прочерк означает отсутствие данных.'
 const list=$('#players')
 list.replaceChildren()
 const rows=s.rows.filter(p=>!onlineOnly||s.names.includes(p.name))
 function row(values,bold){
  const line=document.createElement('div')
  line.className='row'
  values.forEach((v,i)=>{
   const cell=document.createElement(bold&&!i?'b':'span')
   if(bold&&list.classList.contains('full'))cell.dataset.label=['Игрок','В игре','Блоки','Мобы','Смерти','Был в сети'][i]
   cell.textContent=v
   if(bold&&!i){
    const face=new Image(34,34)
    face.className='avatar'
    face.alt=''
    face.referrerPolicy='no-referrer'
    face.onerror=()=>{face.onerror=null;face.src=$('.steve').src}
    face.src=['Quhix','qweezzkXD'].includes(v)?'skin-'+v+'.png':'https://mc-heads.net/avatar/'+encodeURIComponent(v)+'/64'
    cell.prepend(face)
   }
   line.append(cell)
  })
  list.append(line)
 }
 if(rows.length){
  const full=rows.some(p=>p.gameMs!=null)
  list.classList.toggle('full',full)
  row(['Игрок','В игре',...(full?['Блоки','Мобы','Смерти']:[]),'Был в сети'])
  for(const p of rows){
   const min=Math.floor((p.gameMs??p.ms??0)/60000)
   row([p.name,p.gameMs==null&&p.ms==null?'—':(p.gameMs==null?'≈ ':'')+(min?Math.floor(min/60)+' ч '+min%60+' мин':'< 1 мин'),...(full?[p.blocks?.toLocaleString('ru-RU')??'—',p.mobs??'—',p.deaths??'—']:[]),s.names.includes(p.name)?'Онлайн':!p.last?'—':new Date(p.last).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})],true)
  }
 }
 if(s.count>s.names.length)list.append('Сервер показывает не все ники.')
 else if(!rows.length)list.textContent=s.state===-1?'Не удалось получить данные сервера.':onlineOnly?'Сейчас в игре никого нет.':'Здесь появятся ники и время в игре после первого входа.'
}
all('.filters button').forEach((b,i)=>b.onclick=()=>{
 onlineOnly=!!i
 all('.filters button').forEach(a=>{a.classList.toggle('on',a===b);a.setAttribute('aria-pressed',String(a===b))})
 if(data)render()
})
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(5500),cache:'no-store'})
 if(!r.ok)throw Error()
 return r.json()
}
let world,polledAt=0,publicSamples=[],lastGood
try{lastGood=JSON.parse(localStorage.spLastGood||'null')}catch{}
const raw='https://raw.githubusercontent.com/ponya42/sp-horizons/stats/live.json'
async function loadStats(){
 try{
  const fresh=await json(raw+'?t='+Math.floor(Date.now()/30000))
  if(Array.isArray(fresh.rows)&&fresh.live?.time>=(world?.live?.time||0)){world=fresh;return}
 }catch{}
 try{const copy=await json('players.json');if(!world||copy.live?.time>world.live?.time)world=copy}catch{}
}
async function publicStatus(){
 if(Date.now()-polledAt<60000)return
 polledAt=Date.now()
 const results=await Promise.allSettled([
  (async()=>{
   for(const address of [monitor.host,monitor.host+':21175']){
    try{
     const j=await json('https://api.mcstatus.io/v2/status/java/'+address+'?query=false')
     if(!j.online||!Number.isInteger(j.players?.online))continue
     const list=(j.players.list||[]).map(x=>x.name_clean)
     return {...monitor.sample({online:true,version:j.version?.name_clean,players:{...j.players,list}}),source:'MCStatus',time:Number(j.retrieved_at)}
    }catch{}
   }
   throw Error('No response from server')
  })(),
  json('https://mcapi.us/server/status?ip='+monitor.host).then(j=>{
   if(j.status!=='success'||j.error||typeof j.online!=='boolean')throw Error()
   return {...monitor.sample({online:j.online,version:j.server?.name,players:{online:j.players?.now,max:j.players?.max,list:j.players?.sample}}),time:1000*Number(j.last_updated)}
  }),
  json(monitor.url).then(j=>{
   if(!j.online&&j.debug?.errors?.length)throw Error()
   return {...monitor.sample(j),time:1000*Number(j.debug?.cachetime)}
  })
 ])
 results.forEach((v,i)=>{if(v.status==='fulfilled')publicSamples[i]=v.value})
}
function choose(samples,now){
 const fresh=samples.filter(s=>s&&s.time<=now+60000&&now-s.time<360000&&Number.isInteger(s.state==='sleep'?0:s.state))
 const newest=arr=>arr.sort((a,b)=>b.time-a.time)[0]
 const direct=newest(fresh.filter(s=>s.source==='exaroton'))
 const recent=fresh.filter(s=>!direct||s.time>=direct.time)
 if(direct&&now-direct.time<90000&&direct.state===1&&!recent.some(s=>s.time>direct.time&&s.state===1))return direct
 const alive=newest(recent.filter(s=>s.state===1||s.state==='sleep'))
 if(alive)return alive
 if(direct)return direct
 return recent.filter(s=>s.state===0).length>=2?newest(recent):null
}
async function refresh(){
 const button=$('#refresh')
 if(button.disabled)return
 button.disabled=true
 try{
  local=true
  await Promise.all([loadStats(),publicStatus()])
  const live=choose([world?.live,...publicSamples],Date.now())
  if(live){
   lastGood=live
   try{localStorage.spLastGood=JSON.stringify(live)}catch{}
   data=monitor.record(db,live)
   try{localStorage.spHistory=JSON.stringify(db)}catch{}
  }else{
   const prev=[lastGood,world?.live].filter(x=>x?.time&&Date.now()>=x.time).sort((a,b)=>b.time-a.time)[0]
   data={state:-1,count:null,max:prev?.max,names:[],rows:Object.values(db.players||{}),peak:db.peak,previous:prev}
  }
  if(world){
   const allRows=new Map(data.rows.map(p=>[p.name.toLowerCase(),p]))
   for(const p of world.rows){
    const id=p.name.toLowerCase(), seen=allRows.get(id)
    allRows.set(id,{...seen,...p,last:Math.max(p.last||0,seen?.last||0)})
   }
   data.names=data.names.map(n=>allRows.get(n.toLowerCase())?.name||n)
   data.rows=[...allRows.values()].sort((a,b)=>(b.gameMs??b.ms??0)-(a.gameMs??a.ms??0))
   data.peak=Math.max(data.peak||0,world.peak||0)
  }
  render()
 }finally{button.disabled=false}
}
$('#refresh').onclick=refresh
refresh()
setInterval(()=>{if(!document.hidden)refresh()},20000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})

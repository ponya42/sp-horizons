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

const music=$('audio')
music.volume=.25
$('#music').onclick=async()=>{
 if(music.paused)try{await music.play()}catch{notify('Музыка недоступна')}
 else music.pause()
 $('#music').setAttribute('aria-pressed',String(!music.paused))
}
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
  stamp.textContent='Статистика мира из exaroton на '+new Date(world.date).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})
 }
 const label=['Выключен','Включён','Запускается','Остановка','Перезапуск','Сохранение','Загрузка','Сбой','Ожидание','Перенос','Подготовка']
 $('#status').textContent=s.state==='sleep'?'Спит':label[s.state]||'Нет данных'
 $('#status').style.color=s.state===1?'#58eab4':[0,7].includes(s.state)?'#ff9898':''
 $('#count').textContent=s.count??'—'
 $('#max').textContent=s.max?'/ '+s.max:''
 $('#peak').textContent=s.peak??'—'
 $('#refresh span').textContent=s.time?'Проверено в '+new Date(s.time).toLocaleTimeString('ru-RU'):'Повторить проверку'
 $('#source').textContent=s.source==='exaroton'?'exaroton':'Minecraft'
 $('#method').textContent=(s.source==='exaroton'?'Источник — exaroton. ':'Публичный статус Minecraft может запаздывать до 5 минут. Сервер может скрывать ники. ')+(local?'Онлайн обновляется в браузере. Статистика мира взята из последней выгрузки. ':'История обновляется, пока работает сайт на Node.js. ')+'Пик и последний визит считаются с начала наблюдений. Знак ≈ означает оценку времени по видимым никам. Игровое время, добытые блоки, убийства мобов и смерти загружаются из файлов мира при наличии доступа. Прочерк означает отсутствие данных.'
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
    face.src=world?.rows.some(p=>p.name===v)?'skin-'+v+'.png':'https://mc-heads.net/avatar/'+encodeURIComponent(v)+'/64'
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
   const min=Math.floor((p.gameMs??p.ms)/60000)
   row([p.name,(p.gameMs==null?'≈ ':'')+(min?Math.floor(min/60)+' ч '+min%60+' мин':'< 1 мин'),...(full?[p.blocks?.toLocaleString('ru-RU')??'—',p.mobs??'—',p.deaths??'—']:[]),s.names.includes(p.name)?'Онлайн':!p.last?'—':new Date(p.last).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})],true)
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
 const r=await fetch(url,{signal:AbortSignal.timeout(16000),cache:'no-store'})
 if(!r.ok)throw Error()
 return r.json()
}
let world
async function refresh(){
 const button=$('#refresh')
 if(button.disabled)return
 button.disabled=true
 try{
  local=true
  if(!world){
   try{world=await json('players.json')}catch{}
  }
  try{
   data=monitor.record(db,monitor.sample(await json(monitor.url)))
   try{localStorage.spHistory=JSON.stringify(db)}catch{}
  }catch{data={state:-1,names:[],rows:Object.values(db.players||{}),peak:db.peak}}
  if(world){
   const allRows=new Map(data.rows.map(p=>[p.name.toLowerCase(),p]))
   for(const p of world.rows){
    const id=p.name.toLowerCase()
    allRows.set(id,{...allRows.get(id),...p})
   }
   data.rows=[...allRows.values()].sort((a,b)=>(b.gameMs??b.ms)-(a.gameMs??a.ms))
   data.peak=Math.max(data.peak||0,world.peak||0)
  }
 }finally{button.disabled=false}
 render()
}
$('#refresh').onclick=refresh
refresh()
setInterval(()=>{if(!document.hidden)refresh()},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})

// Each island introduces a few letters, then tests them in a different order.
const islands=[
  ['ET',[]],['AN',['AT','ANT','TEA']],['IM',['ME','TEN','TEAM']],
  ['SO',['SOS','SEA','MOON']],['HR',['HI','HERO','STAR']],
  ['UDK',['SUN','DUO','KITE']],['WGL',['OWL','LEG','GLOW']],
  ['PBF',['BEE','FROG','PUP']],['CJV',['CAT','JAM','VAN']],['XYZQ',['FOX','ZOO','YES','QUIZ']]
]
const alphabet=islands.map(([group])=>group).join('')
const islandOf=l=>islands.findIndex(([group])=>group.includes(l))
const saveKey='morse-academy-v1'
const day=86400000
const initial=()=>({turn:0,records:{},task:{letter:'E',phase:'meet'}})
let academy=initial(), storageOK=true
try{
  const saved=JSON.parse(localStorage.getItem(saveKey))
  if(saved?.records&&alphabet.includes(saved.task.letter))academy=saved
}catch{storageOK=false}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify(academy))}
  catch{storageOK=false}
}
function record(letter){
  return academy.records[letter]??={stars:0,heard:false,due:0,misses:0}
}
function unlocked(){
  const index=islands.findIndex(([group])=>[...group].some(l=>!record(l).heard))
  return index<0?islands.length-1:index
}
function mixed(items){
  const list=[...items]
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
function taskFor(letter,phase){
  if(phase!=='listen')return {letter,phase}
  const known=[...alphabet].filter(l=>l!==letter&&record(l).stars>=2)
  return {letter,phase,options:mixed([letter,...mixed(known).slice(0,2)])}
}
function isDue(r){
  return r.heard&&(r.due<=academy.turn||Date.now()>=r.date)
}
function nextTask(){
  const [group]=islands[unlocked()]
  const fresh=[...group].find(l=>record(l).stars<2)
  const unheard=mixed(group).filter(l=>!record(l).heard)
  const reviews=mixed(alphabet).filter(l=>isDue(record(l)))
    .sort((a,b)=>record(b).misses-record(a).misses||record(a).due-record(b).due)
  // Alternate a due review with new material so a tricky letter never blocks the path.
  if(reviews.length&&academy.task.phase!=='review')return taskFor(reviews[0],'review')
  if(fresh)return taskFor(fresh,record(fresh).stars?'recall':'meet')
  if(unheard.length)return taskFor(unheard[0],'listen')
  const remaining=[...alphabet].filter(l=>record(l).stars<3)
  const pool=remaining.length?remaining:[...alphabet]
  pool.sort((a,b)=>record(a).due-record(b).due)
  return taskFor(pool[0],'review')
}

let entered='',hintLevel=0,played=false,feedback='',miss=false
function loadTask(task){
  cancelManual()
  reset()
  academy.task=task
  entered=feedback=''
  hintLevel=0
  played=miss=false
  save()
  showLesson()
  if($('#lesson').getBoundingClientRect().top<0)$('#lesson').scrollIntoView({block:'start'})
}
function markAssisted(){
  const task=academy.task
  if(!task.done&&['review','recall','listen'].includes(task.phase)){
    task.helped=true
    record(task.letter).misses=Math.min(4,record(task.letter).misses+1)
    save()
  }
}
function drawMap(){
  const map=$('#academyMap')
  const level=unlocked()
  const heading=document.createElement('h2')
  heading.textContent='Academy map'
  const note=document.createElement('p')
  note.textContent='★ Copy  ·  ★★ Send from memory  ·  ★★★ Recognise and remember later'
  map.replaceChildren(heading,note)
  islands.forEach(([group,bonus],index)=>{
    const row=document.createElement('div')
    row.className='island'
    const title=document.createElement('span')
    title.textContent='Level '+(index+1)
    row.append(title)
    for(const letter of group){
      const card=document.createElement('button')
      const count=record(letter).stars
      card.textContent=letter
      const stars=document.createElement('small')
      stars.textContent='★'.repeat(count)+'☆'.repeat(3-count)
      card.append(stars)
      card.disabled=index>level
      card.setAttribute('aria-label',letter+', '+count+' stars')
      card.onclick=()=>loadTask(taskFor(letter,record(letter).heard&&isDue(record(letter))?'review':'meet'))
      row.append(card)
    }
    const extra=document.createElement('div')
    extra.className='bonus'
    if(index>level)extra.textContent='Locked'
    else if(![...group].every(l=>record(l).heard))extra.textContent='Learn these letters to unlock the next stop'
    else for(const word of bonus){
      const btn=document.createElement('button')
      btn.textContent=word
      btn.onclick=()=>loadTask({phase:'word',word,letter:word[0],index:0})
      extra.append(btn)
    }
    row.append(extra)
    map.append(row)
  })
  const info=document.createElement('p')
  info.textContent=storageOK?'Progress saves on this device. Pick a letter to practise it again.':'Storage unavailable. Progress lasts until you refresh.'
  map.append(info)
}
function marks(pattern){return [...pattern].map(s=>s==='.'?'●':'▬').join(' ')}
function showLesson(){
  const task=academy.task
  const {letter,phase,done}=task
  const pattern=codes[letter]
  const listen=phase==='listen', meet=phase==='meet', copy=phase==='copy'
  const memory=!listen&&!meet&&!copy
  const level=phase==='word'?Math.max(...[...task.word].map(islandOf)):islandOf(letter)
  $('#level').textContent=listen?'Mystery signal':'Level '+(level+1)+' / 10'
  $('#stage').textContent={meet:'Meet the letter',copy:'Copy the beat',recall:'From memory',review:'Quick review',listen:'Which letter?',word:'Bonus word'}[phase]
  $('#learnLetter').textContent=listen&&!done?'?':task.word||letter
  $('#progress').textContent='★ '+[...alphabet].reduce((n,l)=>n+record(l).stars,0)+' / 78'
  const visible=meet||copy||done||hintLevel===3?pattern:hintLevel===2?pattern[0]:''
  $('#pattern').replaceChildren(...[...visible].map((s,i)=>{
    const part=document.createElement('span')
    part.textContent=s==='.'?'● Tap':'▬ Hold'
    if(done||copy&&i<entered.length)part.className='matched'
    else if(copy&&i===entered.length)part.className='current'
    return part
  }))
  const guide={
    meet:'Press Play. Say “'+[...pattern].map((s,i)=>s==='-'?'dah':i===pattern.length-1?'dit':'di').join('-')+'” with the beeps.',
    copy:'Copy the yellow step. Tap for a dot or hold for a dash.',
    recall:'Send '+letter+' without looking. Press Check when you’re ready.',
    review:'Still remember '+letter+'? Send it without a hint.',
    listen:'Play the signal, then pick the letter you hear or see.',
    word:'Send '+letter+' and press Check. One letter at a time.'
  }
  $('#trainGuide').textContent=done?'Press Next when you’re ready.':guide[phase]
  if(done&&copy)$('#trainGuide').textContent='Ready to try it from memory?'
  if(done&&task.helped)$('#trainGuide').textContent='Let’s try without hints.'
  key.hidden=meet||listen||done
  key.disabled=!!run
  const demo=$('#demo'),undo=$('#retry'),next=$('#advance')
  demo.hidden=!!done
  demo.disabled=!!run||memory&&hintLevel===3
  demo.textContent=memory?['▶ Hear it','First sign','Show code','Code shown'][hintLevel]:played?'▶ Replay':'▶ Play'
  undo.hidden=!memory||!!done
  undo.disabled=!entered||!!run
  next.hidden=!done&&(listen||copy)
  next.disabled=!!run||!done&&(meet?!played:!entered)
  next.textContent=done?(task.helped?'Try again':copy?'Hide code →':'Next →'):meet?'Copy →':'Check'
  const answers=$('#answers')
  answers.hidden=!listen||!!done
  answers.replaceChildren(...(task.options||[]).map(option=>{
    const button=document.createElement('button')
    button.textContent=option
    button.disabled=!played||!!run
    button.onclick=()=>grade(option===letter)
    return button
  }))
  $('#attempt').hidden=!memory||done||!entered
  $('#attempt').textContent=marks(entered)
  statusText(feedback||(done?task.message:listen||meet?(played?'Your turn!':'Ready to play'):copy?'Follow the rhythm':'Take your time'),miss?'miss':done?'done':'')
  if(!$('#academyMap').childElementCount||done)drawMap()
}

function grade(correct){
  const task=academy.task
  const {letter,phase}=task
  const r=record(letter)
  if(!correct){
    markAssisted()
    feedback=phase==='listen'?'Listen again and try another letter.':'You sent '+(decode.get(entered)||marks(entered))+'. Try '+letter+' again!'
    entered=''
    miss=true
    playJingle(false)
    showLesson()
    return
  }
  const before=unlocked()
  const old=r.stars
  let message='Well done!'
  if(phase==='copy'){
    r.stars=Math.max(1,r.stars)
    message='You copied '+letter+'!'
  }else if(phase==='word'){
    message=task.index+1===task.word.length?'You sent '+task.word+'!':'Great! Ready for the next letter?'
  }else if(task.helped){
    message='Good practice. Try again without help.'
  }else{
    academy.turn++
    if(phase==='listen'){
      r.heard=true
      message='You recognised '+letter+'!'
    }else if(phase==='review'&&r.heard){
      r.stars=3
      message='You remembered '+letter+'!'
    }else{
      r.stars=Math.max(2,r.stars)
      message='You sent '+letter+' from memory!'
    }
    const interval=r.misses?1:r.stars===3?10:3
    r.due=academy.turn+interval
    r.date=Date.now()+(r.misses?day/24:r.stars===3?day*3:day)
    if(phase==='review')r.misses=Math.max(0,r.misses-1)
  }
  if(unlocked()>before)message+=' Level '+(unlocked()+1)+' unlocked!'
  if(r.stars>old)message+=' +1 ★'
  if(r.stars>old&&[...alphabet].every(l=>record(l).stars===3))message='All 78 stars! You mastered the alphabet!'
  task.done=true
  task.message=message
  feedback=''
  miss=false
  save()
  playJingle(true)
  if(!reduced.matches)starBurst()
  showLesson()
}
function checkStep(symbol){
  if(!symbol){showLesson();return}
  feedback=''
  miss=false
  const {letter,phase}=academy.task
  if(phase==='copy'){
    if(codes[letter][entered.length]!==symbol){
      feedback='Try the yellow step again.'
      miss=true
    }else entered+=symbol
    if(entered===codes[letter]){grade(true);return}
  }else if(entered.length<6)entered+=symbol
  else feedback='Press Check or Undo.'
  showLesson()
}
$('#retry').onclick=()=>{entered=entered.slice(0,-1);showLesson()}
$('#advance').onclick=()=>{
  if(held||run)return
  const t=academy.task
  if(t.phase==='meet')loadTask(taskFor(t.letter,'copy'))
  else if(!t.done)grade(entered===codes[t.letter])
  else if(t.phase==='copy')loadTask(taskFor(t.letter,'recall'))
  else if(t.helped)loadTask(taskFor(t.letter,t.phase))
  else if(t.phase==='word'&&t.index+1<t.word.length)loadTask({word:t.word,phase:'word',index:t.index+1,letter:t.word[t.index+1]})
  else loadTask(nextTask())
}
$('#demo').onclick=async()=>{
  if(held||run)return
  const t=academy.task
  const memory=['review','recall','word'].includes(t.phase)
  feedback=''
  miss=false
  if(memory){
    markAssisted()
    if(++hintLevel>1){showLesson();return}
  }
  cancelManual()
  if(sound.ariaPressed==='true')enableAudio()
  run=new AbortController()
  const {signal}=run
  const pattern=codes[t.letter]
  showLesson()
  statusText('Watch and listen…','live')
  const parts=[...$('#pattern').children]
  for(const [index,symbol] of [...pattern].entries()){
    parts[index]?.classList.add('current')
    const ms=symbol==='.'?220:660
    robot(0,true)
    beep(ms)
    launch(symbol,ms)
    await wait(ms)
    if(signal.aborted)return
    robot(0)
    robot(1,true)
    parcel.innerHTML=''
    if(parts[index])parts[index].className='matched'
    await wait(220)
    if(signal.aborted)return
    robot(1)
  }
  run=null
  played=true
  showLesson()
}

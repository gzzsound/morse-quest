const $=s=>document.querySelector(s)
const codes={
  A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.',
  H:'....', I:'..', J:'.---', K:'-.-', L:'.-..', M:'--', N:'-.',
  O:'---', P:'.--.', Q:'--.-', R:'.-.', S:'...', T:'-', U:'..-',
  V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..',
  0:'-----', 1:'.----', 2:'..---', 3:'...--', 4:'....-', 5:'.....',
  6:'-....', 7:'--...', 8:'---..', 9:'----.',
  '.':'.-.-.-', ',':'--..--', '?':'..--..', '!':'-.-.--'
}
const input=$('#message'),send=$('#send'),result=$('#result'),statusLine=$('#status'),parcel=$('#parcel'),sound=$('#sound')
const envelope=parcel.innerHTML, reduced=matchMedia('(prefers-reduced-motion: reduce)')
let run=null,audio,tone,minimumStop=0
function tile(letter,button=false,pattern=codes[letter]){
  const el=document.createElement(button?'button':'div')
  el.className='tile'
  if(letter===' '){
    el.textContent='/'
    el.classList.add('space')
    return el
  }
  el.textContent=letter
  const symbols=document.createElement('span')
  for(const s of pattern){
    const mark=document.createElement('i')
    if(s==='-')mark.className='dash'
    symbols.append(mark)
  }
  el.append(symbols)
  el.setAttribute('aria-label',letter+' '+pattern.replaceAll('.',' dot ').replaceAll('-',' dash '))
  return el
}
function statusText(message,state=''){
  statusLine.className=state
  statusLine.textContent=message
}
function reset(){
  run?.abort()
  run=null
  tone?.stop()
  tone=null
  parcel.innerHTML=envelope
  parcel.removeAttribute('style')
  bots.forEach((_,i)=>robot(i))
  result.textContent=''
  statusText('Waiting for signal')
  send.innerHTML=sendIcon+'Send message'
  send.disabled=!input.value.trim()
  $('#clear').style.visibility=input.value?'visible':'hidden'
  $('#tiles').replaceChildren(...[...input.value.trim()].map(l=>tile(l)))
}
const sendIcon=send.querySelector('svg').outerHTML
function clean(str){return str.toUpperCase().replace(/[^A-Z0-9 .,?!]/g,'').replace(/ +/g,' ')}
input.oninput=()=>{
  const pos=clean(input.value.slice(0,input.selectionStart)).length
  const original=input.value
  input.value=clean(original)
  input.setSelectionRange(pos,pos)
  reset()
  if(original.toUpperCase().replace(/ +/g,' ')!==input.value)statusText('Use A–Z, 0–9 or . , ? !')
}
$('#clear').onclick=()=>{input.value='';reset();input.focus()}
input.onkeydown=e=>{if(e.key==='Enter'&&!run)send.click()}
$('#book').onclick=()=>{
  if(training&&manualMode)markAssisted()
  $('dialog').showModal()
}
$('#close').onclick=()=> $('dialog').close()
for(const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!"){
  const el=tile(letter,true)
  el.onclick=()=>{
    $('dialog').close()
    if(document.body.classList.contains('home'))return
    if(manualMode){key.focus();return}
    input.focus()
    if(input.value.length>=40){statusText('Message full (40 characters)');return}
    input.value+=letter
    reset()
  }
  $('#alphabet').append(el)
}
function setSession(type){
  // On iOS the Morse signals are the primary audio for listening lessons.
  try{
    if(navigator.audioSession)navigator.audioSession.type=type
  }catch{/* Audio session types are optional. */}
}
function closeAudio(){
  tone?.stop()
  stopJingle()
  if(audio&&audio.state!=='closed')audio.close().catch(()=>{})
  audio=tone=null
  setSession('auto')
}
function enableAudio(){
  if(sound.ariaPressed!=='true')return
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context)return
  try{
    if(audio?.state==='interrupted')closeAudio()
    if(!audio||audio.state==='closed'){
      setSession('playback')
      audio=new Context()
    }
    if(audio.state!=='running')return audio.resume().catch(()=>{})
  }catch{
    setSession('auto')
    sound.ariaPressed='false'
  }
}
sound.onclick=()=>{
  const enabled=sound.ariaPressed!=='true'
  sound.ariaPressed=String(enabled)
  if(enabled){
    enableAudio()
    beep(120)
  }else closeAudio()
}
const notes=new Set()
function stopJingle(){
  for(const note of notes)note.stop()
  notes.clear()
}
function playJingle(success){
  if(sound.ariaPressed!=='true'||!audio)return
  stopJingle()
  const frequencies=success?[523,659,784,1047]:[392,330]
  frequencies.forEach((hz,i)=>{
    const start=audio.currentTime+i*.095
    const end=start+(i===frequencies.length-1 ? .18 : .085)
    const note=audio.createOscillator()
    const gain=audio.createGain()
    note.type='square'
    note.frequency.value=hz
    gain.gain.setValueAtTime(0,start).linearRampToValueAtTime(.025,start+.008)
      .exponentialRampToValueAtTime(.0001,end)
    note.connect(gain).connect(audio.destination)
    notes.add(note)
    note.onended=()=>notes.delete(note)
    note.start(start)
    note.stop(end)
  })
}
function beep(ms){
  if(sound.ariaPressed!=='true'||!audio)return
  const t=audio.currentTime,end=t+ms/1000
  minimumStop=t+.065
  tone=audio.createOscillator()
  tone.frequency.value=620
  const gain=audio.createGain()
  gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.09,t+.006)
    .setValueAtTime(.09,end-.008).linearRampToValueAtTime(0,end)
  tone.connect(gain).connect(audio.destination)
  tone.start(t)
  tone.stop(end)
  tone.onended=e=>{if(tone===e.target)tone=null}
}
function launch(symbol,ms,target=parcel){
  target.innerHTML=symbol==='.'?'<i></i>':'<i class="dash"></i>'
  const route=$('#route')
  const start=performance.now()
  const current=run
  function move(now){
    if(current!==run||!target.isConnected)return
    const t=reduced.matches ? .5 : Math.min(1,(now-start)/ms)
    const bounds=route.getBoundingClientRect()
    const slope=bounds.height*(5*t-2.5)/bounds.width
    target.style.setProperty('--angle',Math.atan(slope)+'rad')
    target.style.left=bounds.left+bounds.width*t+'px'
    target.style.top=route.parentNode.clientHeight*(.24+.32*(.75-2.5*t*(1-t)))+'px'
    if(!reduced.matches&&t<1)requestAnimationFrame(move)
  }
  move(start)
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
send.onclick=async()=>{
  if(run){reset();return}
  reset()
  if(sound.ariaPressed==='true')enableAudio()
  run=new AbortController()
  const {signal}=run
  const message=input.value.trim()
  send.textContent='■  Stop'
  parcel.innerHTML=''
  for(let n=0;n<message.length;n++){
    const letter=message[n]
    if(letter===' ')continue
    const card=$('#tiles').children[n]
    card.classList.add('active')
    statusText('Receiving '+letter+'…','live')
    const symbols=codes[letter]
    let unit
    for(let j=0;j<symbols.length;j++){
      unit=Number($('#speed').value)
      const ms=unit*(symbols[j]==='.'?1:3)
      const mark=card.querySelectorAll('i')[j]
      mark.classList.add('lit')
      robot(0,true)
      beep(ms)
      launch(symbols[j],ms+unit*.55)
      await wait(ms)
      if(signal.aborted)return
      robot(0)
      mark.classList.remove('lit')
      await wait(unit*.55)
      if(signal.aborted)return
      robot(1,true)
      parcel.innerHTML=''
      await wait(unit*.45)
      if(signal.aborted)return
      robot(1)
    }
    result.textContent=message.slice(0,n+1)
    result.scrollLeft=result.scrollWidth
    card.className='tile read'
    if(n<message.length-1)await wait(unit*(message[n+1]===' '?6:2))
    if(signal.aborted)return
  }
  run=null
  robot(1,true,false,true)
  statusText('Message received!','done')
  send.innerHTML=sendIcon+'Send again'
  parcel.innerHTML=envelope
  parcel.removeAttribute('style')
  if(!reduced.matches)bots[1].animate([{translate:'0 0'},{translate:'0 -18%'},{translate:'0 0'}],{duration:380,iterations:2})
}
reset()

// Give beginners time to think between presses. Word breaks are explicit.
const dashTime=320, letterPause=1400
const decode=new Map(Object.entries(codes).map(([letter,pattern])=>[pattern,letter]))
const key=$('#key'), keyFace=$('#key span'), bookText=$('dialog p').textContent
const practice=[],attempt=[]
let historyCodes=practice
let training=false, game=false, wordMode=false, target='', stars=0, won=false
let practicePending=''
const words='CAT DOG SUN MOON STAR BEE FOX FISH TREE SKY ZOO WOW ROBOT HAT HI SOS GO YES FUN MAP SEA SHIP RED BLUE'.split(' ')
const letters=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

function newRound(wordsOnly=wordMode){
  cancelManual()
  wordMode=wordsOnly
  const pool=(wordMode?words:letters).filter(item=>item!==target)
  target=pool[Math.floor(Math.random()*pool.length)]
  attempt.length=0
  pending=''
  won=false
  parcel.innerHTML=envelope
  $('#letters').ariaPressed=String(!wordMode)
  $('#words').ariaPressed=String(wordMode)
  showManual()
}
$('#next').onclick=()=>newRound()
$('#letters').onclick=()=>{if(wordMode)newRound(false)}
$('#words').onclick=()=>{if(!wordMode)newRound(true)}

function hasMiss(){
  return attempt.length>0&&attempt.at(-1).letter!==target[attempt.length-1]
}
function starBurst(){
  for(const x of [21,79]){
    for(let i=0;i<11;i++){
      const star=document.createElement('span')
      star.className='prize'
      star.setAttribute('aria-hidden','true')
      star.textContent='★'
      star.style.color=['#ffe852','#fff','#83ffff','#ffa285'][i%4]
      star.style.left=x+'%'
      $('.bot').before(star)
      const dx=(i-5)*3.5
      const dy=$('#scene').clientHeight*(-.44+(i%3)*.10)
      const animation=star.animate([
        {opacity:0,transform:'scale(.3)'},
        {opacity:1,offset:.15},
        {opacity:1,transform:'translate('+dx+'vw,'+dy+'px) scale(1)',offset:.6},
        {opacity:0,transform:'translate('+dx*1.25+'vw,1vh) scale(.5)'}
      ],{duration:940,delay:i%3*65,fill:'both'})
      animation.onfinish=()=>star.remove()
    }
  }
}
function updateChallenge(){
  const miss=hasMiss()
  const count=attempt.length-Number(miss)
  $('#target').replaceChildren(...[...target].map((letter,i)=>{
    const cell=document.createElement('span')
    cell.textContent=letter
    cell.className=i<count?'matched':i===count?'current':''
    return cell
  }))
  if(count===target.length&&!won){
    won=true
    stars++
    $('#stars').textContent='★ '+stars
    playJingle(true)
    if(!reduced.matches){
      starBurst()
      bots.forEach(bot=>bot.animate([{translate:'0 0'},{translate:'0 -20%'},{translate:'0 0'}],{duration:380,iterations:2}))
      $('#stars').animate([{scale:1},{scale:1.18},{scale:1}],{duration:600})
    }
  }
  $('#next').textContent=won?'Next →':'Skip →'
  $('#next').classList.toggle('won',won)
  key.disabled=$('#clue').disabled=won
  if(won){
    $('#erase').disabled=$('#undo').disabled=true
    statusText('You sent '+target+'! +1 star','done')
  }else if(!pending){
    if(miss){
      const last=attempt.at(-1).letter
      statusText((last==='✕'?'Unknown code':'You sent '+last)+'. Try '+target[count]+' again!','miss')
    }else{
      statusText(count?'Correct! Now send '+target[count]:'Send '+target[0]+' to get started',count?'done':'')
    }
  }
}
$('#clue').onclick=()=>{
  if(held||won)return
  const letter=target[attempt.length-Number(hasMiss())]
  const pattern=[...codes[letter]].map(mark=>mark==='.'?'dot':'dash').join(' · ')
  statusText(letter+' = '+pattern)
}

let manualMode=false, pending='', held=null, dashTimer, letterTimer, lightTimer
statusLine.style.setProperty('--pause',letterPause+'ms')

function showManual(){
  result.textContent=historyCodes.map(item=>item.letter).join('')
  result.scrollLeft=result.scrollWidth
  const cards=historyCodes.map(item=>tile(item.letter,false,item.pattern))
  if(pending){
    const live=tile('…',false,pending)
    live.classList.add('active')
    cards.push(live)
  }
  $('#tiles').replaceChildren(...cards)
  $('#gap').disabled=!pending&&(!historyCodes.length||historyCodes.at(-1).letter===' ')
  $('#undo').disabled=$('#erase').disabled=!pending&&!historyCodes.length
  if(pending){
    statusText(pending.replaceAll('.','● ').replaceAll('-','▬ ')+' · Pause to decode','live pending')
    clearTimeout(letterTimer)
    letterTimer=setTimeout(finishLetter,letterPause)
  }else if(historyCodes.at(-1)?.letter==='✕'){
    statusText('Unknown code. Undo and try again!')
  }else if(historyCodes.length){
    const last=historyCodes.at(-1).letter
    statusText(last===' '?'Space added':last+' received!','done')
  }else statusText('Waiting for signal')
  if(game)updateChallenge()
}
function finishLetter(){
  clearTimeout(letterTimer)
  if(!pending)return
  const letter=decode.get(pending)??'✕'
  historyCodes.push({letter,pattern:pending})
  pending=''
  showManual()
  if(game&&hasMiss())playJingle(false)
  robot(1,false,false,game?!hasMiss():letter!=='✕')
}
function stopHold(released=false){
  clearTimeout(dashTimer)
  held=null
  // A fast touch can end before the first audio buffer has rendered.
  if(tone)tone.stop(released?Math.max(audio.currentTime,minimumStop):0)
  tone=null
  key.classList.remove('held')
  keyFace.textContent='Tap or hold'
  robot(0)
}
function startPress(id,start){
  if(!manualMode||held||$('dialog').open)return
  if(key.hidden||key.disabled)return
  if(pending.length>=6)finishLetter()
  if(game&&hasMiss()){
    attempt.pop()
    showManual()
  }
  stopJingle()
  clearTimeout(letterTimer)
  held={id,start}
  key.classList.add('held')
  keyFace.textContent='● Dot'
  dashTimer=setTimeout(()=>keyFace.textContent='▬ Dash',dashTime)
  statusText('Listening…','live')
  parcel.innerHTML=''
  robot(0,true)
  if(sound.ariaPressed==='true'){
    enableAudio()
    beep(3000)
  }
}
function release(id,end,cancel=false){
  if(held?.id!==id)return
  const symbol=end-held.start>=dashTime?'-':'.'
  if(!cancel&&audio&&audio.state!=='running')enableAudio()
  stopHold(!cancel)
  if(!cancel){
    if(!training)pending+=symbol
    const signal=document.createElement('div')
    signal.className='signal'
    $('#scene').append(signal)
    launch(symbol,300,signal)
    setTimeout(()=>{
      if(!signal.isConnected)return
      signal.remove()
      robot(1,true)
      clearTimeout(lightTimer)
      lightTimer=setTimeout(()=>robot(1),160)
    },300)
  }
  if(training)checkStep(cancel?null:symbol)
  else showManual()
}
function cancelManual(){
  stopJingle()
  clearTimeout(letterTimer)
  clearTimeout(lightTimer)
  document.querySelectorAll('.signal,.prize').forEach(el=>el.remove())
  stopHold()
  robot(1)
}
function switchMode(mode){
  const manual=mode!=='type'
  cancelManual()
  if(!game&&!training)practicePending=pending
  training=mode==='train'
  manualMode=manual
  game=mode==='game'
  historyCodes=game?attempt:practice
  pending=game||training?'':practicePending
  $('#typed').hidden=$('.speed').hidden=manual
  $('#manual').hidden=!manual
  $('#hint').hidden=mode!=='tap'
  $('#challenge').hidden=$('#guide').hidden=$('#clue').hidden=!game
  $('#gap').hidden=game
  $('#lesson').hidden=$('#lessonTools').hidden=$('#trainGuide').hidden=!training
  $('#tapTools').hidden=training
  $('#attempt').hidden=true
  $('.receive').hidden=training
  $(training?'#manual':'.receive').append(statusLine)
  $('#academyMap').hidden=!training
  $('#codeHeading').hidden=$('#tiles').hidden=training
  $('#answers').hidden=true
  key.hidden=false
  key.disabled=false
  key.setAttribute('aria-describedby',training?'trainGuide':game?'guide':'hint')
  $('dialog p').textContent=manual?'Find your letter here, then close the book and tap its pattern.':bookText
  reset()
  if(training)showLesson()
  else if(game&&!target)newRound()
  else if(manual)showManual()
  if(manual&&!key.disabled)key.focus({preventScroll:true})
}
key.oncontextmenu=e=>e.preventDefault()
// Mobile WebKit may cancel a pointer even when the touch completes normally.
// Track a single touch through touchend, and keep pointer events for mouse and pen.
const touchKey='ontouchstart' in window
if(touchKey){
  key.addEventListener('touchstart',e=>{
    e.preventDefault()
    startPress('touch'+e.changedTouches[0].identifier,e.timeStamp)
  },{passive:false})
  function endTouch(e){
    for(const touch of e.changedTouches){
      release('touch'+touch.identifier,e.timeStamp,e.type==='touchcancel')
    }
  }
  key.addEventListener('touchend',endTouch)
  key.addEventListener('touchcancel',endTouch)
}
key.onpointerdown=e=>{
  if(touchKey&&e.pointerType==='touch')return
  if(e.button!==0||held)return
  key.setPointerCapture(e.pointerId)
  startPress(e.pointerId,e.timeStamp)
}
key.onpointerup=e=>release(e.pointerId,e.timeStamp)
key.onlostpointercapture=key.onpointercancel=e=>release(e.pointerId,e.timeStamp,true)
window.addEventListener('keydown',e=>{
  if(e.target.closest?.("header")||document.body.inert||!manualMode||$('dialog').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'||(e.key==='Enter'&&e.target===key)){
    e.preventDefault()
    if(!e.repeat)startPress(e.code,e.timeStamp)
  }
})
window.addEventListener('keyup',e=>release(e.code,e.timeStamp))
window.addEventListener('blur',()=>{if(held)release(held.id,performance.now(),true)})
$('#gap').onclick=()=>{
  if(held)return
  finishLetter()
  historyCodes.push({letter:' '})
  showManual()
}
$('#undo').onclick=()=>{
  cancelManual()
  if(pending)pending=pending.slice(0,-1)
  else historyCodes.pop()
  showManual()
}
$('#erase').onclick=()=>{
  cancelManual()
  historyCodes.length=0
  pending=''
  parcel.innerHTML=envelope
  showManual()
}

// iOS may restore a page with a Web Audio clock that no longer advances.
// Discard the old context and create its replacement inside the next user gesture.
function leavePage(){
  if(held)release(held.id,performance.now(),true)
  if(run){
    reset()
    if(training)showLesson()
  }
  if(audio)closeAudio()
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)leavePage()
})
window.addEventListener('pagehide',leavePage)
window.addEventListener('pageshow',event=>{
  if(event.persisted)leavePage()
})
function recoverAudio(event){
  if(sound.contains(event.target))return
  if(!document.hidden&&!document.body.classList.contains('home')&&audio?.state!=='running'){
    enableAudio()
  }
}
document.addEventListener('touchend',recoverAudio,{capture:true,passive:true})
document.addEventListener('click',recoverAudio,true)
document.addEventListener('keydown',recoverAudio,true)

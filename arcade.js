const menu=$('#menu'), warp=$('#warp'), homeButton=$('#home')
let activeMode=null
const homeGuide='Look up a letter to see its dots and dashes. Choose a mode to start sending.'

// Staggered speed lines and a diagonal wipe cover the layout change.
const colors=['#ffc349','#ff678d','#9064ff','#75eaff']
for(let i=0;i<34;i++){
  const line=document.createElement('span')
  line.style.cssText='--y:'+i*3+'%;--h:'+(2+i%5*2)+'px;--w:'+(18+i%7*5)+'vw;--delay:-'+i*97+'ms;--time:'+(260+i%6*56)+'ms;--color:'+colors[i%4]
  $('.streaks').append(line)
}
$('.splash img').src=$('#logo').src
const wipe=[
  'polygon(-28% 0,-1% 0,-28% 100%,-28% 100%)',
  'polygon(-28% 0,128% 0,101% 100%,-28% 100%)',
  'polygon(128% 0,128% 0,101% 100%,101% 100%)'
]
async function navigate(mode){
  if(document.body.inert||mode===activeMode)return
  // Unlock Web Audio during the menu tap, before the animated transition.
  if(mode)enableAudio()
  const previous=activeMode
  const title=mode?$('#'+mode+'Mode strong').textContent:'Home'
  const animate=!reduced.matches
  document.body.inert=true
  cancelManual()
  run?.abort()
  run=null
  if(animate){
    warp.hidden=false
    $('.splash span').textContent=title
    $('.splash').animate([
      {transform:'translateX(-110vw) skewX(-15deg)'},
      {transform:'translateX(0) scale(1.05)',offset:.33},
      {transform:'translateX(0) scale(1)',offset:.68},
      {transform:'translateX(110vw) skewX(-15deg)'}
    ],{duration:940,easing:'ease-in-out'})
    await warp.animate({clipPath:wipe.slice(0,2)}, {duration:255,easing:'ease-out'}).finished
  }
  activeMode=mode
  document.body.classList.toggle('home',!mode)
  menu.hidden=!!mode
  homeButton.hidden=!mode
  $('main').hidden=!mode
  if(mode){
    $('#modeTitle').textContent=title
    switchMode(mode)
  }else{
    if(!game&&!training)practicePending=pending
    manualMode=false
    $('dialog p').textContent=homeGuide
    reset()
  }
  window.scrollTo(0,0)
  if(animate){
    await wait(410)
    await warp.animate({clipPath:wipe.slice(1)}, {duration:275,easing:'ease-in'}).finished
    warp.hidden=true
  }
  document.body.inert=false
  const focus=mode?$('#modeTitle'):$('#'+previous+'Mode')
  focus.focus({preventScroll:true})
}
for(const option of document.querySelectorAll('#options button')){
  option.onclick=()=>navigate(option.dataset.mode)
}
homeButton.onclick=()=>navigate(null)
$('dialog p').textContent=homeGuide
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&activeMode&&!$('dialog').open)navigate(null)
})

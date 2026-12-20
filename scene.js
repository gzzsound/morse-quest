const land=document.querySelector('#land')
function paintValley(){
  land.parentNode.querySelectorAll('.twinkle').forEach(star=>star.remove())
  const w=land.width=Math.round(112*land.clientWidth/land.clientHeight)
  land.height=112
  const ctx=land.getContext('2d')
  let seed=777
  function rand(){return (seed=seed*16807%2147483647)/2147483647}
  function box(x,y,a,b,color){
    ctx.fillStyle=color
    ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))
  }
  const sky=ctx.createLinearGradient(0,0,0,92)
  ;['#453499','#8a61df','#e887cf','#ff9687','#ffcf7e'].forEach((c,j)=>sky.addColorStop(j/4,c))
  box(0,0,w,112,sky)
  for(let n=0;n<w/3;n++){
    let x=rand()*w,y=rand()*56
    box(x,y,1,1,'#fffaefad')
    if(n%7===0){
      const star=document.createElement('span')
      star.className='twinkle'
      star.style.left=x/w*100+'%'
      star.style.top=y/112*100+'%'
      star.style.animationDelay=-(n%23)/6+'s'
      land.after(star)
    }
  }
  const glow=ctx.createRadialGradient(w/2,61,17,w/2,61,39)
  glow.addColorStop(0,'#ffdf7177')
  glow.addColorStop(1,'#ffbf6a00')
  box(0,0,w,112,glow)
  const sun=ctx.createLinearGradient(0,43,0,79)
  sun.addColorStop(0,'#fffac2')
  sun.addColorStop(.55,'#ffdb54')
  sun.addColorStop(1,'#ff6563')
  for(let y=-18;y<=18;y++){
    if([-4,1,5,6,10,11,14,15].includes(y))continue
    const radius=Math.round(Math.sqrt(330-y*y))
    box(w/2-radius,61+y,2*radius,1,sun)
  }
  function cloud(x,y,s){
    for(let [a,b,c,d] of [[0,0,48,2],[5,-2,38,3],[9,-4,12,4],[16,-8,17,8],[20,-10,10,3],[32,-5,7,5],[-5,4,14,1],[32,3,11,1]]){
      box(x+a*s,y+b*s,c*s,d*s,'#ffd3ce')
      box(x+a*s,y+b*s,c*s,1,'#ffe5cf')
    }
  }
  cloud(-9,33,1.1);cloud(w*.29,22,.55);cloud(w*.81,41,1.3);cloud(w*.65,14,.62);cloud(w*.34-15,58,.65)
  function tree(x,y,h,color){
    box(x-1,y-h,2,h,color)
    for(let j=2;j<h*.9;j++){
      const r=Math.floor(j*.25-(j%Math.ceil(h/4))*.13)
      box(x-r,y-h+j,2*r+1,1,color)
    }
  }
  for(let [layer,color] of ['#c17cc2','#9463b2','#624b98','#39356e'].entries()){
    let noise=0
    for(let x=0;x<w;x++){
      const t=x/w
      noise=noise*.91+rand()*1.7-.85
      let y=Math.floor(79+layer*10-Math.abs(t-.5)*53+noise+Math.sin(23*t+layer*4)*6+Math.sin(39*t+layer)*3)
      box(x,y,1,112-y,color)
      if(layer>1&&rand()<.22)tree(x,y+3,4+Math.floor(rand()*layer*4),color)
    }
  }
  for(let side of [0,1]){
    ctx.save()
    if(side){ctx.translate(w,0);ctx.scale(-1,1)}
    for(let j=0;j<8;j++)tree(rand()*w*.125,94,15+Math.floor(rand()*29),'#262650')
    tree(w*.035,96,55,'#1c1c44')
    tree(w*.097,96,33,'#1c1c44')
    const edge=Math.round(w*.34)
    for(let x=0;x<=edge;x++){
      let y=90+Math.max(0,Math.floor((x-edge+5)/2))
      box(x,y,1,24,'#171730')
      const depth=Math.floor(rand()*4)
      box(x,y,1,6+depth,'#31546a')
      box(x,y,1,4+depth,'#3f9984')
      box(x,y,1,2+Math.floor(rand()*2),'#8fda83')
      box(x,y,1,1,'#e1f498')
      if(rand()<.28)box(x,y+10+rand()*10,2+rand()*4,2,'#302953')
      if(x<w*.14||x>w*.28){
        if(rand()<.35)box(x,y-1-rand()*3,1,4,'#80ca76')
        if(rand()<.09){
          box(x,84,1,6,'#519874')
          box(x-1,83,3,3,rand()<.5?'#ff8b93':'#ffdc62')
          box(x,84,1,1,'white')
        }
      }
    }
    ctx.restore()
  }
}
new ResizeObserver(paintValley).observe(land)

const bots=[...document.querySelectorAll('.bot svg')]
function robot(side,lit=false,blink=false,happy=false){
  let sprite=''
  const ink='#161632',white='#fffcde',dark=side?'#bf4460':'#2864b5',
    mid=side?'#ff7766':'#42baff',light=side?'#ffb683':'#91edff',lamp=lit?'#fffbd1':'#ffd742'
  function rect(x,y,w,h,color){sprite+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"/>' }
  function part(x,y,w,h,color,r=2){
    rect(x+r,y,w-2*r,h,ink);rect(x,y+r,w,h-2*r,ink)
    rect(x+2,y+2,w-4,h-4,color)
  }
  rect(20,4,2,6,ink)
  part(17,0,8,7,lamp,1);rect(19,2,2,1,white)
  for(let x of [10,23]){
    part(x,34,10,8,dark,1);rect(x+2,36,6,2,mid)
  }
  part(10,24,22,13,mid)
  rect(12,33,18,2,dark)
  part(16,27,10,7,ink,1)
  rect(18,29,3,3,lamp);rect(22,29,2,3,light)
  for(let x of [4,30]){
    part(x,happy?22:27,8,9,dark,1)
    rect(x+2,happy?24:29,4,3,light)
  }
  part(1,13,40,10,dark)
  rect(3,15,36,3,light)
  part(5,7,32,21,mid,3)
  rect(8,9,26,2,light);rect(8,24,26,2,dark)
  rect(9,9,6,1,white)
  part(9,12,24,12,ink)
  for(let x of [13,26]){
    rect(x,blink?18:15,3,blink?1:5,'#85fff4')
    if(happy)rect(x+1,18,1,2,ink)
    rect(x-1,20,3,1,'#ff889a')
  }
  rect(19,19,1,2,white);rect(23,19,1,2,white);rect(20,21,3,1,white)
  bots[side].innerHTML=sprite
  bots[side].classList.toggle('on',lit)
}
bots.forEach((_,i)=>robot(i))

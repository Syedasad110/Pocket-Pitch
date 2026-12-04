(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=600, field={x:65,y:48,w:830,h:504};
const $=id=>document.getElementById(id);
let state='menu',mode='cpu',time=90,score=[0,0],last=0,goalPause=0,goalText='';
const keys=new Set();
const ball={x:W/2,y:H/2,vx:0,vy:0,r:11};
const players=[];
function makePlayer(x,y,team,num,human){return {x,y,vx:0,vy:0,r:20,team,num,human,face:team===0?0:Math.PI,stun:0};}
function resetPositions(){
 players.length=0;
 players.push(makePlayer(260,300,0,7,true),makePlayer(180,190,0,10,true),makePlayer(180,410,0,9,true));
 players.push(makePlayer(700,300,1,8,mode==='two'),makePlayer(780,190,1,11,mode==='two'),makePlayer(780,410,1,6,mode==='two'));
 ball.x=W/2;ball.y=H/2;ball.vx=ball.vy=0;
}
resetPositions();
function start(m){mode=m;score=[0,0];time=90;state='playing';$('overlay').style.display='none';$('homeScore').textContent=0;$('awayScore').textContent=0;$('clock').textContent=90;resetPositions();last=performance.now();}
$('startBtn').onclick=()=>start('cpu');$('twoBtn').onclick=()=>start('two');
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function norm(x,y){let d=Math.hypot(x,y)||1;return [x/d,y/d]}
function inputFor(p){
 let x=0,y=0,shoot=false,sprint=keys.has('shift');
 if(p.team===0){x=(keys.has('d')?1:0)-(keys.has('a')?1:0);y=(keys.has('s')?1:0)-(keys.has('w')?1:0);shoot=keys.has(' ');}
 else if(mode==='two'){x=(keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0);y=(keys.has('arrowdown')?1:0)-(keys.has('arrowup')?1:0);shoot=keys.has('enter');}
 return {x,y,shoot,sprint};
}
function update(dt){
 if(state!=='playing')return;
 time-=dt;if(time<=0){time=0;state='over';showEnd();}
 $('clock').textContent=Math.ceil(time);
 // CPU team pursues the ball, with two players holding wider lanes.
 for(const p of players){
  let inp=inputFor(p),tx=inp.x,ty=inp.y,shoot=inp.shoot,speed=235;
  if(!p.human){
   let dx=ball.x-p.x,dy=ball.y-p.y;
   let [nx,ny]=norm(dx,dy);
   let offset=p.num===11?-80:p.num===6?80:0;
   tx=nx+(p.team===0?-.1:.08);ty=ny+offset/180;
   [tx,ty]=norm(tx,ty);
   shoot=Math.hypot(dx,dy)<65;
   speed= p.num===8?220:185;
  }
  if(inp.sprint)speed*=1.25;
  let [ix,iy]=norm(tx,ty);
  if(!tx&&!ty){ix=0;iy=0}
  p.vx+=(ix*speed-p.vx)*Math.min(1,dt*9);
  p.vy+=(iy*speed-p.vy)*Math.min(1,dt*9);
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  p.x=clamp(p.x,field.x+25,field.x+field.w-25);p.y=clamp(p.y,field.y+25,field.y+field.h-25);
  if(Math.hypot(p.vx,p.vy)>5)p.face=Math.atan2(p.vy,p.vx);
  // Player-ball contact
  let dx=ball.x-p.x,dy=ball.y-p.y,d=Math.hypot(dx,dy),min=p.r+ball.r;
  if(d<min){let [nx,ny]=norm(dx,dy);let push=min-d;ball.x+=nx*push;ball.y+=ny*push;
   let impulse=shoot?520:110;ball.vx+=nx*impulse*dt*5+p.vx*.18;ball.vy+=ny*impulse*dt*5+p.vy*.18;
   if(shoot){ball.vx+=nx*310;ball.vy+=ny*310;}
  }
 }
 // Ball physics and friction
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
 let drag=Math.pow(.986,dt*60);ball.vx*=drag;ball.vy*=drag;
 const left=field.x,right=field.x+field.w,top=field.y,bottom=field.y+field.h;
 // Goal mouths at centre of short edges
 const mouth=160,gy=H/2-mouth/2,gy2=H/2+mouth/2;
 if(ball.y-ball.r<top){ball.y=top+ball.r;ball.vy=Math.abs(ball.vy)*.72}
 if(ball.y+ball.r>bottom){ball.y=bottom-ball.r;ball.vy=-Math.abs(ball.vy)*.72}
 if(ball.x-ball.r<left){
  if(ball.y>gy&&ball.y<gy2){score[1]++;goal('EMBER SCORES!');}
  else{ball.x=left+ball.r;ball.vx=Math.abs(ball.vx)*.72}
 }
 if(ball.x+ball.r>right){
  if(ball.y>gy&&ball.y<gy2){score[0]++;goal('MINT SCORES!');}
  else{ball.x=right-ball.r;ball.vx=-Math.abs(ball.vx)*.72}
 }
 // gentle keeper movement
 for(let t=0;t<2;t++){
  const keeperX=t===0?field.x+18:field.x+field.w-18;
  const keeper=players[t===0?1:4]; // a defender acts as keeper
  const targetY=clamp(ball.y,gy+12,gy2-12);
  keeper.x=keeperX;keeper.y+=(targetY-keeper.y)*Math.min(1,dt*2.6);
 }
}
function goal(txt){score[0]=clamp(score[0],0,99);score[1]=clamp(score[1],0,99);$('homeScore').textContent=score[0];$('awayScore').textContent=score[1];state='goal';goalPause=1.35;goalText=txt;ball.vx=ball.vy=0;}
function showEnd(){const result=score[0]===score[1]?'IT’S A DRAW':score[0]>score[1]?'MINT TAKES THE WIN':'EMBER TAKES THE WIN';$('overlay').style.display='grid';$('overlay').innerHTML=`<div class="panel"><div class="eyebrow">Full time</div><h2>${result}</h2><p>Final score <strong>${score[0]} — ${score[1]}</strong><br>Fancy one more match?</p><div class="actions"><button id="again">REMATCH</button><button class="secondary" id="menu">MAIN MENU</button></div></div>`;$('again').onclick=()=>start(mode);$('menu').onclick=()=>location.reload();}
function drawPitch(){
 ctx.fillStyle='#267047';ctx.fillRect(0,0,W,H);
 // alternating grass stripes
 for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#2b774b':'#2e7d50';ctx.fillRect(field.x+i*field.w/10,field.y,field.w/10,field.h)}
 ctx.strokeStyle='#c7e8c9';ctx.lineWidth=3;ctx.strokeRect(field.x,field.y,field.w,field.h);
 ctx.beginPath();ctx.moveTo(W/2,field.y);ctx.lineTo(W/2,field.y+field.h);ctx.stroke();
 ctx.beginPath();ctx.arc(W/2,H/2,72,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#c7e8c9';ctx.beginPath();ctx.arc(W/2,H/2,4,0,Math.PI*2);ctx.fill();
 // boxes and goal outlines
 for(let side=0;side<2;side++){let x=side===0?field.x:field.x+field.w-115;
 ctx.strokeRect(x,H/2-135,115,270);let sx=side===0?field.x:field.x+field.w-42;
 ctx.strokeRect(sx,H/2-75,42,150);
 }
 ctx.fillStyle='#dcebd8';ctx.fillRect(field.x-12,H/2-80,12,160);ctx.fillRect(field.x+field.w,H/2-80,12,160);
 ctx.fillStyle='#ffffff20';ctx.fillRect(field.x,field.y,field.w,field.h);
}
function drawPlayer(p){
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle='#0b241a55';ctx.beginPath();ctx.ellipse(3,12,21,10,0,0,Math.PI*2);ctx.fill();
 ctx.rotate(p.face);
 ctx.fillStyle=p.team===0?'#8ed8ff':'#ffad83';ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=p.team===0?'#2679a3':'#b94d35';ctx.beginPath();ctx.arc(0,0,p.r-5,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#f4d4ae';ctx.beginPath();ctx.arc(7,-2,9,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#183126';ctx.font='900 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.num,-4,1);
 ctx.restore();
}
function drawBall(){ctx.fillStyle='#10251f55';ctx.beginPath();ctx.ellipse(ball.x+3,ball.y+8,12,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff7df';ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#24392c';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#24392c';ctx.beginPath();ctx.arc(ball.x,ball.y,4,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(ball.x-6,ball.y-4,2,0,Math.PI*2);ctx.arc(ball.x+6,ball.y+4,2,0,Math.PI*2);ctx.fill();}
function render(){
 drawPitch();players.forEach(drawPlayer);drawBall();
 if(state==='goal'){ctx.fillStyle='#0a1a12aa';ctx.fillRect(0,0,W,H);ctx.fillStyle='#d6f68c';ctx.font='1000 48px system-ui';ctx.textAlign='center';ctx.fillText(goalText,W/2,H/2);}
}
function frame(now){let dt=Math.min(.035,(now-last)/1000||0);last=now;
 if(state==='playing')update(dt);
 else if(state==='goal'){goalPause-=dt;if(goalPause<=0){state='playing';resetPositions();}}
 render();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
// Touch controls: buttons hold their key while pressed.
document.querySelectorAll('[data-key]').forEach(btn=>{
 const k=btn.dataset.key;
 const down=e=>{e.preventDefault();keys.add(k);};
 const up=e=>{e.preventDefault();keys.delete(k);};
 btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up);
});
})();

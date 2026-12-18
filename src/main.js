const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d',{alpha:false});
const hint=document.querySelector('#hint');
const again=document.querySelector('#again');
const holidayAudio=document.querySelector('#holidayMusic');
const music=new GameMusic(document.querySelector('#normalMusic'),holidayAudio,
  Number(holidayAudio?.dataset?.cue)||0);
const recordKey='lulu.jump.v1.high';
let best=0;
try{best=Math.max(0,parseInt(localStorage.getItem(recordKey),10)||0);}catch{}
const game={
  W:1280,layers:[],t:0,phase:0,mode:'start',touch:false,
  run:new Run(1280), high:best, landed:1, stride:0, dust:[]
};

let warmup;
function fit() {
  const scale=Math.min(innerHeight/720,innerWidth/680);
  const ratio=Math.min(devicePixelRatio||1,2);
  game.pad=innerHeight>scale*720+.01?(innerHeight/scale-720)/2:0;
  game.W=innerWidth/scale;
  game.run.resize(game.W);
  game.layers=[];
  canvas.width=Math.round(innerWidth*ratio);
  canvas.height=Math.round(innerHeight*ratio);
  canvas.style.width=innerWidth+'px';
  canvas.style.height=innerHeight+'px';
  ctx.setTransform(canvas.width/game.W,0,0,scale*ratio,0,game.pad*scale*ratio);
  ctx.imageSmoothingQuality='high';
  document.body.style.setProperty('--scale',Math.max(scale,Math.min(.83,innerWidth/395)));
  document.body.style.setProperty('--line',innerHeight*.5+(238+game.pad*.46)*scale+'px');
  // 在开场空闲时预绘远处地图，以免第一次换景时卡顿。
  clearTimeout(warmup);
  warmup=setTimeout(()=>{
    for(let i=0;i<=Route.holiday;i++)game.layers[i]??=landscape(game.W,i);
  },300);
  if(game.mode==='over')renderGame(ctx,game);
}
function changeMode(next) {
  game.mode=next;game.phase=0;
}
function puff(count) {
  for(let i=0;i<count;i++)game.dust.push({
    x:game.run.x-29+Math.random()*17,y:3+Math.random()*5,age:0,
    vy:24+Math.random()*55,size:3+Math.random()*7,life:.18+Math.random()*.16
  });
}
function restart(){
  if(game.mode!=='over'||game.phase<.38)return;
  again.hidden=true;
  duckPointer=null;
  game.run=new Run(game.W);
  game.landed=1;game.stride=0;game.dust=[];
  changeMode('run');
  music.start();
  lastTime=null;carry=0;
  requestAnimationFrame(tick);
}
function action(){
  if(game.mode==='start') {
    hint.classList.add('away');
    changeMode('enter');
    music.start();
  } else if(game.mode==='run') {
    if(game.run.jump())puff(5);
  } else if(game.mode==='over')restart();
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowDown','ArrowUp','Space'].includes(e.code))game.touch=false;
  if(e.code==='ArrowDown'||e.key==='ArrowDown'){
    e.preventDefault();
    if(!e.repeat&&(game.mode==='run'||game.mode==='enter'))game.run.duck(true);
    return;
  }
  if(e.code==='Space'||e.code==='ArrowUp'||e.key===' '){
    e.preventDefault();
    if(!e.repeat)action();
  }
});
document.addEventListener('keyup',e=>{
  if(e.code==='ArrowDown'||e.key==='ArrowDown')game.run.duck(false);
});
let duckPointer=null;
function releaseDuck(){
  duckPointer=null;
  game.run.duck(false);
}
window.addEventListener('blur',releaseDuck);
window.addEventListener('pointerdown',e=>{
  if(game.mode==='over'||e.button!==0)return;
  game.touch=e.pointerType==='touch'||e.pointerType==='pen';
  if(!game.touch&&e.target!==canvas)return;
  if(game.touch&&game.mode!=='start'&&e.clientX<innerWidth/2){
    if(duckPointer===null){
      duckPointer=e.pointerId;
      game.run.duck(true);
    }
  }else action();
});
function endPointer(e){
  if(e.pointerId===duckPointer)releaseDuck();
}
window.addEventListener('pointerup',endPointer);
window.addEventListener('pointercancel',endPointer);
again.addEventListener('click',restart);
window.addEventListener('resize',fit);

function step(dt) {
  const run=game.run;
  game.phase+=dt;
  if(game.mode!=='over'||game.phase<.38)game.t+=dt;
  if(game.mode==='enter'&&game.phase>=.95)changeMode('run');
  if(game.mode==='run'){
    const last=run.y;
    game.landed+=dt;
    game.stride+=run.speed*dt/(132+(run.speed-440)*.16);
    run.step(dt);
    if(run.dead){
      changeMode('over');
      if(run.score>game.high){
        game.high=run.score;
        try{localStorage.setItem(recordKey,String(game.high));}catch{}
      }
    }else if(last>0&&run.y===0){
      game.landed=0;
      puff(7);
    }else if(run.y===0&&Math.random()<6*dt)puff(1);
  }
  for(const d of game.dust) {
    d.age+=dt;d.x-=dt*run.speed*.69;d.y+=dt*d.vy;
  }
  if(game.dust.length)game.dust=game.dust.filter(d=>d.age<d.life);
}

// 物理与显示器刷新率分离。切回标签页时忽略后台经过的时间。
const fixed=1/120;
let lastTime,carry=0;
function tick(now){
  if(lastTime!=null)carry+=Math.min(.1,(now-lastTime)*.001);
  lastTime=now;
  while(carry>=fixed){step(fixed);carry-=fixed;}
  music.update(game);
  renderGame(ctx,game);
  if(game.mode==='over'&&game.phase>=.38){
    again.hidden=false;
    return;
  }
  requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
  music.visibility(document.hidden);
  releaseDuck();
  lastTime=null;carry=0;
});
fit();
requestAnimationFrame(tick);

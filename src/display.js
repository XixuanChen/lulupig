const clamp=n=>Math.max(0,Math.min(n,1));
const ease=n=>(n=clamp(n),n*n*(3-2*n));
const lerp=(a,b,t)=>a+(b-a)*t;
const title=makeTitle();
const ground=506;
function shadow(c,x,y,w,h,color='#509e4763') {
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);
  c.fillStyle=color;c.fill();
}
function introduction(c,W,t,progress,pad){
  const mid=W*.5, ratio=Math.min(1,W/1130+Math.min(.23,pad/740));
  c.save();
  c.globalAlpha=1-ease(progress*3.1);
  c.translate(mid,143-pad*.55+Math.sin(t*2.4)*3-50*ease(progress*2));
  c.scale(ratio,ratio);
  c.imageSmoothingEnabled=false;
  c.drawImage(title,-292.5,-60,585,120);
  for(const [i,[x,y,s]] of [[-330,-20,4],[-309,19,2],[-208,-61,2],[331,10,4],[302,-28,2],[190,-72,2]].entries()){
    spark(c,x,y,s*(1+.2*Math.sin(t*4+i*1.3)));
  }
  c.restore();
}
function greeting(c,x,y,t,turn,progress) {
  const size=223+5*Math.sin(t*3.4)*.16;
  wavingPig(c,x,y,size,t,turn);
  c.save();
  c.globalAlpha=1-ease(progress*6);
  const a=Math.sin(t*3.3);
  heart(c,Math.round(x+105),Math.round(y-215+a*4),3);
  spark(c,x+138,y-186-a*3,2.4,'#fffef5');
  // 挥手的两道动线
  c.strokeStyle='#95543d'; c.lineWidth=4.5;c.lineCap='round';
  for(let i=0;i<2;i++){
    const offset=Math.sin(t*6.45)*2;
    c.beginPath();
    c.moveTo(x+103+10*i,y-164+offset+i*3);
    c.quadraticCurveTo(x+110+10*i,y-159+offset+i*3,x+110+10*i,y-150+offset+i*3);
    c.stroke();
  }
  c.restore();
}
function duckHint(c,x,alpha,touch) {
  c.save();
  c.globalAlpha=alpha;
  c.translate(x,600);
  const half=touch?110:68;
  c.beginPath();c.roundRect(-half,-24,half*2,48,10);
  c.fillStyle='#fffbee';c.fill();
  c.strokeStyle='#703f3f';c.lineWidth=3;c.stroke();
  c.fillStyle='#633a37';c.font='bold 24px "Microsoft YaHei",sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(touch?'按住左侧趴下':'↓ 蹲下',0,1);
  c.restore();
}
function renderGame(c,state) {
  const {W,t,mode,phase,run,layers,high,pad=0}=state;
  const mid=W*.5;
  const start=mode==='start', entering=mode==='enter';
  const p=start?0:entering?clamp(phase/.95):1;
  const move=ease((p-.22)/.78);
  const offset=118*move;
  const gameOver=mode==='over';
  world(c,layers,W,run,t,offset,pad);
  if(p<.33)introduction(c,W,t,p,pad);
  if(p>.55){
    c.save();
    c.globalAlpha=ease((p-.55)/.45);
    const score=String(run.score).padStart(5,'0');
    const last=W-46;
    const scoreY=30-pad*.72;
    scoreText(c,score,last,scoreY,'#633f46');
    scoreText(c,'HI '+String(high).padStart(5,'0'),last-score.length*20-28,scoreY,'#827280');
    c.restore();
  }
  for(const o of run.obstacles){
    if(o.air) {
      if(o.intro&&!gameOver){
        const seconds=(o.x-run.x)/run.speed;
        if(seconds<1.75&&seconds>-.15)duckHint(c,mid,ease((1.75-seconds)*7)*ease((seconds+.15)*7),state.touch);
      }
      for(const bird of o.birds) {
        drawObstacle(c,{...bird,x:o.x+bird.dx,air:true,theme:o.theme},ground,t+bird.dx*.001);
      }
    }else{
      for(const part of o.parts){
        const x=o.x+part.dx;
        shadow(c,x,ground+1,part.w*.57,5,'#67474c33');
        drawObstacle(c,{...part,x,theme:o.theme},ground+1);
      }
    }
  }
  const pos=lerp(mid,run.x,move);
  let y=ground-run.y;
  const h=lerp(223,114,move);
  const hop=Math.sin(move*Math.PI)*33;
  const shadowScale=1-run.y/440;
  if(run.ducking&&mode==='run')shadow(c,pos,ground+1,54,4,'#4d775d55');
  else shadow(c,pos,ground+3,h*.415*shadowScale,h*.056*shadowScale,'#4d775d55');
  if(p<.24){
    greeting(c,pos,ground,t,ease(p/.24),p);
  } else if(p<.49) {
    const dress=ease((p-.24)/.19);
    dressedPig(c,pos,y-hop,h,'turn',0,ease((p-.24)/.25),dress);
  } else if(gameOver){
    const q=ease(phase/.34),bounce=Math.sin(q*Math.PI);
    dressedPig(c,pos-14*q,y+run.y*q-28*bounce,105+4*bounce,'sit');
    for(let i=0;i<3;i++){
      const angle=t*3.6+i*2.094;
      spark(c,pos-14+Math.sin(angle)*38,ground-122+Math.cos(angle)*8,4,'#fff8ef');
      spark(c,pos-14+Math.sin(angle)*38,ground-122+Math.cos(angle)*8,2.85,'#ffc020');
    }
  } else if(run.y>0){
    c.save();
    c.translate(pos,y);
    c.rotate(-.085*run.vy/956);
    dressedPig(c,0,0,h,'jump');
    c.restore();
  } else if(run.ducking){
    dressedPig(c,pos,y,h,'duck',state.stride*1.14);
  } else {
    const stride=state.stride+offset/132;
    const up=Math.abs(Math.sin(stride*Math.PI*2));
    const squash=1-Math.max(0,1-state.landed/.115)*.07;
    dressedPig(c,pos,y-hop-2.7*up,h*squash,'run',stride);
  }
  for(const poof of state.dust) {
    const f=poof.age/poof.life, size=poof.size*(1-f*.7);
    c.globalAlpha=(1-f)*.9;
    c.fillStyle='#fffbea';
    c.fillRect(poof.x-size*.5,ground-poof.y,size,size);
  }
  c.globalAlpha=1;
}

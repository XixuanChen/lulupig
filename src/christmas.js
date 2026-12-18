// 圣诞雪夜。和普通场景共用像素画布、滚动速度及跑道基线。
function christmasLandscape({windowW,L,layer,box,disk,seg,plus,star,ri,rand,slide}){
  const night=layer(windowW);
  const sky=night.getContext('2d');
  const horizon=sky.createLinearGradient(0,0,0,155);
  ['#191d57','#354b99','#7063b0','#bc81bf','#ffc4b6'].forEach((col,i)=>
    horizon.addColorStop([0,.36,.63,.84,1][i],col));
  box(0,0,windowW,240,horizon);
  const moonX=Math.round(windowW*.235),moonY=40;
  function glow(ctx,x,y,r,color) {
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'#ffde9300');
    box(x-r,y-r,2*r,2*r,light);
  }
  const stars=[];
  for(let i=0;i<windowW*.32;i++){
    const x=ri(0,windowW-1),y=ri(0,98);
    if(Math.hypot(x-moonX,y-moonY)<26)continue;
    if(i%6===0)stars.push({x,y,phase:rand()*6.28});
    else box(x,y,1,1,['#fff4d9','#d3e8ff','#959dec'][i%3]);
  }
  glow(sky,moonX,moonY,55,'#ffe6a578');
  disk(moonX,moonY,20,20,'#ffeaa3');
  disk(moonX-1,moonY-1,19,19,'#fff7c9');
  for(const [x,y,r] of [[-9,-6,3],[6,11,2],[10,6,3],[-5,-10,1],[-12,4,1]])
    disk(moonX+x,moonY+y,r,r,'#ffeeb2');

  const wisps=layer();
  for(let i=0;i<L;i+=ri(47,81)){
    const y=ri(55,94);
    box(i,y,ri(16,40),1,'#e2c3f652');
    for(let j=0;j<4;j++)box(i+ri(-18,36),y+ri(-3,3),ri(4,18),1,'#fcd6e750');
  }

  // 雪山分成暮光照亮的西坡和背光的蓝色东坡。
  const peaks=layer();
  function peak(x,y,w,light,shade,ice,shadow){
    for(let i=-w;i<=w;i++){
      const slope=Math.abs(i)/w;
      // 山体边缘收进林线下，免得循环卷动时出现垂直断面。
      const top=Math.round(y+slope*Math.max(w*.76,149-y)+1.4*Math.sin(i*.32)+.8*Math.cos(i*.6));
      const cap=Math.max(0,Math.round(14-32*slope+Math.sin(i*.43)*3+Math.cos(i*.7)));
      const west=i<0;
      if(top>=166)continue;
      box(x+i,top,1,166-top,west?light:shade);
      if(cap)box(x+i,top,1,cap,west?ice:shadow);
      if(west&&slope>.31)box(x+i,top,1,2,shadow);
      if(i>0&&i%12<6)box(x+i,top+cap,1,Math.round(i*.27),light);
    }
  }
  for(let i=0;i<L;i+=ri(50,87))peak(i,ri(79,109),ri(45,72),'#9d82be','#776cb1','#ffe1da','#dfc1e2');
  for(let i=0;i<L;i+=ri(48,100))peak(i,ri(101,130),ri(38,63),'#7c76bb','#5e64a6','#e0cef4','#a7a4e1');

  const forest=layer();
  for(let row=0;row<2;row++){
    const tint=row?'#465693':'#636bb0';
    for(let x=0;x<L;x+=ri(3,7)){
      const y=Math.round(141+row*8+Math.sin(x/L*Math.PI*12)*6);
      const h=ri(8,23);
      box(x-4,y-2,10,34,tint);
      for(let j=0;j<h;j++){
        const w=Math.floor(j*.23);
        box(x-w,y-h+j,2*w+1,1,tint);
        if(j>h*.52&&j%4===1)box(x-w,y-h+j,w,1,'#b9b8e2');
      }
    }
  }

  const village=layer();
  const town=village.getContext('2d');
  function cottage(x,y,w,h,red) {
    const gable=Math.round(w*.78),left=x-w;
    const wood=red?'#985a78':'#70649e',dark=red?'#613e69':'#444781';
    box(left,y-h,w*2,h,'#393b70');
    box(left+1,y-h,w*2-2,h,wood);
    for(let v=2;v<h;v+=4)box(left+1,y-h+v,w*2-2,1,dark);
    box(x+Math.round(w*.46),y-h-gable,4,gable,dark);
    box(x+Math.round(w*.46)-1,y-h-gable-1,6,2,'#e1e6ff');
    for(let u=-w-3;u<=w+3;u++){
      const top=y-h-gable+Math.round(Math.abs(u)*.75);
      if(Math.abs(u)<w)box(x+u,top,1,y-h-top+2,wood);
      box(x+u,top-3,1,8,dark);
      box(x+u,top-4,1,6,u<0?'#fff5f5':'#c9d7fa');
      box(x+u,top-4,1,2,'#fff8ff');
      if((u+w)%4===0)box(x+u,top+4,1,1,'#ffe69c');
    }
    function windowAt(cx,cy){
      glow(town,cx,cy,11,'#ffaa456b');
      box(cx-3,cy-4,7,9,dark);
      box(cx-2,cy-3,5,7,'#ffad58');
      box(cx-2,cy-3,5,4,'#ffec8d');
      box(cx,cy-3,1,7,wood);box(cx-2,cy,5,1,wood);
      box(cx-4,cy+4,9,1,'#fef4f5');
    }
    if(w>14)windowAt(x,y-h-3);
    windowAt(x-Math.round(w*.6),y-10);
    windowAt(x+Math.round(w*.6),y-10);
    box(x-3,y-12,7,13,dark);box(x-2,y-11,5,4,'#ffd275');
    box(x+1,y-5,1,1,'#ffd587');
    disk(left,y,10,4,'#b7c6ec');disk(x+w,y,9,5,'#dbdef4');
  }
  for(let x=26;x<L;x+=ri(87,129)){
    const y=ri(151,156);
    cottage(x,y,ri(14,23),ri(18,24),true);
    if(ri(0,2)>0)cottage(x+32,y+1,ri(12,16),ri(16,21),false);
  }

  // 树冠上的雪边、彩球和灯串，树脚留在跑道后面。
  const trees=layer();
  const bulbs=[];
  function fir(x,y,h,festive) {
    const s=h/64;
    box(x-3,y-15,7,16,'#3e4468');
    box(x-2,y-15,3,15,'#815164');
    for(let n=0;n<4;n++){
      const cy=y-Math.round((8+12*n)*s),r=Math.round((23-4*n)*s);
      for(let i=-r;i<=r;i++){
        const v=Math.abs(i)/r;
        const ridge=cy-Math.round((1-v)*r*1.18);
        const low=cy+Math.round((1-v)*4+Math.sin(i*.72)*1.2);
        const snow=Math.round((1-v)*4+3+Math.cos(i*.67)*1.5);
        box(x+i,ridge,1,low-ridge+1,'#194564');
        box(x+i,ridge,1,Math.max(1,low-ridge-2),i<0?'#287878':'#226375');
        box(x+i,ridge-2,1,snow+1,'#a5cfe5');
        box(x+i,ridge-3,1,snow,i<0?'#f7f9ff':'#d0e9ff');
      }
      if(!festive)continue;
      for(let i=-r+3;i<=r-3;i++){
        const b=cy+Math.round(1-4*i*i/(r*r));
        box(x+i,b,1,1,'#eabe70');
        if((i+r)%6===0){
          const color=['#ff5965','#ffdd59','#59f9e6','#ff9bd8'][ri(0,3)];
          disk(x+i,b,1,1,color);
          bulbs.push([x+i,b,rand()*6.28]);
        }
      }
    }
    if(festive){
      const v=y-Math.round(61*s);
      star(x,v,5,'#ffb23c');star(x,v,4,'#ffed7c','#fffbdc');
    }
    disk(x,y-1,Math.round(15*s),4,'#bacfea');
    disk(x-3,y-3,Math.round(10*s),3,'#e8f1ff');
  }
  for(let i=24;i<L-20;i+=ri(93,131)){
    fir(i-21,ri(150,155),ri(33,44),false);
    fir(i,157,ri(54,71),true);
    if(ri(0,1))fir(i+23,156,ri(26,39),false);
  }

  // 蓝白积雪与冰棱保持水平，亮色跑道衬出深色轮廓的障碍。
  const snow=layer();
  for(let x=0;x<L;x+=ri(11,20)){
    const r=ri(10,19);
    disk(x,162,r+3,8,'#8c9bd0');
    disk(x,161,r,8,'#d7e5ff');
    disk(x-2,159,r-2,6,'#f6f5ff');
  }
  box(0,160,L,80,'#dcefff');
  box(0,160,L,6,'#fbfbff');
  box(0,168,L,9,'#ecf7ff');
  box(0,204,L,36,'#bcd8f6');
  box(0,213,L,27,'#85a5df');
  box(0,221,L,19,'#6c81be');
  for(let x=0;x<L;x+=ri(3,10)){
    box(x,ri(163,183),ri(2,7),1,'#cfdef7');
    box(x,ri(181,202),ri(3,9),1,'#edfaff');
    box(x,ri(217,239),ri(2,6),2,'#93b8ee');
    if(rand()<.39)plus(x,ri(181,205),'#ffffff');
  }
  for(let x=0;x<L;){
    const w=ri(4,10),height=ri(7,27);
    for(let i=0;i<height;i++){
      const inset=Math.floor(w*i/(2*height));
      box(x+inset,211+i,w-2*inset,1,'#99ccea');
      box(x+inset,211+i,Math.max(1,Math.floor(w/2)-inset),1,'#caeffb');
    }
    x+=w+ri(1,6);
  }
  const drifts=[];
  for(let x=0;x<L;x+=ri(12,23))drifts.push([x,ri(203,208),ri(15,22)]);
  for(const [x,y,r] of drifts)disk(x,y+3,r+1,7,'#a4cef0');
  for(const [x,y,r] of drifts)disk(x,y,r,7,'#edfaff');
  for(const [x,y,r] of drifts)disk(x,y-2,r-1,5,'#fffaff');
  for(let x=20;x<L;x+=ri(63,101)){
    const y=ri(202,209);
    for(const sign of [-1,1]){
      seg(x,y,x+6*sign,y-4,3,'#296477');
      seg(x+4*sign,y-4,x+9*sign,y-4,2,'#238e82');
      box(x+6*sign,y-6,2,5,'#238e82');
      box(x+4*sign,y-5,4,1,'#8bded3');
    }
    disk(x,y,2,2,'#b24368');disk(x+3,y-2,2,2,'#eb415b');box(x+2,y-3,1,1,'#ffeba1');
  }

  // 雪花在角色后方飘落，分层运动，不进入物理系统。
  const flakes=Array.from({length:Math.round(windowW*.35)},(_,i)=>({
    x:rand()*windowW,y:rand()*177,rate:ri(8,22),phase:rand()*6.28,
    drift:ri(6,23)/100,large:i%12===0
  }));
  const surface=layer(windowW);
  const pen=surface.getContext('2d');
  return function paint(scroll,t){
    pen.drawImage(night,0,0);
    for(const s of stars){
      const flicker=Math.sin(2*t+s.phase);
      if(flicker>.72)star(s.x,s.y,2,'#ffeca8','#fff9d3');
      else if(flicker>-.25)plus(s.x,s.y,'#fff2c7');
      else box(s.x,s.y,1,1,'#edecff');
    }
    slide(wisps,scroll*.045+t*.9);
    slide(peaks,scroll*.085);
    slide(forest,scroll*.14);
    slide(village,scroll*.19);
    slide(trees,scroll*.34);
    const shift=Math.round(windowW/2)-Math.round(L/2)-Math.round(scroll*.34);
    for(const [x,y,phase] of bulbs){
      const px=((x+shift)%L+L)%L;
      if(px<windowW && Math.sin(t*3+phase)>.36)box(px,y,1,1,'#fffacd');
    }
    slide(snow,scroll);
    for(const f of flakes){
      const dx=f.x-scroll*f.drift+Math.sin(t*1.6+f.phase)*4;
      const x=(dx%windowW+windowW)%windowW,y=(f.y+f.rate*t)%177;
      if(f.large)plus(x,y,'#faffffce');
      else box(x,y,1,1,f.rate<14?'#e6f2ff94':'#f7ffff');
    }
    return surface;
  };
}

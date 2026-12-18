// 景物按 3 个世界像素一格绘制。各层独立循环，换景时混合整幅画面。
function sheet(w,h){
  const surface=document.createElement('canvas');
  surface.width=w; surface.height=h;
  return surface;
}
const palettes=[
  {
    sky:['#63c9f3','#98e0ff','#d4f6f6','#fffad3'],
    cloud:['#fffef3','#e3f7ff','#c9effc'],far:['#92dcd5','#b1eddf','#cdf4d9'],
    hill:['#6ccbb0','#86dcb0','#a1e5b1','#c4f3b8'],
    wood:['#468e75','#ba7f57','#edac66','#ffda89'],
    leaves:['#4ea776','#67be6c','#89d664','#abe859','#d5f770','#effd91'],
    hedge:['#69bd75','#88d86a','#abe867','#d0f67d'],
    sod:['#a5e757','#baf36d','#d3fa7d','#e2fd95','#83cd53','#64b254','#4a965c'],
    soil:['#c98b51','#edac69','#ffcd82','#e29a58','#ae714f'],
  },{
    sky:['#f6adc7','#ffc7cc','#ffe5c7','#fff8d0'],
    cloud:['#fffdf1','#ffeae4','#ffdad8'],far:['#f3b1c4','#ffc9cb','#ffdfd9'],
    hill:['#d794ba','#eea9c9','#ffc6d3','#ffe7cd'],
    wood:['#bc7397','#cf865d','#edb171','#ffdda0'],
    leaves:['#d77095','#f288a7','#ff9db8','#ffb5c7','#ffd0ce','#ffe4d6'],
    hedge:['#d388b0','#ec9fc2','#ffb6cc','#ffd6db'],
    sod:['#ffb5c2','#ffcacb','#ffddcf','#fff2d8','#fc93ae','#db7098','#be5e84'],
    soil:['#b67668','#d79473','#ffbf93','#c58671','#925565']
  },{
    sky:['#8a8ae0','#b49cf3','#f9c7ee','#ffe0d2'],
    cloud:['#fffbfb','#fce5fb','#ebd7ff'],far:['#b8b2f4','#d9cbff','#efe4ff'],
    hill:['#b09bf1','#c7befa','#e2d5fa','#fff0f5'],
    wood:['#8178d4','#9a8bed','#baa4e9','#e1c6ff'],
    leaves:['#8a81db','#ada0f1','#c6b6ff','#ddcbff','#fae3fe','#fff7fd'],
    hedge:['#b3adf2','#c0c6fc','#d6dcff','#ffecff'],
    sod:['#ccd9ff','#e0eaff','#edf7ff','#fffaff','#b1baf5','#a69dea','#887fcc'],
    soil:['#aa93df','#bfa6f5','#ebc6ff','#b099f3','#8c79cc']
  }
];
function landscape(width,id) {
  const windowW=Math.ceil(width/3), mid=Math.round(windowW/2);
  const L=Math.max(windowW+300,840), origin=Math.round(L/2);
  const pi=Math.PI;
  let seed=5127;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const ri=(a,b)=>a+Math.floor(rand()*(b-a+1));
  // 离屏图层只在创建地图和窗口尺寸变化时生成。
  let c;
  function layer(w=L,h=240) {
    const surface=sheet(w,h);
    c=surface.getContext('2d');
    return surface;
  }
  function box(x,y,w,h,col){
    x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
    c.fillStyle=col;c.fillRect(x,y,w,h);
    if(c.canvas.width===L){
      if(x<0)c.fillRect(x+L,y,w,h);
      if(x+w>L)c.fillRect(x-L,y,w,h);
    }
  }
  function disk(x,y,rx,ry,col){
    x=Math.round(x);y=Math.round(y);rx=Math.round(rx);ry=Math.max(1,Math.round(ry));
    for(let k=-ry;k<=ry;k++){
      const w=Math.round(rx*Math.sqrt(1-(k*k)/((ry+.34)**2)));
      box(x-w,y+k,2*w+1,1,col);
    }
  }
  function seg(x,y,X,Y,w,col){
    let k=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let t=0;t<=k;t++)box(x+(X-x)*t/k,y+(Y-y)*t/k,w,w,col);
  }
  function plus(x,y,col='#fffaff'){
    box(x-1,y,3,1,col);box(x,y-1,1,3,col);
  }
  function star(x,y,r,base,glint){
    for(let j=-r;j<=r;j++){
      const dx=Math.round(r*(1-Math.sqrt(Math.abs(j)/r)));
      box(x-dx,y+j,dx*2+1,1,base);
    }
    if(glint)plus(x,y,glint);
  }

  if(id===Route.holiday){
    return christmasLandscape({windowW,L,layer,box,disk,seg,plus,star,ri,rand,slide});
  }
  const p=palettes[id];
  const sky=layer(windowW);
  const grad=c.createLinearGradient(0,0,0,161);
  p.sky.forEach((col,i)=>grad.addColorStop([0,.44,.8,1][i],col));
  box(0,0,windowW,240,grad);
  if(id===2) {
    const x=mid+Math.round(mid*.24),y=144;
    ['#ffbace','#ffd4c2','#ffebba','#b6efde','#acdeff','#d0beff'].forEach((col,i)=>{
      const r=96-i*4;
      for(let j=-r;j<=r;j++){
        const v=Math.sqrt(r*r-j*j), dv=Math.sqrt(Math.max(0,(r-4)**2-j*j));
        box(x+j,y-Math.round(v),1,Math.round(v)-Math.round(dv)+1,col);
      }
    });
    for(let i=0;i<80;i++){
      const x=ri(2,windowW-3),y=ri(2,100);
      if(i%6===0)star(x,y,ri(2,4),'#fff8bb','#fffefa');
      else box(x,y,1,1,'#ffe8e7');
    }
  } else {
    // 柔黄色的小太阳
    const x=Math.round(windowW*.865),y=43;
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      seg(x+Math.cos(a)*18-1,y+Math.sin(a)*18-1,x+Math.cos(a)*21-1,y+Math.sin(a)*21-1,2,'#fff8b5');
    }
    disk(x,y,14,14,'#fffde0');disk(x,y,13,13,'#ffd775');disk(x,y-1,12,12,'#ffed83');
    box(x-7,y-8,5,1,'#ffffc2');box(x-8,y-7,3,2,'#ffffc2');
  }

  function cloud(x,y,k) {
    const [lit,mid,low]=p.cloud;
    const b=(u,v,w,h,col)=>box(x+u*k,y+v*k,w*k,h*k,col);
    const shapes=[[-27,-2,6,3],[-20,-6,8,8],[-7,-11,11,11],[5,-8,9,9],[16,-5,8,6],[24,-3,5,4]];
    for(const [u,v,w,h] of shapes) disk(x+u*k,y+v*k,k*w,k*h,low);
    b(-34,-2,68,4,low);b(-29,2,55,2,low);
    for(const [u,v,w,h] of shapes)disk(x+u*k,y+(v-1)*k,w*k,h*k,mid);
    for(const [u,v,w,h] of shapes)disk(x+(u-1)*k,y+(v-3)*k,(w-1)*k,(h-2)*k,lit);
    b(-36,-3,68,2,lit);b(-29,-1,37,1,lit);
    b(-24,1,18,1,mid);b(-14,4,30,1,mid);
    b(28,2,11,1,lit);b(-41,1,9,1,lit);b(35,-4,4,1,lit);
    b(-24,-5,4,1,mid);b(10,-7,5,1,mid);b(5,-5,7,1,mid);
    b(-16,-3,8,1,mid);b(-11,-4,6,1,mid);b(0,0,14,1,lit);
  }
  seed=5546;
  const clouds=layer();
  const edge=mid*.79;
  cloud(origin-edge-4,52,1.16);
  cloud(origin+edge+15,84,1.28);
  cloud(origin-mid*.62,80,.55);
  cloud(origin+mid*.48,26,.46);
  cloud(origin-mid*.39,17,.38);
  cloud(origin+mid*.5,99,.59);
  for(const sign of [-1,1])for(let x=mid+47;x<origin-35;x+=115)cloud(origin+x*sign,ri(32,91),ri(7,13)/10);
  for(let i=0;i<L;i+=ri(30,68))cloud(i,ri(119,128),ri(8,13)/10);

  const far=layer();
  // 柔和的雪顶山脉
  function mountain(x,base,w,h){
    const ridge=ri(0,6);
    for(let j=-w;j<=w;j++){
      const a=j/w,v=Math.abs(a);
      const peak=Math.round(base-h*(1-Math.pow(v,1.4))+.7*Math.sin(a*14));
      const snow=Math.round(3+Math.sin(a*13+ridge)*2+Math.cos(a*32+ridge)*1.4+10*(.28-v));
      box(x+j,peak,1,base-peak+1,p.far[0]);
      let light=Math.floor(4+h*.58*Math.max(0,1-Math.abs(a+.39)*2.1));
      box(x+j,peak,1,light,p.far[1]);
      if(v<.4)box(x+j,peak,1,Math.max(0,snow),id===0?'#f5ffed':p.cloud[0]);
      if(v>.36&&a<0)box(x+j,peak,1,2,p.far[2]);
    }
  }
  for(let i=0;i<L;i+=ri(57,95))mountain(i,154,ri(53,89),ri(37,55));
  mountain(origin-mid*.53,151,69,63);
  mountain(origin+mid*.54,154,75,59);
  const hills=layer();
  function bank(level,height,cycles,colors) {
    for(let i=0;i<L;i++) {
      const t=i/L*2*pi;
      const top=Math.round(level+height*(Math.cos(cycles*t)*.67+Math.cos((cycles+2)*t+1.2)*.3+Math.sin(3*t)*.5));
      box(i,top,1,185-top,colors[0]);box(i,top,1,12+Math.round(4*Math.cos(34*t)),colors[1]);
      box(i,top,1,4,colors[2]);
      if(rand()>.76)box(i,top+ri(4,11),ri(1,3),1,colors[2]);
    }
  }
  bank(130,12,7,p.hill);
  if(id!==2) {
    // 远处的松树
    for(let i=0;i<L;i+=ri(3,7)){
      const base=150+Math.round(4*Math.sin(i*.044)),r=ri(6,15);
      for(let j=0;j<r;j++)box(i-Math.floor(j/3),base-r+j,1+2*Math.floor(j/3),1,p.hill[0]);
    }
  }
  bank(146,8,5,[p.hedge[1],p.hedge[2],p.hedge[3]]);
  if(id===1){
    for(let i=0;i<L;i+=ri(38,85)){
      const base=155,r=ri(8,14),y=base-ri(30,56);
      const col=i%2?'#88dcd2':'#ff91a8';
      box(i-2,y,5,base-y,'#e3909d');box(i-1,y,3,base-y,'#fff9e7');
      disk(i,y,r+1,r+1,'#d77995');disk(i,y,r,r,col);
      for(let j=0;j<=95;j++){
        const a=j*.177,u=j*.01*r;
        box(i+u*Math.cos(a)-1,y+u*Math.sin(a)-1,2,2,'#fff9dc');
      }
      box(i-r/2,y-r*.7,3,1,'#fffefc');
    }
  }
  if(id===2)for(let i=0;i<L;i+=ri(39,69))cloud(i,ri(148,165),ri(7,12)/10);

  function tuft(x,y,r,colors){
    const [line,dark,base,light,tip,shine]=colors;
    const lumps=[];
    const ry=Math.round(r*.67);
    for(let i=0;i<13;i++){
      const a=2*pi*i/13;
      lumps.push([x+Math.cos(a)*.73*r,y+Math.sin(a)*.72*ry,r*ri(24,38)*.01]);
    }
    lumps.push([x,y,r*.65]);
    for(const [a,b,j] of lumps)disk(a,b,j+1,j*.89+1,line);
    for(const [a,b,j] of lumps)disk(a,b,j,j*.89,dark);
    for(const [a,b,j] of lumps)disk(a-1,b-2,j-1,j*.83,base);
    for(const [a,b,j] of lumps)if(b<y+ry*.35)disk(a-1,b-2,j*.93,j*.82,light);
    for(const [a,b,j] of lumps)if(b<=y-ry*.18)disk(a-1,b-3,j*.9,j*.75,tip);
    for(let i=0;i<r*1.7;i++){
      const u=ri(-r*.86,r*.86),v=ri(-ry*.85,ry*.74);
      if(u*u/r/r+v*v/ry/ry>.77)continue;
      const col=v<-ry*.38?shine:v<0?tip:v<ry*.37?light:base;
      box(x+u,y+v,ri(2,4),2,col);box(x+u-1,y+v+1,2,2,col);
      if(rand()>.7)box(x+u+4,y+v+2,2,1,col);
    }
  }
  const trees=layer();
  function tree(x,y,s) {
    const [line,bark,wood,shine]=p.wood;
    const k=Math.round(7*s);
    const branch=(u,v,a,b,w,color)=>seg(x+u*s,y+v*s,x+a*s,y+b*s,Math.round(s*w),color);
    branch(-6,-5,-4,-48,11,line);
    branch(-4,-21,-22,-43,6,line);branch(0,-22,19,-43,6,line);
    box(x-k-2,y-5,2*k+4,6,line);
    branch(-5,-6,-3,-48,9,bark);
    branch(-3,-21,-21,-43,4,wood);branch(1,-22,20,-43,4,wood);
    branch(-5,-7,-3,-29,5,wood);branch(-5,-10,-4,-24,1.3,shine);
    tuft(x-17*s,y-42*s,23*s,p.leaves);
    tuft(x+16*s,y-45*s,24*s,p.leaves);
    tuft(x-1*s,y-62*s,29*s,p.leaves);
    for(const [u,v] of [[-31,44],[-15,62],[2,43],[23,49],[11,66],[-6,53]]){
      let a=x+u*s,b=y-v*s;
      if(id===0) {
        box(a-1,b-1,4,4,'#f58463');box(a,b-2,2,6,'#ff8560');
        box(a,b-1,2,1,'#ffdaa1');box(a+1,b-3,1,2,'#9f7551');box(a+2,b-4,2,1,p.leaves[0]);
      } else {
        box(a-1,b,4,2,'#fff7dd');box(a+2,b-1,2,2,'#8ce2df');
      }
    }
  }
  seed=71634;
  if(id!==2){
    tree(origin-mid+66,155,.70);tree(origin+mid-70,151,.62);
    tree(origin-mid+13,159,1.13);tree(origin+mid-14,155,.99);
    for(const sign of [-1,1]){
      for(let i=mid+103;i<origin-48;i+=ri(77,122))tree(origin+i*sign,156,ri(7,11)/10);
    }
  } else {
    for(let i=0;i<L;i+=ri(50,75)) {
      const y=ri(57,99);
      box(i,0,1,y-2,'#fffaed75');
      star(i,y,8,'#ffe599','#fffceb');
      star(i-6,y+11,3,'#fffcea');
    }
  }

  const floor=layer();
  seed=88159;
  function flower(x,y,size,color,leaf){
    box(x,y-4,1,5,leaf);
    box(x-2,y-2,2,1,leaf); box(x+1,y-3,2,1,leaf);
    const v=y-5;
    if(size===1) plus(x,v,color);
    else {box(x-1,v-3,3,7,color);box(x-3,v-1,7,3,color);}
    box(x,v,size,size,color==='#ffeb59'?'#f7a043':'#ffca44');
  }
  const [s1,s2,s3,s4,s5,s6,s7]=p.sod, [e1,e2,e3,e4,e5]=p.soil;
  const [d,m,b,l]=p.hedge;
  for(let i=0;i<L;i+=ri(9,19)){
    const r=ri(9,17);
    disk(i,161,r+2,r-2,d);disk(i,161,r+1,r-3,m);disk(i,159,r,r-6,b);
    disk(i-2,157,r-3,r-8,l);
    for(let j=0;j<5;j++){
      const x=i+ri(-r*.8,r*.8),y=ri(151,160);
      box(x,y,2,1,m);box(x+1,y+1,1,1,m);
    }
  }
  for(let i=0;i<L;i+=ri(6,11)) {
    disk(i,162,ri(6,10),ri(4,8),m);
    disk(i-1,161,ri(5,8),ri(3,5),b);
    if(rand()>.33)flower(i,ri(159,164),1,rand()>.5?'#fffde3':'#ffed73',m);
  }
  box(0,162,L,63,s1);box(0,162,L,6,s3);box(0,163,L,2,s4);
  box(0,168,L,15,s2);
  for(let i=0;i<L;i+=ri(1,4)){
    box(i,ri(159,162),ri(1,3),3,s3);box(i,ri(181,183),ri(1,5),2,s2);
  }
  // 跑道留白，前方草叶与泥土纹理随脚步经过。
  for(let i=0;i<L;i+=ri(3,9)){
    box(i,ri(166,179),ri(1,6),1,rand()>.45?s3:s1);
    box(i,ri(186,210),ri(2,5),1,s2);
    if(rand()>.5)box(i,ri(189,210),ri(1,3),1,s5);
  }
  function blades(x,y,col) {
    box(x,y,2,2,col);box(x-1,y-1,2,2,col);
    box(x+3,y-1,1,2,col);box(x+4,y-2,1,2,col);box(x+6,y,1,1,col);
  }
  for(let i=1;i<L;i+=ri(9,22)){
    const y=ri(184,212);
    blades(i,y,y>203?s5:s2);
    if(rand()>.45) {
      const col=['#ff9293','#fffdf4','#ffeb59'][ri(0,2)];
      if(y<189||Math.abs(i-origin)>54)flower(i+5,y,ri(1,2),col,s6);
    }
  }
  box(0,214,L,26,e2);
  for(let i=0;i<L;i+=ri(4,9)){
    const a=ri(220,239);
    box(i,a,4,2,e4);box(i+1,a-1,2,1,e4);
    if(rand()>.7){box(i+2,a+2,5,2,e3);box(i,a,5,3,e1);}
    box(i+1,ri(221,239),2,1,e3);
  }
  for(let i=0;i<L;){
    let w=ri(4,11),y=ri(216,221);
    for(const [off,col] of [[6,e1],[4,e5],[3,s7],[2,s6],[0,s5],[-2,s1]]){
      box(i,208,w,y-209+off,col);box(i+1,y+off-1,w-2,1,col);
    }
    if(rand()>.42)box(i+1,y,2,2,s2);
    i+=w;
  }
  for(let i=1;i<L;i+=ri(5,17))blades(i,ri(207,214),s3);
  // 两角的花丛
  for(const sign of [-1,1]){
    for(const [off,y,r] of [[-5,221,31],[21,238,34],[52,247,26]]){
      const x=origin+(mid-off)*sign;
      tuft(x,y,r,p.leaves);
      for(let j=-2;j<=2;j++) {
        const u=x+Math.round(r*j*.26),v=y-ri(2,12);
        flower(u,v,ri(1,2),['#fffef3','#ffe14a','#ff8795'][ri(0,2)],p.leaves[1]);
      }
    }
  }
  const surface=layer(windowW);
  function slide(tile,offset) {
    const x=Math.round(mid-origin-offset)%L;
    c.drawImage(tile,x,0);
    if(x>0)c.drawImage(tile,x-L,0);
    if(x+L<windowW)c.drawImage(tile,x+L,0);
  }
  return function paint(scroll,t) {
    c.drawImage(sky,0,0);
    slide(clouds,scroll*.045+t*1.05);
    slide(far,scroll*.085);
    slide(hills,scroll*.18);
    slide(trees,scroll*.34);
    slide(floor,scroll);
    return surface;
  };
}
// 竖屏时延伸天空与地下的像素图层，保留跑道的原始比例。
function tallBackdrop(W,pad,id) {
  const w=Math.ceil(W/3),h=Math.ceil(pad/3);
  const tile=sheet(w,240+h*2),p=tile.getContext('2d');
  const colors=palettes[id];
  const top=colors?.sky[0]??'#191d57',bottom=colors?.soil[1]??'#6c81be';
  const sky=p.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,['#369fef','#e577ae','#6351cb','#0b0f32'][id]);
  sky.addColorStop(1,top);
  p.fillStyle=sky;p.fillRect(0,0,w,h+1);
  const soil=p.createLinearGradient(0,h+240,0,2*h+240);
  soil.addColorStop(0,bottom);soil.addColorStop(1,colors?.soil[0]??'#394888');
  p.fillStyle=soil;p.fillRect(0,h+239,w,h+1);
  for(let i=1;i<h*.65;i++){
    const x=(i*109+i*i*5)%w,y=(i*43+i*i*19)%h;
    p.fillStyle=i%2?'#fff9da44':'#773b511f';
    p.fillRect(x,240+h+y,1+i%4,1+i%2);
    if(i%3===0)spark(p,x,y,1,i%9?'#ffffff77':'#fff');
  }
  if(id!==Route.holiday)for(const [x,y] of [[w*.02,h*.23],[w*.88,h*.7]]){
    p.fillStyle='#ffffffa0';
    for(const [row,length] of [5,8,11,14,18,22].entries())
      p.fillRect(Math.round(x)-length,Math.round(y)+2*row,length*2,2);
  }
  return tile;
}
function world(c,layers,W,run,time,offset,pad=0){
  const {distance,scene:{theme,next,mix}}=run;
  function draw(id,alpha) {
    layers[id]??=landscape(W,id);
    c.globalAlpha=alpha;
    if(pad>0){
      const extra=layers[id].backdrop??=tallBackdrop(W,pad,id);
      c.drawImage(extra,0,-Math.ceil(pad/3)*3,extra.width*3,extra.height*3);
    }
    c.drawImage(layers[id]((distance+offset)/3,time),0,0,Math.ceil(W/3)*3,720);
  }
  c.save();
  c.imageSmoothingEnabled=false;
  draw(theme,1);
  if(mix>0)draw(next,ease(mix));
  c.restore();
}

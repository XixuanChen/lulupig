// 执行最终单页中的脚本。由测试提供帧时间、键盘事件和只记录绘制调用的画布。
const { test }=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const path=require('node:path');
const fs=require('node:fs');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
function start(fps=60,audio={}){
  const frames=[], handlers={}, scores={}, duckHints=new Set(), images=[];
  let now=0;
  const noop=()=>{};
  const on=(key,listener)=>{handlers[key]=listener;};
  const math=Object.create(Math);
  let seed=44;
  math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  function makeCanvas(main=false) {
    const canvas={style:{},addEventListener:on};
    const ctx=new Proxy({
      canvas,
      createLinearGradient(){return {addColorStop:noop};},
      createRadialGradient(){return {addColorStop:noop};},
      fillText(text){if(text.includes('蹲下'))duckHints.add(now);},
      drawImage(img,...args) {
        if(!img||!args.every(Number.isFinite))throw Error('无效精灵或绘制坐标');
        if(main===true)images.push({img,x:args[0],w:args[2],h:args[3]});
      }
    },{get:(o,k)=>o[k]??noop});
    canvas.getContext=()=>ctx;
    return canvas;
  }
  const els={
    ...audio,
    'canvas':makeCanvas(true), '#hint':{classList:{add:noop}},
    '#again':{hidden:true,addEventListener:on}
  };
  const sandbox={
    Math:math,requestAnimationFrame:f=>frames.push(f),Path2D:class{},setTimeout:noop,clearTimeout:noop,
    window:{addEventListener:on},innerWidth:1366,innerHeight:768,devicePixelRatio:1.5,
    document:{createElement:makeCanvas,querySelector:sel=>els[sel],addEventListener:on,body:{style:{setProperty:noop}}},
    localStorage:{getItem:k=>scores[k],setItem:(k,v)=>{scores[k]=v;}}
  };
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const game=vm.runInNewContext(script+'\ngame',sandbox);
  function stepFrame(n=1) {
    for(let i=0;i<n;i++) {
      assert.equal(frames.length,1);
      images.length=0;
      frames.shift()(now+=1000/fps);
    }
  }
  return {game,frames,handlers,stepFrame,button:els['#again'],scores,duckHints,images,document:sandbox.document,
    down:held=>handlers[held?'keydown':'keyup']({code:'ArrowDown',key:'ArrowDown',preventDefault:noop}),
    press:(repeat=false)=>handlers.keydown({code:'Space',repeat,preventDefault:noop})};
}
test('单页只在开局手势后播放，切到后台暂停，结算停止，点击重开从头播放',()=>{
  const song={paused:true,starts:[],duration:60,volume:1,
    play(){this.paused=false;this.starts.push(this.currentTime);return Promise.resolve();},
    pause(){this.paused=true;}};
  const {press,handlers,stepFrame,button,document}=start(60,{'#normalMusic':song});
  stepFrame(3);
  assert.deepEqual(song.starts,[]);
  press();
  assert.deepEqual(song.starts,[0]);
  stepFrame(65);
  assert.ok(song.volume>0);
  song.currentTime=1;
  document.hidden=true;
  handlers.visibilitychange();
  assert.ok(song.paused);
  document.hidden=false;
  handlers.visibilitychange();
  assert.deepEqual(song.starts,[0,1]);
  song.currentTime=3;
  for(let i=0;i<300&&button.hidden;i++)stepFrame();
  assert.ok(song.paused);
  assert.equal(song.volume,0);
  handlers.click();
  assert.deepEqual(song.starts,[0,1,0]);
});
test('触屏轻点开跑，左半屏按住趴下、松开或取消恢复，右半屏跳跃',()=>{
  const {game,handlers,stepFrame}=start();
  const tap=(x,id)=>handlers.pointerdown({pointerType:'touch',button:0,pointerId:id,clientX:x});
  tap(300,1);
  assert.equal(game.mode,'enter');
  stepFrame(65);
  tap(150,2);
  assert.ok(game.run.ducking);
  handlers.pointerup({pointerId:3});
  assert.ok(game.run.ducking);
  handlers.pointercancel({pointerId:2});
  assert.ok(!game.run.ducking);
  tap(170,4);
  handlers.pointerup({pointerId:4});
  assert.ok(!game.run.ducking);
  tap(870,5);
  stepFrame(3);
  assert.ok(game.run.y>0);
});
test('离线单页内嵌最新版角色绘制、障碍和玩法脚本，无外部依赖',()=>{
  assert.doesNotMatch(html,/<(?:script|link|img)[^>]+(?:src|href)=["'](?!data:)/i);
  assert.doesNotMatch(html,/\{\{(pig|game)\}\}|@import\s|\bfetch\s*\(/);
  const src=path.resolve(__dirname,'../src');
  for(const file of fs.readdirSync(src).filter(name=>name.endsWith('.js'))) {
    const script=fs.readFileSync(path.join(src,file),'utf8').replace(/\r\n/g,'\n');
    assert.ok(html.includes(script.trim()),file+' 尚未打包进单页');
  }
});
test('招手、转身、跳跃、结算和连续重开不会叠加动画循环',()=>{
  for(const fps of [30,60,144]){
    const {game,button,scores,stepFrame,handlers,press,frames}=start(fps);
    stepFrame(2*fps);
    assert.equal(game.mode,'start');
    press();
    stepFrame(Math.floor(.4*fps));
    assert.equal(game.mode,'enter');
    stepFrame(fps);
    assert.equal(game.mode,'run');
    press(true);
    stepFrame(1);
    assert.equal(game.run.y,0);
    press();
    stepFrame(Math.round(fps*.36));
    assert.ok(game.run.y>171);
    for(let i=0;i<4;i++){
      for(let j=0;j<fps*4&&button.hidden;j++)stepFrame();
      assert.equal(game.mode,'over');
      assert.equal(game.run.score,29);
      assert.equal(button.hidden,false);
      assert.equal(frames.length,0);
      assert.equal(Object.values(scores)[0],'29');
      handlers.resize();
      if(i%2)press();else handlers.click();
      assert.equal(game.run.score,0);
      assert.equal(button.hidden,true);
      assert.equal(frames.length,1);
    }
  }
});
test('松开方向键、窗口失焦和重新开始都会解除趴跑',()=>{
  const {game,stepFrame,press,down,handlers,button}=start(30);
  press();
  stepFrame(36);
  down(true);
  stepFrame();
  assert.equal(game.run.ducking,true);
  down(false);
  stepFrame();
  assert.equal(game.run.ducking,false);
  down(true);
  handlers.blur();
  stepFrame();
  assert.equal(game.run.ducking,false);
  down(true);
  for(let i=0;i<120&&button.hidden;i++)stepFrame();
  assert.equal(button.hidden,false);
  press();
  stepFrame(2);
  assert.equal(game.run.ducking,false);
  assert.equal(game.run.score,0);
});
test('四张地图的地面和飞行图案各有十二种，实际绘制数量和碰撞位置一致',()=>{
  const {game,stepFrame,press,images}=start();
  press();
  stepFrame(70);
  const sprites=new Set(), ground=new Set();
  for(let theme=0;theme<4;theme++){
    const run=game.run;
    const parts=run.constructor.sizes.map(([w,h],type)=>({w,h,type,dx:type*100}));
    const row={theme,parts,x:600};
    run.obstacles=[row];
    stepFrame();
    for(const part of parts){
      const drawn=images.filter(pic=>pic.w===part.w&&pic.h===part.h);
      assert.equal(drawn.length,1);
      assert.ok(Math.abs(drawn[0].x + part.w/2 - (row.x+part.dx))<.01);
      ground.add(drawn[0].img);
    }
    for(let count=1;count<=3;count++){
      const flight={x:700,...run.flightGroup(theme),intro:false};
      run.obstacles=[flight];
      game.t=0; // 在同一动画相位比较队首，防止将扇翅的下一帧当成另一种图案。
      stepFrame();
      const unit=flight.birds[0];
      const drawn=images.filter(pic=>pic.w===unit.w&&pic.h===unit.h);
      assert.equal(drawn.length,count);
      for(const [i,pic] of drawn.entries()){
        assert.ok(Math.abs(pic.x+pic.w/2-(flight.x+flight.birds[i].dx))<.01);
      }
      sprites.add(drawn[0].img);
    }
  }
  assert.equal(ground.size,12);
  assert.equal(sprites.size,12);
});
for(const holiday of [false,true])test((holiday?'保底雪夜后再次抽中':'保底雪夜后未抽中')+'，低空障碍只在首次出现时短暂提示',()=>{
  const {game,stepFrame,press,down,duckHints,images}=start(30);
  let rolls=0;
  game.run=new game.run.constructor(game.W,()=>holiday&&rolls++===0 ? 0 : .99);
  press();
  let flights=0, hintsAfterFirst=0;
  const order=[];
  // 两种抽签结果都要先在 1000 分必进雪夜，离开后跑三张普通地图。
  for(let i=0;i<30*220;i++){
    const run=game.run;
    const low=run.obstacles.some(o=>o.air&&o.x+o.span>run.x-150&&o.x-run.x<=run.speed*.36);
    if(low!==run.ducking){
      down(low);
      if(low)flights++;
      else if(flights===1)hintsAfterFirst=duckHints.size;
    }
    const next=run.obstacles.find(o=>o.x>run.x);
    if(next&&!next.air&&next.x-run.x<=run.speed*.36&&run.y===0)press();
    stepFrame();
    assert.equal(run.dead,false);
    const {theme,mix}=run.route.at(run.distance/44);
    if(order.at(-1)!==theme){
      if(theme===3&&order.length===5)assert.equal(run.score,1000);
      order.push(theme);
    }
    const layers=images.filter(pic=>pic.h===720);
    assert.equal(layers.length,mix>0?2:1);
    if(run.score<500)assert.equal(duckHints.size,0);
    if(order.length===10)break;
  }
  assert.deepEqual(order,[0,1,2,0,1,3,2,0,1,holiday?3:2]);
  assert.ok(flights>=2);
  assert.ok(hintsAfterFirst>0);
  assert.equal(duckHints.size,hintsAfterFirst);
  assert.equal(game.layers.filter(Boolean).length,4);
});

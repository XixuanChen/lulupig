// node --test tests/run.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const code = fs.readFileSync(path.join(__dirname, '../src/run.js'), 'utf8');
const dt = 1 / 120;

function makeRun(width, random, roll) {
  let seed = 42;
  const math = Object.create(Math);
  math.random = random ?? (() => (seed = seed * 16807 % 2147483647) / 2147483647);
  const Run = vm.runInNewContext(code + '\nRun', { Math: math });
  return new Run(width, roll);
}

test('跑完三张普通地图才有一次雪夜机会，预取和回看都不会重复抽签',()=>{
  let draws=0;
  const run=makeRun(1920,undefined,()=>{draws++;return 0;});
  const route=run.route;
  for(const [score,theme] of [[0,0],[200,1],[209,1],[400,2],[559,2]]){
    assert.equal(route.at(score).theme,theme);
    assert.equal(draws,0);
  }
  assert.equal(route.themeAt(608),3);
  assert.equal(draws,1);
  const end=route.sections[3].end;
  for(const width of [680,1920,1280]){
    run.resize(width);
    for(const score of [560,570,579.9,580,590,599.99]){
      const {theme,next,mix}=route.at(score);
      assert.equal(theme,2);
      assert.equal(next,3);
      assert.ok(Math.abs(mix-(score-560)/40)<1e-9);
      assert.equal(route.themeAt(score),score<580?2:3);
    }
    assert.equal(route.themeAt(end-20.1),3);
    assert.equal(route.themeAt(end-20),0);
    assert.equal(route.at(end+200).theme,1);
    assert.equal(route.at(end+400).theme,2);
    assert.equal(draws,1);
  }
  assert.equal(route.themeAt(end+600),3);
  assert.equal(draws,2);
  assert.equal(route.themeAt(600),3);
  assert.equal(draws,2);
});

test('只有抽中后才减半，未中保持原概率，新一局恢复到 30%',()=>{
  // 等于阈值时未中，下一轮略低于同一阈值才命中。
  const rolls=[.30,.29999,.15,.14999,.075,.07499,.0375,.03749];
  let draws=0;
  const route=makeRun(680,undefined,()=>rolls[draws++]).route;
  let start=0;
  for(let i=0;i<rolls.length;i++){
    for(let theme=0;theme<3;theme++){
      assert.equal(route.at(start+200*theme).theme,theme);
      assert.equal(draws,i);
    }
    start+=600;
    const hit=i%2===1;
    assert.equal(route.at(start).theme,hit?3:0);
    assert.equal(draws,i+1);
    if(hit)start=route.sections.at(-1).end;
    assert.equal(route.at(start).theme,0);
    assert.equal(draws,i+1);
  }
  const fresh=makeRun(680,undefined,()=>.29);
  assert.equal(fresh.route.at(600).theme,3);
});

test('在不同速度进入雪夜，两次切歌之间均有约 110 秒游戏时间',()=>{
  for(const first of [0,1,2,3,4,5]){
    let rolls=0;
    const run=makeRun(680,undefined,()=>rolls++===first?0:1);
    run.nextDistance=Infinity;
    let entered,exited;
    for(let i=0;i<120*300;i++){
      const snowy=run.route.themeAt(run.distance/44)===3;
      if(snowy)entered??=i;
      if(!snowy&&entered!=null){exited=i;break;}
      run.step(dt);
    }
    const seconds=(exited-entered)*dt;
    assert.ok(Math.abs(seconds-110)<.04,'第 '+(first+1)+' 轮普通地图后持续 '+seconds+' 秒');
  }
});

test('前 500 分保持原速，随后加速到 1300 分封顶，地图不影响计分与跑速', () => {
  for (const roll of [() => 0, () => .99]) {
    const run = makeRun(1280, undefined, roll);
    run.nextDistance = Infinity;
    let previous = 0;
    for (let i = 0; i < 120 * 95; i++) {
      const before = run.distance;
      run.route.at(before / 44);
      const expected=run.speed;
      if(before<=500*44)assert.equal(expected,440+before/120);
      else if(before<1300*44)assert.ok(expected>previous && expected<1120);
      else assert.equal(expected,1120);
      if(run.score===900)assert.ok(expected>870);
      assert.ok(run.speed >= previous);
      previous = run.speed;
      run.step(dt);
      assert.ok(Math.abs(run.distance - before - expected * dt) < 1e-9);
      assert.equal(run.score, Math.floor(run.distance / 44));
    }
    assert.ok(run.score > 1300);
    assert.equal(run.speed, 1120);
  }
});

test('满速时地面障碍间隔收紧到 0.87～1.21 秒，并为完整的一跳保留余量',()=>{
  for(const roll of [0,.5,.999999]){
    const run=makeRun(680,()=>roll);
    run.distance=run.nextDistance=1300*44;
    run.flights=1;
    run.spawn();
    assert.equal(run.obstacles.length,1);
    assert.ok(!run.obstacles[0].air);
    const seconds=(run.nextDistance-run.distance)/run.speed;
    assert.ok(Math.abs(seconds-(.87+roll*.34))<1e-8);
    assert.ok(seconds>2*.365+.13);
  }
});

test('单跳、落地与再次起跳', () => {
  const run = makeRun(1200);
  assert.equal(run.jump(), true);
  assert.equal(run.jump(), false);
  let peak = 0;
  for (let i = 1; i <= 88; i++) {
    run.step(dt);
    peak = Math.max(peak, run.y);
    if (i < 88) assert.equal(run.jump(), false);
  }
  assert.ok(Math.abs(peak - 175) < 0.01);
  assert.equal(run.y, 0);
  assert.equal(run.jump(), true);
});

test('按住才会趴下，空中按下要落地才生效，趴下时不能起跳', () => {
  const run = makeRun(1200);
  run.duck(true);
  assert.equal(run.ducking, true);
  assert.equal(run.jump(), false);
  run.duck(false);
  assert.equal(run.ducking, false);
  assert.equal(run.jump(), true);
  for (let i = 0; i < 25; i++) run.step(dt);
  run.duck(true);
  assert.equal(run.ducking, false);
  for (let i = 25; i < 88; i++) run.step(dt);
  assert.equal(run.y, 0);
  assert.equal(run.ducking, true);
  run.duck(false);
  assert.equal(run.jump(), true);
});

test('缩放保留相对距离，不跳约三秒撞到第一处障碍，碰撞后冻结', () => {
  const run = makeRun(1600);
  run.step(dt);
  const offset = run.obstacles[0].x - run.x;
  run.resize(800);
  assert.equal(run.x, 144);
  assert.ok(Math.abs(run.obstacles[0].x - run.x - offset) < 1e-8);
  for (let i = 0; i < 400; i++) run.step(dt);
  assert.ok(run.dead);
  assert.equal(run.score, 29);
  const frozen = JSON.stringify(run);
  assert.equal(run.jump(), false);
  run.step(dt);
  assert.equal(JSON.stringify(run), frozen);
});

test('首组低空障碍只能趴下躲过，直跑和正常起跳都会撞到', () => {
  for (const move of ['run', 'jump', 'duck']) {
    const run = makeRun(1280);
    let flight, acted = false;
    for (let i = 0; i < 120 * 65 && !run.dead; i++) {
      const next = run.obstacles.find(o => o.x > run.x);
      if (next && next.x - run.x <= run.speed * .365) {
        if (!next.air) run.jump();
        else if (!acted) {
          assert.ok(run.score >= 500);
          flight = next;
          acted = true;
          if (move === 'jump') assert.equal(run.jump(), true);
          if (move === 'duck') run.duck(true);
        }
      }
      run.step(dt);
      if (flight && flight.x + flight.span < run.x - 150) break;
    }
    assert.ok(acted, '应遇到第一组飞行障碍');
    assert.equal(run.dead, move !== 'duck', move);
    if (move === 'duck') {
      assert.ok(flight.x + flight.span < run.x - 150);
      run.duck(false);
      assert.equal(run.ducking, false);
    }
  }
});

test('横向队列只有趴到最后一只通过才安全，之后仍有时间起跳', () => {
  for (const count of [1, 2, 3]) {
    for (const move of ['run', 'jump', 'early', 'duck']) {
      // 在最窄窗口以最高速度、最短间隔遇到指定长度的队列。
      const run = makeRun(680, () => 0);
      run.distance = 1500 * 44;
      run.nextDistance = run.distance + run.speed * .365;
      run.flightWidths = [count];
      run.spawn();
      const flight = run.obstacles[0];
      const {birds, span} = flight;
      assert.equal(birds.length, count);
      assert.equal(birds[0].dx, 0);
      assert.equal(span, birds.at(-1).dx);
      assert.equal(flight.w, span + birds.at(-1).w);
      for (const [i, bird] of birds.entries()) {
        assert.equal(bird.alt, birds[0].alt);
        assert.equal(bird.variant, flight.variant);
        if (i) assert.ok(bird.dx - birds[i-1].dx >= bird.w);
      }
      if (move === 'jump') assert.equal(run.jump(), true);
      if (move === 'early' || move === 'duck') run.duck(true);
      let jumped = false, released = false;
      for (let i = 0; i < 120 * 3 && !run.dead; i++) {
        const tail = flight.x + span - run.x;
        if (!released && move === 'early' && tail <= 0) {
          // 三只时队首已经离开画面，队尾仍要参与碰撞。
          assert.ok(run.obstacles.includes(flight));
          run.duck(false);
          released = true;
        }
        if (!released && move === 'duck' && tail < -150) {
          run.duck(false);
          released = true;
        }
        const next = run.obstacles.find(o => !o.air);
        if (released && next && !jumped && next.x-run.x < run.speed * .365) {
          assert.ok(next.x-run.x > run.speed * .34);
          jumped = run.jump();
        }
        run.step(dt);
        if (jumped && run.y === 0) break;
      }
      assert.equal(run.dead, move !== 'duck', count + '只，动作 ' + move);
      if (move === 'early') assert.ok(released);
      if (move === 'duck') assert.ok(released && jumped && run.y === 0);
    }
  }
});

test('四张地图的极限间隔长跑可连续通过单个、双联、三联和低空障碍', () => {
  const counts = new Set();
  const skies = Array.from({length:4}, () => ({variants:new Set(), sizes:new Set()}));
  const ground = new Set();
  for (const width of [680, 800, 1280, 1920]) {
    for (const [random, draw] of [
      [undefined, .99],
      [undefined, 0],
      [() => 0, 0],
      [() => .99999, .99]
    ]) {
      const run = makeRun(width, random, () => draw);
      const seen = new Set();
      let jumps = 0, flights = 0;
      for (let i = 0; i < 120 * 130; i++) {
        if (run.score < 500) assert.ok(!run.obstacles.some(o => o.air));
        const low = run.obstacles.find(o => o.air && o.x + o.span >= run.x - 150 && o.x - run.x <= run.speed * .32);
        if (low && !run.ducking) {
          const at = (run.distance + low.x - run.x) / 44;
          assert.equal(low.theme, run.route.themeAt(at));
          skies[low.theme].variants.add(low.variant);
          skies[low.theme].sizes.add(low.birds.length);
          flights++;
          run.duck(true);
          assert.equal(run.ducking, true);
        } else if (!low && run.ducking) run.duck(false);
        const o = run.obstacles.find(o => o.x > run.x);
        if (o && !o.air) {
          // 越宽的组合需要越准确的起跳时机。
          const margin = o.parts.length > 1 ? .065 : .1;
          const lead = .365 + (jumps % 2 ? margin : -margin);
          if (o.x - run.x < run.speed * lead && run.jump()) {
            const at = (run.distance + o.x - run.x) / 44;
            assert.equal(o.theme, run.route.themeAt(at));
            const parts = o.parts;
            counts.add(parts.length);
            for (const part of parts) {
              seen.add(o.theme + '-' + part.type);
              ground.add(o.theme + '-' + part.type);
            }
            if (parts.length > 1) assert.ok(o.w > 100);
            jumps++;
          }
        }
        run.step(dt);
        assert.ok(!run.dead, '碰撞分数 ' + run.score);
      }
      assert.equal(run.speed, 1120);
      assert.ok(run.score > 1800 && jumps + flights > 60);
      if (!random) {
        if (draw > .3) assert.equal(seen.size, 9);
        assert.ok(flights > 1);
      }
    }
  }
  assert.deepEqual(counts, new Set([1, 2, 3]));
  assert.equal(ground.size, 12);
  for (const {variants, sizes} of skies) {
    assert.deepEqual(variants, new Set([0, 1, 2]));
    assert.deepEqual(sizes, new Set([1, 2, 3]));
  }
});

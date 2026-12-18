const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

const code = ['run', 'display', 'music'].map(name =>
  fs.readFileSync(path.join(__dirname, '../src', name + '.js'), 'utf8')
).join('\n');
const { Run, Route, GameMusic } = vm.runInNewContext(code + '\n({Run,Route,GameMusic})', {makeTitle() {}});
const firstSnow = 1000;

function track() {
  return {
    volume: 1, duration: 240, currentTime: 0, loop: false, paused: true, starts: [],
    play() { this.starts.push(this.currentTime); this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; },
    get gain() { return this.paused ? 0 : this.volume; }
  };
}

function setup(roll = () => 0) {
  const normal = track(), holiday = track();
  const music = new GameMusic(normal, holiday);
  const game = {mode: 'run', phase: 2, run: new Run(1280, roll)};
  function at(score) {
    game.run.distance = score * 44;
    music.update(game);
    assert.ok(!normal.gain || !holiday.gain, '两首歌不能同时出声');
  }
  music.start();
  return {normal, holiday, music, game, at};
}

test('普通地图间换景不重播，也不改变音量', () => {
  const {normal, at} = setup(() => .99);
  assert.deepEqual(normal.starts, [0]);
  at(120);
  const gain = normal.gain;
  assert.ok(gain > 0);
  normal.currentTime = 14;
  for (const score of [180,195,200,201,220,400,600,800,980]) {
    at(score);
    assert.equal(normal.gain, gain);
    assert.equal(normal.currentTime, 14);
  }
  assert.equal(normal.starts.length, 1);
});

test('首次到 1000 分才切入圣诞曲，不用抽签', () => {
  const {normal,holiday,at}=setup(()=>assert.fail('首次雪夜不应抽签'));
  at(999.99);
  assert.ok(!normal.paused && holiday.paused);
  assert.deepEqual(holiday.starts,[]);
  at(firstSnow);
  assert.ok(normal.paused && !holiday.paused);
  assert.equal(holiday.gain,0);
  assert.deepEqual(holiday.starts,[0]);
});

test('首次雪夜后再跑三张普通地图，抽中时两首曲目在静音处切换并各自续播', () => {
  const {normal, holiday, game, at} = setup();
  const {route} = game.run;
  const {sections} = route;
  // 预取到第二次圣诞，地图长度由实际路线决定，预取不能影响当前音乐。
  for (let i=0;i<9;i++) route.themeAt(sections[i].end);
  assert.deepEqual(Array.from(sections,s=>s.theme),[0,1,2,0,1,Route.holiday,2,0,1,Route.holiday]);
  assert.equal(sections[4].end,firstSnow);
  for (const score of [0,200,400,600,800]) at(score);
  assert.deepEqual(normal.starts, [0]);
  assert.deepEqual(holiday.starts, []);
  function transition(end, from, to, seek) {
    at(end - Route.fade / 2);
    const before = from.gain;
    at(end - Route.fade / 4);
    assert.ok(from.gain > 0 && from.gain < before);
    assert.ok(to.paused);
    at(end);
    assert.equal(from.paused, true);
    assert.equal(to.paused, false);
    assert.ok(to.gain < 1e-10);
    assert.equal(to.starts.at(-1), seek);
    at(end + Route.fade / 4);
    const rising = to.gain;
    assert.ok(rising > 0);
    at(end + Route.fade / 2);
    assert.ok(to.gain > rising);
  }
  normal.currentTime = 47.25;
  transition(sections[4].end, normal, holiday, 0);
  holiday.currentTime = 109.8;
  transition(sections[5].end, holiday, normal, 47.25);
  at(sections[6].end);
  at(sections[7].end);
  normal.currentTime = 71;
  transition(sections[8].end, normal, holiday, 109.8);
  assert.deepEqual(holiday.starts, [0,109.8]);
  assert.deepEqual(normal.starts, [0,47.25]);
});

test('切到后台暂停，回到前台仅恢复当前曲目', () => {
  const {normal, holiday, music, at} = setup();
  at(firstSnow + 5);
  holiday.currentTime = 5;
  music.visibility(true);
  assert.ok(normal.paused && holiday.paused);
  music.visibility(false);
  assert.ok(normal.paused && !holiday.paused);
  assert.equal(holiday.currentTime, 5);
  assert.deepEqual(holiday.starts,[0,5]);
});

test('换歌途中撞击从当前音量淡出，结算保持静音，重开后两首曲目都从头播放', () => {
  const {normal, holiday, music, game, at} = setup();
  normal.currentTime = 16;
  at(firstSnow + Route.fade / 4);
  holiday.currentTime = .75;
  const before = holiday.gain;
  assert.ok(before>0);
  game.mode = 'over';
  game.phase = 0;
  music.update(game);
  assert.ok(holiday.gain <= before);
  game.phase = .18;
  music.update(game);
  assert.ok(holiday.gain > 0 && holiday.gain < before);
  game.phase = .38;
  music.update(game);
  assert.ok(normal.paused && holiday.paused);
  music.visibility(true);
  music.visibility(false);
  assert.ok(normal.paused && holiday.paused);
  game.mode = 'run';
  game.run = new Run(1280, () => 0);
  music.start();
  assert.ok(!normal.paused && holiday.paused);
  assert.equal(normal.starts.at(-1), 0);
  at(firstSnow);
  assert.deepEqual(holiday.starts, [0,0]);
});

test('没有音源仍能开跑、换图和结算', () => {
  const music = new GameMusic(null, null);
  const game = {mode: 'run', phase: 2, run: new Run(1280, () => 0)};
  music.start();
  game.run.distance = (firstSnow + 5) * 44;
  music.update(game);
  music.visibility(true);
  music.visibility(false);
  music.update({...game, mode: 'over', phase: .38});
});

test('正式版完整内嵌两首 M4A，移除指定起播位置的属性', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.ok(!html.includes('data-cue'), '正式版仍有旧的起播位置属性');
  const tracks = html.match(/<audio\b[^>]*>/g) || [];
  for (const name of ['normal', 'holiday']) {
    const tag = tracks.find(s => s.includes('id="' + name + 'Music"'));
    const data = tag?.match(/\bsrc="data:audio\/mp4;base64,([^"]+)"/)?.[1];
    assert.ok(data, name + ' 缺少内嵌的 M4A 音频');
    const expected = {
      normal:'99335f3bcd61407b1cb03f81f8d46762f0487ce2fedffaafda834de7bf124363',
      holiday:'2ca770f73abfec8e30f137bb078cce053b115a19c658d58c7027bd5efd316f25'
    };
    const digest = createHash('sha256').update(data,'base64').digest('hex');
    assert.equal(digest,expected[name], name + ' 与原文件不一致');
  }
});

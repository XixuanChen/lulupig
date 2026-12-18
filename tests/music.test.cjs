const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

const code = ['run', 'display', 'music'].map(name =>
  fs.readFileSync(path.join(__dirname, '../src', name + '.js'), 'utf8')
).join('\n');
const { Run, GameMusic } = vm.runInNewContext(code + '\n({Run,GameMusic})', {makeTitle() {}});
const cue = 81.25;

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
  const music = new GameMusic(normal, holiday, cue);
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
  for (const score of [160, 175, 180, 195, 201, 380, 580]) {
    at(score);
    assert.equal(normal.gain, gain);
    assert.equal(normal.currentTime, 14);
  }
  assert.equal(normal.starts.length, 1);
});

test('进出圣诞都先淡出后淡入，普通曲续播，每次进入圣诞都从副歌开始', () => {
  const {normal, holiday, game, at} = setup();
  game.run.route.themeAt(810); // 预取远处障碍不能影响当前音乐
  function transition(end, from, to, seek) {
    at(end - 40);
    const before = from.gain;
    at(end - 30);
    assert.ok(from.gain > 0 && from.gain < before);
    at(end - 20);
    assert.equal(from.paused, true);
    assert.equal(to.gain, 0);
    assert.equal(to.starts.at(-1), seek);
    at(end - 10);
    const rising = to.gain;
    assert.ok(rising > 0);
    at(end);
    assert.ok(to.gain > rising);
  }
  normal.currentTime = 16;
  transition(200, normal, holiday, cue);
  holiday.currentTime = cue + 24;
  transition(600, holiday, normal, 16);
  normal.currentTime = 31;
  transition(800, normal, holiday, cue);
});

test('切到后台暂停，回到前台仅恢复当前曲目', () => {
  const {normal, holiday, music, at} = setup();
  at(205);
  holiday.currentTime = cue + 5;
  music.visibility(true);
  assert.ok(normal.paused && holiday.paused);
  music.visibility(false);
  assert.ok(normal.paused && !holiday.paused);
  assert.equal(holiday.currentTime, cue + 5);
});

test('换歌途中撞击从当前音量淡出，结算保持静音，重开从普通曲开头播放', () => {
  const {normal, holiday, music, game, at} = setup();
  normal.currentTime = 16;
  at(190);
  const before = holiday.gain;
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
  music.start();
  assert.ok(!normal.paused && holiday.paused);
  assert.equal(normal.starts.at(-1), 0);
});

test('没有音源仍能开跑、换图和结算', () => {
  const music = new GameMusic(null, null, cue);
  const game = {mode: 'run', phase: 2, run: new Run(1280, () => 0)};
  music.start();
  game.run.distance = 205 * 44;
  music.update(game);
  music.visibility(true);
  music.visibility(false);
  music.update({...game, mode: 'over', phase: .38});
});

test('正式版完整内嵌两首 M4A，普通曲从头播放，圣诞曲从副歌切入', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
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
    const start = Number(tag.match(/\bdata-cue="([^"]+)"/)?.[1]);
    if (name === 'normal') assert.equal(start, 0);
    else assert.ok(start >= 82 && start <= 85, '圣诞曲切入时间不在副歌附近');
  }
});

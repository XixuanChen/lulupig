// node build.cjs   在项目根目录重建离线单页
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'src',name),'utf8').replace(/\r\n/g,'\n');
const scripts = ['run','scenery','christmas','type','lulu','obstacles','display','music','main']
  .map(s => read(s+'.js')).join('\n');

// 本地音频和游戏脚本一起内嵌，双击单页时无需访问网络。
const formats={mp3:'mpeg',m4a:'mp4',ogg:'ogg',wav:'wav',flac:'flac'};
const preview=process.argv.includes('--preview')?require('./music/preview.cjs'):null;
const output=path.join(__dirname,preview?'music-preview.html':'index.html');
// 仓库只保留单页中的音频。没有本地原件时，重新构建沿用单页中的录音。
let previous;
function audio(name,cue=0,level=.55) {
  let format='wav', data;
  if(preview){
    data=preview[name]();
    cue=0;
    level=.55;
  }else{
    const dir=path.join(__dirname,'music');
    const ext=Object.keys(formats).find(e=>fs.existsSync(path.join(dir,name+'.'+e)));
    if(ext){
      format=formats[ext];
      data=fs.readFileSync(path.join(dir,name+'.'+ext));
    }else{
      previous??=fs.existsSync(output)?fs.readFileSync(output,'utf8'):'';
      const embedded=previous.match(new RegExp('id="'+name+'Music"[^>]*src="data:audio/([a-z0-9]+);base64,([A-Za-z0-9+/=]+)"'));
      if(!embedded)throw new Error('缺少 '+name+' 音频，请恢复 index.html 或放入 music/ 目录');
      format=embedded[1];
      data=Buffer.from(embedded[2],'base64');
    }
  }
  return `<audio hidden id="${name}Music" preload="auto" data-cue="${cue}" data-level="${level}" src="data:audio/${format};base64,${data.toString('base64')}"></audio>`;
}
// 这份圣诞录音的快节奏副歌约在 1:24.6 进入，留一秒淡入，补偿两首录音的响度差。
const music=[audio('normal'),audio('holiday',83.6,.7)].join('\n');
const html = read('index.template.html')
  .replace('{{music}}', () => music)
  .replace('{{game}}', () => scripts);
fs.writeFileSync(output,html);

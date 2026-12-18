// 换图前半段把旧曲降至静音，中点换曲，后半段再恢复音量。
class GameMusic {
  constructor(normal,holiday,cue=0) {
    this.normal=normal;
    this.holiday=holiday;
    this.cue=cue;
    this.current=null;
    this.hidden=false;
    for(const track of [normal,holiday])if(track){
      track.loop=true;
      track.volume=0;
    }
  }

  play() {
    if(!this.current||this.hidden)return;
    // 即使浏览器禁止播放或音频无法解码，游戏也可以继续。
    this.current.play().catch(()=>{});
  }

  switchTo(track,position) {
    if(this.current){
      this.current.volume=0;
      this.current.pause();
    }
    this.current=track;
    if(!track)return;
    track.volume=0;
    // 普通曲回来时不改播放位置。已剪到副歌的短音频从零开始。
    if(position!=null)track.currentTime=position<track.duration||!track.duration?position:0;
    this.play();
  }

  start() {
    this.deathGain=null;
    this.switchTo(this.normal,0);
  }

  update({mode,phase,run}) {
    if(mode==='start'||this.hidden)return;
    if(mode==='over'){
      if(!this.current)return;
      this.deathGain??=this.current.volume;
      this.current.volume=this.deathGain*(1-ease(phase/.38));
      if(phase>=.38)this.switchTo(null);
      return;
    }
    const {theme,next,mix}=run.scene;
    const holiday=(mix<.5?theme:next)===Route.holiday;
    const track=holiday?this.holiday:this.normal;
    if(track!==this.current)this.switchTo(track,holiday?this.cue:null);
    if(!track)return;
    const changing=(theme===Route.holiday)!==(next===Route.holiday);
    const gain=changing?ease(Math.abs(2*mix-1)):1;
    const level=Number(track.dataset?.level)||.55;
    track.volume=level*gain*(mode==='enter'?ease(phase/.24):1);
  }

  visibility(hidden) {
    if(hidden===this.hidden)return;
    this.hidden=hidden;
    if(hidden)this.current?.pause();
    else this.play();
  }
}

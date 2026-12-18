// 换图前半段把旧曲降至静音，中点换曲，后半段再恢复音量。
class GameMusic {
  constructor(normal,holiday) {
    this.normal=normal;
    this.holiday=holiday;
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

  switchTo(track) {
    if(this.current){
      this.current.volume=0;
      this.current.pause();
    }
    this.current=track;
    if(!track)return;
    track.volume=0;
    // 暂停时浏览器会保留曲目进度，切回时直接续播。
    this.play();
  }

  start() {
    this.deathGain=null;
    for(const track of [this.normal,this.holiday])if(track)track.currentTime=0;
    this.switchTo(this.normal);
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
    if(track!==this.current)this.switchTo(track);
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

// end 是实际换图、换歌的分数。画面在它前后各渐变 20 分。
// 背景与屏幕外提前生成的障碍共用一份路线，每个切换点只决定一次。
class Route {
  static regular = 200;
  static fade = 40;
  static holiday = 3;
  static firstHoliday = 1000;
  static regularsPerRoll = 3;
  static initialChance = .30;
  static holidaySeconds = 110;

  constructor(roll) {
    this.roll = roll;
    this.sections = [{theme:0, end:Route.regular}];
    this.nextRegular = 1;
    this.nextCheck = Route.firstHoliday;
    this.holidayChance = Route.initialChance;
  }

  append() {
    const start = this.sections[this.sections.length-1].end;
    const due = start===this.nextCheck;
    const guaranteed = start===Route.firstHoliday;
    const holiday = guaranteed || (due && this.roll()<this.holidayChance);
    const theme = holiday ? Route.holiday : this.nextRegular;
    let end;
    if(holiday){
      if(!guaranteed)this.holidayChance/=2;
      // 两次换曲都在渐变中点。按每秒中间的跑速估算这段时间的路程，
      // 提前确定终点，让屏幕外生成的障碍和实际经过时的场景保持一致。
      let distance=start*44;
      for(let i=0;i<Route.holidaySeconds;i++){
        distance+=Run.pace(distance+Run.pace(distance)/2);
      }
      end=Math.round(distance/44);
    }else{
      this.nextRegular=(this.nextRegular+1)%3;
      end=start+Route.regular;
    }
    // 离开雪夜或抽签未中后，累计三段普通地图再抽，与地图编号无关。
    if(due)this.nextCheck=(holiday?end:start)+Route.regularsPerRoll*Route.regular;
    this.sections.push({theme,end});
  }

  at(score) {
    const sections = this.sections;
    const half=Route.fade/2;
    while (score >= sections[sections.length-1].end - half) this.append();
    // 向前预取后，实际画面通常在倒数第一或第二段。
    let i = sections.length-1;
    while (i>0 && score<sections[i-1].end+half) i--;
    const {theme:from,end} = sections[i];
    const next=sections[i+1]?.theme ?? from;
    const mix=Math.max(0,(score-end+half)/Route.fade);
    return {theme:score<end?from:next,from,next,mix};
  }

  themeAt(score) {
    return this.at(score).theme;
  }
}

// 世界坐标以像素计，y 从脚底朝上。每一局都从静止、可起跳的状态开始。
class Run {
  static sizes = [[60, 53], [80, 64], [64, 85]];
  static gravity = 2 * 175 / (0.365 ** 2);
  static maxSpeed = 1120;
  static pace(distance) {
    // 前 500 分与原版一致，之后用更陡的斜率继续加速到 1300 分。
    if(distance<=500*44)return 440+distance/120;
    const base=440+500*44/120;
    const progress=Math.min(1,(distance/44-500)/800);
    return base+(Run.maxSpeed-base)*progress;
  }

  constructor(width, roll = Math.random) {
    this.route = new Route(roll);
    this.distance = 0;
    this.y = this.vy = 0;
    this.dead = false;
    this.obstacles = [];
    this.holdDown = false;
    this.groups = this.flights = this.sinceFlight = 0;
    this.nextFlyer = Array.from({length:4},()=>Math.floor(Math.random()*3));
    this.flightWidths = [1, 2, 3];
    this.resize(width);
    this.nextDistance = 1340; // 第一处障碍约三秒后到达
  }

  get score() { return Math.floor(this.distance / 44); }
  get scene() { return this.route.at(this.distance / 44); }
  get speed() { return Run.pace(this.distance); }
  get ducking() { return this.holdDown && this.y===0 && this.vy===0 && !this.dead; }

  duck(held) {
    if(!this.dead)this.holdDown=held;
  }

  resize(width) {
    // 保持所有障碍与角色的距离，缩放窗口不会改变起跳时机。
    const x = width * 0.18;
    for (const o of this.obstacles) o.x += x - this.x;
    this.width = width;
    this.x = x;
  }

  jump() {
    if (this.dead || this.ducking || this.y > 0 || this.vy > 0) return false;
    this.vy = Run.gravity * 0.365;
    return true;
  }

  // 将相邻障碍作为一个整体排布，碰撞时仍按每个物体各自的高度判断。
  groundGroup(at) {
    const roll=Math.random();
    let n=1;
    if(this.groups===1) n=2;
    else if(at>=140 && (this.groups===6 || roll<.24)) n=3;
    else if(this.groups>1 && roll<.58) n=2;
    const type=this.groups===0?0:Math.floor(Math.random()*3);
    const scale=[0,1,.89,.76][n];
    const parts=[];
    let w=0,h=0;
    for(let i=0;i<n;i++) {
      const id=i>0&&Math.random()<.48?Math.floor(Math.random()*3):type;
      const [pw,ph]=Run.sizes[id].map(k=>Math.round(k*scale));
      parts.push({dx:w+pw/2,w:pw,h:ph,type:id});
      w+=pw+2;
      h=Math.max(h,ph);
    }
    w-=2;
    for(const part of parts)part.dx-=w/2;
    return {w,h,type,parts};
  }

  flightGroup(theme) {
    // 各地图独立轮换三个品种。前三队由短到长，之后每三队打乱一次顺序。
    const variant=this.nextFlyer[theme];
    this.nextFlyer[theme]=(variant+1)%3;
    if(!this.flightWidths.length)this.flightWidths=[1,2,3];
    const pick=this.flights<3 ? 0 : Math.floor(Math.random()*this.flightWidths.length);
    const count=this.flightWidths.splice(pick,1)[0];
    // x 表示领头飞行物中心。队尾的实际偏移还用于留出下一跳的时间。
    const w=120,h=98,alt=90,spacing=128;
    const birds=Array.from({length:count},(_,i)=>({dx:i*spacing,w,h,alt,variant}));
    const span=(count-1)*spacing;
    return {air:true,theme,variant,birds,span,w:w+span,h,intro:this.flights===0};
  }

  spawn() {
    while (this.x + this.nextDistance - this.distance < this.width + 100) {
      const x = this.x + this.nextDistance - this.distance;
      // 用到达角色时的分数选主题，在 40 分渐变的中点换色。
      const at=this.nextDistance/44;
      const theme=this.route.themeAt(at);
      const air=this.score>=500 && (this.flights===0 || this.sinceFlight>=4 ||
        (this.sinceFlight>=1 && Math.random()<.36));
      const group=air ? this.flightGroup(theme) : this.groundGroup(at);
      this.obstacles.push({x,theme,...group});
      if(air){
        this.flights++;
        this.sinceFlight=0;
      }else{
        this.sinceFlight++;
      }
      this.groups++;

      // 以预计经过时的速度换算间隔，最快时仍为完整一跳留出落地余量。
      const speed = Run.pace(this.nextDistance);
      const early = Math.min(1,(speed-440)/330);
      const late = Math.max(0,(speed-770)/(Run.maxSpeed-770));
      // 满速时相邻地面障碍间隔 0.87～1.21 秒，一跳约 0.73 秒。
      const seconds = 1.55-.53*early-.15*late + Math.random()*(.72-.38*late);
      this.nextDistance += speed * (seconds+(air ? .16 : 0)) + (group.span || 0);
    }
  }

  step(dt) {
    if (this.dead || dt <= 0) return;
    const dx = this.speed * dt;
    this.distance += dx;
    if (this.y > 0 || this.vy > 0) {
      this.y += (this.vy - Run.gravity * dt / 2) * dt;
      this.vy -= Run.gravity * dt;
      if (this.y <= 0) this.y = this.vy = 0;
    }

    for (const o of this.obstacles) {
      o.x -= dx;
      const delta=o.x-this.x;
      if(o.air) {
        const top=this.y+(this.ducking?54:109);
        for(const b of o.birds){
          if(Math.abs(delta+b.dx)<b.w*.4+32 && top>b.alt+4 && this.y+9<b.alt+b.h-3) this.dead=true;
        }
      }else{
        for(const part of o.parts){
          const gap=Math.abs(delta+part.dx)-part.w*.4;
          if((gap<28 && this.y+20<part.h)||(gap<19 && this.y+9<part.h)) this.dead=true;
        }
      }
    }
    while (this.obstacles.length) {
      const first=this.obstacles[0];
      if(first.x+(first.span || 0)>=-105)break;
      this.obstacles.shift();
    }
    this.spawn();
  }
}

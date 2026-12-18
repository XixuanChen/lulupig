// 构建时渲染试听用的器乐配乐。音符的余音绕回开头，循环时没有额外停顿。
const rate=24000, tau=2*Math.PI;
const {sin,exp,pow}=Math;
function wav(samples) {
  const out=Buffer.alloc(44+samples.length*2);
  out.write('RIFF');
  out.writeUInt32LE(out.length-8,4);
  out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);
  out.writeUInt16LE(1,20);
  out.writeUInt16LE(1,22);
  out.writeUInt32LE(rate,24);
  out.writeUInt32LE(rate*2,28);
  out.writeUInt16LE(2,32);
  out.writeUInt16LE(16,34);
  out.write('data',36);
  out.writeUInt32LE(out.length-44,40);
  let power=0;
  for(const x of samples)power+=x*x;
  const gain=.18/Math.sqrt(power/samples.length);
  for(let i=0;i<samples.length;i++)
    out.writeInt16LE(Math.round(31900*Math.tanh(gain*samples[i])),44+i*2);
  return out;
}

function band(bpm,bars,holiday) {
  const beat=60/bpm, n=Math.round(rate*beat*4*bars);
  const mix=new Float32Array(n);
  let seed=723;
  const noise=()=>2*(seed=seed*16807%2147483647)/2147483647-1;
  const tick=b=>Math.round(beat*rate*b);
  function note(voice,key,at,length,gain) {
    const start=tick(at), hz=440*pow(2,(key-69)/12);
    const hold=length*beat, tail=voice==='bell'?.4:voice==='bass'?.045:.13;
    const count=Math.floor((hold+tail)*rate);
    for(let i=0;i<count;i++){
      const t=i/rate,a=t*tau*hz,env=Math.min(1,t/.006)*Math.min(1,(hold+tail-t)/tail);
      let s;
      if(voice==='bass'){
        s=(sin(a)+.35*sin(2*a)+.11*sin(3*a))*exp(-t*2.8);
      }else if(voice==='bell'){
        s=sin(a)*exp(-t*3.9)+.28*sin(2.01*a)*exp(-t*6)+.14*sin(3.99*a)*exp(-t*12);
      }else if(voice==='keys'){
        s=sin(a+.65*exp(-7*t)*sin(2*a))*exp(-t*3.4)+.26*sin(a*2.003)*exp(-t*6);
      }else{
        const v=a+.036*sin(t*tau*5)*Math.min(1,t*3);
        s=(sin(v)+.24*sin(2*v)+.14*sin(3*v)+.04*sin(5*v))*(.58+.42*exp(-9*t));
      }
      mix[(start+i)%n]+=gain*env*s;
    }
  }
  function drum(at,kind,amp) {
    const start=tick(at);
    let prev=0;
    for(let i=0;i<rate*.34;i++){
      const t=i/rate,r=noise(),bright=r-prev;
      prev=r;
      const x=kind==='kick'?sin(tau*(57*t+1.35*(1-exp(-43*t))))*exp(-17*t)
        :kind==='rim'?(r*.42+sin(tau*192*t)*.45)*exp(-24*t)
        :kind==='sleigh'?(bright*.46+sin(tau*4731*t)*.2+sin(tau*6190*t)*.14)*exp(-18*t)
        :bright*exp(-58*t);
      mix[(start+i)%n]+=amp*Math.min(1,t*650)*x;
    }
  }
  function lead(bar,notes) {
    for(const [offset,pitch,duration=.42] of notes){
      const at=bar*4+offset;
      note('lead',pitch,at,duration,.30);
      note('bell',pitch+12,at,Math.min(.7,duration),holiday?.125:.06);
      note('keys',pitch,at+.75,Math.min(duration,.6),.045);
    }
  }
  function backing(bar,[bass,...chord],soft=false){
    const start=bar*4;
    const off=holiday?2/3:.54;
    for(let b=0;b<4;b++){
      const at=start+b;
      if(!(b%2)||(!soft&&holiday))drum(at,'kick',b%2?.16:.45);
      if(b%2)drum(at,'rim',soft?.14:.27);
      drum(at,'hat',.055);
      drum(at+off,holiday?'sleigh':'hat',holiday?.093:.075);
      note('bass',b===2?bass+7:b===3?bass+12:bass,at,b%2?.42:.82,b%2?.20:.32);
      for(const [i,k] of chord.entries()){
        note('keys',k,at+off+.006*i,.26,soft?.056:.083);
        if(b%2===0)note('keys',k,at+.008*i,.78,soft?.049:.078);
      }
      if(holiday)note('keys',chord[b%chord.length]+12,at+1/3,.28,.054);
    }
  }
  return {lead,backing,drum,note,render:()=>wav(mix)};
}

// 普通地图试听曲《追风小步》，前后各八小节，后半段变化再现。
function normal(){
  const bandMain=band(136,32,false);
  const {backing,lead,drum}=bandMain;
  const D=[38,57,61,66], E=[40,56,59,64], A=[33,57,61,64], Fm=[42,57,61,64],
    Cm=[37,56,59,64], Bm=[35,57,62,66], Es=[40,57,59,64];
  const chords=[D,E,Cm,Fm,Bm,E,A,A,D,E,Cm,Fm,Bm,Es,A,A,
    Fm,Cm,D,A,Bm,Cm,D,E,D,E,Cm,Fm,Bm,E,A,Es];
  const phrases=[
    [[0,69,.65],[1,73,.32],[1.5,76,.68],[2.5,78,.32],[3,76,.66]],
    [[.5,71,.36],[1,68,.8],[2,66,.3],[2.5,68,.38],[3,71,.72]],
    [[0,73,.72],[1,76,.36],[1.5,80,.73],[2.5,76,.34],[3,73,.82]],
    [[0,69,1.26],[1.5,71,.39],[2,73,.73],[3,66,.69]],
    [[0,71,.38],[.5,73,.37],[1,74,.72],[2,78,.41],[2.5,81,1.06]],
    [[.5,80,.4],[1,76,.76],[2,71,.3],[2.5,68,.34],[3,71,.78]],
    [[0,73,.36],[.5,71,.28],[1,69,.9],[2.5,64,.32],[3,66,.41],[3.5,68,.38]],
    [[0,69,1.75],[2.5,76,.3],[3,73,.34],[3.5,71,.3]]
  ];
  const bridge=[
    [[0,66,1.26],[1.5,69,.35],[2,73,.93],[3.5,76,.32]],
    [[0,75,.42],[.5,73,.47],[1,68,1.48],[3,64,.76]],
    [[0,66,.82],[1,69,.39],[1.5,71,1.2],[3,74,.8]],
    [[0,73,1.45],[2,69,.93],[3,64,.71]],
    [[0,62,.61],[1,66,.38],[1.5,69,1.3],[3,71,.65]],
    [[0,68,.53],[1,71,.38],[1.5,73,.9],[3,76,.69]],
    [[0,78,.65],[1,76,.37],[1.5,74,.68],[2.5,73,.38],[3,71,.74]],
    [[0,68,.75],[1,71,1.15],[2.5,76,.38],[3,80,.35],[3.5,83,.35]]
  ];
  for(const [i,chord] of chords.entries()){
    const middle=i>=16&&i<24;
    backing(i,chord,middle);
    let tune=(middle?bridge:phrases)[i%8];
    if(i===11||i===27)tune=[[0,78,.7],[1,76,.39],[1.5,73,1],[3,69,.74]];
    if(i===15||i===31)tune=[[0,69,1.26],[1.5,64,.35],[2,66,.67],[3,68,.48]];
    lead(i,tune);
    if(i%8===7)drum(i*4+3.54,'rim',.18);
  }
  return bandMain.render();
}

// All I Want for Christmas Is You（Mariah Carey / Walter Afanasieff）
// 铃琴、跳音钢琴与摇铃的摇摆节奏。第一小节为切换时的弱起。
function holiday(){
  const winter=band(150,24,true);
  const {backing,lead,note,drum}=winter;
  const G=[38,55,59,62], B7=[35,57,63,66], Em=[40,55,59,64],
    Cm6=[39,57,60,67], E7=[40,56,59,62], Am=[33,55,60,64],
    D7=[38,54,60,64], C=[36,55,60,64], root=[31,55,59,62];
  const chords=[D7,G,B7,Em,Cm6,G,E7,Am,D7,root,Em,C,D7,
    root,root,C,Cm6,G,B7,Em,Cm6,G,Am,D7];
  for(const [bar,chord] of chords.entries())backing(bar,chord,bar===0||bar===7);
  for(let i=0;i<6;i++)note('bell',[62,66,69,74,78,81][i],i/3,.8,.11);

  // 每句两个小节，副歌的起音在第一小节尾部。
  const answer=[
    [3,67,.3],[3+2/3,67,.27],[4,69,.89],[5,66,.36],[5+2/3,67,.68],
    [6+2/3,64,.29],[7,66,.67],[8,63,2.54]
  ];
  const descend=[
    [3,71,.35],[3+2/3,69,.27],[4,69,.9],[5,67,.5],[5+2/3,64,.26],
    [6,67,.56],[6+2/3,64,.27],[7,66,.69],[8,63,2.5]
  ];
  const climb=[
    [3,62,.48],[3+2/3,64,.26],[4,67,1.4],[5+2/3,74,.28],
    [6,72,.34],[6.4,74,.28],[6.75,72,.25],[7,71,.36],[7.5,72,.32],
    [8,74,1.36],[9.5,69,.35],[10,67,.6]
  ];
  lead(0,answer);
  lead(2,descend);
  lead(4,climb);
  lead(6,[[3,71,.37],[3+2/3,71,.31],[4,69,.85],[5,67,.49],[5+2/3,67,.27],
    [6,64,.55],[6+2/3,62,.28],[7,69,2.13],[9+1/3,71,.41],[10,69,.55],
    [10+2/3,67,.35],[11,69,.63],[12,67,1.86],[14,69,.45],[14+2/3,71,.8]]);
  lead(10,[[0,71,.63],[1,69,.49],[1+2/3,67,.29],[2,64,.59],[2+2/3,62,1.16]]);
  // 铃琴回应主旋律，再回到副歌。
  for(let bar=11;bar<=14;bar++){
    const [,a,b,c]=chords[bar];
    const bells=[a,b,c,a+12,c,b];
    for(let i=0;i<bells.length;i++)note('bell',bells[i]+12,bar*4+i*2/3,.8,.17);
  }
  lead(12,[[0,67,.48],[2/3,71,.3],[1,74,.68],[2,78,.4],[2+2/3,79,.33],
    [3,78,.27],[3+1/3,76,.27],[3+2/3,74,.65],[4+2/3,69,.27],[5,67,.58],
    [5+2/3,67,.28],[6,66,.54],[6+2/3,67,.29],[7,66,.27],[7+1/3,64,.28],[7+2/3,62,.68]]);
  lead(14,[[.67,71,.29],[1,74,.58],[1.67,79,.26],[2,81,.54],[2.67,83,.27],
    [3,81,.29],[3.33,79,.26],[3.67,76,.71],[4.67,72,.26],[5,76,.57],[5.67,79,.28],
    [6,81,.56],[6.67,81,.27],[7,79,.3],[7.33,76,.24],[7.67,74,1.3]]);
  lead(16,answer);
  lead(18,descend);
  lead(20,climb);
  lead(22,[[3,71,.41],[3.67,71,.26],[4,69,.61],[5,67,.41],[5.67,64,.3],[6,62,.71],[7,69,.6]]);
  for(const b of [0,8,12,16,20,23])drum(4*b+3+2/3,'rim',.22);
  return winter.render();
}
module.exports={normal,holiday};

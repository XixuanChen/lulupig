// 每行一个十六进制掩码，字面 10 × 12。招牌和分数无需联网加载字体。
const logoGlyphs = {
  L:[0x1c0,0x3e0,0x3e0,0x3e0,0x3e0,0x3e0,0x3e0,0x3e0,0x3fe,0x3ff,0x3ff,0x1fe],
  U:[0x186,0x3cf,0x3cf,0x3cf,0x3cf,0x3cf,0x3cf,0x3cf,0x3ff,0x3ff,0x1fe,0xfc],
  J:[0x3e,0x7f,0x7f,0xf,0xf,0xf,0x18f,0x3cf,0x3ff,0x3ff,0x1fe,0xfc],
  M:[0x186,0x387,0x3cf,0x3ff,0x3ff,0x3ff,0x3b7,0x3b7,0x387,0x387,0x387,0x387],
  P:[0x1fc,0x3fe,0x3ff,0x3ff,0x3c7,0x3c7,0x3ff,0x3ff,0x3fe,0x3fc,0x3c0,0x3c0]
};
function makeTitle() {
  const out=sheet(117,24),c=out.getContext('2d');
  const blocks=[];
  let x=3;
  for(const [i,ch] of [...'LULUJUMP'].entries()) {
    const y=[5,4,3,3,3,3,4,5][i], rows=logoGlyphs[ch];
    rows.forEach((row,v)=>{
      for(let u=0;u<10;u++)if(row & (512>>u))blocks.push([x+u,y+v,i,u,v,rows]);
    });
    x+=i===3?20:13;
  }
  function expand(rad,dy,color) {
    c.fillStyle=color;
    for(const [x,y] of blocks){
      for(let j=-rad;j<=rad;j++){
        const w=rad-Math.max(0,Math.abs(j)-1);
        c.fillRect(x-w,y+j+dy,w*2+1,1);
      }
    }
  }
  expand(3,2,'#73c9d4');
  expand(3,0,'#fffff3');
  expand(3,1,'#fffff3');
  expand(2,1,'#713e4e');
  expand(2,0,'#713e4e');
  expand(0,2,'#ac5760');
  for(const [x,y,i,u,v,rows] of blocks){
    const group=i<4?['#ffa7bb','#ff859f','#ef607e','#ffd4d2']:['#ffe584','#ffcd58','#f69849','#fff9b0'];
    const below=rows[v+1] & (512>>u),above=rows[v-1] & (512>>u);
    c.fillStyle=!below?group[2]:!above?group[3]:group[v>6?1:0];
    c.fillRect(x,y,1,1);
    if((v===1||v===2)&&u===1){ c.fillStyle='#fffce8';c.fillRect(x,y,1,1); }
  }
  return out;
}
const figures={
  0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,6,8,16,31],
  3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14],7:[31,1,2,4,4,8,8],8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14],H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14]
};
function scoreText(c,value,x,y,col){
  value=String(value);
  for(const [i,ch] of [...value].reverse().entries()) {
    if(!figures[ch])continue;
    figures[ch].forEach((row,j)=>{
      for(let k=0;k<5;k++)if(row&(16>>k)){
        c.fillStyle='#fffdea';c.fillRect(x-20*i+3*k-1,y+3*j-1,5,6);
      }
    });
    c.fillStyle=col;
    figures[ch].forEach((row,j)=>{
      for(let k=0;k<5;k++)if(row&(16>>k))c.fillRect(x-20*i+3*k,y+3*j,3,3);
    });
  }
}
function spark(c,x,y,size,color='#fffef8'){
  c.fillStyle=color;
  c.fillRect(x-size*2.5,y-size*.5,size*5,size);
  c.fillRect(x-size*.5,y-size*2.5,size,size*5);
  c.fillRect(x-size,y-size,size*2,size*2);
}
function heart(c,x,y,s){
  const art=['..www...www..','.wpppwwwpppw.','wphhppppppppw','wphpppppppppw','wpppppppppppw','wppppppppppdw','.wppppppppdw.','..wppppppdw..','...wppppdw...','....wppdw....','.....wdw.....','......w......'];
  const tone={w:'#fffceb',h:'#fff0db',p:'#ff7798',d:'#e75476'};
  for(let j=0;j<art.length;j++)for(let i=0;i<13;i++){
    const k=art[j][i];
    if(k!=='.'){c.fillStyle=tone[k];c.fillRect(x+(i-6)*s,y+(j-6)*s,s,s);}
  }
}

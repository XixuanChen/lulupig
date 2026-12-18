// 正面的轮廓以参考图的坐标绘制，手臂围绕肩关节连续挥动。
function wavingPig(c,x,y,h,time,turn) {
  const beat=Math.sin(time*3.4);
  const ink='#90562f', pink='#ffdece', hoof='#f6a392';
  c.save();
  c.translate(x,y);
  const s=h/412;
  c.scale(s*(1-beat*.007),s*(1+beat*.009));
  c.translate(-195,-482);
  c.lineJoin=c.lineCap='round';
  c.lineWidth=7.3;
  c.strokeStyle=ink;
  function path(d,fill,stroke=true) {
    const p=new Path2D(d);
    if(fill){ c.fillStyle=fill; c.fill(p); }
    if(stroke)c.stroke(p);
  }
  function oval(x,y,w,h,col,rot=0) {
    c.beginPath();
    c.ellipse(x,y,w,h,rot,0,Math.PI*2);
    c.fillStyle=col;c.fill();
  }
  path('M104 448 Q104 477 123 479 Q143 481 145 450Z M248 448 Q250 477 269 478 Q287 480 291 446Z',hoof);
  path('M120 458 L123 476 M271 456 L269 475');
  // 近侧手臂的两个边缘和袖口弧线共用一个转角。
  const a=-.68+.32*Math.sin(6.45*time+.28)+.05*Math.sin(12.9*time)+1.37*turn;
  const u=Math.cos(a),v=Math.sin(a),cx=306,cy=261;
  const pt=(l,r)=>(cx+l*u-v*r)+' '+(cy+l*v+u*r)+' ';
  const d='M85 260 C72 238 79 200 84 187 Q84 169 94 142 C71 147 57 135 63 103 Q66 78 82 84 Q91 87 105 86 Q119 85 134 90 C155 74 215 73 245 85 Q254 78 271 79 Q283 79 296 74 C312 68 317 84 319 105 Q323 133 292 133 Q301 149 304 178 Q316 205 311 231 L'+
    '300 238 Q'+pt(35,-23)+pt(49,-17)+'C'+pt(75,-7)+pt(66,20)+pt(44,20)+'Q'+pt(26,21)+'316 283 C322 326 330 385 303 423 Q296 443 292 452 Q280 465 253 458 L245 441 C215 449 175 449 149 442 L142 457 C132 464 108 462 101 455 Q96 431 88 421 C70 404 74 354 78 330 C61 318 71 280 85 260Z';
  path(d,pink);
  path('M78 331 Q96 347 105 317 L111 303 M94 142 L99 137 M291 132 L285 128');
  path('M75 99 Q77 90 86 92 Q110 91 126 98 Q108 111 98 131 C73 137 68 126 75 99Z M254 91 Q272 89 294 84 Q304 80 308 94 C314 116 310 123 290 123 Q276 104 254 91Z','#f9c5b2',false);
  c.save();
  c.translate(14*turn,1.4*beat);
  oval(123,207,30,29,'#fac4af');
  oval(266,200,29,28,'#fac4af');
  const blink=Math.max(0,1-Math.abs((time+.65)%3.85-2)/.092);
  for(const [ex,ey,rot] of [[153,178,.57],[234,174,-.57]]){
    if(blink>.7){
      c.beginPath();c.moveTo(ex-6,ey);c.quadraticCurveTo(ex,ey+4,ex+6,ey);c.stroke();
    }else oval(ex,ey,5.7,7.6*(1-blink),ink,rot*(1-blink));
  }
  path('M162 202 C158 184 172 171 192 171 Q220 171 225 195 Q229 213 214 213 L175 214 Q163 214 162 202Z',hoof);
  oval(181,196,3.5,4.4,ink,.13); oval(208,195,3.5,4.4,ink,-.25);
  c.restore();c.restore();
}

// 以「冲」的正面偏右视角绘制。大图坐标中脚底是 y=548，脸、耳朵、
// 挎带和小掸子分开运动，保留表情包柔软而连贯的身体轮廓。
function dressedPig(c,x,y,h,pose,stride=0,turn=1,dress=1) {
  const run=pose==='run',jump=pose==='jump',sit=pose==='sit',duck=pose==='duck';
  const ink='#9c5a38',skin='#ffddce',blush='#f9b6a1',coral='#fa9c8d',pink='#f39985';
  const angle=stride*2*Math.PI, swing=Math.sin(angle);
  const step=run?swing:0;
  c.save();
  c.translate(x,y);
  c.scale(h/424,h/424);
  c.translate(-324,-548);
  c.lineCap=c.lineJoin='round';
  function line(d,fill=null,width=6.4,stroke=ink) {
    const shape=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(shape);}
    if(width){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(shape);}
  }
  function oval(x,y,a,b,col,width=0,rotation=0) {
    c.beginPath();c.ellipse(x,y,a,b,rotation,0,2*Math.PI);
    c.fillStyle=col;c.fill();
    if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke();}
  }
  function local(x,y,rotation,paint,scale=1){
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(scale,scale);
    paint();c.restore();
  }
  function face(x,y,rot,look) {
    local(x,y,rot,()=>{
      // 两颊留在鼻子略下方；近侧脸颊更圆，远侧略窄。
      oval(-78,15,34,33,blush);
      oval(76-look*5,13,33-look*5.5,31,blush);
      for(const side of [-1,1])local(side*45,-20,side>0?-.3:.3,()=>{
        if(sit)line('M-8 -8 L7 7 M6 -8 L-8 7',null,6.4);
        else if(jump)line('M-10 1 Q-2 -10 9 -1',null,6);
        else oval(0,0,5.7,6.8,ink);
      });
      // 扁圆的粉鼻，鼻孔略向内收。
      line('M-34 9 C-36 -8 -22 -21 -1 -21 C21 -22 34 -8 34 9 Q34 22 19 22 L-19 22 Q-33 23 -34 9Z',coral,6.4);
      oval(-12,2,3.9,5.1,ink,0,.2);oval(13,2,3.9,5.1,ink,0,-.21);
    });
  }
  function ears(wiggle) {
    local(225,174,-.04+wiggle,()=>{
      line('M-22 22 Q-47 11 -29 -31 Q-23 -52 -5 -45 Q23 -39 42 -22 L35 14',skin,0);
      line('M-23 22 Q-46 11 -29 -31 Q-23 -52 -5 -45 Q23 -39 42 -22');
      line('M-20 15 Q-32 -2 -20 -31 Q-15 -40 14 -24 L28 -15 Q-1 -13 -20 15',blush,0);
    });
    local(395,161,.04-wiggle*.87,()=>{
      line('M-36 -13 Q-24 -36 2 -32 L40 -25 Q61 -23 46 -2 Q35 26 11 24 L-18 17',skin,0);
      line('M-36 -13 Q-24 -36 2 -32 L40 -25 Q61 -23 46 -2 Q35 26 11 24');
      line('M-22 -15 Q-13 -31 36 -17 Q42 -10 26 8 L12 13 Q5 -3 -22 -15',blush,0);
    });
  }
  function hoof(x,y,rotation) {
    local(x,y,rotation,()=>{
      oval(0,0,17,15,pink,5.8);
      line('M0 4 L1 14',null,4.5);
    });
  }
  function leg(side) {
    const lift=run?Math.max(0,Math.cos(angle)*side):0;
    const a=jump ? 1 : step;
    const toe=324+side*((run?11:jump?12:79)+a*117);
    const footY=jump ? (side<0?502:483) : 530-lift*41-Math.abs(a)*10-side*a*10;
    const hip=324+side*39+side*a*44;
    const d='M'+(hip-38)+' 445 Q'+(toe-36)+' '+(footY-12)+' '+(toe-12)+' '+(footY+6)+
      ' Q'+toe+' '+(footY+19)+' '+(toe+20)+' '+(footY-3)+' Q'+(toe+29)+' '+(footY-23)+' '+(hip+24)+' 435Z';
    line(d,skin);
    hoof(toe,footY,-side*a*.65);
  }
  function flag(){
    line('M-52 -33 Q3 -3 69 -48 Q77 32 3 112 Q-52 61 -52 -33Z','#fa7f86',6.2);
    oval(1,37,17,17,'#635579',5.6);
  }
  function sash() {
    // 带子横过鼓起的肚子，左下的小旗跟脚步轻轻晃动。
    line('M191 381 Q322 411 444 300 Q454 305 453 331 Q344 451 196 449 Q184 414 191 381Z','#dc5360',6);
    local(204,342,step*.06+(jump?-.12:0),flag);
  }
  function duster(){
    line('M0 36 L0 -79',null,8.8,'#536796');
    line('M0 -45 C-30 -53 -32 -190 -4 -219 Q8 -232 20 -206 C39 -166 26 -57 8 -46Z','#a3f2ff',4.5,'#6082ac');
    for(let i=0;i<7;i++){
      const y=-67-i*21, dx=21-((i-3)**2)*.85;
      for(const k of [-1,1]){
        const x=dx*k+2;
        line('M'+x+' '+y+'l'+(k*9)+' -6',null,4.2,'#6082ac');
      }
    }
    line('M-7 -211 l-4 -12 M4 -216 l1 -12 M14 -209 l5 -9',null,4,'#6082ac');
    line('M-12 -164 q-5 23 -2 47',null,5,'#ddfcff');
  }
  function grip(x,y,rot) {
    local(x,y,rot,()=>{
      c.save();c.globalAlpha=dress;duster();c.restore();
      line('M-2 -22 C30 -22 27 18 -1 19',skin,5.4);
    });
  }
  if(duck) {
    // 「哎呀」的趴姿。下巴和前蹄始终贴地，挎带和掸子藏在身体另一侧。
    // 以两蹄间的中点为原点，轮廓约 104 × 54 个世界像素。
    local(324,548,0,()=>{
      c.translate(-475,-480);
      const edge=13, flex=Math.cos(angle);
      // 远侧的两只蹄子及露在背上的小卷尾。
      local(-10*swing,0,0,()=>{
        line('M97 373 C28 397 23 466 93 463 L174 448Z',pink,edge);
      });
      local(12*swing,0,0,()=>{
        line('M769 447 C795 478 887 468 901 443 C919 409 888 378 852 365Z',skin,edge);
      });
      local(244,93,flex*.13,()=>{
        line('M0 9 C-54 -18 -14 -76 21 -40 Q67 -48 79 -17 L61 14',skin,edge);
        line('M25 -41 Q12 -36 7 -25',null,10);
      });
      local(742,106,-.04*swing,()=>{
        line('M-57 -1 Q-42 -27 25 -45 C57 -53 85 -91 103 -40 Q118 1 117 24 Q111 45 65 61 L6 66Z',skin,edge);
        line('M-9 -3 Q35 -14 75 -39 Q91 -47 99 15 Q93 31 56 43Z',blush,0);
      });
      // 一条连续的背线过渡到面颊，避免头和躯干之间出现折角。
      line('M101 354 C115 223 192 108 280 78 Q349 49 436 57 L523 83 Q644 72 726 108 Q822 140 831 239 C904 319 889 411 793 449 Q729 476 588 473 L205 473 Q91 475 76 450 Q52 408 101 354Z',skin,edge);
      line('M101 348 Q98 389 103 408 M401 174 Q378 202 370 238',null,11);
      local(459,112,swing*.057,()=>{
        line('M-45 76 Q-82 71 -76 26 Q-74 4 -53 -20 C-35 -40 -40 -83 12 -64 Q30 -57 59 -54 Q98 -51 88 -2',skin,edge);
        line('M-20 47 Q-39 30 -12 -2 Q-5 -34 9 -31 L60 -23 Q84 -7 60 11 Q37 15 11 44 Q-5 65 -20 47Z',blush,0);
      });
      local(0,3*flex,0,()=>{
        oval(509,347,69,63,blush);
        oval(805,339,53,57,blush);
        line('M577 263 L594 273 L577 282 M771 263 L754 273 L771 282',null,14);
        line('M619 326 C613 289 642 260 686 260 C735 259 759 290 756 325 Q753 362 711 350 Q686 342 662 352 Q620 365 619 326Z',coral,14);
        oval(663,309,7,9,ink,0,.22);oval(718,308,7,9,ink,0,-.2);
      });
      // 前蹄压住腮红下缘。只挪动蹄尖，不抬起肚子。
      local(6*swing,0,0,()=>{
        line('M435 357 Q470 380 531 392 C593 406 646 427 605 464 Q592 475 552 473 H379',skin,0);
        line('M435 357 Q462 377 496 383 M535 392 C593 406 646 427 605 464 Q592 475 552 473 H379',null,edge);
      });
    },.445);
  } else {
    if(!sit){leg(-1);leg(1);}
    const gripX=475+step*6,gripY=349-step*13;
    if(!sit)line('M431 332 L'+gripX+' '+(gripY-22)+' L'+gripX+' '+(gripY+19)+' L429 378Z',skin);
    if(!sit)line('M207 441 Q169 460 176 433 Q177 423 187 431',null,6.4);
    line('M204 195 Q216 166 261 151 Q308 133 367 151 Q408 163 418 211 C452 225 456 284 443 312 C453 337 474 411 448 451 C410 530 249 525 205 472 Q184 447 193 403 Q178 364 186 295 Q179 232 204 195Z',skin);
    ears(step*.085+(jump ? -.17 : sit ? .2 : 0));
    const look=run ? 1 : sit ? .1 : jump ? .45 : turn;
    face(320+look*24,258+step*1.6,-.055-look*.018,look);
    c.save();c.globalAlpha=dress;sash();c.restore();
    if(sit) {
      for(const side of [-1,1])local(324+side*104,512,side*.23,()=>{
        oval(0,0,30,32,skin,6.4);hoof(0,8,0);
      });
      line('M218 354 C187 412 276 444 267 403 Q265 390 244 372',skin);
      local(436,397,.81,duster,.77);
      line('M414 348 C380 402 417 428 441 408 Q462 392 442 367',skin);
    } else {
      grip(gripX,gripY,.062+step*.063+(jump ? .28 : 0));
      if(dress<1)line('M192 329 Q159 390 191 405 Q212 417 226 359',skin);
    }
  }
  c.restore();
}

'use strict';

// Race only. Geometry is expressed in CSS pixels, shared by drawing and hit testing.
(function (R) {
  const PI=Math.PI, tau=2*PI, ink='#102342', white='#fffdf1', gold='#ffda4d', ice='#60f4ff';
  const panel='rgba(10,33,66,.89)', rim='rgba(255,255,255,.86)';
  const cars=['#ff4144','#34adff','#ffc416','#9e67ff','#1bd783','#ff73b6','#ff821d','#21e6dc'];
  const labels={ball:'发射',rocket:'冲刺',magnet:'吸附',banana:'放置',shield:'防御',reverse:'反向'};
  const colors={ball:ice,rocket:'#ff9862',coins:gold,magnet:'#ffacff',banana:'#ffe343',shield:'#59ffc9',reverse:'#ff7396'};
  const driftColors=[white,ice,'#ffac29','#ff6ce4'];
  const font='Arial,"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

  // Read the display cutout on resize only. Use symmetric margins so controls
  // do not jump to a different side when a phone rotates 180 degrees.
  let inset;
  function safeArea(w,h) {
    if(inset&&inset.w===w&&inset.h===h)return inset;
    inset={w,h,x:0,top:0,bottom:0};
    if(typeof document==='undefined'||!document.body)return inset;
    const probe=document.createElement('div');
    probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;'+
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
    const style=getComputedStyle(probe);
    inset.x=Math.max(parseFloat(style.paddingLeft),parseFloat(style.paddingRight))||0;
    inset.top=parseFloat(style.paddingTop)||0;
    inset.bottom=parseFloat(style.paddingBottom)||0;
    probe.remove();
    return inset;
  }
  function buttons(w,h,pad) {
    const safe=safeArea(w,h);
    const r=Math.min(w*.087,clamp(Math.min(h*.084,w*.053),29,62));
    const margin=Math.min(w*.053,Math.max(15,r*.56)), side=Math.max(safe.x+5,margin);
    const y=h-r*1.17-Math.max(margin,safe.bottom+4);
    const drift={x:w-r*1.17-side,y,r:r*1.17};
    // On narrow screens put turbo on the item row, clear of the speedometer.
    const tight=w-2*side<12.5*r;
    const turbo={x:drift.x-2.5*r,y:y-r*(tight?2.52:.55),r:r*1.09};
    const group={drift,turbo,use:{x:drift.x,y:y-r*2.52,r:r*.99}};
    if (pad.touch) {
      const first={x:side+r,y,r}, second={x:side+r*3.25,y,r};
      if (pad.tilt) Object.assign(group,{center:first,keys:second});
      else Object.assign(group,{left:first,right:second});
    }
    return group;
  }
  function local(c,x,y,k,paint) {
    c.save();c.translate(x,y);c.scale(k,k);
    paint();c.restore();
  }
  function color(c,paint,stroke,width=1) {
    if(paint){c.fillStyle=paint;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function line(c,points,paint,stroke,width) {
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    if(paint)c.closePath();
    color(c,paint,stroke,width);
  }
  function disc(c,x,y,r,...args) {
    c.beginPath();c.arc(x,y,r,0,tau);color(c,...args);
  }
  function box(c,x,y,w,h,r,...args) {
    c.beginPath();c.roundRect(x,y,w,h,r);color(c,...args);
  }
  function gradient(c,y1,y2,a,b) {
    const g=c.createLinearGradient(0,y1,0,y2);
    g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function text(c,s,x,y,px,fill=white,outline=0,italic=false) {
    c.font=(italic?'italic ':'')+'900 '+px+'px '+font;
    if(outline){c.strokeStyle=ink;c.lineWidth=outline;c.strokeText(s,x,y)}
    c.fillStyle=fill;c.fillText(s,x,y);
  }
  function stamp(t) {
    const digits=n=>String(n).padStart(2,'0');
    const n=Math.floor(t*100);
    return digits(Math.floor(n/6000))+':'+digits(Math.floor(n/100)%60)+'.'+digits(n%100);
  }
  function rank(c,race) {
    c.transform(1,0,-.08,1,0,0);
    box(c,7,3,105,56,13,ink);
    box(c,7,0,105,55,13,gradient(c,0,54,'#ff812b','#ec2f30'),white,2);
    text(c,race.rank,37,30,44,gold,4,true);
    text(c,'/ '+race.cars.length,80,33,22,white,0,true);
    box(c,3,62,101,32,13,panel,rim,1.4);
    local(c,22,78,.5,()=>itemIcon(c,'coins'));
    text(c,race.player.bag+' / 5',67,79,19);
  }
  function progress(c,race) {
    const t=clamp(race.player.progress,0,1);
    box(c,-101,0,202,49,15,panel,rim,1.8);
    text(c,stamp(race.player.finish||race.time),-32,19,22,white,0,true);
    text(c,Math.floor(t*100)+'%',59,19,20,gold,0,true);
    box(c,-84,34,168,6,3,'#527090');
    if(t>0)box(c,-84,34,168*t,6,3,gold);
    disc(c,-84+168*t,37,4.5,white);
    if(race.remaining!=null){
      const seconds=Math.ceil(Math.max(0,race.remaining));
      box(c,-74,55,148,29,12,seconds<=5?'#e63425':panel,rim,1.5);
      text(c,'结算倒计时 '+seconds+' 秒',0,70,16);
    }
  }

  // Reuse the road strokes. The shortcut follows its own curve and rejoins the main road.
  const maps=new WeakMap();
  function trace(course) {
    const {main,cut}=course;
    function path(road,start,end){
      const p=new Path2D();
      if(road===cut){
        const a=main.at(main.marks.fork);
        p.moveTo(a.x,a.z);
      }
      for(let s=start;s<end;s+=2){
        const v=road.at(s);
        p.lineTo(v.x,v.z);
      }
      const last=road.at(end);
      p.lineTo(last.x,last.z);
      if(road===cut){
        const b=main.at(main.marks.join);
        p.lineTo(b.x,b.z);
      }
      return p;
    }
    const points=Array.from({length:101},(_,i)=>main.at(i*main.length/100));
    const X=points.map(p=>p.x),Z=points.map(p=>p.z);
    const x=Math.min(...X),z=Math.min(...Z);
    const size=Math.max(Math.max(...X)-x,Math.max(...Z)-z);
    const data={x,z,size,road:path(main,main.marks.grid,main.marks.finish),
      branch:path(cut,0,cut.length),end:main.at(main.marks.finish)};
    maps.set(course,data);
    return data;
  }
  function minimap(c,w,u,race) {
    const {x,z,size,road,branch,end}=maps.get(race.course)||trace(race.course);
    const k=128*u/size;
    local(c,w-145*u-x*k,20*u-z*k,k,()=>{
      for(const [curve,paint,weight] of [[road,'#102345dc',10],[branch,'#102345dc',8],
        [road,white,5],[branch,'#ffd440',4]]){
        c.strokeStyle=paint;c.lineWidth=weight;c.stroke(curve);
      }
      box(c,end.x-6,end.z-17,16,11,1,ink,white,1);
      for(let i=0;i<4;i++){
        c.fillStyle=white;c.fillRect(end.x-6+i*4,end.z-17+i%2*5.5,4,5.5);
      }
      line(c,[[end.x-6,end.z-17],[end.x-6,end.z]],null,ink,2);
      for(const a of race.cars)if(a.started&&a.id!==race.player.id)
        disc(c,a.x,a.z,4.6,cars[a.id],ink,1.65);
      const p=race.player;
      disc(c,p.x,p.z,8,ink,white,2);
      disc(c,p.x,p.z,5.4,cars[p.id]);
    });
  }

  function itemIcon(c,kind) {
    if(kind==='coins'){
      disc(c,0,0,20,'#ef8a0a','#ffe257',5);
      text(c,'★',0,2,26,'#fff8a6');
    }else if(kind==='ball'){
      disc(c,0,0,20,white,ink,2);
      c.save();c.clip();
      for(let j=0;j<5;j++){
        c.rotate(tau/5);
        line(c,[[0,0],[0,-16]],null,ink,1.55);
        line(c,[[-6,-19],[0,-12],[6,-19],[3,-22],[-3,-22]],ink);
      }
      line(c,[[0,-8],[8,-2],[5,7],[-5,7],[-8,-2]],ink);
      c.restore();
    }else if(kind==='rocket'){
      c.save();c.rotate(.55);
      line(c,[[-6,10],[0,27],[6,10]],gold,'#ff651c',2);
      line(c,[[-14,16],[-12,6],[0,-8],[12,6],[14,16],[0,10]],'#ff4141',ink,2);
      c.beginPath();c.moveTo(0,-23);c.quadraticCurveTo(13,-9,7,12);
      c.lineTo(-7,12);c.quadraticCurveTo(-13,-9,0,-23);color(c,white,ink,2);
      line(c,[[0,-22],[6,-11],[-6,-11]],'#ff4141');
      disc(c,0,-2,4.8,ice,ink,1.8);c.restore();
    }else if(kind==='banana'){
      line(c,[[-2,-14],[4,-13],[3,-3],[11,7],[22,6],[17,14],[10,13],[2,8],
        [6,17],[-3,22],[-8,20],[-3,12],[-6,6],[-13,10],[-21,8],[-24,1],
        [-15,3],[-7,-4]],gold,ink,2);
      line(c,[[-5,-14],[4,-12],[6,-18],[-2,-21]],'#ffe19a',ink,2);
      line(c,[[-1,-7],[-1,0],[7,8],[13,10]],null,'#fff8be',3);
    }else if(kind==='shield'){
      line(c,[[0,-22],[18,-15],[16,5],[10,14],[0,21],[-10,14],[-16,5],[-18,-15]],
        '#159e90',white,2);
      line(c,[[-1,-18],[14,-12],[12,3],[8,10],[-1,17]],colors.shield);
      line(c,[[-2,-12],[8,-12],[1,-1],[7,-1],[-6,14],[-2,3],[-8,3]],white,ink,1.6);
    }else if(kind==='reverse'){
      disc(c,0,0,20,'#f3356a',white,2);
      for(let i=0;i<2;i++){
        line(c,[[-13,-4],[3,-4],[3,0],[14,-6],[3,-14],[3,-9],[-13,-9]],white);
        c.rotate(PI);
      }
    }else{
      c.save();c.rotate(.4);c.lineCap='butt';
      c.beginPath();c.moveTo(-13,-16);c.lineTo(-13,2);
      c.arc(0,2,13,PI,0,true);c.lineTo(13,-16);color(c,null,ink,14);color(c,null,'#ff4262',10);
      for(const x of [-13,13])box(c,x-5,-16,10,9,0,white);
      c.restore();
    }
  }
  function circleButton(c,b,held,paint,edge,draw){
    local(c,b.x,b.y,b.r/44*(held ? .939 : 1),()=>{
      disc(c,0,4,44,'#0a1d3da3');
      disc(c,0,0,43,paint,edge,2.5);
      disc(c,0,0,37,null,'#ffffff52',1.7);
      draw();
    });
  }
  function key(c,s,w){
    box(c,-29-w,-24,w,22,6,ink,rim,1.5);
    text(c,s,-29-w/2,-12,14);
  }
  function turboButton(c,b,a,pad,done){
    const active=a.turbo>0,locked=done||a.finish||a.spin>0;
    const ready=!locked&&!a.turboCd;
    const fill=active?gradient(c,-40,40,'#14ffff','#1660ea'):
      ready?gradient(c,-40,40,'#23c7ff','#1254ed'):panel;
    circleButton(c,b,pad.turbo&&active,fill,ready||active?white:'#96b3d1',()=>{
      if(!locked&&a.turboCd>0){
        c.beginPath();c.arc(0,0,40,-PI/2,-PI/2+tau*(1-a.turboCd/R.TURBO_CD));
        color(c,null,active?gold:ice,5);
        text(c,(Math.ceil(a.turboCd*10)/10).toFixed(1)+'s',0,-9,23,white,2,true);
      }else{
        line(c,[[0,-30],[16,-30],[5,-15],[17,-15],[-9,8],[-3,-8],[-16,-8]],ready?gold:'#93adca',ink,2.6);
      }
      text(c,active?'加速中':'加速',0,18,active?16:19,ready||active?white:'#c5ddef',2);
      if(!pad.touch)key(c,'F',23);
    });
  }
  function steering(c,b,pad,reversed){
    if(pad.tilt){
      circleButton(c,b.center,false,panel,rim,()=>{
        local(c,10*pad.steer,-10,1,()=>{
          c.rotate(.65*pad.steer);
          box(c,-11,-16,22,32,5,'#234c7d',white,2.5);
          box(c,-7,-12,14,18,2,ice);
          disc(c,0,11,1.6,white);
        });
        text(c,pad.calibrating?'校准中':'回正',0,20,16,ice);
      });
      circleButton(c,b.keys,false,panel,rim,()=>{
        for(const sign of [-1,1])
          line(c,[[sign*8,-18],[sign*19,-9],[sign*8,0]],null,white,4);
        text(c,'按键',0,19,17);
      });
    }else for(const sign of [-1,1]){
      const held=sign*pad.steer>.05;
      circleButton(c,sign<0?b.left:b.right,held,reversed?(held?'#ff285a':'#881735'):held?'#168cfe':panel,rim,()=>{
        c.scale(reversed?-sign:sign,1);
        line(c,[[23,0],[1,-20],[1,-9],[-19,-9],[-19,9],[1,9],[1,20]],white,ink,2);
      });
    }
  }
  function effects(c,race){
    const a=race.player;
    if(a.finish||race.done)return;
    let y=117;
    const chip=(kind,label,sec,danger=false)=>{
      const accent=colors[kind];
      box(c,0,y-15,126,31,11,danger?'#a80d39':panel,danger?white:accent,1.7);
      local(c,17,y,.54,()=>itemIcon(c,kind));
      text(c,label,sec?53:77,y+1,17);
      if(sec)text(c,Math.ceil(sec*10)/10+'s',96,y+1,16,danger?white:accent);
      y+=36;
    };
    const shot=race.shots.find(f=>f.target===a);
    if(shot&&!a.shield&&!a.immune){
      chip(shot.kind,a.item==='shield'?'快开护盾':shot.kind==='reverse'?'反向来袭':'足球来袭',0,true);
    }
    if(a.reverse>0)chip('reverse','反向',a.reverse,true);
    if(a.shield>0)chip('shield','护盾',a.shield);
    if(a.magnet>0)chip('magnet','磁铁',a.magnet);
    if(a.coinBoost>0)chip('coins','金币',a.coinBoost);
    if(a.rocketBoost>0)chip('rocket','火箭',a.rocketBoost);
  }
  // Match the exact charge thresholds used by the driving simulation.
  function segment(charge,i){
    const start=i===0?0:i===1?.34:.67;
    return clamp((charge-start)/(i===0?.34:.33),0,1);
  }
  function controls(c,w,h,u,race,pad){
    const b=buttons(w,h,pad),a=race.player;
    const tone=driftColors[a.tier];
    if(pad.touch)steering(c,b,pad,a.reverse>0);
    turboButton(c,b.turbo,a,pad,race.done);
    circleButton(c,b.drift,pad.drift,pad.drift?'#ff8616':'#f94425f2',white,()=>{
      if(a.drift){
        c.lineCap='butt';
        for(let i=0;i<3;i++){
          const begin=-PI/2+i*tau/3+.047, span=tau/3-.094;
          const charge=segment(a.charge,i);
          c.beginPath();c.arc(0,0,43,begin,begin+span);
          color(c,null,ink,9);
          if(charge){
            c.beginPath();c.arc(0,0,43,begin,begin+span*charge);
            color(c,null,driftColors[i+1],6.3);
          }
        }
        c.lineCap='round';
      }
      for(const d of [-1,1]){
        const x=d*8;
        line(c,[[x,0],[x+8,-8],[x-2,-17],[x+4,-24]],null,white,4.5);
      }
      text(c,'漂移',0,17,19,white,2);
      if(!pad.touch)local(c,49,52,1,()=>key(c,'空格',40));
    });
    const kind=a.item,accent=colors[kind]||'#d7eaff';
    const itemPaint=kind?gradient(c,b.use.y-b.use.r,b.use.y+b.use.r,'#2c6cac',ink):panel;
    circleButton(c,b.use,kind&&pad.use,itemPaint,accent,()=>{
      if(kind){
        local(c,0,-10,1,()=>itemIcon(c,kind));
        text(c,labels[kind],0,21,17,accent,2);
      }else{
        text(c,'?',0,-10,33,white,0,true);
        text(c,'道具',0,18,16);
      }
      if(!pad.touch)local(c,40.5,-26,1,()=>key(c,'E',23));
    });
    const edge=pad.touch?(b.right||b.keys):null;
    const left=edge?edge.x+edge.r+5:0;
    const right=(b.turbo.y===b.use.y?b.drift.x-b.drift.r:b.turbo.x-b.turbo.r)-5;
    const k=Math.min(u,(right-left)/145);
    const cx=clamp(w/2,left+71*k,right-71*k);
    local(c,cx,h-34*k-safeArea(w,h).bottom,k,()=>{
      const speed=Math.max(0,Math.round(a.v*3.6));
      text(c,speed,-17,-3,37,white,5,true);
      text(c,'km/h',45,1,15,white,3,true);
      box(c,-63,20,126,7,4,ink);
      const boosts=R.boostCount(a);
      if(speed)box(c,-63,20,Math.min(126,speed*.86),7,4,boosts?ice:gold);
      if(boosts>1&&!a.drift)text(c,boosts+' 重加速',0,-38,20,ice,4,true);
      if(a.drift){
        text(c,a.tier?a.tier+' 级 · 松开加速':'漂移蓄力',0,-51,20,tone,4);
        for(let i=0;i<3;i++){
          const x=-66+i*45,charge=segment(a.charge,i);
          box(c,x,-38,41,8,3,ink,rim,1);
          if(charge)box(c,x+1,-37,39*charge,6,2,driftColors[i+1]);
        }
      }
    });
  }

  R.buttons=buttons;
  R.hud=function(c,w,h,race,pad){
    const safe=safeArea(w,h);
    const u=Math.min((w-2*safe.x)/470,h/560,1.64);
    c.save();
    c.textBaseline='middle';c.textAlign='center';c.lineJoin=c.lineCap='round';
    c.save();c.translate(0,safe.top);
    local(c,safe.x+13*u,13*u,u,()=>rank(c,race));
    local(c,safe.x+13*u,13*u,u,()=>effects(c,race));
    local(c,w/2,13*u,u,()=>progress(c,race));
    minimap(c,w-safe.x,u,race);
    c.restore();
    controls(c,w,h,u,race,pad);
    c.restore();
  };
})(window.SheepRace=window.SheepRace||{});

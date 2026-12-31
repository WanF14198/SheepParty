'use strict';
// Fixed 60 Hz. Local x points east, s points along the boardwalk (-Z).
const HarborPlay=window.HarborPlay=(()=>{
 const {abs,sin,cos,hypot}=Math, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const C=HarborCourse,{doors,swings,boardAt,honey,narrow}=C;
 const fans=C.fans.map((s,i)=>({s,x:i%2?2:-2,w:i%2?-1.55:1.35}));
 // s is a material coordinate on the gangway. Project the same rigid span in physics and rendering.
 const slope=t=>{const u=clamp(t/30,0,1);return 1.17*(1-u*u*(3-2*u))-Math.atan(.24)};
 const hatch={s:-5.85,half:9.8,clearance:1};
 const gateGap=angle=>hatch.half*(1-cos(angle));
 const span=Math.hypot(10,2.4),onRamp=s=>s>=-16&&s<-6;
 const projected=(s,t)=>onRamp(s)?-16+(s+16)*span*.1*cos(slope(t)):s;
 const height=(s,x=0,t=30)=>s<-16?5.4:onRamp(s)?5.4+(s+16)*span*.1*sin(slope(t)):3+C.rise(s)-(s>=413?clamp(x-10,0,80)*.18:0);
 const swing=(s,t)=>1.04*sin(t*2+s);
 const radius=.56, cooldown=.84;
 const progress=p=>p.turn?420+10+p.x:p.s;
 function create(practice=false,random=Math.random){
  const rows=doors.map(()=>{const a=Math.floor(random()*5);return Array.from({length:5},(_,i)=>({good:i===a,seen:false}))});
  const players=Array.from({length:8},(_,i)=>({i,x:(i%4-1.5)*2.6,s:practice?(i<4?0:3):(i<4?-25.5:-20.5),y:0,v:0,vx:0,vs:0,fx:0,fs:1,lock:0,safe:0,cd:0,slip:0,dead:0,cp:0,turn:false,dive:false,done:0,head:0,shot:0,speed:i?5.95+random()*1.05:7.6}));
  const distance=(a,b)=>hypot(a.x-b.x,projected(a.s,g.t)-projected(b.s,g.t));
  const boards=C.boards.map(()=>({angle:0,w:0}));
  const cells=C.honeyLayout(random);
  const tile=(s,x)=>C.cellAt(s,x,cells,.38);
  const tilt=s=>Math.tan(boards[boardAt(s)]?.angle||0);
  const offset=(s,x)=>(x-(C.axes[boardAt(s)]??0))*tilt(s);
  // The visible top is 36 units wide before rotation. Never extend its plane into the channel.
  function supported(s,x){
   const i=boardAt(s);
   return i<0?!C.channel(s):abs(x-C.axes[i])<=C.halfWidth*cos(boards[i].angle);
  }
  function press(p,power){
   const i=boardAt(p.s);
   if(i>=0&&supported(p.s,p.x))boards[i].w=clamp(boards[i].w-(p.x-C.axes[i])*power*.43,-.55,.55);
  }
  const floor=p=>height(p.s,p.x,g.t)+(supported(p.s,p.x)?offset(p.s,p.x):0),level=p=>floor(p)+p.y;
  const ball={x:-9+13*random(),s:-23+(random()-.5)*1.2,vx:0,vs:0,hot:0,owner:-1};
  const gate={angle:practice?Math.PI/2:0,target:0,hits:0};
  const g={gate,effects:[],feed:[],players,rows,ball,ready:180,t:practice?31:0,frame:practice?1860:0,boards,cells,tilt,floor,supported,obstacles:Array.from({length:C.obstacles},(_,i)=>C.hillPose(i,practice?31:0)),arrivals:[],msg:'',until:0,step};
  function tell(p,text){if(!p.i){g.msg=text;g.until=g.t+1.35}}
  function pulse(kind,x,y,s,local){g.effects.push({kind,x,y,s,local,t:g.t})}
  // Snapshot world impulse before steering, friction or a ramp changes velocity.
  function react(p,x,s,power){
   const length=hypot(x,s)||1;
   p.struck=g.t;p.blow={x:x/length,s:s/length,power,yaw:Math.atan2(-p.fx,p.fs)};
  }
  function hit(p,x,s,text,source=null,shot=false,direct=false){
   if(p.dead||p.done)return false;
   // A direct shot beats ordinary stagger immunity, never rescue protection.
   if(p.safe&&(!direct||p.rescued>g.t)){
    if(source!==null){
     pulse('block',p.x,level(p)+1,projected(p.s,g.t),!p.i||source===0);
     tell(players[source],'对手保护中！');
    }
    return false;
   }
   const head=source!==null&&!shot;
   if(source!==null&&!p.cp){p.knocked=true;p.jumpGate=false}
   react(p,x,s,direct?1:shot?.82:head?(hypot(x,s)>18?.75:.45):.66);
   if(source===null)pulse('crash',p.x,level(p)+1.1,projected(p.s,g.t),!p.i);
   p.credit=source===null?null:{source,shot,until:g.t+(head?.72:1.55)};
   Object.assign(p,{vx:x,vs:s,v:direct?9:head?3.8:6,lock:direct?.47:shot?.32:head?.19:.48,safe:1.22,dive:false,head:0,shot:0});
   tell(p,text);return true;
  }
  function explode(b,target){
   const kicker=players[b.owner];let count=0,local=!kicker.i;
   for(const q of players){
    if(q===kicker||q.dead||q.done||q.s>=-16||q.y>1.85||distance(q,b)>3.15)continue;
    const direct=q===target,a=direct?Math.atan2(b.vx,b.vs):Math.atan2(q.x-b.x,q.s-b.s),power=direct?38:21;
    if(hit(q,power*sin(a),power*cos(a),direct?'被足球轰飞！':'被冲击波震开！',b.owner,true,direct))count++;
    if(!q.i)local=true;
   }
   pulse('boom',target.x,6.62,target.s,local);
   if(count)tell(kicker,count>1?`爆射！一脚击飞 ${count} 只羊！`:'爆射命中！');
   b.hot=b.vx=b.vs=0;b.wait=.95;
  }
  // Only the exposed run across the landing is interruptible, never the ladder itself.
  const crossing=q=>q.dead&&!q.cp&&q.fall?.crest>=1&&C.onLanding(q.x,q.s);
  function nearby(p){return players.filter(q=>q!==p&&(!q.dead||crossing(q))&&!q.done&&abs(level(q)-level(p))<1.85).sort((a,b)=>distance(a,p)-distance(b,p))[0]}
  function attack(p,guard=false){
   if(p.cd||p.lock||p.dive)return;
   // At the yellow rails, meet either lane before the scripted runner passes through us.
   const incoming=guard&&players.filter(q=>crossing(q)&&distance(p,q)<=3.75&&abs(level(q)-level(p))<1.85)
    .sort((a,b)=>distance(p,a)-distance(p,b))[0];
   const q=incoming||nearby(p);
   if(guard&&!incoming&&(!q||distance(p,q)>=2.85||q.safe))return;
   p.cd=cooldown;p.guardUntil=0;
   if(!guard&&canShoot(p)){
    const goal=target(p),lead=Math.min(.28,distance(goal,ball)/31);
    const a=Math.atan2(goal.x+lead*goal.vx-ball.x,goal.s+lead*goal.vs-ball.s);
    p.shot=.32;p.fx=sin(a);p.fs=cos(a);
    Object.assign(ball,{owner:p.i,target:goal.i,vx:31*p.fx,vs:31*p.fs,hot:.95});
    pulse('kick',ball.x,6,ball.s,!p.i);tell(p,'足球爆射！');return;
   }
   p.head=.22;
   if(incoming||q&&distance(p,q)<2.85){
    const a=incoming?Math.atan2(-2.5,q.s-p.s):Math.atan2(q.x-p.x,q.s-p.s);
    p.fx=sin(a);p.fs=cos(a);
    if(crossing(q)){
     // Release the scripted run at the visible contact point before applying knockback.
     Object.assign(q,{dead:0,fall:null,v:0,vx:0,vs:0,slip:0,safe:0,rescued:0,cd:0,shot:0});
    }
    const power=incoming?24:p.s<-16?14:13;
    if(hit(q,power*p.fx,power*p.fs,'被顶开了！',p.i)){
     p.connected=g.t;
     if(incoming)q.lock=.28;
     pulse('bash',q.x-.75*p.fx,level(q)+1.45,projected(q.s,g.t)-.75*p.fs,!p.i||!q.i);
     tell(p,'头顶命中！');
    }
   }
  }
  function target(p){
   return players.filter(q=>q!==p&&!q.done&&!q.dead&&q.s<-16&&q.y<=1.16)
    .sort((a,b)=>Number(a.rescued>g.t)-Number(b.rescued>g.t)||distance(a,ball)-distance(b,ball))[0];
  }
  function canShoot(p){return g.t<30&&!p.dead&&!ball.wait&&!ball.hot&&p.s<-16&&p.y<1.2&&distance(p,ball)<2.6&&!!target(p)}
  g.canShoot=canShoot;
  function boundBall(){
   const b=ball;
   function wall(k,n){const v='v'+k;b[k]=n;b[v]*=-.68}
   if(abs(b.x)>18.3)wall('x',Math.sign(b.x)*18.3);
   if(abs(b.s+23)>6.3)wall('s',-23+Math.sign(b.s+23)*6.3);
   const dx=b.x-11,ds=b.s+23;
   if(abs(dx)<5.62&&abs(ds)<4.82){
    if(5.62-abs(dx)<4.82-abs(ds))wall('x',11+Math.sign(dx||1)*5.62);
    else wall('s',-23+Math.sign(ds||1)*4.82);
   }
   const d=hypot(b.x+13,ds);
   if(d<2.54){const a=Math.atan2(b.x+13,ds);b.x=-13+2.54*sin(a);b.s=-23+2.54*cos(a);b.vx=b.vs=b.hot=0}
  }
  function moveBall(dt){
   const b=ball;
   if(b.wait){
    b.wait=Math.max(0,b.wait-dt);
    if(b.wait)return;
    for(let i=0;i<24;i++){
     b.x=-9+13*random();b.s=-23+(random()-.5)*4;
     if(players.every(q=>q.dead||distance(q,b)>2))break;
    }
   }
   // Substeps also resolve stationary contact, not just high speed shots.
   for(let k=0;k<4;k++){
    b.x+=b.vx*dt/4;b.s+=b.vs*dt/4;boundBall();
    for(const q of players){
     if(q.done||q.dead||q.s>=-16||q.y>1.16)continue;
     const dx=b.x-q.x,ds=b.s-q.s,d=hypot(dx,ds),r=radius+.98;
     if(d>=r)continue;
     const nx=d?dx/d:1,ns=d?ds/d:0;
     // A ball behind its kicker must roll around them, not tunnel through or stall.
     if(b.hot&&q.i===b.owner&&nx*b.vx+ns*b.vs<0){
      const side=nx*b.vs-ns*b.vx>=0?1:-1;
      const a=Math.atan2(ns,nx)+side*31*dt/(4*r),goal=players[b.target];
      b.x=q.x+r*cos(a);b.s=q.s+r*sin(a);
      const aim=Math.atan2(goal.x-b.x,goal.s-b.s);
      b.vx=31*sin(aim);b.vs=31*cos(aim);boundBall();continue;
     }
     if(b.hot&&q.i!==b.owner){
      explode(b,q);return;
     }
     b.x=q.x+nx*r;b.s=q.s+ns*r;
     if(!b.hot){const push=Math.max(0,(q.vx-b.vx)*nx+(q.vs-b.vs)*ns);b.vx+=nx*push;b.vs+=ns*push}
     boundBall();
    }
   }
   // If a wall or a crowd traps the ball, roll it into the nearest clear pocket.
   const clear=()=>players.every(q=>q.done||q.dead||q.s>=-16||q.y>1.16||distance(q,b)>=radius+.975);
   if(!clear()){
    const {x,s}=b;b.hot=b.vx=b.vs=0;
    search:for(let ring=1;ring<=40;ring++)for(let j=0;j<24;j++){
     b.x=x+.18*ring*cos(j*Math.PI/12);b.s=s+.18*ring*sin(j*Math.PI/12);boundBall();
     if(clear())break search;
    }
   }
   b.hot=Math.max(0,b.hot-dt);if(!b.hot){b.vx*=.92;b.vs*=.92}
  }
  // Vertical sheep capsule vs sphere, or three finite coaxial cylinders for the dumbbell.
  function hillClearance(x,s,y,b){
   const dx=x-b.x,ds=s-b.s,k=b.scale,{kind,r,plateX,plateHalf,gripHalf,gripR}=b.type;
   const feet=3+C.rise(s)+y,dy=Math.max(0,feet+.84-b.y,b.y-(feet+1.46));
   if(kind!=='dumbbell')return hypot(dx,ds,dy)-r*k-.84;
   const radial=hypot(ds,dy);
   const gap=(x,half,r)=>hypot(Math.max(0,abs(x)-half*k),Math.max(0,radial-r*k));
   return Math.min(gap(dx,gripHalf,gripR),gap(abs(dx)-plateX*k,plateHalf,r))-.84;
  }
  const hillSteps=12,hillDt=5/60;
  let hillForecastFrame=-1,hillForecast=[];
  function hillDodge(p,preferred){
   if(!g.obstacles.some(b=>b.s>p.s-4&&b.s<p.s+24))return {target:preferred,go:1};
   if(hillForecastFrame!==g.frame){
    hillForecastFrame=g.frame;
    hillForecast=Array.from({length:hillSteps},(_,j)=>Array.from({length:C.obstacles},(_,i)=>C.hillPose(i,g.t+(j+1)*hillDt)));
   }
   const speed=p.speed,lanes=[preferred,p.x,-8,-5.4,-2.7,0,2.7,5.4,8];
   let best=Infinity,answer;
   for(const go of [1,.35,0])for(const target of lanes){
    let x=p.x,s=p.s,vx=p.vx,vs=p.vs;
    let cost=(1-go)*6+.16*abs(target-preferred)+.13*abs(target-p.x);
    for(let j=0;j<hillSteps&&cost<best;j++){
     const t=(j+1)*hillDt,y=Math.max(0,p.y+p.v*t-11.5*t*t);
     const steer=clamp(target-x,-1,1),n=Math.max(1,hypot(steer,go));
     const tx=speed*steer/n,ts=speed*go/n;
     // Match the 60 Hz velocity response across five simulated ticks.
     const decay=1-(y?(p.dive?1.15:5):14)/60;
     const k=1-decay**5,mean=decay*k/((1-decay)*5);
     x=clamp(x+(tx+(vx-tx)*mean)*hillDt,-9.1,9.1);s+=(ts+(vs-ts)*mean)*hillDt;
     vx+=(tx-vx)*k;vs+=(ts-vs)*k;
     for(const b of hillForecast[j]){
      if(b.scale<=.025||abs(s-b.s)>3.25||abs(x-b.x)>3.4)continue;
      const d=hillClearance(x,s,y,b);
      if(d<.36)cost+=(d<0?12:0)+6*(.36-d);
     }
    }
    if(cost<best){best=cost;answer={target,go}}
   }
   return answer;
  }
  function hillContact(p){
   for(const b of g.obstacles){
    if(b.scale<=.025||abs(p.s-b.s)>3||abs(p.x-b.x)>3||hillClearance(p.x,p.s,p.y,b)>=0)continue;
    const side=Math.sign(p.x-b.x||p.vx||p.i%2-.5),kind=b.type.kind;
    const weight=kind==='dumbbell',basket=kind==='basketball';
    const dx=basket?clamp(.66*b.vx+3.4*side,-10,10):side*(weight?7.5:5.3);
    hit(p,dx,weight?-13:basket?-8:-10,weight?'躲开滚动哑铃！':basket?'小心弹跳篮球！':'小心滚动足球！');
    // At most one obstacle response per frame, including protected hits.
    break;
   }
  }
  function bot(p){
   const {s,x,i}=p;let target=sin(g.t*.95+i*4)*4,go=1,jump=false,fire=false;
   if(s<-16){
    if(g.t<20){const q=nearby(p)||ball;target=clamp(q.x+2*sin(g.t+i),-12,4);go=clamp((q.s-s)*.65+sin(g.t*2+i)*.65,-1,1);fire=(g.frame+13*i)%78===0}
    else {target=(i%3-1)*1.97;go=abs(x)>2.55?clamp(-20-s,-1,1):1}
   }else if(s<6){target=(i%3-1)*1.97;fire=s<-6&&(g.frame+i*17)%91===0}
   if(s>=-16&&s<4&&gate.angle<Math.PI/2&&gateGap(gate.angle)>=hatch.clearance)target=0;
   if(s<6)return {x:clamp(target-x,-1,1),go,jump,fire};
   if(s<77){
    const a=tilt(s),axis=s<29?C.axes[0]:s<40?0:s<54?C.axes[1]:0;
    target=axis+(i%3-1)*1.85+clamp(a*14,-3,3);
    if(!p.y&&(s>32.9&&s<35.1||abs(a)>.105&&(x-axis)*a<-.5||s>56&&s<59||s>10.6&&s<12.9&&offset(14,x)>.36))jump=true;
    if(p.y>0&&!p.dive&&p.v<2&&s>33&&s<37)jump=true;
   }else if(s<130)jump=fans.some(f=>f.s-s>1.6&&f.s-s<1.85)&&!p.y;
   else if(s<191){
    target=(i%3-1)*1.25;
    const next=swings.find(d=>d>s);
    if(next&&next-s>2.3&&next-s<4.5){
     const eta=g.t+(next-s)/(p.speed)+.06;
     if(abs(sin(eta*2+next))<.85)go=0;
    }
   }else if(s<270){
    // Pick a clear approach after a rescue rather than following a broken trail.
    if(s<194&&p.route==null){
     const lanes=Array.from({length:8},(_,j)=>(j-3.5)*3.65);
     const cost=x=>cells.reduce((n,c)=>n+(abs(c.x-x)<2.08&&(c.hole||c.back||c.breakAt)?1:0),0)
       +players.filter(q=>q!==p&&!q.dead&&q.s>190&&q.s<256&&q.route===x).length*8;
     p.route=lanes.reduce((a,b)=>cost(b)<cost(a)?b:a,lanes[i]);
    }
    target=p.route??0;
    if(s<195&&abs(x-clamp(target,-9,9))>1.1)go=.14;
    if(s>193){
     if(s>259)target=clamp(target,-8,8);
     const unsafe=d=>{
      if(!honey(s+d))return false;
      const c=tile(s+d,x+clamp(target-x,-d*.6,d*.6));
      return !c||c.breakAt&&c.breakAt<=g.frame+d*10+4;
     };
     // Launch just before the lip. Only dive when the predicted landing is unsafe.
     if(!p.y)jump=[.3,.8,1.3,1.75].some(unsafe);
     else if(!p.dive&&p.v<2){
      const d=(p.v+Math.sqrt(p.v*p.v+46*p.y))/23*Math.max(4,p.vs);
      jump=unsafe(d)||unsafe(d+.6);
     }
    }
   }else if(s<347){
    ({target,go}=hillDodge(p,sin(i)*5));
   }else if(s<405){
    const k=doors.findIndex(d=>d>s);if(k>=0){const r=rows[k];let lane=r.findIndex(d=>d.seen&&d.good);if(lane<0)lane=(i+k)%5;
     for(let j=0;j<5&&r[lane].seen&&!r[lane].good;j++)lane=(lane+1)%5;
     target=lane*4-8;if(doors[k]-s<3&&abs(target-x)>1.05)go=clamp(doors[k]-s-2.1,-1,0);
    }else target=0;
   }
   else target=sin(i)*3;
   if(p.turn)return {x:clamp(s-420,-1,1),go:1};
   return {x:clamp(target-x,-1,1),go,jump,fire:fire||(s>0&&(g.frame+i*12)%181===0)};
  }
  function terrain(t,dt){
   boards.forEach((b,i)=>{
    let moment=0;
    const riders=players.filter(p=>!p.dead&&!p.done&&boardAt(p.s)===i);
    const feet=riders.map(level);
    for(const p of riders)if(!p.falling&&!p.y&&!p.v)moment+=p.x-C.axes[i];
    // Damped return, bounded velocity and a dry low edge even at full load.
    const limit=.14;
    b.w=clamp(b.w+(-.36*moment-11*b.angle-5.6*b.w)*dt,-.55,.55);
    b.angle=clamp(b.angle+b.w*dt,-limit,limit);
    if(abs(b.angle)>=limit&&b.w*b.angle>0)b.w=0;
    riders.forEach((p,j)=>{
     if(p.y||p.v||p.falling||!supported(p.s,p.x))p.y=feet[j]-floor(p);
    });
   });
   for(const c of cells){
    if(c.back&&g.frame>=c.back)c.back=0;
    if(c.breakAt&&g.frame>=c.breakAt){c.breakAt=0;c.back=g.frame+600}
   }
   g.obstacles.forEach((b,i)=>C.hillPose(i,t,b));
  }
  // A single ladder with two grips across each rung. Reserve a clear foot
  // before leaving the current; a stopped human never blocks both sides.
  function returnToDeck(p,input){
   const f=p.fall,w=C.rescueWater;
   f.age++;
   if(f.age<=39)return;
   if(!f.grip){
    const left=f.route.length-f.travel;
    // Queue by distance to the foot, not by frame number or starting x.
    let room=left;
    for(const q of players){
     if(q===p||!q.dead||q.cp||q.fall.grip)continue;
     const h=q.fall,delta=left-(h.route.length-h.travel);
     if((h.water<w.s)!==(f.water<w.s)||delta<0||(!delta&&q.i>p.i))continue;
     if(h.stream===f.stream||left<11)room=Math.min(room,Math.max(0,delta-2.7));
    }
    if(left<7&&!f.side){
     const free=side=>!players.some(q=>q!==p&&q.dead&&!q.cp&&q.fall.side===side&&(!q.i&&!q.fall.crest||q.fall.rung<5.6));
     const preferred=f.water<w.s?-1:1;
     f.side=free(preferred)?preferred:free(-preferred)?-preferred:0;
     if(f.side)f.ts+=f.side*w.gripOffset;
     if(!f.side)return;
    }
    // Accelerate out of the splash, bleed speed on the tight final bend.
    f.travel+=Math.min(room,(f.age-39)*.026,.39,.066+left*.028);
    if(f.travel>=f.route.length){f.grip=true;f.next=g.frame+39+p.i*3}
    return;
   }
   if(f.crest){
    const u=C.crestProgress(++f.crest);
    p.x=w.x1+(w.x2-w.x1)*u;p.s=f.ts;p.y=.12*sin(Math.PI*u);
    if(f.crest>=47)p.dead=0;
    return;
   }
   for(const key of ['cool','swing','guard'])if(f[key])f[key]--;
   if(f.stun){
    const u=--f.stun/24;f.rung=f.low+(f.high-f.low)*u*u*(3-2*u);return;
   }
   const go=p.i?1:clamp(input.go||0,-1,1);
   const enemy=players.filter(q=>q!==p&&q.dead&&!q.cp&&q.fall.grip&&!q.fall.crest&&!q.fall.guard)
    .map(q=>({q,d:Math.hypot((q.fall.rung-f.rung)*.916,(q.fall.side-f.side)*w.gripOffset)}))
    .filter(v=>v.d<3.15).sort((a,b)=>a.d-b.d)[0]?.q;
   if(!f.cool&&(p.i?enemy&&g.frame>=f.next:input.fire)){
    f.cool=68;f.swing=17;f.dir=enemy?Math.sign(f.side-enemy.fall.side)||f.side:f.side;
    if(enemy){
     const h=enemy.fall,u=h.rung/10;
     h.high=h.rung;h.low=Math.max(0,h.rung-2.65);h.stun=24;h.guard=98;
     h.swing=0;h.hit=f.dir;
     pulse('bash',w.x0+(w.x1-w.x0)*u,w.y0+1.1+(w.y1-w.y0)*u,w.s-w.ladderOffset+h.side*w.gripOffset,!p.i||!enemy.i);
     f.success=g.frame+32;
    }
   }
   // Releasing up holds the current rung indefinitely. No timeout or auto-revive.
   const speed=Math.abs(go)>.17?go:0;
   f.rung=clamp(f.rung+speed*(p.i?.064:.075)*(f.swing>9?.38:1),0,10);
   if(f.rung>=10){f.crest=1;p.x=w.x1;p.s=f.ts;p.y=0}
  }
  // Fixed quay hinges. Each inner corner sweeps forward into the boardwalk.
  function moveGate(t,dt){
   if(t>=30)gate.target=Math.PI/2;
   gate.angle=Math.min(gate.target,gate.angle+dt*(t>=30?1.9:1.1));
  }
  function gateContact(p,impact){
   const {half,s,clearance}=hatch,a=gate.angle;
   if(p.s<s-clearance-.4||p.s>s+half+clearance)return;
   const side=p.x<0?-1:1,x=abs(p.x),c=cos(a),d=sin(a),gap=gateGap(a),tip=s+half*d;
   // Project the body onto the rotating leaf, including the round free end.
   const u=clamp((half-x)*c+(p.s-s)*d,0,half);
   const dx=x-(half-u*c),ds=p.s-(s+u*d),dist=hypot(dx,ds);
   if(dist>=clearance)return;
   if(impact&&p.jumpGate&&p.y>0&&p.vs>.3&&!p.lock&&g.t<30&&gate.target<Math.PI/2){
    gate.hits++;gate.target=Math.min(Math.PI/2,gate.target+(p.dive?15:10)*Math.PI/180);
    p.jumpGate=false;p.dive=false;p.vs=-2.5;p.v=Math.min(p.v,1);
    pulse('bash',p.x,level(p)+.75,p.s-ds,!p.i);
    tell(p,'撞开了一点！继续向前跳');
   }
   if(u===half&&gap<clearance){
    p.s=tip-Math.sqrt(Math.max(0,clearance**2-dx**2));p.vs=Math.min(0,p.vs);return;
   }
   const nx=side*dx/(dist||1),ns=ds/(dist||1),v=Math.min(0,p.vx*nx+p.vs*ns);
   p.x+=nx*(clearance-dist);p.s+=ns*(clearance-dist);
   p.vx-=v*nx;p.vs-=v*ns;
  }
  function step(input={}){
   if(g.ready){g.ready--;return}
   const dt=1/60,t=g.t=++g.frame/60;
   moveGate(t,dt);
   if(g.frame===1800&&players[0].s<4&&gate.angle<Math.PI/2)tell(players[0],'阶梯停稳，闸门开启！');
   terrain(t,dt);
   g.effects=g.effects.filter(e=>t-e.t<.4);
   g.feed=g.feed.filter(e=>e.until>t);
   for(const p of players){
    if(p.done)continue;
    if(p.dead){
     if(p.cp)p.dead--;else returnToDeck(p,input);
     if(!p.dead){
      Object.assign(p,{x:p.fall.tx,s:p.fall.ts,y:0,v:0,vx:0,vs:0,falling:false,knocked:false,blow:null,belly:false,heavy:false,rescued:t+1.7,safe:1.7,slip:0,lock:0,dive:false});
      if(!p.cp)Object.assign(p,{fx:1,fs:0,cd:0,shot:0,land:t,impact:.53});
      p.fall=null;
     }
     continue;
    }
    for(const key of ['lock','cd','safe','head','shot'])p[key]=Math.max(0,p[key]-dt);
    let {x=0,go=0,jump,fire}=p.i?bot(p):input;
    const n=Math.max(1,hypot(x,go));x/=n;go/=n;
    if(p.turn)[x,go]=[go,-x];
    const old=p.s,ox=p.x,feet=level(p);
    if(!p.lock){
     if(jump){
      if(!p.y&&!p.v&&!p.falling){
       press(p,.052);p.v=9.8;p.vx+=p.slip*.34;p.slip=0;p.launch=t;p.jumpGate=p.s<4;
      }else if(p.y>0&&!p.dive){
       const d=hypot(x,go),fx=d>.1?x/d:p.fx,fs=d>.1?go/d:p.fs;
       p.dive=true;p.lunge=t;p.v=clamp(p.v*.6+2.6,2.8,6.6);
       p.vx=fx*15.5;p.vs=fs*15.5;
      }
     }
     const k=(p.dive?1.15:p.y?5:14)*dt,speed=p.speed;
     if(!p.head&&!p.shot&&hypot(x,go)>.1){p.fx=x/hypot(x,go);p.fs=go/hypot(x,go)}
     const guard=C.onLanding(p.x,p.s);
     if(!guard)p.guardUntil=0;
     else if(fire||(!p.i&&input.holdFire))p.guardUntil=g.frame+18;
     if(fire||guard&&p.guardUntil>=g.frame)attack(p,guard);
     // Only accelerate forward along the exit, preserving lateral control at the turn.
     const express=p.turn&&x>0?1+2.15*clamp((p.x+2)/15,0,1):1;
     p.vx+=(x*speed*express-p.vx)*k;p.vs+=(go*speed-p.vs)*k;
    }
    const lean=p.falling?0:tilt(old),airborne=p.falling||p.y!==0||p.v!==0;
    // Sliding is independent of steering friction; steep slopes overpower running.
    const downhill=airborne?0:-Math.sign(lean)*Math.max(0,abs(lean)-.055)*53;
    p.slip+=(downhill-p.slip)*(lean&&!airborne?4:12)*dt;
    p.x+=(p.vx+p.slip)*dt;p.s+=p.vs*dt;p.v-=23*dt;p.y+=p.v*dt;
    const balance=old>11&&old<61;
    if(balance){
     // Keep absolute foot height in flight. Only step onto a raised lip from above.
     const top=floor(p),dy=feet-top,ground=supported(p.s,p.x);
     if(ground&&(boardAt(old)!==boardAt(p.s)||p.falling)&&dy<-(airborne?.12:.48)){
      p.s=old;p.x=ox;p.vs=p.vx=0;
     }
     p.falling=!supported(p.s,p.x);
     if(airborne||p.falling||dy>.45)p.y=feet+p.v*dt-floor(p);
     if(!p.falling&&p.y<=0)p.y=0;
    }
    const a=slope(t);
    // Outside the six-unit ramp the bow ends at the deck edge, even in flight.
    // Enter the sea rescue from the hull, never from the raised ramp's virtual floor.
    const overBow=!p.cp&&old<-16&&p.s>=-16&&abs(p.x)>=3&&(!p.i||p.lock||p.knocked);
    if(overBow)p.s=-16.01;
    if(!p.cp&&p.knocked&&p.s>=-16){
     // Bleed off forward launch speed on the ramp. A hit cannot grant shore progress.
     if(p.vs>0)p.vs*=.87;
     if(a>0&&p.vs>0)p.vs*=1-.35*sin(a);
    }
    gateContact(p,true);
    if(onRamp(p.s)&&a>0&&abs(p.x)<3){
     if(p.y>0)p.y-=Math.max(0,p.s-Math.max(-16,old))*sin(a)*span*.1;
     if(p.y<=0&&!p.lock){p.y=p.v=0;p.vs=-3-5*sin(a);p.s=Math.max(-16.45,old+p.vs*dt);p.dive=false}
    }
    if(!p.cp&&p.s>=-6&&(p.knocked||abs(p.x)>3)){
     p.s=old;p.vs=Math.min(p.vs,0);
    }
    if(onRamp(old)&&p.s>=-6)p.y+=Math.max(0,2.4+span*sin(a));
    if(p.s<-16&&p.x>5&&p.x<17&&abs(p.s+23)<5.2){if(ox<=5||ox>=17)p.x=ox;else p.s=old}
    if(old<-16&&p.s>=-16&&abs(p.x)>=3&&p.i&&!p.lock)p.s=-16.05;
    if(p.s>=-16&&p.s<-6&&abs(ox)<3&&!p.lock&&p.y>=-.45)p.x=clamp(p.x,-2.05,2.05);
    if(p.s>=-6){p.cp=Math.max(p.cp,1);p.s=Math.max(p.s,-5.8)}else if(p.cp)p.s=-5.8;
    if(!p.turn&&p.s>=420){p.turn=true;p.s=420;p.vx=p.vs;p.vs=0;tell(p,'右转完成 · 继续向前过牌楼')}
    if(p.turn){p.s=clamp(p.s,415.6,424.4);p.x=Math.max(-9.3,p.x);if(p.x>=102){p.done=t;p.x=102;g.arrivals.push(p.i);continue}}
    else if(p.s>=-6&&boardAt(p.s)<0&&!C.channel(p.s)&&!honey(p.s)&&!narrow(p.s))p.x=clamp(p.x,-9.4,9.4);
    const c=tile(p.s,p.x);
    const off=p.s<-16?(abs(p.x)>18.9||p.s<-30)&&!C.onLanding(p.x,p.s):p.s<-6?abs(p.x)>3:
     narrow(p.s)?abs(p.x)>3.8:balance?!supported(p.s,p.x):
     honey(p.s)&&!c&&(abs(p.x)>10||p.s>196.6&&p.s<267.4);
    if(!overBow&&!off&&p.y<=0&&p.y>-.45){
     p.knocked=false;
     if(airborne&&p.v< -1){
      press(p,Math.min(.095,-p.v*.008));p.land=t;p.impact=Math.min(1,-p.v/9);
      p.belly=p.dive;p.heavy=!!p.blow&&p.blow.power>=.6&&t-p.struck<.95&&p.struck>(p.launch??-1);
      if(p.impact>.33&&(p.heavy||p.dive||!p.i)){
       pulse(p.heavy||p.dive?'slam':'land',p.x,floor(p)+.09,projected(p.s,t),!p.i);
      }
     }
     p.v=p.y=0;p.dive=false;p.jumpGate=false;
     if(c&&!c.breakAt)c.breakAt=g.frame+54;
    }
    if(overBow||(balance?off&&level(p)<=.12:p.y<-.45||off&&p.y<=0&&!p.cp)){
     const c=p.credit;
     if(c&&c.until>=t){g.feed.push({...c,victim:p.i,until:t+3.4,variant:g.frame%4});g.feed=g.feed.slice(-3)}
     p.guardUntil=0;p.route=null;p.credit=null;p.dead=p.cp?138:1;p.dive=false;p.head=0;
     const side=p.s>-23?1:-1;
     // Clear the rounded hull and side fins before descending to sea level.
     const shore=p.cp?0:side*(abs(p.x)>10?15:12);
     p.fall={x:p.x,s:projected(p.s,t),h:overBow?Math.max(5.4,feet):balance?.12:floor(p),wet:balance,water:p.cp?p.s:onRamp(p.s)?clamp(projected(p.s,t),-12,-9):-23+shore,
      wx:p.cp?p.x:onRamp(p.s)?Math.sign(p.x||1)*6:clamp(p.x,-19,19),tx:0,ts:p.cp};
     if(!p.cp){
      const f=p.fall,w=C.rescueWater;
      const stream=p.i%2?1:-1;
      Object.assign(f,{stream,route:C.drift(f.wx,f.water,stream),age:0,travel:0,side:0,rung:0,grip:false,
       cool:0,stun:0,swing:0,guard:0,crest:0,tx:w.x2,ts:w.s-w.ladderOffset});
     }
     tell(p,p.cp?'落水！救生圈送回检查点':'落水！顺流返回旋涡');continue;
    }
    if(p.turn||p.s<0)continue;
    if(!p.falling&&!p.y)for(const c of [7,61,76,131,156,173,193,272,303,332,350,369,391,410])if(p.s>=c&&p.cp<c)p.cp=c;
    for(const f of fans){const a=t*f.w,dx=p.x-f.x,dz=p.s-f.s,r=dx*cos(a)+dz*sin(a);if(abs(r)<7.55&&abs(dz*cos(a)-dx*sin(a))<.85&&p.y<1)hit(p,-sin(a)*Math.sign(r*f.w)*9,-6,'跳过粉色横杆！')}
    doors.forEach((s,k)=>{
     if(old>=s-.65||p.s<s-.65)return;
     const lane=clamp(Math.floor((p.x+10)/4),0,4),d=rows[k][lane];
     if(!d.good||abs(p.x-(lane*4-8))>1.2){
      p.s=s-.8;p.vs=-5;p.lock=.26;react(p,0,-1,.32);
      pulse('crash',p.x,level(p)+1,s,!p.i);
      tell(p,d.good?'对准门中央':'假门！换一扇');
      if(d.good)return;
     }else if(!d.seen)tell(p,'撞开真门！');
     if(!d.seen)d.at=t;
     d.seen=true;
    });
    for(const s of swings){const a=swing(s,t);if(hypot(p.s-s,p.x-6*sin(a),p.y+.85-(7.1-6*cos(a)))<2)hit(p,Math.sign(cos(t*2+s))*10,-3,'摆锤！等它荡开')}
    hillContact(p);
   }
   separate();moveBall(dt);
  }
  // Project equal-mass bodies in both horizontal axes, then reapply solid boundaries.
  // Never let a correction skip a trigger plane or shove someone through the cabin.
  function separate(){
   const live=players.filter(p=>!p.done&&!p.dead);
   for(const p of live){p.baseS=p.s;p.baseX=p.x}
   for(let pass=0;pass<18;pass++){
    let overlap=false;
    for(const a of live)for(const b of live){
     if(a.i>=b.i||abs(level(a)-level(b))>1.94)continue;
     const d=distance(a,b),gap=2.03-d;if(gap<.001)continue;
     overlap=true;
     const nx=d?(a.x-b.x)/d:1,ns=d?(projected(a.s,g.t)-projected(b.s,g.t))/d:0;
     const impulse=Math.max(0,(b.vx-a.vx)*nx+(b.vs-a.vs)*ns)*.5;
     for(const q of [a,b]){
      const k=q===a?1:-1;
      const prevS=q.s,prevX=q.x,feet=level(q);
      q.x+=nx*gap*.5*k;q.s+=ns*gap*.5*k;
      q.vx+=nx*impulse*k;q.vs+=ns*impulse*k;
      if(q.baseS<-16){
       q.s=Math.min(q.s,-16.01);
       if(q.x>5&&q.x<17&&abs(q.s+23)<5.2){
        if(q.baseX<=5)q.x=5;else if(q.baseX>=17)q.x=17;else q.s=-23+Math.sign(q.baseS+23)*5.2;
       }
      }else if(q.baseS<-6){if(!q.lock&&abs(q.baseX)<3)q.x=clamp(q.x,-2.05,2.05);q.s=clamp(q.s,-16,-6.01)}
      else if(q.turn){q.s=clamp(q.s,415.6,424.4);q.x=clamp(q.x,-9.3,101.99)}
      else {
       q.s=clamp(q.s,-5.8,419.99);if(boardAt(q.s)<0&&!C.channel(q.s)&&!honey(q.s))q.x=clamp(q.x,-9.1,9.1);
       for(const s of doors){
        if(q.baseS<s-.65)q.s=Math.min(q.s,s-.651);
        else if(q.baseS<s+1.1){q.s=Math.max(q.s,s-.65);const lane=rows[doors.indexOf(s)].findIndex(d=>d.good)*4-8;q.x=clamp(q.x,lane-1,lane+1)}
       }
      }
      if(prevS>11&&prevS<61){
       // Crowds cannot push a body under a raised lip or snap a falling sheep onto it.
       if(boardAt(prevS)!==boardAt(q.s)||supported(prevS,prevX)!==supported(q.s,q.x)){
        q.x=prevX;q.s=prevS;
       }else if(q.y||q.v||q.falling)q.y=Math.max(q.falling?-4:0,feet-floor(q));
      }
      gateContact(q,false);
     }
    }
    if(!overlap)break;
   }
  }
  return g;
 }
 return {create,hatch,gateGap,slope,span,projected,radius,cooldown,height,swing,progress,fans,doors,swings,clamp};
})();

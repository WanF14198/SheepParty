'use strict';
// Fixed 60 Hz. Local x points east, s points along the boardwalk (-Z).
const HarborPlay=window.HarborPlay=(()=>{
 const {abs,sin,cos,hypot}=Math, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const fans=[16,33,50,67].map((s,i)=>({s,x:i%2?2:-2,w:i%2?-1.55:1.35}));
 const doors=[94,117,140], swings=[171,188,205,222], pads=[346,365,384,403];
 const items=[[10,-3,0],[37,0,1],[79,-4,0],[108,4,0],[149,0,1],[198,0,0],[236,-2,0],[264,-5,1],[278,4,0],[330,0,0]];
 // s is a material coordinate on the gangway. Project the same rigid span in physics and rendering.
 const slope=t=>{const u=clamp(t/30,0,1);return 1.17*(1-u*u*(3-2*u))-Math.atan(.24)};
 const span=Math.hypot(10,2.4),onRamp=s=>s>=-16&&s<-6;
 const projected=(s,t)=>onRamp(s)?-16+(s+16)*span*.1*cos(slope(t)):s;
 const height=(s,x=0,t=30)=>s<-16?5.4:onRamp(s)?5.4+(s+16)*span*.1*sin(slope(t)):3+clamp(s-240,0,80)*.18-(s>=413?clamp(x-10,0,80)*.18:0);
 const swing=(s,t)=>1.04*sin(t*2+s);
 const radius=.56, cooldown=.84;
 const progress=p=>p.turn?420+10+p.x:p.s;
 function create(practice=false,random=Math.random){
  const rows=doors.map(()=>{const a=Math.floor(random()*5);return Array.from({length:5},(_,i)=>({good:i===a,seen:false}))});
  const players=Array.from({length:8},(_,i)=>({i,x:(i%4-1.5)*2.6,s:practice?(i<4?0:3):(i<4?-25.5:-20.5),y:0,v:0,vx:0,vs:0,fx:0,fs:1,lock:0,safe:0,cd:0,shield:0,rush:0,boost:0,dead:0,cp:0,turn:false,dive:false,done:0,taken:new Map(),head:0,shot:0,speed:i?5.95+random()*1.05:7.6}));
  const distance=(a,b)=>hypot(a.x-b.x,projected(a.s,g.t)-projected(b.s,g.t));
  const floor=p=>height(p.s,p.x,g.t),level=p=>floor(p)+p.y;
  const ball={x:-9+13*random(),s:-23+(random()-.5)*1.2,vx:0,vs:0,hot:0,owner:-1};
  const g={effects:[],feed:[],players,rows,ball,ready:180,t:practice?31:0,frame:practice?1860:0,rocks:Array.from({length:9},()=>({})),arrivals:[],msg:'',until:0,step};
  function tell(p,text){if(!p.i){g.msg=text;g.until=g.t+1.35}}
  function pulse(kind,x,y,s,local){g.effects.push({kind,x,y,s,local,t:g.t})}
  function hit(p,x,s,text,source=null,shot=false,direct=false){
   if(p.dead||p.done)return false;
   // A direct shot beats ordinary stagger immunity, never rescue protection.
   const blocked=p.safe&&(!direct||p.rescued>g.t||p.guarded>g.t);
   if(blocked||p.shield){
    if(!blocked){p.shield=0;p.safe=1.25;p.guarded=g.t+1.25;tell(p,'护盾挡下了！')}
    if(source!==null||!blocked){
     pulse('block',p.x,level(p)+1,projected(p.s,g.t),!p.i||source===0);
     if(source!==null)tell(players[source],blocked?'对手保护中！':'被护盾挡下！');
    }
    return false;
   }
   const head=source!==null&&!shot;
   p.credit=source===null?null:{source,shot,until:g.t+(head?.72:1.55)};
   Object.assign(p,{vx:x,vs:s,v:direct?9:head?3.3:6,lock:direct?.47:shot?.32:head?.16:.48,safe:1.22,boost:0,dive:false,head:0,shot:0});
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
  function nearby(p){return players.filter(q=>q!==p&&!q.dead&&!q.done&&abs(level(q)-level(p))<1.85).sort((a,b)=>distance(a,p)-distance(b,p))[0]}
  function attack(p){
   if(p.cd||p.lock||p.dive)return;
   const q=nearby(p);p.cd=cooldown;
   if(canShoot(p)){
    const goal=target(p),lead=Math.min(.28,distance(goal,ball)/31);
    const a=Math.atan2(goal.x+lead*goal.vx-ball.x,goal.s+lead*goal.vs-ball.s);
    p.shot=.32;p.fx=sin(a);p.fs=cos(a);
    Object.assign(ball,{owner:p.i,target:goal.i,vx:31*p.fx,vs:31*p.fs,hot:.95});
    pulse('kick',ball.x,6,ball.s,!p.i);tell(p,'足球爆射！');return;
   }
   p.head=.22;
   if(q&&distance(p,q)<2.85){
    const a=Math.atan2(q.x-p.x,q.s-p.s);
    p.fx=sin(a);p.fs=cos(a);
    if(hit(q,13*p.fx,13*p.fs,'被顶开了！',p.i)){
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
  function bot(p){
   const {s,x,i}=p;let target=sin(g.t*.95+i*4)*4,go=1,jump=false,fire=false;
   if(s<-16){
    if(g.t<20){const q=nearby(p)||ball;target=clamp(q.x+2*sin(g.t+i),-12,4);go=clamp((q.s-s)*.65+sin(g.t*2+i)*.65,-1,1);fire=(g.frame+13*i)%78===0}
    else {target=(i%3-1)*1.97;go=abs(x)>2.34?clamp(-20-s,-1,1):1}
   }else if(s<6){target=(i%3-1)*1.97;fire=s<-6&&(g.frame+i*17)%91===0}
   if(s<-16&&g.t>=19&&s>-18&&slope(g.t)>0&&!p.y)jump=true;
   if(s<6)return {x:clamp(target-x,-1,1),go,jump,fire};
   else if(s<74)jump=fans.some(f=>f.s-s>1.6&&f.s-s<1.85)&&!p.y;
   else if(s<141){
    const k=doors.findIndex(d=>d>s);if(k>=0){const r=rows[k];let lane=r.findIndex(d=>d.seen&&d.good);if(lane<0)lane=(i+k)%5;
     for(let j=0;j<5&&r[lane].seen&&!r[lane].good;j++)lane=(lane+1)%5;
     target=lane*4-8;if(doors[k]-s<3&&abs(target-x)>1.05)go=clamp(doors[k]-s-2.1,-1,0);
    }else target=0;
   }else if(s<235){
    target=(i%3-1)*1.25;
    const next=swings.find(d=>d>s);
    if(next&&next-s>2.3&&next-s<4.5){
     const eta=g.t+(next-s)/(p.speed*(p.rush?1.42:1))+.06;
     if(abs(sin(eta*2+next))<.85)go=0;
    }
   }
   else if(s<325){target=sin(i)*5;const rock=g.rocks.find(b=>b.s>s&&b.s-s<9&&abs(x-b.x)<2.6);if(rock)target=clamp(rock.x+(x<rock.x?-3:3),-8,8)}
   else target=sin(i)*3;
   if(p.turn)return {x:clamp(s-420,-1,1),go:1};
   return {x:clamp(target-x,-1,1),go,jump,fire:fire||(s>0&&(g.frame+i*12)%181===0)};
  }
  function step(input={}){
   if(g.ready){g.ready--;return}
   const dt=1/60,t=g.t=++g.frame/60;
   if(g.frame===1800&&players[0].s<-16)tell(players[0],'阶梯放下！向前冲');
   g.rocks.forEach((b,i)=>{const d=t*8+i*10;b.s=324-d%90;b.x=6.3*sin(i*4.5+Math.floor(d/90)*2)});
   g.effects=g.effects.filter(e=>t-e.t<.4);
   g.feed=g.feed.filter(e=>e.until>t);
   for(const p of players){
    if(p.done)continue;
    if(p.dead){if(!--p.dead)Object.assign(p,{x:p.fall.tx,s:p.fall.ts,y:0,v:0,vx:0,vs:0,rescued:t+1.7,safe:1.7,shield:0,rush:0,boost:0,lock:0,dive:false});continue}
    for(const key of ['lock','cd','safe','shield','rush','boost','head','shot'])p[key]=Math.max(0,p[key]-dt);
    let {x=0,go=0,jump,fire}=p.i?bot(p):input;
    const n=Math.max(1,hypot(x,go));x/=n;go/=n;
    if(p.turn)[x,go]=[go,-x];
    const old=p.s,ox=p.x;
    if(!p.lock){
     if(jump&&!p.boost){if(!p.y&&!p.v)p.v=9;else if(!p.dive){p.dive=true;p.v=Math.max(2,p.v);p.vx=p.fx*14;p.vs=p.fs*14}}

     const k=(p.dive?1.15:p.y?5:14)*dt,speed=p.speed*(p.rush?1.42:1);
     if(!p.head&&!p.shot&&hypot(x,go)>.1){p.fx=x/hypot(x,go);p.fs=go/hypot(x,go)}
     if(fire)attack(p);
     p.vx+=(x*speed-p.vx)*k;if(!p.boost)p.vs+=(go*speed-p.vs)*k;
    }
    p.x+=p.vx*dt;p.s+=p.vs*dt;p.v-=23*dt;p.y+=p.v*dt;
    const a=slope(t);
    if(old<-16&&p.s>=-16&&a>0&&abs(p.x)<3&&p.y<=0){p.s=-16.01;p.vs=0}
    if(onRamp(p.s)&&a>0&&abs(p.x)<3){
     if(p.y>0)p.y-=Math.max(0,p.s-Math.max(-16,old))*sin(a)*span*.1;
     if(p.y<=0&&!p.lock){p.y=p.v=0;p.vs=-3-5*sin(a);p.s=Math.max(-16.45,old+p.vs*dt);p.dive=false}
    }
    if(onRamp(old)&&p.s>=-6){
     if(a>0){p.s=-6.02;p.vs=-4}
     else p.y+=Math.max(0,2.4+span*sin(a));
    }
    if(p.s<-16&&p.x>5&&p.x<17&&abs(p.s+23)<5.2){if(ox<=5||ox>=17)p.x=ox;else p.s=old}
    if(old<-16&&p.s>=-16&&abs(p.x)>=3&&p.i&&!p.lock)p.s=-16.05;
    if(p.s>=-16&&p.s<-6&&abs(ox)<3&&!p.lock&&p.y>=-.45)p.x=clamp(p.x,-2.05,2.05);
    if(p.s>=-6){p.cp=Math.max(p.cp,1);p.s=Math.max(p.s,-5.8)}else if(p.cp)p.s=-5.8;
    if(!p.turn&&p.s>=420){p.turn=true;p.s=420;p.vx=p.vs;p.vs=0;tell(p,'右转完成 · 继续向前过牌楼')}
    if(p.turn){p.s=clamp(p.s,415.6,424.4);p.x=Math.max(-9.3,p.x);if(p.x>=102){p.done=t;p.x=102;g.arrivals.push(p.i);continue}}
    else if(p.s>=-6&&(p.s<=156||p.s>=231))p.x=clamp(p.x,-9.4,9.4);
    const off=p.s<-16?abs(p.x)>18.9||p.s<-30:p.s<-6?abs(p.x)>3:(p.s>156&&p.s<231&&abs(p.x)>3.85)||pads.some(d=>p.s>d+2&&p.s<d+10);
    if(!off&&p.y<=0&&p.y>-.45){p.v=p.y=0;p.dive=false}
    if(p.y<-.45||(!p.cp&&off&&p.y<=0)){
     const c=p.credit;
     if(c&&c.until>=t){g.feed.push({...c,victim:p.i,until:t+3.4,variant:g.frame%4});g.feed=g.feed.slice(-3)}
     p.credit=null;p.dead=138;p.dive=false;p.shield=p.rush=p.head=0;
     const side=p.s>-23?1:-1;
     // Clear the rounded hull and side fins before descending to sea level.
     const shore=p.cp?0:side*(abs(p.x)>10?15:12);
     p.fall={x:p.x,s:projected(p.s,t),h:floor(p),water:p.cp?p.s:onRamp(p.s)?clamp(projected(p.s,t),-12,-9):-23+shore,
      wx:p.cp?p.x:onRamp(p.s)?Math.sign(p.x||1)*6:clamp(p.x,-19,19),tx:p.cp?0:-12,ts:p.cp||-23};
     tell(p,p.cp?'落水！救生圈送回检查点':'落水！救生圈送回艇尾');continue;
    }
    if(p.turn||p.s<0)continue;
    if(!p.y)for(const c of [77,149,180,198,214,234,270,300,330,360,379,398])if(p.s>=c&&p.cp<c)p.cp=c;
    items.forEach(([s,x,blue],i)=>{if(!p.taken.has(i)&&abs(s-p.s)<1&&abs(x-p.x)<1.5&&p.y<2.1){p.taken.set(i,t);if(blue)p.shield=6;else p.rush=3;pulse(blue?'shield':'speed',p.x,level(p)+1,p.s,!p.i);tell(p,blue?'护盾 · 挡一次攻击':'加速 3 秒')}});
    for(const f of fans){const a=t*f.w,dx=p.x-f.x,dz=p.s-f.s,r=dx*cos(a)+dz*sin(a);if(abs(r)<7.55&&abs(dz*cos(a)-dx*sin(a))<.85&&p.y<1)hit(p,-sin(a)*Math.sign(r*f.w)*9,-6,'跳过粉色横杆！')}
    doors.forEach((s,k)=>{if(old<s-.65&&p.s>=s-.65){const d=rows[k][clamp(Math.floor((p.x+10)/4),0,4)];if(!d.good||abs(p.x-(rows[k].indexOf(d)*4-8))>1.2){p.s=s-.8;p.vs=-5;p.lock=.26;tell(p,d.good?'对准门中央':'假门！换一扇')}else if(!d.seen)tell(p,'撞开真门！');if(!d.good||p.s>=s-.65){if(!d.seen)d.at=t;d.seen=true}}});
    for(const s of swings){const a=swing(s,t);if(hypot(p.s-s,p.x-6*sin(a),p.y+.85-(7.1-6*cos(a)))<2)hit(p,Math.sign(cos(t*2+s))*10,-3,'摆锤！等它荡开')}
    for(const b of g.rocks)if(hypot(p.s-b.s,p.x-b.x,p.y-.75)<2.08)hit(p,(p.x-b.x)*4,-10,'避开滚石和木桶');
    for(const s of pads)if(!p.boost&&old<s&&p.s>=s){const fast=p.x<-6&&s!==403;p.v=12.5;p.vs=fast?30:13.6;p.boost=1.08;p.dive=false;tell(p,fast?'黄金捷径 · 双倍飞跃':'弹射！左右微调')}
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
      q.x+=nx*gap*.5*k;q.s+=ns*gap*.5*k;
      if(!q.boost){q.vx+=nx*impulse*k;q.vs+=ns*impulse*k}
      if(q.baseS<-16){
       q.s=Math.min(q.s,-16.01);
       if(q.x>5&&q.x<17&&abs(q.s+23)<5.2){
        if(q.baseX<=5)q.x=5;else if(q.baseX>=17)q.x=17;else q.s=-23+Math.sign(q.baseS+23)*5.2;
       }
      }else if(q.baseS<-6){if(!q.lock&&abs(q.baseX)<3)q.x=clamp(q.x,-2.05,2.05);q.s=clamp(q.s,-16,-6.01)}
      else if(q.turn){q.s=clamp(q.s,415.6,424.4);q.x=clamp(q.x,-9.3,101.99)}
      else {
       q.s=clamp(q.s,-5.8,419.99);q.x=clamp(q.x,-9.1,9.1);
       for(const s of doors){
        if(q.baseS<s-.65)q.s=Math.min(q.s,s-.651);
        else if(q.baseS<s+1.1){q.s=Math.max(q.s,s-.65);const lane=rows[doors.indexOf(s)].findIndex(d=>d.good)*4-8;q.x=clamp(q.x,lane-1,lane+1)}
       }
       for(const s of pads)if(q.baseS<s)q.s=Math.min(q.s,s-.001);
      }
     }
    }
    if(!overlap)break;
   }
  }
  return g;
 }
 return {create,slope,span,projected,radius,cooldown,height,swing,progress,fans,doors,swings,pads,items,clamp};
})();

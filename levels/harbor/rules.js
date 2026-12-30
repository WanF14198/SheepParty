'use strict';
// Fixed 60 Hz. Local x points east, s points along the boardwalk (-Z).
const HarborPlay=window.HarborPlay=(()=>{
 const {abs,sin,cos,hypot}=Math, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const fans=[16,33,50,67].map((s,i)=>({s,x:i%2?2:-2,w:i%2?-1.55:1.35}));
 const doors=[94,117,140], swings=[171,188,205,222], pads=[346,365,384,403];
 const items=[[10,-3,0],[10,3,1],[37,0,1],[59,4,0],[79,-4,0],[108,4,0],[149,0,1],[181,0,1],[214,0,1],[236,-2,0],[236,3,1],[264,-5,1],[278,4,0],[302,0,1],[330,0,0]];
 const height=(s,x=0)=>3+clamp(-s-6,0,10)*.24+clamp(s-240,0,80)*.18-(s>=413?clamp(x-10,0,80)*.18:0);
 const swing=(s,t)=>1.04*sin(t*2+s);
 const distance=(a,b)=>hypot(a.x-b.x,a.s-b.s);
 const progress=p=>p.turn?420+10+p.x:p.s;
 function create(practice=false,random=Math.random){
  const rows=doors.map(()=>{const a=Math.floor(random()*5),b=(a+1+Math.floor(random()*4))%5;return Array.from({length:5},(_,i)=>({good:i===a||i===b,seen:false}))});
  const players=Array.from({length:8},(_,i)=>({i,x:(i%4-1.5)*2.6,s:practice?(i<4?0:3):(i<4?-25.5:-20.5),y:0,v:0,vx:0,vs:0,fx:0,fs:1,lock:0,safe:0,cd:0,shield:0,rush:0,boost:0,dead:0,cp:0,turn:false,dive:false,done:0,taken:new Set(),speed:i?5.95+random()*1.05:7.6}));
  const ball={x:0,s:-23,vx:0,vs:0,hot:0,owner:-1};
  const g={players,rows,ball,t:practice?31:0,frame:practice?1860:0,rocks:Array.from({length:9},()=>({})),arrivals:[],msg:'',until:0,step};
  function tell(p,text){if(!p.i){g.msg=text;g.until=g.t+1.35}}
  function hit(p,x,s,text){
   if(p.safe||p.dead||p.done)return;
   if(p.shield){p.shield=0;p.safe=1.25;tell(p,'护盾挡下了！');return}
   Object.assign(p,{vx:x,vs:s,v:6,lock:.48,safe:1.22,boost:0,dive:false});tell(p,text);
  }
  function nearby(p){return players.filter(q=>q!==p&&!q.dead&&!q.done&&abs(q.y-p.y)<2).sort((a,b)=>distance(a,p)-distance(b,p))[0]}
  function attack(p){
   if(p.cd||p.lock)return;
   const q=nearby(p);p.cd=.84;
   if(g.t<30&&!ball.hot&&distance(p,ball)<2.6&&q){
    const a=Math.atan2(q.x+.16*q.vx-ball.x,q.s+.16*q.vs-ball.s);
    Object.assign(ball,{owner:p.i,vx:31*sin(a),vs:31*cos(a),hot:.95});tell(p,'足球爆射！');return;
   }
   if(q&&distance(p,q)<2.85){const a=Math.atan2(q.x-p.x,q.s-p.s);hit(q,16*sin(a),16*cos(a),'被肘击了！');tell(p,'肘击命中！')}
  }
  function bot(p){
   const {s,x,i}=p;let target=sin(g.t*.95+i*4)*4,go=1,jump=false,fire=false;
   if(s<-16){
    if(g.t<27){const q=nearby(p)||ball;target=clamp(q.x+2*sin(g.t+i),-12,4);go=clamp((q.s-s)*.65+sin(g.t*2+i)*.65,-1,1);fire=(g.frame+13*i)%78===0}
    else {target=(i%3-1)*1.35;go=abs(x)>2.5?clamp(-20-s,-1,1):1}
   }else if(s<6)target=(i%3-1)*1.3;
   else if(s<74)jump=fans.some(f=>f.s-s>1.6&&f.s-s<1.85)&&!p.y;
   else if(s<141){
    const k=doors.findIndex(d=>d>s);if(k>=0){const r=rows[k];let lane=(i+k)%5;
     for(let j=0;j<5&&r[lane].seen&&!r[lane].good;j++)lane=(lane+1)%5;
     target=lane*4-8;if(doors[k]-s<3&&abs(target-x)>1.1)go=0;
    }else target=0;
   }else if(s<235)target=sin(i+g.t)*1.1;
   else if(s<325){target=sin(i)*5;const rock=g.rocks.find(b=>b.s>s&&b.s-s<9&&abs(x-b.x)<2.6);if(rock)target=clamp(rock.x+(x<rock.x?-3:3),-8,8)}
   else target=sin(i)*3;
   if(p.turn)return {x:clamp(s-420,-1,1),go:1};
   return {x:clamp(target-x,-1,1),go,jump,fire:fire||(s>0&&(g.frame+i*12)%181===0)};
  }
  function step(input={}){
   const dt=1/60,t=g.t=++g.frame/60;
   if(g.frame===1800)tell(players[0],'阶梯放下！向前冲');
   g.rocks.forEach((b,i)=>{const d=t*8+i*10;b.s=324-d%90;b.x=6.3*sin(i*4.5+Math.floor(d/90)*2)});
   if(t<30&&ball.hot){ball.x+=ball.vx*dt;ball.s+=ball.vs*dt;ball.hot-=dt;
    for(const q of players)if(!q.dead&&q.i!==ball.owner&&distance(q,ball)<1.38&&q.y<1.2){hit(q,ball.vx*.78,ball.vs*.78,'被足球轰飞！');ball.hot=0;break}
    if(ball.hot<=0||abs(ball.x)>18||abs(ball.s+23)>6.8||ball.x>5.6&&ball.x<16&&abs(ball.s+23)<4.6)Object.assign(ball,{hot:0,x:0,s:-23});
   }
   for(const p of players){
    if(p.done)continue;
    if(p.dead){if(!--p.dead)Object.assign(p,{x:p.cp?0:-12,s:p.cp||-23,y:0,v:0,vx:0,vs:0,safe:1.7,shield:0,rush:0,boost:0,lock:0,dive:false});continue}
    for(const key of ['lock','cd','safe','shield','rush','boost'])p[key]=Math.max(0,p[key]-dt);
    let {x=0,go=0,jump,fire}=p.i?bot(p):input;
    const n=Math.max(1,hypot(x,go));x/=n;go/=n;
    if(p.turn)[x,go]=[go,-x];
    const old=p.s,ox=p.x;
    if(!p.lock){
     if(jump&&!p.boost){if(!p.y&&!p.v)p.v=9;else if(!p.dive){p.dive=true;p.v=Math.max(2,p.v);p.vx=p.fx*14;p.vs=p.fs*14}}
     if(fire)attack(p);
     const k=(p.dive?1.15:p.y?5:14)*dt,speed=p.speed*(p.rush?1.42:1);
     if(hypot(x,go)>.1){p.fx=x/hypot(x,go);p.fs=go/hypot(x,go)}
     p.vx+=(x*speed-p.vx)*k;if(!p.boost)p.vs+=(go*speed-p.vs)*k;
    }
    p.x+=p.vx*dt;p.s+=p.vs*dt;p.v-=23*dt;p.y+=p.v*dt;
    if(old<-16&&p.s>=-16&&t<30.75&&abs(p.x)<3){p.s=-16.05;p.vs=0}
    if(p.s<-16&&p.x>5.4&&p.x<16.6&&abs(p.s+23)<4.8){if(ox<=5.4||ox>=16.6)p.x=ox;else p.s=old}
    if(old<-16&&p.s>=-16&&abs(p.x)>=3&&p.i&&!p.lock)p.s=-16.05;
    if(p.s>=-16&&p.s<-6&&t>=30.75&&abs(ox)<3&&p.y>=-.45)p.x=clamp(p.x,-2.42,2.42);
    if(p.s>=-6){p.cp=Math.max(p.cp,1);p.s=Math.max(p.s,-5.8)}else if(p.cp)p.s=-5.8;
    if(!p.turn&&p.s>=420){p.turn=true;p.s=420;p.vx=p.vs;p.vs=0;tell(p,'右转完成 · 继续向前过牌楼')}
    if(p.turn){p.s=clamp(p.s,415.6,424.4);p.x=Math.max(-9.3,p.x);if(p.x>=102){p.done=t;p.x=102;g.arrivals.push(p.i);continue}}
    else if(p.s>=-6&&(p.s<=156||p.s>=231))p.x=clamp(p.x,-9.4,9.4);
    const off=p.s<-16?abs(p.x)>18.9||p.s<-30:p.s<-6?t<30.75||abs(p.x)>3:(p.s>156&&p.s<231&&abs(p.x)>3.85)||pads.some(d=>p.s>d+2&&p.s<d+10);
    if(!off&&p.y<=0&&p.y>-.45){p.v=p.y=0;p.dive=false}
    if(p.y<-.45){p.lock=.3;p.vx=p.vs=0;if(p.y<-4){p.dead=48;tell(p,p.cp?'落水 · 返回检查点':'气泡救援 · 返回艇尾')}continue}
    if(p.turn||p.s<0)continue;
    if(!p.y)for(const c of [77,149,180,198,214,234,270,300,330,360,379,398])if(p.s>=c&&p.cp<c)p.cp=c;
    items.forEach(([s,x,blue],i)=>{if(!p.taken.has(i)&&abs(s-p.s)<1&&abs(x-p.x)<1.5&&p.y<2.1){p.taken.add(i);if(blue)p.shield=12;else p.rush=3;tell(p,blue?'护盾 · 挡一次攻击':'加速 3 秒')}});
    for(const f of fans){const a=t*f.w,dx=p.x-f.x,dz=p.s-f.s,r=dx*cos(a)+dz*sin(a);if(abs(r)<7.55&&abs(dz*cos(a)-dx*sin(a))<.85&&p.y<1)hit(p,-sin(a)*Math.sign(r*f.w)*9,-6,'跳过粉色横杆！')}
    doors.forEach((s,k)=>{if(old<s-.65&&p.s>=s-.65){const d=rows[k][clamp(Math.floor((p.x+10)/4),0,4)];if(!d.good){p.s=s-.8;p.vs=-5;p.lock=.26;tell(p,'假门！换一扇')}else if(!d.seen)tell(p,'撞开真门！');d.seen=true}});
    for(const s of swings){const a=swing(s,t);if(hypot(p.s-s,p.x-6*sin(a),p.y+.85-(7.1-6*cos(a)))<2)hit(p,Math.sign(cos(t*2+s))*10,-3,'摆锤！等它荡开')}
    for(const b of g.rocks)if(hypot(p.s-b.s,p.x-b.x,p.y-.75)<2.08)hit(p,(p.x-b.x)*4,-10,'避开滚石和木桶');
    for(const s of pads)if(!p.boost&&old<s&&p.s>=s){const fast=p.x<-6&&s!==403;p.v=12.5;p.vs=fast?30:13.6;p.boost=1.08;p.dive=false;tell(p,fast?'黄金捷径 · 双倍飞跃':'弹射！左右微调')}
   }
   for(const a of players)for(const b of players)if(a.i<b.i&&!a.done&&!b.done&&!a.dead&&!b.dead&&abs(a.y-b.y)<1){const d=distance(a,b);if(d<1.26&&d>.001){const push=(1.26-d)*.28/d,dx=(a.x-b.x)*push,ds=(a.s-b.s)*push;a.x+=dx;b.x-=dx;if(a.s<-17&&b.s<-17){a.s+=ds;b.s-=ds}}}
  }
  return g;
 }
 return {create,height,swing,progress,fans,doors,swings,pads,items,clamp};
})();

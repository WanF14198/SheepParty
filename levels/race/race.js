'use strict';
// Fixed-step B-side time trial. All racers use the same input contract, surface
// samples and ranking, independently of the renderer or a future room transport.
(function(R){
  const dt=1/60, clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), mix=(a,b,t)=>a+(b-a)*t;
  const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const ease=t=>t*t*(3-2*t);
  // Slot identity is independent of the character. All racers use these stats.
  const specs=[
    {speed:1.35,turn:.94},              // racing
    {impact:.42},                       // off-road
    {turn:1.20},                        // kart
    {accel:1.38,boost:1.11},            // rocket
    {charge:1.38},                      // drift
    {mass:1.85,impact:.82},             // heavy
    {item:1.28},                        // lucky
    {speed:.45,turn:1.04,accel:1.06}    // touring
  ].map(s=>({speed:0,turn:1,accel:1,boost:1,impact:1,mass:1,item:1,charge:1,...s}));
  const turboDuration=1.5,turboCooldown=6;
  // Each source fills a fraction of the remaining speed headroom. A second
  // source always helps, but the total bonus stays below 14 m/s in any order.
  const bonusCap=14;
  const bonuses={turbo:6,coinBoost:8.75,rocketBoost:10.5,boost:8.25,trackBoost:8.25};
  const boostKeys=Object.keys(bonuses);
  const timers=['hit','spin','magnet','shield','immune','reverse','turboCd',...boostKeys];
  function speedBonus(a){
    let bonus=0;
    for(const key of boostKeys)if(a[key]>0)bonus+=(1-bonus/bonusCap)*bonuses[key];
    return bonus;
  }
  function clearBoosts(a){
    for(const key of boostKeys)a[key]=0;
  }
  const driftDuration=[0,.72,1.19,1.76];
  const tierOf=q=>q>=1?3:q>=.67?2:q>=.34?1:0;
  function endDrift(a){
    a.charge=0;a.tier=0;a.drift=false;
  }
  function corner(path,s){
    return -delta(path.at(s+2).yaw-path.at(s-2).yaw)/4;
  }

  // Join the shorter path tangentially, instead of snapping across the kerb.
  function shortcut(course){
    const {main,cut}=course, {fork,join}=main.marks;
    const from=fork-7,to=join+10,len=cut.length;
    function connect(a,b,t,l){
      const r=1-t, k=Math.hypot(a.x-b.x,a.z-b.z)*.56;
      const ax=Math.cos(a.yaw)*k,az=-Math.sin(a.yaw)*k,bx=Math.cos(b.yaw)*k,bz=-Math.sin(b.yaw)*k;
      const x=mix(a.x,b.x,ease(t))+3*t*r*(r*ax-t*bx),z=mix(a.z,b.z,ease(t))+3*t*r*(r*az-t*bz);
      const u=r*(r-2*t),v=t*(t-2*r);
      const yaw=-Math.atan2(2*t*r*(b.z-a.z)+u*az+v*bz,2*t*r*(b.x-a.x)+u*ax+v*bx);
      return {x:x+Math.sin(yaw)*l,z:z+Math.cos(yaw)*l,y:mix(a.y,b.y,t),yaw};
    }
    const start=main.at(from,3.8),end=main.at(to,1.75),entry=cut.at(3),exit=cut.at(len-3);
    return {from,to,length:len+12,
      at(s,l=0){
        if(s<3)return connect(start,entry,clamp((s+10)/13,0,1),l);
        if(s>len-3)return connect(exit,end,clamp((s-len+3)/15,0,1),l);
        return cut.at(s,l);
      },
      width:s=>s<3?3.62:s>len-3?4.5:cut.width(s)
    };
  }

  function pickups({main,cut,coins,items}){
    const list=[];
    function add(branch,s,l,h,kind){
      const p=(branch?cut:main).at(s,l,h);
      list.push({...p,cut:branch,s,l,kind,active:true,taken:0,respawn:0});
    }
    for(const [s,l] of coins)for(let i=0;i<4;i++)add(false,s+i*3.38,l,1.35,'coin');
    for(let i=0;i<5;i++)add(true,cut.marks.ramp+1+i*2.65,0,1.22+Math.sin(i*Math.PI/4)*2.5,'coin');
    const rows=[['ball','rocket','magnet'],['shield','banana','reverse'],
      ['rocket','ball','shield'],['reverse','magnet','banana'],['ball','rocket','shield']];
    items.forEach((s,row)=>{
      rows[row%rows.length].forEach((kind,i)=>add(false,s,(i-1)*4.18,1.63,kind));
    });
    return list;
  }

  class Heat{
    constructor(course,id){
      this.course=course;this.branch=shortcut(course);
      this.pickups=pickups(course);this.shots=[];this.bananas=[];this.events=[];
      this.staggered=id===null;
      this.time=0;this.done=false;this.remaining=null;this.deadline=null;this.rank=this.staggered?0:1;
      // Do not change CPU routes when the local player claims a slot mid-race.
      this.cutSlot=this.staggered?4:(id+3)%8;
      const grid=course.main.marks.grid;
      this.cars=Array.from({length:8},(_,i)=>{
        const a={id:i,spec:specs[i],startAt:this.staggered?Infinity:0,started:!this.staggered,
          s:grid,l:(i-3.5)*2.55,cut:false,usedCut:false,progress:0,
          v:0,steer:0,yaw:0,slip:0,charge:0,drift:false,dir:0,drifts:0,
          hit:0,spin:0,spinTime:1,turboCd:0,turboHeld:false,
          coins:0,bag:0,item:null,magnet:0,held:false,
          finish:0,pad:-1,air:0,phase:0,tier:0,shield:0,reverse:0,immune:0,gotItem:0};
        clearBoosts(a);this.pose(a);return a;
      });
      this.player=this.staggered?null:this.cars[id];
    }
    // Times use a shared clock, with the first departure at t = 0.
    schedule(slot,startAt,isPlayer=false){
      const a=this.cars[slot];
      if(!this.staggered||this.done||!Number.isInteger(slot)||!a||a.startAt!==Infinity||
          !Number.isFinite(startAt)||startAt<0||(isPlayer&&this.player))return false;
      a.startAt=startAt;
      if(isPlayer)this.player=a;
      if(startAt<=this.time+1e-10){
        a.started=true;
        // A confirmation may arrive just after this tick's integration.
        const lag=Math.min(dt,this.time-startAt);
        if(lag>1e-10){
          this.drive(a,isPlayer?{}:this.bot(a),lag);
          this.pose(a);
        }
        if(this.player?.started)this.rank=this.positions().indexOf(this.player)+1;
      }
      return true;
    }
    emit(type,car,info={}){this.events.push({type,car,...info})}
    path(a){return a.cut?this.branch:this.course.main}
    pose(a){
      const path=this.path(a),p=path.at(a.s,a.l);
      const {finish,grid}=this.course.main.marks;
      const distance=a.cut?mix(path.from,path.to,(a.s+10)/(path.length+10)):a.s;
      a.progress=clamp((distance-grid)/(finish-grid),0,1);
      a.air=0;
      if(a.cut){
        // Outside the airborne interval use an exact zero for grip and shadows.
        const t=(a.s-this.course.cut.marks.ramp)/13;
        if(t>0&&t<1)a.air=Math.sin(t*Math.PI)*2.65;
      }
      a.x=p.x;a.y=p.y+a.air;a.z=p.z;
      a.heading=p.yaw-Math.PI/2-a.yaw-a.slip*.32+a.spin*2*Math.PI/a.spinTime;
      a.pitch=Math.atan((path.at(a.s+1).y-path.at(a.s-1).y)/2);
      if(a.air>0)a.pitch+=.34*Math.cos((a.s-this.course.cut.marks.ramp)*Math.PI/13);
    }
    positions(){
      return [...this.cars].sort((a,b)=>{
        if(a.started!==b.started)return a.started?-1:1;
        if(!a.started)return a.startAt-b.startAt||a.id-b.id;
        if(a.finish||b.finish)return a.finish?(b.finish?a.finish-b.finish:-1):1;
        return b.progress-a.progress||a.startAt-b.startAt||a.id-b.id;
      });
    }
    speed(a,duration,kind,tier=0){
      const key=kind==='rocket'?'rocketBoost':kind==='coins'?'coinBoost':
        ['pad','ramp','landing'].includes(kind)?'trackBoost':'boost';
      a[key]=Math.max(a[key],duration*a.spec.boost);
      this.emit('speed',a,{kind,tier});
    }
    use(a){
      const kind=a.item;if(!a.started||!kind||a.spin||a.finish)return;
      a.item=null;
      const power=a.spec.item;
      if(kind==='rocket')return this.speed(a,2.45*power,'rocket');
      if(kind==='magnet'){a.magnet=6*power;this.emit('magnet',a);return}
      if(kind==='shield'){
        a.reverse=0;a.shield=4.2*power;this.emit('shield',a);return;
      }
      if(kind==='banana'){
        const s=a.s-1.65,l=a.l;
        const p=this.path(a).at(s,l);
        this.bananas.push({...p,s,l,cut:a.cut,owner:a,age:0,life:8*power});
        this.emit('banana',a);return;
      }
      const rivals=this.positions().filter(b=>b.started&&b!==a&&!b.finish);
      const target=rivals.filter(b=>b.progress>a.progress).pop()||rivals[0];
      if(!target){this.speed(a,1.5,kind);return}
      const dist=Math.hypot(a.x-target.x,a.z-target.z);
      this.shots.push({x:a.x,y:a.y+1,z:a.z,origin:[a.x,a.y+1,a.z],age:0,
        kind,duration:clamp(.28+dist/41,.42,1.78),target,owner:a});
      this.emit('kick',a);
    }
    strike(a,owner,kind){
      if(!a.started||a.finish||a.immune>0)return;
      if(a.shield>0){
        a.shield=0;a.immune=1;
        this.emit('block',a,{owner,kind});return;
      }
      endDrift(a);
      if(kind==='reverse'){
        a.reverse=1.65*owner.spec.item;
        this.emit('reverse',a,{owner,kind});
      }else{
        a.spinTime=(kind==='banana' ? .54 : .73)*owner.spec.item;
        a.spin=a.spinTime;a.v*=kind==='banana' ? .58 : .4;clearBoosts(a);
        this.emit('strike',a,{owner,kind});
      }
      a.immune=Math.max(a.spin,a.reverse)+1.65;
    }
    flight(elapsed=dt){
      for(let i=this.bananas.length-1;i>=0;i--){
        const p=this.bananas[i];
        p.age+=elapsed;
        if(p.age>=p.life){this.bananas.splice(i,1);continue}
        const car=this.cars.find(a=>a.started&&a!==p.owner&&!a.finish&&!a.air&&a.cut===p.cut&&
          Math.abs(a.s-p.s)<1.3&&Math.abs(a.l-p.l)<1.18);
        if(car){this.strike(car,p.owner,'banana');this.bananas.splice(i,1)}
      }
      for(let i=this.shots.length-1;i>=0;i--){
        const shot=this.shots[i],b=shot.target,t=Math.min(1,(shot.age+=elapsed)/shot.duration);
        shot.x=mix(shot.origin[0],b.x,t);shot.z=mix(shot.origin[2],b.z,t);
        shot.y=mix(shot.origin[1],b.y+1,t)+Math.sin(Math.PI*t)*3.6;
        if(t<1)continue;
        this.strike(b,shot.owner,shot.kind);
        this.shots.splice(i,1);
      }
    }
    collect(a){
      if(!a.started)return;
      const pads=this.course.boosts;
      if(!a.cut)pads.forEach(([s,l],i)=>{
        if(a.pad!==i&&Math.abs(a.s-s)<2.5&&Math.abs(a.l-l)<3.38){
          a.pad=i;this.speed(a,1.05,'pad');
        }
      });
      // Give trailing cars another chance after a short shared respawn.
      for(const p of this.pickups){
        if(!p.active||a.cut!==p.cut||Math.abs(p.s-a.s)>1.12||(p.taken&(1<<a.id)))continue;
        if(p.kind==='coin'){
          if(!a.magnet&&Math.abs(a.l-p.l)>1.67)continue;
          a.coins++;a.bag++;this.emit('coin',a);
          if(a.bag===5){a.bag=0;this.speed(a,1.28,'coins')}
        }else{
          if(a.item||Math.abs(a.l-p.l)>2.08)continue;
          a.item=p.kind;a.gotItem=this.time;this.emit('pickup',a,{kind:a.item});
        }
        p.active=false;p.taken|=1<<a.id;p.respawn=this.time+.56;
      }
    }
    botUse(a,bend){
      if(!a.started||!a.item||a.spin||a.finish)return false;
      const wait=this.time-a.gotItem;
      if(wait<.33+(a.id%3)*.14)return false;
      if(wait>2.35||(!a.cut&&a.s>this.course.main.marks.finish-14))return true;
      switch(a.item){
        case 'shield':return !!a.reverse||this.shots.some(s=>s.target===a);
        case 'banana':return this.cars.some(b=>b.started&&b.cut===a.cut&&b.s<a.s&&a.s-b.s<14&&Math.abs(a.l-b.l)<2.3);
        case 'rocket':return !a.rocketBoost&&Math.abs(bend)<.04;
        case 'magnet':return true;
        default:return this.cars.some(b=>b.started&&b!==a&&!b.finish&&!b.immune&&b.progress>a.progress);
      }
    }
    bot(a){
      const bend=corner(this.path(a),a.s+2.5);
      let goal=(a.id-3.5)*1.33+Math.sin(a.s*.053+a.id*3.88)*.96;
      for(const [s,l] of this.course.boosts){
        const diff=s-a.s;
        if(diff>0&&diff<23&&Math.abs(goal-l)<3.5)goal=mix(goal,l,1-diff/23);
      }
      const approach=this.branch.from-a.s;
      if(!a.cut&&a.id===this.cutSlot&&approach<28&&approach>0)goal=4.95;
      if(a.cut)goal=0;
      for(const p of this.bananas)if(p.cut===a.cut&&p.s>a.s&&p.s-a.s<12&&Math.abs(goal-p.l)<1.6)
        goal=p.l>0?p.l-2:p.l+2;
      goal=clamp(goal,-this.path(a).width(a.s)+1.8,this.path(a).width(a.s)-1.8);
      const steer=clamp((goal-a.l)*.22-a.yaw*1.58+bend*a.v*.36+a.l*.016,-1,1);
      const use=this.botUse(a,bend);
      // Wait for a clear run out of a bend. Vary the opening by car, not by rank.
      const turbo=a.started&&!a.finish&&!a.spin&&!a.turboCd&&!a.rocketBoost&&!a.cut&&
        this.time-a.startAt>1.8+(a.id*3%8)*.34&&!(use&&a.item==='rocket')&&
        Math.abs(steer)<.45&&Math.abs(bend)<.026&&Math.abs(corner(this.course.main,a.s+12))<.03;
      return {steer,drift:(a.id%3===1||a.id===5)&&Math.abs(bend)>.04,use,turbo};
    }
    bound(a){
      const limit=this.path(a).width(a.s)-1.04;
      if(Math.abs(a.l)<limit)return;
      const side=Math.sign(a.l);
      a.l=side*(limit-.09);a.yaw=-side*.17;
      if(a.hit>0)return;
      a.v*=1-.31*a.spec.impact;a.hit=.66;clearBoosts(a);endDrift(a);
      this.emit('bump',a);
    }
    contacts(a,b){
      if(!a.started||!b.started||a.finish||b.finish||a.spin||b.spin||a.cut!==b.cut)return;
      const ds=b.s-a.s,dl=b.l-a.l;
      if(Math.abs(ds)>2.79||Math.abs(dl)>1.93)return;
      if(Math.abs(ds)>2&&2.8-Math.abs(ds)<1.95-Math.abs(dl)){
        const back=ds>0?a:b,front=ds>0?b:a;
        back.s=front.s-2.8;
        const impulse=Math.max(0,back.v-front.v);
        const share=back.spec.mass/(front.spec.mass+back.spec.mass);
        front.v+=impulse*.72*share;back.v-=impulse*(1.3-share)*.82*back.spec.impact;
      }else{
        const push=Math.sign(dl||1)*(1.94-Math.abs(dl))/(a.spec.mass+b.spec.mass);
        a.l-=push*b.spec.mass;b.l+=push*a.spec.mass;this.bound(a);this.bound(b);
      }
    }
    drive(a,input,elapsed=dt) {
      if(!a.started||elapsed<=0)return;
      if(a.finish){
        // Roll into separate lanes after the line, keeping the podium clear.
        const t=Math.min(1,(this.time-a.finish)/1.38);
        const dist=a.parkX-a.endS;
        a.v=dist*2*(1-t)/1.38;
        a.s=a.endS+dist*t*(2-t);
        a.l=mix(a.endL,a.parkL,ease(t));
        a.yaw*=.84;a.slip*=.88;return;
      }
      for(const key of timers)a[key]=a[key]<=elapsed+1e-10?0:a[key]-elapsed;
      // A release and a new press can fall in the same physics tick.
      if((input.turboTap||(input.turbo&&!a.turboHeld))&&!a.turboCd&&!a.spin){
        a.turbo=turboDuration;a.turboCd=turboCooldown;
        this.emit('speed',a,{kind:'turbo'});
      }
      a.turboHeld=!!input.turbo;
      if(input.use&&!a.held)this.use(a);
      a.held=!!input.use;
      const path=this.path(a),bend=corner(path,a.s+1.25);
      a.steer=mix(a.steer,clamp(input.steer||0,-1,1)*(a.reverse?-1:1),.178*a.spec.turn);
      if(!a.drift&&input.drift&&Math.abs(a.steer)>.18&&a.v>6&&!a.spin&&!a.air){
        a.drift=true;a.dir=Math.sign(a.steer);a.charge=0;
      }
      if(a.drift) {
        if(!input.drift||a.v<5||a.air){
          const tier=tierOf(a.charge);
          if(tier&&a.v>5){a.drifts++;this.speed(a,driftDuration[tier],'drift',tier)}
          endDrift(a);
        }else{
          const curve=Math.max(0,bend*a.dir);
          a.charge=Math.min(1,a.charge+elapsed*a.spec.charge*(.04+.35*Math.max(0,a.steer*a.dir)+Math.min(.59,curve*13)));
          a.tier=tierOf(a.charge);
        }
      }
      a.slip=mix(a.slip,a.drift?a.dir:0,.11);
      const player=a===this.player;
      const caution=player?0:.8+(a.id*7%5)*.22;
      const top=(a.cut?13:17.75)+a.spec.speed-caution;
      // Automatic throttle brakes for a corner when the driver isn't turning into it.
      const grip=clamp(Math.sign(bend)*a.steer*2.8,0,1);
      const brake=Math.min(1,Math.abs(bend)*16)*(a.drift&&grip>.35 ? .55 : 6.8-grip*5.4);
      const bonus=speedBonus(a),max=a.spin?4:top-brake+bonus;
      const thrust=a.rocketBoost?30:a.coinBoost?27:a.turbo?24:bonus?21:11;
      a.v+=clamp(max-a.v,-13*elapsed,thrust*a.spec.accel*elapsed);
      const turn=(a.steer*(a.drift?1.76:1.46)*a.spec.turn+a.slip*.13)*clamp(a.v/7,.13,1);
      const rate=turn-bend*a.v*(a.cut ? .30 : .76)-a.yaw*(a.drift?3.13:3.9)-a.l*(a.cut ? .13 : .009);
      a.yaw=clamp(a.yaw+rate*elapsed,-.68,.68);
      a.l+=Math.sin(a.yaw)*a.v*elapsed*(a.air ? .14 : 1);
      const before=a.s;
      a.s+=Math.cos(a.yaw)*a.v*elapsed/clamp(1-a.l*bend,.76,1.24);

      // Right at the marked split; neutral or left keeps the coastal road.
      if(!a.cut&&before<this.branch.from&&a.s>=this.branch.from&&a.l>=2.35&&
          (player?a.steer>.14:(a.steer>.14||a.l>4.3))&&!a.spin){
        a.cut=true;a.usedCut=true;a.s=-10;a.l-=3.8;a.yaw*=.45;
        this.emit('fork',a);
      }else if(a.cut){
        const ramp=this.course.cut.marks.ramp;
        if(before<ramp&&a.s>=ramp){this.speed(a,.87,'ramp');this.emit('jump',a)}
        if(before<ramp+13&&a.s>=ramp+13)this.speed(a,.94,'landing');
        if(a.s>=this.branch.length){
          a.s=this.branch.to+(a.s-this.branch.length);a.cut=false;a.l+=1.75;
        }
      }
      this.bound(a);
      if(!a.spin)this.collect(a);
      if(!a.cut&&a.s>=this.course.main.marks.finish){
        a.endS=a.s;a.endL=a.l;
        // Resolve the fraction of this step spent reaching the line. Allocate
        // parking slots only after every car has taken the same step.
        const part=a.s>before?clamp((this.course.main.marks.finish-before)/(a.s-before),0,1):1;
        a.finish=Math.max(Number.EPSILON,this.time-elapsed+elapsed*part);
        clearBoosts(a);a.spin=0;a.reverse=0;a.shield=0;a.magnet=0;endDrift(a);
      }
    }
    step(input={},maxStep=dt){
      if(this.done)return;
      // A scheduled release or the final cutoff may fall inside the next tick.
      const elapsed=Math.min(dt,Math.max(0,maxStep),this.deadline===null?dt:this.deadline-this.time);
      this.time+=elapsed;
      for(const p of this.pickups)if(!p.active&&this.time>=p.respawn)p.active=true;
      for(const a of this.cars)if(!a.started&&this.time+1e-10>=a.startAt)a.started=true;
      const commands=this.cars.map(a=>!a.started?null:a===this.player?input:this.bot(a));
      this.cars.forEach((a,i)=>{
        if(!a.started)return;
        // Integrate only the portion after the personal release time.
        this.drive(a,commands[i],Math.min(elapsed,this.time-a.startAt));
      });
      for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)this.contacts(this.cars[i],this.cars[j]);
      for(const a of this.cars)if(a.started)this.pose(a);
      this.flight(elapsed);
      const order=this.positions();
      order.forEach((a,slot)=>{
        if(!a.finish||a.parkX!==undefined)return;
        a.parkX=this.course.main.marks.finish+(slot<4?8.1:4.3);
        a.parkL=((slot%4)-1.5)*2.96;
        this.deadline??=a.finish+30;this.emit('finish',a);
      });
      if(this.deadline!==null)this.remaining=Math.max(0,this.deadline-this.time);
      this.rank=this.player?.started?order.indexOf(this.player)+1:0;
      this.done=this.remaining===0||this.cars.every(a=>a.finish);
    }
  }
  R.Heat=Heat;
  R.speedBonus=speedBonus;
  R.boostCount=a=>boostKeys.reduce((count,key)=>count+(a[key]>0?1:0),0);
  R.STEP=dt;
  R.TURBO_CD=turboCooldown;
  R.TURBO_DURATION=turboDuration;
})(window.SheepRace);

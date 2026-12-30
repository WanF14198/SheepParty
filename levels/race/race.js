'use strict';
// Fixed-step B-side time trial. All racers use the same input contract, surface
// samples and ranking, independently of the renderer or a future room transport.
(function(R){
  const dt=1/60, clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), mix=(a,b,t)=>a+(b-a)*t;
  const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const ease=t=>t*t*(3-2*t);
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
      list.push({...p,cut:branch,s,l,kind,active:true});
    }
    for(const [s,l] of coins)for(let i=0;i<4;i++)add(false,s+i*3.38,l,1.35,'coin');
    for(let i=0;i<5;i++)add(true,cut.marks.ramp+1+i*2.65,0,1.22+Math.sin(i*Math.PI/4)*2.5,'coin');
    const names=['ball','rocket','magnet'];
    items.forEach((s,row)=>{
      for(let i=0;i<3;i++)add(false,s,(i-1)*4.18,1.63,names[(i+row+2)%3]);
    });
    return list;
  }

  class Heat{
    constructor(course,id){
      this.course=course;this.branch=shortcut(course);
      this.pickups=pickups(course);this.shots=[];this.events=[];
      this.time=0;this.done=false;this.remaining=null;this.rank=1;
      const grid=course.main.marks.grid;
      this.cars=Array.from({length:8},(_,i)=>{
        const a={id:i,s:grid,l:(i-3.5)*2.55,cut:false,usedCut:false,progress:0,
          v:0,steer:0,yaw:0,slip:0,charge:0,drift:false,dir:0,drifts:0,
          hit:0,spin:0,boost:0,coins:0,bag:0,item:null,magnet:0,held:false,
          finish:0,pad:-1,air:0,phase:0};
        this.pose(a);return a;
      });
      this.player=this.cars[id];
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
        const t=clamp((a.s-this.course.cut.marks.ramp)/13,0,1);
        a.air=Math.sin(t*Math.PI)*2.65;
      }
      a.x=p.x;a.y=p.y+a.air;a.z=p.z;
      a.heading=p.yaw-Math.PI/2-a.yaw-a.slip*.32+a.spin*2*Math.PI/.88;
      a.pitch=Math.atan((path.at(a.s+1).y-path.at(a.s-1).y)/2);
      if(a.air>0)a.pitch+=.34*Math.cos((a.s-this.course.cut.marks.ramp)*Math.PI/13);
    }
    positions(){
      return [...this.cars].sort((a,b)=>a.finish?(b.finish?a.finish-b.finish:-1):
        b.finish?1:b.progress-a.progress||a.id-b.id);
    }
    speed(a,duration,kind){
      a.boost=Math.max(a.boost,duration);this.emit('speed',a,{kind});
    }
    use(a){
      const kind=a.item;if(!kind||a.spin||a.finish)return;
      a.item=null;
      if(kind==='rocket')this.speed(a,2.45,'rocket');
      if(kind==='magnet'){a.magnet=6;this.emit('magnet',a)}
      if(kind!=='ball')return;
      const rivals=this.positions().filter(b=>b!==a&&!b.finish);
      const target=rivals.filter(b=>b.progress>a.progress).pop()||rivals[0];
      if(!target){this.speed(a,1.5,'ball');return}
      const dist=Math.hypot(a.x-target.x,a.z-target.z);
      this.shots.push({x:a.x,y:a.y+1,z:a.z,origin:[a.x,a.y+1,a.z],age:0,
        duration:clamp(.28+dist/41,.42,1.78),target,owner:a});
      this.emit('kick',a);
    }
    flight(){
      for(let i=this.shots.length-1;i>=0;i--){
        const shot=this.shots[i],b=shot.target,t=Math.min(1,(shot.age+=dt)/shot.duration);
        shot.x=mix(shot.origin[0],b.x,t);shot.z=mix(shot.origin[2],b.z,t);
        shot.y=mix(shot.origin[1],b.y+1,t)+Math.sin(Math.PI*t)*3.6;
        if(t<1)continue;
        if(!b.finish){
          b.v*=.3;b.spin=.88;b.boost=0;b.charge=0;b.drift=false;
          this.emit('strike',b,{owner:shot.owner});
        }
        this.shots.splice(i,1);
      }
    }
    collect(a){
      const pads=this.course.boosts;
      if(!a.cut)pads.forEach(([s,l],i)=>{
        if(a.pad!==i&&Math.abs(a.s-s)<2.5&&Math.abs(a.l-l)<3.38){
          a.pad=i;this.speed(a,1.05,'pad');
        }
      });
      // Local rivals leave the player's item rows available. The match service
      // can later arbitrate simultaneous pickups.
      if(a!==this.player)return;
      for(const p of this.pickups){
        if(!p.active||a.cut!==p.cut||Math.abs(p.s-a.s)>1.12)continue;
        if(p.kind==='coin'){
          if(!a.magnet&&Math.abs(a.l-p.l)>1.67)continue;
          a.coins++;a.bag++;this.emit('coin',a);
          if(a.bag===5){a.bag=0;this.speed(a,1.28,'coins')}
        }else{
          if(a.item||Math.abs(a.l-p.l)>2.08)continue;
          a.item=p.kind;this.emit('pickup',a,{kind:a.item});
        }
        p.active=false;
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
      if(!a.cut&&a.id===(this.player.id+3)%8&&approach<28&&approach>0)goal=4.95;
      if(a.cut)goal=0;
      const steer=clamp((goal-a.l)*.22-a.yaw*1.58+bend*a.v*.36+a.l*.016,-1,1);
      return {steer,drift:a.id%3===1&&Math.abs(bend)>.04};
    }
    bound(a){
      const limit=this.path(a).width(a.s)-1.04;
      if(Math.abs(a.l)<limit)return;
      const side=Math.sign(a.l);
      a.l=side*(limit-.09);a.yaw=-side*.17;
      if(a.hit>0)return;
      a.v*=.69;a.hit=.66;a.boost=0;a.drift=false;a.charge=0;
      this.emit('bump',a);
    }
    contacts(a,b){
      if(a.finish||b.finish||a.spin||b.spin||a.cut!==b.cut)return;
      const ds=b.s-a.s,dl=b.l-a.l;
      if(Math.abs(ds)>2.79||Math.abs(dl)>1.93)return;
      if(Math.abs(ds)>2&&2.8-Math.abs(ds)<1.95-Math.abs(dl)){
        const back=ds>0?a:b,front=ds>0?b:a;
        back.s=front.s-2.8;
        const impulse=Math.max(0,back.v-front.v);
        front.v+=impulse*.36;back.v-=impulse*.65;
      }else{
        const push=Math.sign(dl||1)*(1.94-Math.abs(dl))*.515;
        a.l-=push;b.l+=push;this.bound(a);this.bound(b);
      }
    }
    drive(a,input) {
      if(a.finish){
        // Roll into separate lanes after the line, keeping the podium clear.
        const t=Math.min(1,(this.time-a.finish)/1.38);
        const dist=a.parkX-a.endS;
        a.v=dist*2*(1-t)/1.38;
        a.s=a.endS+dist*t*(2-t);
        a.l=mix(a.endL,a.parkL,ease(t));
        a.yaw*=.84;a.slip*=.88;return;
      }
      for(const key of ['hit','spin','boost','magnet'])a[key]=Math.max(0,a[key]-dt);
      if(input.use&&!a.held)this.use(a);
      a.held=!!input.use;
      const path=this.path(a),bend=corner(path,a.s+1.25);
      a.steer=mix(a.steer,clamp(input.steer||0,-1,1),.178);
      if(!a.drift&&input.drift&&Math.abs(a.steer)>.18&&a.v>6&&!a.spin&&!a.air){
        a.drift=true;a.dir=Math.sign(a.steer);a.charge=0;
      }
      if(a.drift) {
        if(!input.drift||a.v<5||a.air){
          if(a.charge>=.46&&a.v>5){a.drifts++;this.speed(a,.62+a.charge*.95,'drift')}
          a.charge=0;a.drift=false;
        }else{
          const curve=Math.max(0,bend*a.dir);
          a.charge=Math.min(1,a.charge+dt*(.09+.39*Math.max(0,a.steer*a.dir)+Math.min(.69,curve*15)));
        }
      }
      a.slip=mix(a.slip,a.drift?a.dir:0,.11);
      const player=a===this.player;
      let top=player?17.9:14.7+(a.id*7%5)*.49+clamp((this.player.progress-a.progress)*12,-1.12,1.2);
      if(a.cut)top=player?12.6:10;
      const max=a.spin?4:top-Math.min(2.7,Math.abs(bend)*38)*(a.drift?.19:1)+(a.boost?8.25:0);
      a.v+=clamp(max-a.v,-10*dt,(a.boost?21:11)*dt);
      const turn=(a.steer*(a.drift?1.76:1.46)+a.slip*.13)*clamp(a.v/7,.13,1);
      const assist=a.cut?.24:.58;
      const rate=turn-bend*a.v*assist-a.yaw*(a.drift?3.13:3.9)-a.l*(a.cut?.13:.014);
      a.yaw=clamp(a.yaw+rate*dt,-.68,.68);
      a.l+=Math.sin(a.yaw)*a.v*dt*(a.air?.14:1);
      const before=a.s;
      a.s+=Math.cos(a.yaw)*a.v*dt/clamp(1-a.l*bend,.76,1.24);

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
        const slot=this.cars.filter(b=>b.finish).length;
        a.endS=a.s;a.endL=a.l;
        a.parkX=this.course.main.marks.finish+(slot<4?8.1:4.3);
        a.parkL=((slot%4)-1.5)*2.96;
        a.finish=this.time;a.boost=0;a.drift=false;a.spin=0;a.charge=0;
        this.remaining??=30;this.emit('finish',a);
      }
    }
    step(input={}){
      if(this.done)return;
      this.time+=dt;
      if(this.remaining!==null)this.remaining=Math.max(0,this.remaining-dt);
      const commands=this.cars.map(a=>a===this.player?input:this.bot(a));
      this.cars.forEach((a,i)=>this.drive(a,commands[i]));
      for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)this.contacts(this.cars[i],this.cars[j]);
      this.cars.forEach(a=>this.pose(a));this.flight();
      this.rank=this.positions().indexOf(this.player)+1;
      this.done=this.remaining===0||this.cars.every(a=>a.finish);
    }
  }
  R.Heat=Heat;
  R.STEP=dt;
})(window.SheepRace);

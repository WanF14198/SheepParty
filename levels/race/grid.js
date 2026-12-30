'use strict';
(function(R){
  const cars=[
    ['赤焰跑车','直道极速更高','#ff514f'],
    ['蓝鲸越野车','碰撞减速更少','#43baff'],
    ['闪电卡丁车','连续转弯更灵活','#ffc521'],
    ['星梭火箭车','起步提速更快','#bc87ff'],
    ['青岚漂移车','漂移蓄力更快','#36f09a'],
    ['铁桃重装车','撞开对手更有力','#ff8ed6'],
    ['福星幸运车','强化道具效果','#ff9844'],
    ['海风均衡车','操控平稳，适合新手','#41eceb']
  ];
  const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const timeLimit=4;
  // Gate crossing offsets for local practice. A room supplies the real offsets.
  const arrivals=[0,2,2.43,2.86,3.29,3.72,4.15,4.58];
  const fallback=[7,0,2,1,3,4,5,6];

  // Timings are in seconds on one match clock. A room can supply the first
  // crossing timestamp directly via arrive(). Previewing never reserves a car.
  class GridQueue{
    constructor(gate){
      this.gate=gate;
      this.order=[];this.seats=Array(cars.length).fill(-1);this.count=0;
      this.picks=Array(cars.length).fill(null);
    }
    arrive(id,at){
      if(!Number.isInteger(id)||id<0||id>=cars.length||this.picks[id]||!Number.isFinite(at))return false;
      this.picks[id]={at,deadline:at+timeLimit,focus:fallback.find(i=>this.free(i)),slot:-1,lockedAt:null};
      this.order.push(id);
      this.order.sort((a,b)=>this.picks[a].at-this.picks[b].at);
      return true;
    }
    cross(id,previous,current,at){
      const g=this.gate;
      if(!(previous.x<g.x&&current.x>=g.x))return false;
      const z=mix(previous.z,current.z,(g.x-previous.x)/(current.x-previous.x));
      return Math.abs(z-g.z)<=5.64&&this.arrive(id,at);
    }
    startOffset(id){
      return this.picks[id].deadline-this.picks[this.order[0]].deadline;
    }
    free(slot){return Number.isInteger(slot)&&this.seats[slot]===-1}
    preview(id,slot,now){
      const p=this.picks[id];
      if(!p||p.slot!==-1||!(now>=p.at&&now<p.deadline)||!this.free(slot))return false;
      p.focus=slot;
      return true;
    }
    commit(id,slot,at){
      const p=this.picks[id];
      p.slot=slot;p.lockedAt=at;
      this.seats[slot]=id;this.count++;
      // A rival may have been looking at this car. Keep their original clock.
      for(const other of this.picks){
        if(other&&other.slot===-1&&other.focus===slot)other.focus=fallback.find(i=>this.free(i));
      }
    }
    expire(now){
      for(const id of this.order){
        const p=this.picks[id];
        if(p.slot===-1&&p.deadline<=now){
          this.commit(id,this.free(p.focus)?p.focus:fallback.find(i=>this.free(i)),p.deadline);
        }
      }
    }
    take(id,slot,now){
      // Process earlier deadlines before accepting a tap, even after a stalled frame.
      this.expire(now);
      if(!this.preview(id,slot,now))return false;
      this.commit(id,slot,now);return true;
    }
  }
  R.GridQueue=GridQueue;
  R.carTypes=cars;

  R.grid=function(world,course,drivers,karts,camera,onLock){
    const {T,scene,layout}=world,gate=layout.joint,$=id=>document.getElementById(id);
    const stage=$('grid'),panel=$('choose'),pin=$('driverPin');
    const root=new T.Group(),marker=new T.Group(),disc=new T.CircleGeometry(1,24);
    const shade=new T.MeshBasicMaterial({color:0x061c43,transparent:true,opacity:.31,depthWrite:false});
    const point=new T.Vector3(),aim=new T.Vector3();
    root.visible=false;root.add(marker);scene.add(root);
    for(const [inR,outR,colour] of [[.94,1,0x0b3367],[.85,.96,0xffef46],[.76,.81,0xffffff]]){
      const m=new T.Mesh(new T.RingGeometry(inR,outR,48),new T.MeshBasicMaterial({color:colour}));
      m.rotation.x=-Math.PI/2;marker.add(m);
    }
    const slots=cars.map((_,id)=>course.main.at(course.main.marks.grid,(id-3.5)*2.55));
    const people=drivers.map((driver,id)=>{
      const shadow=new T.Mesh(disc,shade);shadow.rotation.x=-Math.PI/2;
      shadow.scale.set(.58,.71,1);root.add(shadow);
      return {id,driver,shadow};
    });
    let queue,me,focus,time,epoch,canChoose,orders,firstAt,ownCar,shownCount,shownGone,noticeUntil,replay,active;
    const pins=cars.map(([name,trait,tint],slot)=>{
      const b=document.createElement('button');
      b.className='pin';b.setAttribute('aria-label',name+' · '+trait);
      b.style.setProperty('--paint',tint);
      const badge=document.createElement('i');badge.textContent='0'+(slot+1);
      b.append(badge);$('pins').append(b);
      b.onclick=()=>select(slot);
      return b;
    });
    const free=i=>queue.free(i);
    const departed=()=>queue.order.filter(id=>queue.picks[id].deadline<=time).length;
    const inputTime=()=>Math.max(time,(performance.now()-epoch)/1000);
    function showSelection(){
      const p=queue.picks[me];
      if(!p||p.slot!==-1)return;
      const left=cars.length-queue.count;
      if(!canChoose){
        canChoose=true;panel.hidden=$('pins').hidden=false;
        $('place').textContent='第 '+(queue.order.indexOf(me)+1)+' 个过门';
      }else if(focus!==p.focus&&!free(focus)){
        noticeUntil=time+.95;
      }
      focus=p.focus;shownCount=queue.count;shownGone=departed();
      $('status').textContent=(shownGone?shownGone+' 辆已出发':'确认即锁定')+' · 可选 '+left+' 辆';
      $('prev').disabled=$('next').disabled=left===1;
      $('model').textContent='0'+(focus+1)+'  '+cars[focus][0];
      $('trait').textContent=cars[focus][1];
      pins.forEach((b,j)=>{
        b.disabled=!free(j);
        b.hidden=b.disabled&&queue.picks[queue.seats[j]].deadline<=time;
        b.firstChild.textContent=free(j)?'0'+(j+1):'';
        b.setAttribute('aria-pressed',focus===j);
      });
    }
    function select(i){
      if(canChoose&&queue.preview(me,i,inputTime()))showSelection();
    }
    function shift(sign){
      if(!canChoose)return;
      for(let i=1;i<=8;i++){
        const j=(focus+sign*i+8)%8;
        if(free(j)){select(j);return}
      }
    }
    function board(who,pick){
      who.slot=pick.slot;
      // The run and jump fit *inside* the player's selection window. Neither
      // an early tap nor an automatic assignment changes the departure time.
      who.launch=Math.min(Math.max(pick.lockedAt,who.arrive+1.65),pick.deadline-1.28);
      who.board=Math.min(pick.deadline,who.launch+1.12+Math.abs(who.waitZ-slots[pick.slot].z)*.034);
      if(who.id===me){
        ownCar=pick.slot;canChoose=false;panel.hidden=true;marker.visible=false;
        $('pins').hidden=true;
        $('place').textContent=cars[ownCar][0];
      }
      onLock(pick.slot,queue.startOffset(who.id),who.id===me);
    }
    function resolve(now){
      // Simulate other players pressing confirm, in timestamp order. They
      // share the same four-second limit and do not wait for a previous pick.
      for(const w of orders){
        const p=queue.picks[w.id];
        if(!p||(!replay&&w.id===me)||p.slot!==-1||w.confirmAt>now)continue;
        queue.expire(w.confirmAt);
        const pref=replay?replay.indexOf(w.id):(w.id*5+3)%8;
        for(let i=0;i<8;i++){
          const slot=(pref+i)%8;
          if(free(slot)){queue.take(w.id,slot,w.confirmAt);break}
        }
      }
      queue.expire(now);
      for(const w of orders){
        const p=queue.picks[w.id];
        if(w.slot===-1&&p&&p.slot!==-1)board(w,p);
      }
    }
    function lock(){
      if(!canChoose)return;
      const now=inputTime(),requested=focus;
      resolve(now);
      if(!canChoose)return;
      if(queue.take(me,requested,now))board(people[me],queue.picks[me]);
      else showSelection();
    }
    $('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);$('lock').onclick=lock;
    function key(e){
      if(!canChoose||e.repeat)return;
      if(document.activeElement?.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return;
      if(['ArrowLeft','KeyA'].includes(e.code))shift(-1);
      if(['ArrowRight','KeyD'].includes(e.code))shift(1);
      if(['Enter','Space'].includes(e.code)){e.preventDefault();lock()}
    }
    function begin(player,rank,previousSeats){
      queue=new GridQueue(gate);time=0;me=player;ownCar=-1;
      replay=previousSeats;active=true;
      epoch=performance.now();noticeUntil=0;shownCount=-1;canChoose=false;
      firstAt=.92+timeLimit-arrivals[rank-1];
      root.visible=true;stage.hidden=false;
      panel.hidden=$('pins').hidden=true;marker.visible=false;
      $('place').textContent='港口牌楼';$('status').textContent='过门 '+timeLimit+' 秒后发车';
      if(!replay){
        orders=people.filter(w=>w.id!==player);
        for(let i=orders.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));
          [orders[i],orders[j]]=[orders[j],orders[i]];
        }
        orders.splice(rank-1,0,people[me]);
      }
      for(const [i,w] of orders.entries()){
        const d=w.driver.root;
        root.add(d);d.scale.setScalar(1);d.rotation.set(0,-Math.PI/2,0);
        w.slot=-1;w.board=Infinity;w.launch=Infinity;w.seated=false;w.shadow.visible=true;
        w.arrive=.92+(arrivals[i]-arrivals[rank-1]);
        w.confirmAt=w.arrive+(replay?0:1.4+(i%4)*.12);
        w.gateZ=gate.z+((i-rank+14)%3-1)*2.74;
        w.waitZ=gate.z+(i-3.5)*2.37;
        w.last={x:gate.x-1,z:w.gateZ};
      }
      karts.forEach((kart,i)=>{
        const p=slots[i];kart.root.position.set(p.x,p.y+.055,p.z);
        kart.root.rotation.set(0,-Math.PI/2,0);
        kart.update(0,0,0,false,0,0);
      });
    }
    function approach(w){
      const {gateZ,waitZ}=w;
      const age=time-w.arrive,approach=clamp(age/1.65);
      const x=gate.x+Math.min(1,age/1.65)*19;
      const z=mix(gateZ,waitZ,ease(approach));
      return {x,z};
    }
    function person(w,clock){
      if(w.seated)return;
      const {id,driver,shadow,gateZ,waitZ}=w,d=driver.root;
      const {x,z}=w.last,now={x,z},age=time-w.arrive,approach=clamp(age/1.65);
      const slope=Math.max(0,gate.x-12-x)*14.4/(gate.x-12-(layout.deckX+10));
      let moving=age<1.65,hop=0;
      const p=queue.picks[id];
      // During the last stretch a still-undecided sheep approaches its preview.
      // Only commit() can lock it or put the driver in the seat.
      const preview=p&&p.slot===-1;
      const launch=preview?p.deadline-1.28:w.launch;
      if(time>=launch){
        const slot=slots[preview?p.focus:w.slot];
        const end=preview?p.deadline:w.board;
        const t=time>=end?1:clamp((time-launch)/(end-launch));
        const run=clamp(t/.73),jump=clamp((t-.73)/.27);
        const dx=slot.x-2.32-x,dz=slot.z-z;
        now.x+=dx*run+2.32*jump;now.z+=dz*ease(run);
        d.rotation.y=-Math.PI/2-Math.atan2(dz*6*run*(1-run),dx);
        hop=Math.sin(jump*Math.PI)*1.48+jump*.735;
        d.scale.setScalar(1-.14*jump);moving=true;
        if(!preview&&t===1){
          w.seated=true;shadow.visible=false;
          d.position.set(0,0,0);d.rotation.set(0,0,0);
          karts[w.slot].setDriver(driver);return;
        }
      }else{
        d.rotation.y=-Math.PI/2-Math.atan2((waitZ-gateZ)*6*approach*(1-approach),19);
      }
      d.position.set(now.x,gate.y+.066+hop+slope,now.z);
      shadow.position.set(now.x,gate.y+.078+slope,now.z);
      driver.update(clock*(moving?1.46:1),moving?'run':'idle');
    }

    function place(element,x,y,z){
      point.set(x,y,z).project(camera);
      element.style.left=(point.x+1)*50+'%';
      element.style.top=(1-point.y)*50+'%';
    }
    function view(){
      const p=people[me],z=gate.z,aspect=camera.aspect;
      const arrive=ease((time-p.arrive+.43)/.43);
      const leave=ownCar===-1?0:ease((time-p.arrive-timeLimit+.85)/.85);
      const x=gate.x+Math.min(19,(time-p.arrive)*19/1.65);
      const distance=Math.max(13.9,23.8/(2*Math.tan(24*Math.PI/180)*aspect));
      const h=Math.sqrt(distance*distance-11.1*11.1);
      const car=slots[Math.max(ownCar,0)];
      camera.fov=mix(mix(60,48,arrive),58,leave);
      camera.position.set(mix(mix(x-6.4,car.x-11.1,arrive),car.x-6.95,leave),
        gate.y+mix(mix(4.4,1.06+h,arrive),4.42,leave),mix(z,car.z,leave));
      aim.set(mix(mix(x+4.8,car.x-.45,arrive),car.x+5.5,leave),
        gate.y+mix(1.10,1.03,leave),mix(z,car.z,leave));
      camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      pin.hidden=canChoose||p.seated||leave>0;
      if(!pin.hidden)place(pin,p.driver.root.position.x,p.driver.root.position.y+2.97,p.driver.root.position.z);
      if(canChoose){
        for(let i=0;i<8;i++){
          const v=slots[i];
          place(pins[i],v.x,v.y+1.05,v.z);
          const width=2.52*innerHeight/(2*Math.tan(24*Math.PI/180)*distance);
          pins[i].style.width=width+'px';
        }
        const k=slots[focus];
        marker.visible=true;marker.position.set(k.x,k.y+.089,k.z);
        marker.scale.set(2.22,1,1.26);
      }
    }
    function update(dt,clock,now){
      // Use the elapsed match clock, not the capped animation dt.
      time=Math.max(time,(now-epoch)/1000);
      for(const w of orders){
        if(w.seated)continue;
        const current=approach(w);
        if(!queue.picks[w.id])queue.cross(w.id,w.last,current,w.arrive);
        w.last=current;
      }
      resolve(time);
      for(const w of orders)person(w,clock);
      const p=queue.picks[me];
      if(p&&p.slot===-1){
        if(shownCount!==queue.count||shownGone!==departed())showSelection();
        const remain=Math.ceil(p.deadline-time);
        $('seconds').textContent=remain+'s';
        $('seconds').classList.toggle('urgent',remain<=1);
        $('pickHint').textContent=time<noticeUntil?'这辆车已被选走，已切换到空车':
          queue.count===7?'最后一辆，到时自动发车':(navigator.maxTouchPoints?'轻触赛车挑选':'点击赛车或按 ← → 挑选')+'  ·  到时自动发车';
      }else if(ownCar!==-1){
        const left=Math.ceil((p.deadline-time)*10)/10;
        const gone=departed();
        if(left>0)$('status').textContent=(gone?gone+' 辆已出发':'已锁车')+' · '+left.toFixed(1)+' 秒后发车';
      }
      karts.forEach((k,i)=>{
        const driver=queue.seats[i];
        if(driver>=0&&time>=queue.picks[driver].deadline)return;
        const chosen=canChoose&&i===focus;
        k.root.position.y=slots[i].y+.055+(chosen?.17+.065*Math.sin(time*5):0);
        k.update(dt,0,0,false,false,clock);
      });
      stage.hidden=!!p&&time>=p.deadline;
      if(!stage.hidden)view();
      // Later sheep keep running and choosing while the local player is racing.
      active=time<firstAt+arrivals[arrivals.length-1];
      root.visible=active;
      return time-firstAt;
    }
    return {begin,update,key,get firstAt(){return firstAt},get seats(){return queue.seats},get active(){return active},
      get released(){return stage.hidden}};
  };
})(window.SheepRace);

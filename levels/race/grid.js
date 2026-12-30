'use strict';
(function(R){
  // Fill the two centre lanes first, then alternate outwards.
  const laneOrder=[3,4,2,5,1,6,0,7];
  R.gridSlot=rank=>laneOrder[rank-1];

  // Submit each driver's first gate crossing in match-clock order, in seconds.
  // Equal timestamps share a start time, with seats assigned in event order.
  class GridQueue{
    constructor(gate){
      this.gate=gate;
      this.lastAt=-Infinity;
      this.order=[];
      this.seats=Array(laneOrder.length).fill(-1);
      this.entries=Array(laneOrder.length).fill(null);
    }
    arrive(id,at){
      if(!Number.isInteger(id)||id<0||id>=this.entries.length||this.entries[id]||
          !Number.isFinite(at)||at<this.lastAt)return false;
      const slot=laneOrder[this.order.length];
      if(!this.order.length)this.firstAt=at;
      this.lastAt=at;
      this.order.push(id);
      this.seats[slot]=id;
      this.entries[id]={slot,at};
      return true;
    }
    cross(id,previous,current,at){
      const g=this.gate;
      if(!(previous.x<g.x&&current.x>=g.x))return false;
      const t=(g.x-previous.x)/(current.x-previous.x);
      const z=previous.z+(current.z-previous.z)*t;
      return Math.abs(z-g.z)<=5.64&&this.arrive(id,at);
    }
    startOffset(id){return this.entries[id].at-this.firstAt}
  }
  R.GridQueue=GridQueue;

  // Local preview of the final approach. The jump finishes at the simulated
  // arrival, so there is no time spent waiting for a car after the crossing.
  const arrivals=[0,2,2.43,2.86,3.29,3.72,4.15,4.58];
  const approach=.92;
  R.grid=function({T,scene,layout},course,drivers,karts,camera,onBoard){
    const gate=layout.joint,root=new T.Group(),aim=new T.Vector3();
    const disc=new T.CircleGeometry(1,24);
    const shade=new T.MeshBasicMaterial({color:0x061c43,transparent:true,opacity:.31,depthWrite:false});
    root.visible=false;scene.add(root);
    const people=drivers.map((driver,id)=>{
      const shadow=new T.Mesh(disc,shade);
      shadow.rotation.x=-Math.PI/2;shadow.scale.set(.58,.71,1);
      root.add(shadow);
      return {id,driver,shadow};
    });
    const slots=karts.map((_,i)=>course.main.at(course.main.marks.grid,(i-3.5)*2.55));
    let queue,me,orders,firstAt,epoch,elapsed;
    function begin(player,rank,retry){
      me=player;queue=new GridQueue(gate);
      epoch=performance.now();elapsed=0;
      firstAt=approach-arrivals[rank-1];
      if(!retry){
        orders=people.filter(w=>w.id!==player);
        for(let i=orders.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));
          [orders[i],orders[j]]=[orders[j],orders[i]];
        }
        orders.splice(rank-1,0,people[me]);
      }
      root.visible=true;
      for(const [i,w] of orders.entries()){
        w.arrive=approach+(arrivals[i]-arrivals[rank-1]);
        w.slot=laneOrder[i];
        const d=w.driver.root;
        d.scale.setScalar(1);d.rotation.set(0,-Math.PI/2,0);
        root.add(d);w.shadow.visible=true;
      }
    }
    function run(w,clock){
      const d=w.driver.root,p=slots[w.slot],left=w.arrive-elapsed;
      const jump=Math.max(0,1-left/.32);
      const x=p.x-left*9.4;
      const spread=T.MathUtils.smoothstep(x,gate.x,p.x-6);
      const z=gate.z+(p.z-gate.z)*(.55+.45*spread);
      const slope=Math.max(0,gate.x-12-x)*14.4/(gate.x-12-(layout.deckX+10));
      const y=p.y+slope;
      d.position.set(x,y+.066+Math.sin(jump*Math.PI)*1.4+.74*jump,z);
      d.scale.setScalar(1-.14*jump);
      w.shadow.position.set(x,y+.078,z);
      w.shadow.scale.set(.58*(1-.4*jump),.71*(1-.4*jump),1);
      w.driver.update(clock*1.46,'run');
    }
    function follow(){
      const p=slots[people[me].slot],portrait=camera.aspect<1;
      const t=1-T.MathUtils.smoothstep(elapsed,0,approach);
      const x=p.x-(approach-elapsed)*9.4;
      camera.fov=(portrait?65:58)+t*4;
      camera.position.set(x-(portrait?8.45:6.95),p.y+(portrait?5.15:4.42)+t*1.4,p.z);
      aim.set(x+5.5,p.y+1.03,p.z);
      camera.lookAt(aim);camera.updateProjectionMatrix();
    }
    function update(dt,clock,now){
      elapsed=Math.max(elapsed,(now-epoch)/1000);
      for(const w of orders){
        if(queue.entries[w.id])continue;
        if(elapsed<w.arrive){
          run(w,clock);
          karts[w.slot].update(dt,0,0,false,false,clock);
          continue;
        }
        queue.arrive(w.id,w.arrive);
        const {slot}=queue.entries[w.id];
        w.shadow.visible=false;
        karts[slot].setDriver(w.driver);
        onBoard(slot,queue.startOffset(w.id),w.id===me);
      }
      if(!queue.entries[me])follow();
      root.visible=queue.order.length<orders.length;
      return elapsed-firstAt;
    }
    return {begin,update,get firstAt(){return firstAt},get seats(){return queue.seats},
      get active(){return root.visible},get released(){return !!queue.entries[me]}};
  };
})(window.SheepRace);

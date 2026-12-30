'use strict';
// Run with Node from any directory. No packages or browser required.
const {strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../../vendor/three.min.js'),R={};
const env=vm.createContext({THREE:T,window:{SheepRace:R}});
for(const file of ['../race-preview.js','race.js','motion.js','sheep.js','karts.js','grid.js','hud.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),env);
}
const course=env.createCoastCourse(T,{x:-57,y:3,z:-59});
{
  const gate={x:-57,y:3,z:-59},q=new R.GridQueue(gate);
  const from={x:-58,z:-59},to={x:-56,z:-59};
  assert(!q.cross(0,to,from,0));
  assert(!q.cross(0,{x:-58,z:-52},{x:-56,z:-52},0));
  const arrival=[4,7,6,1,2,0,3,5];
  const slots=[3,4,2,5,1,6,0,7];
  assert(!q.arrive(8,0));assert(!q.arrive(0,NaN));
  for(const [index,id] of arrival.entries()){
    const at=10+index*.25;
    assert(q.cross(id,from,to,at));
    assert(!q.cross(id,from,to,at+.3));
    assert.equal(q.entries[id].slot,slots[index]);
    assert.equal(q.seats[slots[index]],id);
    assert.equal(q.startOffset(id),at-10);
  }
  assert.equal(new Set(q.seats).size,8);
  const simultaneous=new R.GridQueue(gate);
  assert(simultaneous.arrive(3,6));assert(simultaneous.arrive(2,6));
  assert.equal(simultaneous.startOffset(3),simultaneous.startOffset(2));
  assert.notEqual(simultaneous.entries[3].slot,simultaneous.entries[2].slot);
  assert(!simultaneous.arrive(3,8));assert(!simultaneous.arrive(5,5));
  const drivers=q.order.map(id=>R.makeSheep(T,id));
  for(let slot=0;slot<8;slot++){
    const kart=R.makeKart(T,slot,null);
    for(const driver of drivers){
      kart.setDriver(driver);kart.update(.016,12,.5,true,false,1);
      assert.equal(kart.driver,driver);assert.equal(driver.root.parent,kart.seat);
      assert.equal(kart.seat.children.length,1);
    }
    kart.setDriver(null);assert.equal(kart.seat.children.length,0);
    kart.update(.016,0,0,false,false,1);
  }
}
{
  // The first kart is live on arrival. A second driver arriving two seconds
  // later cannot be targeted beforehand and keeps the full two-second gap.
  const q=new R.GridQueue(),r=new R.Heat(course,null);
  function board(id,at){
    assert(q.arrive(id,at));
    const slot=q.entries[id].slot;
    assert(r.schedule(slot,q.startOffset(id),id===1));
    return r.cars[slot];
  }
  const first=board(0,0),grid=course.main.marks.grid;
  assert(first.started&&r.player===null);
  assert(!r.schedule(first.id,1));
  first.item='ball';r.use(first);assert.equal(r.shots.length,0);
  const waiting=r.cars[R.gridSlot(2)];
  r.strike(waiting,first,'ball');assert.equal(waiting.spin,0);
  for(let i=0;i<120;i++)r.step();
  assert(first.s>grid+10&&!waiting.started&&waiting.s===grid);
  const second=board(1,2);
  assert(second===waiting&&second.started&&second.v<1e-8&&r.rank===2);
  r.step();assert(second.s>grid);
  for(let i=2;i<8;i++)board(i,2+(i-1)*.43);
  for(let i=0;i<60*80&&!r.done;i++)r.step();
  assert(r.done&&r.cars.every(a=>a.started&&a.finish>a.startAt));
  assert.equal(r.positions()[0].finish,Math.min(...r.cars.map(a=>a.finish)));
  assert.equal(r.events.filter(e=>e.type==='finish').length,8);
}
{
  // Simulate an interrupted turn without a mobile device.
  env.navigator={maxTouchPoints:1};
  env.window.removeEventListener=()=>{};
  const motion=new R.Motion();
  motion.active=true;motion.rezero(0);
  for(let i=0;i<60;i++){motion.sample({beta:0,gamma:0});motion.update(1/60)}
  for(let i=0;i<155;i++)motion.update(1/60);
  assert(motion.active);assert.equal(motion.output,0);
  for(let i=0;i<60;i++){motion.sample({beta:0,gamma:20});motion.update(1/60)}
  assert(motion.output>.8);
  for(let i=0;i<95;i++)motion.update(1/60);
  assert.equal(motion.output,0);
  for(let i=0;i<45;i++)motion.update(1/60);
  assert(!motion.active&&!motion.use);
}
const standings=[];
for(let id=0;id<8;id++){
  const actor=R.makeSheep(T,id);
  for(const mode of ['idle','run','drive']){
    actor.update(.71,mode,.5);
    const size=new T.Box3().setFromObject(actor.root,true).getSize(new T.Vector3());
    assert(size.y>1&&size.y<3&&size.x<2.45,actor.root.name);
  }
  const r=new R.Heat(course,id);
  assert.equal(new Set(r.cars.map(c=>c.l)).size,8);
  for(let i=0;i<60*75&&!r.done;i++)r.step();
  assert(r.done&&r.player.finish&&!r.player.usedCut);
  assert(r.rank>=6,'No-input driving should finish near the back');
  standings.push({slot:id+1,idle:r.rank});
  assert(r.events.some(e=>e.car!==r.player&&e.type==='pickup'));
  assert(r.events.some(e=>e.car!==r.player&&e.type==='kick'));
  assert(r.events.some(e=>e.car!==r.player&&e.type==='speed'&&e.kind==='turbo'));
  assert.equal(r.events.filter(e=>e.type==='finish').length,8);
  assert.equal(r.positions()[0].finish,Math.min(...r.cars.map(a=>a.finish)));
}
{
  // The new action stays separate from steering, drifting and item presses.
  for(const [w,h] of [[320,480],[390,844],[480,320],[844,390],[1024,768],[1920,1080]]){
    for(const tilt of [true,false]){
      const buttons=R.buttons(w,h,{touch:true,tilt}),t=buttons.turbo;
      assert(t.r>=22&&t.x>=t.r&&t.y>=t.r&&t.x+t.r<=w&&t.y+t.r<=h);
      for(const b of Object.values(buttons))if(b!==t)assert(Math.hypot(t.x-b.x,t.y-b.y)>t.r+b.r);
    }
  }
  const r=new R.Heat(course,null);
  r.schedule(1,0,true);r.schedule(2,2);
  assert.equal(R.TURBO_DURATION,1);assert.equal(R.TURBO_CD,6);
  const a=r.player,b=r.cars[2],launches=()=>r.events.filter(e=>e.car===a&&e.kind==='turbo').length;
  r.drive(b,{turbo:true});assert.equal(b.turboCd,0);
  a.item='shield';r.step({turbo:true});
  assert(a.turbo===R.TURBO_DURATION&&a.turboCd===R.TURBO_CD&&a.v>11*R.STEP);
  assert.equal(a.item,'shield');assert.equal(launches(),1);
  for(let i=1;i<Math.round(R.TURBO_DURATION/R.STEP);i++)r.step({turbo:true});
  assert(a.turbo>0);r.step({turbo:true});
  assert.equal(a.turbo,0);assert(a.turboCd>0);
  for(let i=0;i<120&&!b.started;i++)r.step({turbo:true});
  assert(b.started);
  assert.equal(b.turboCd,0);r.drive(b,{turbo:true});assert(b.turboCd>a.turboCd);
  r.step({turbo:true,turboTap:true,use:true});assert(a.shield>0&&launches()===1);
  for(let i=0;i<Math.round(R.TURBO_CD/R.STEP);i++)r.step({turbo:true});
  assert(a.turboCd===0&&launches()===1,'Holding turbo cannot auto-repeat');
  r.step({turbo:true,turboTap:true});assert.equal(launches(),2);
  a.shield=0;r.strike(a,b,'ball');assert(!a.turbo&&a.turboCd>0);
  a.turboCd=0;r.step({turboTap:true});assert(!a.turboCd&&launches()===2);
}
{
  // Decorative coins never enter the simulation or create an item/boost.
  const r=new R.Heat({...course,boosts:[]},1),a=r.player;
  const items=['ball','banana','reverse','rocket','shield'];
  assert.deepEqual([...new Set(r.pickups.map(p=>p.kind))].sort(),items);
  r.pickups=[];
  for(const [s,l] of course.coins)for(let i=0;i<4;i++){
    a.s=s+i*3.38;a.l=l;r.collect(a);
  }
  assert(!a.item&&!r.events.length&&!R.boostCount(a));
  assert(!('bag' in a||'coins' in a||'coinBoost' in a||'magnet' in a));
  a.s=course.main.marks.grid;a.l=0;a.item='rocket';
  r.drive(a,{turbo:true,use:true});
  assert.equal(R.boostCount(a),2);assert.equal(R.speedBonus(a),12);
  for(let i=0;i<60;i++)r.drive(a,{});
  assert(!a.turbo&&a.rocketBoost&&R.speedBonus(a)===10.5);
  a.l=20;r.bound(a);
  assert.equal(R.speedBonus(a),0);assert(a.turboCd>0);
}
{
  // Every source adds less to a combination than to a car at base speed.
  const keys=['turbo','rocketBoost','boost','trackBoost'];
  for(let mask=1;mask<1<<keys.length;mask++){
    const active=Object.fromEntries(keys.map((key,i)=>[key,(mask>>i)&1]));
    const bonus=R.speedBonus(active);
    assert(bonus>0&&bonus<14);
    for(const key of keys)if(!active[key]){
      const gain=R.speedBonus({...active,[key]:1})-bonus;
      assert(gain>0&&gain<R.speedBonus({[key]:1}));
    }
  }
}
{
  // Releasing a drift and firing turbo together preserve both effects.
  const r=new R.Heat(course,3),a=r.player;
  a.v=16;a.drift=true;a.charge=1;
  r.step({turbo:true});
  assert(a.turbo===R.TURBO_DURATION&&a.boost>a.turbo&&a.drifts===1);
  assert(r.cars.every(b=>b===a||!b.turboCd));
}
{
  // Identical controls at the same position must give identical handling,
  // whether this slot belongs to a CPU or the local player.
  const heat=new R.Heat(course,0);
  function exercise(a){
    a.s=course.main.marks.sprint+2;a.l=0;
    const samples=[];
    for(let j=0;j<100;j++){
      heat.drive(a,{steer:j>=85?1:0,drift:j>=85});
      samples.push([a.v,a.s,a.l,a.steer,a.yaw,a.charge]);
    }
    a.charge=1;heat.drive(a,{});
    a.item='rocket';heat.use(a);a.item='shield';heat.use(a);
    assert.equal(a.rocketBoost,2.45);assert.equal(a.shield,4.2);
    samples.push([a.boost,a.rocketBoost,a.shield]);
    a.l=20;heat.bound(a);samples.push([a.v,a.hit,a.l]);
    return samples;
  }
  const baseline=exercise(heat.player);
  for(const a of heat.cars.slice(1))assert.deepEqual(exercise(a),baseline);
  const [a,b]=heat.cars;
  a.l=0;b.l=1;heat.contacts(a,b);
  assert(Math.abs(a.l+b.l-1)<1e-9,'Equal mass gives equal lateral displacement');
}
{
  const r=new R.Heat(course,2),a=r.player;
  a.s=r.branch.from-.1;a.l=4;a.steer=.85;a.v=15;
  r.step({steer:1});assert(a.cut);
  let flying=false,landed=false;
  for(let j=0;j<1200&&a.cut;j++){
    r.step(r.bot(a));
    if(a.air>0)flying=true;
    if(a.cut&&a.s>=course.cut.marks.ramp+13){
      assert.equal(a.air,0,'Landing must restore grip, drift and shadow visibility');
      landed=true;
    }
  }
  assert(flying&&landed);
  assert(r.events.some(e=>e.type==='jump'&&e.car===a));
  assert(!a.cut&&a.usedCut&&Math.abs(a.s-r.branch.to)<1);
  assert(a.progress<1);
}
{
  const r=new R.Heat(course,3),a=r.player;
  a.s=course.cut.marks.ramp+14;a.cut=true;a.l=0;a.steer=.8;a.v=15;
  r.pose(a);r.drive(a,{steer:1,drift:true});
  assert(a.drift);
}
{
  const r=new R.Heat(course,1),a=r.player;
  const item=r.pickups.find(p=>p.kind==='ball');
  a.s=item.s;a.l=item.l;r.pose(a);r.collect(a);assert.equal(a.item,'ball');
  r.drive(a,{});assert.equal(r.shots.length,0);
  r.drive(a,{use:true});assert.equal(r.shots.length,1);
  assert.equal(a.item,null);assert(r.shots[0].target.s<a.s);
  a.item='rocket';r.drive(a,{use:true});assert.equal(a.item,'rocket');
  r.drive(a,{});r.drive(a,{use:true});assert(a.rocketBoost>2);
  for(let j=0;j<130;j++)r.flight();
  assert(r.cars.some(b=>b.spin>0));
}
{
  const r=new R.Heat(course,3),a=r.player,b=r.cars[2];
  a.item='banana';r.use(a);assert.equal(r.bananas.length,1);
  b.l=a.l;b.s=r.bananas[0].s;b.item='shield';r.use(b);
  r.flight();
  assert(!b.spin&&!b.shield&&!r.bananas.length&&r.events.some(e=>e.type==='block'));
  b.immune=0;b.s=a.s+1;r.pose(b);a.item='reverse';r.use(a);
  for(let j=0;j<100;j++)r.flight();
  assert(b.reverse>0);
  r.drive(b,{steer:1});assert(b.steer<0);
  r.strike(b,a,'ball');assert(!b.spin,'No chaining hits during the immunity window');
  b.item='shield';r.use(b);assert.equal(b.reverse,0);
  b.shield=0;b.immune=0;b.s=a.s-1.65;a.item='banana';r.use(a);r.flight();
  assert(b.spin>0);
}
{
  const r=new R.Heat(course,1),a=r.player;
  let previous=0;
  for(const [charge,tier] of [[.33,0],[.34,1],[.67,2],[1,3]]){
    a.s=course.main.marks.town;a.l=0;a.v=15;a.boost=0;a.charge=charge;a.drift=true;
    r.drive(a,{});
    assert.equal(a.drifts,tier);assert.equal(a.tier,0);
    if(tier>0){
      assert.equal(r.events.at(-1).tier,tier);assert(a.boost>previous);
      previous=a.boost;
    }
  }
}
{
  // Both finish within one tick. The closer car has a higher ID.
  const r=new R.Heat(course,3),a=r.player,b=r.cars[1];
  a.s=course.main.marks.finish-.031;b.s=course.main.marks.finish-.234;
  a.v=b.v=16;r.step();
  assert(a.finish<b.finish&&b.finish<=R.STEP);
  assert.equal(r.rank,1);assert(a.parkL<b.parkL);
  assert.equal(r.events.find(e=>e.type==='finish').car,a);
}
{
  const r=new R.Heat(course,0);
  r.player.s=course.main.marks.finish-.1;r.player.v=16;
  r.step();
  // Hold the other racers still to test the actual timeout and progress ranking.
  r.drive=()=>{};
  r.cars[4].s+=40;
  for(let j=0;j<1803;j++)r.step({});
  assert(r.done&&r.remaining===0&&r.rank===1);
  assert(Math.abs(r.time-r.player.finish-30)<1e-9);
  assert.equal(r.positions()[1].id,4);
}
console.log('PASS: automatic boarding, staggered departures, 64 mounts, motion fallback, eight slots, three poses, landing, five items, CPU use, immunity, personal turbo, decorative coins, identical kart stats, diminishing boost returns, three drift boosts, close finish and 30s cutoff.');

// Optional comparison: scripted controllers sample the next bend every 150 ms.
// Inputs are digital steering, drift and use, just like keyboard play.
function simulate(slot,mode){
  const r=new R.Heat(course,slot-1),a=r.player;
  let keys={};
  for(let i=0;i<60*75&&!r.done;i++){
    if(i%9===0){
      const path=r.path(a),yaw=path.at(a.s+6).yaw-path.at(a.s+2).yaw;
      const bend=-Math.atan2(Math.sin(yaw),Math.cos(yaw))/4;
      const distance=r.branch.from-a.s;
      const enter=mode==='garden'&&!a.cut&&distance>0&&distance<26;
      const lane=enter?4.6:0;
      const turn=enter&&distance<6 ? .65 : (lane-a.l)*.2-a.yaw*1.68+bend*a.v*.49+a.l*.018;
      keys={steer:Math.abs(turn)>.25?Math.sign(turn):0,
        drift:mode!=='steer'&&Math.abs(bend)>.042,use:!!a.item};
    }
    r.step(keys);
  }
  assert(r.done&&a.finish);
  return r;
}
if(process.argv.includes('--balance')){
  for(const row of standings){
    for(const mode of ['steer','main','garden']){
      const r=simulate(row.slot,mode);
      row[mode]=r.rank;
      if(mode==='garden')row.tookRamp=r.player.usedCut;
    }
  }
  console.table(standings);
  for(const mode of ['main','garden']){
    assert(standings.some(r=>r[mode]===1&&(mode==='main'||r.tookRamp)),mode+' must be winnable');
  }
}

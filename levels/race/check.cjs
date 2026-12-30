'use strict';
// Run with Node from any directory. No packages or browser required.
const {strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../../vendor/three.min.js'),R={};
const env=vm.createContext({window:{SheepRace:R}});
for(const file of ['../race-preview.js','race.js','motion.js','sheep.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),env);
}
const course=env.createCoastCourse(T,{x:-57,y:3,z:-59});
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
  assert.equal(r.events.filter(e=>e.type==='finish').length,8);
  assert.equal(r.positions()[0].finish,Math.min(...r.cars.map(a=>a.finish)));
}
{
  const r=new R.Heat(course,2),a=r.player;
  a.s=r.branch.from-.1;a.l=4;a.steer=.85;a.v=15;
  r.step({steer:1});assert(a.cut);
  for(let j=0;j<1200&&a.cut;j++)r.step(r.bot(a));
  assert(r.events.some(e=>e.type==='jump'&&e.car===a));
  assert(!a.cut&&a.usedCut&&Math.abs(a.s-r.branch.to)<1);
  assert(a.progress<1);
}
{
  const r=new R.Heat(course,1),a=r.player;
  const item=r.pickups.find(p=>p.kind==='ball');
  a.s=item.s;a.l=item.l;r.collect(a);assert.equal(a.item,'ball');
  r.drive(a,{});assert.equal(r.shots.length,0);
  r.drive(a,{use:true});assert.equal(r.shots.length,1);
  assert.equal(a.item,null);assert(r.shots[0].target.s<a.s);
  a.item='rocket';r.drive(a,{use:true});assert.equal(a.item,'rocket');
  r.drive(a,{});r.drive(a,{use:true});assert(a.boost>2);
  a.item='magnet';r.use(a);assert.equal(a.magnet,6);
  for(let j=0;j<130;j++)r.flight();
  assert(r.cars.some(b=>b.spin>0));
  a.l=0;a.s=course.main.marks.town;a.v=15;a.charge=.8;a.drift=true;
  r.drive(a,{});assert.equal(a.drifts,1);
}
{
  const r=new R.Heat(course,0);
  r.drive=a=>{if(a.id===0){a.s=course.main.marks.finish;a.finish=.1;r.remaining??=30}};
  for(let j=0;j<1803;j++)r.step({});
  assert(r.done&&r.remaining===0&&r.rank===1);
}
console.log('PASS: eight drivers, three poses, coast, garden ramp, item input, drift, finish order and 30s cutoff.');

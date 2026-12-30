'use strict';
function harborScene({T,scene,layout,renderer},cam){
 const R=HarborPlay,{sin,cos,PI}=Math,X=layout.deckX,Z=layout.walk.startZ;
 const root=new T.Group();root.position.set(X,0,Z);scene.add(root);
 const gold=0xffc527,navy=0x193859,white=0xfff2d6;
 function group(draw){const o=new T.Group(),m=createGeometry(T,o);draw(m);m.flush();o.children.forEach(c=>c.castShadow=false);root.add(o);return o}
 function mesh(geom,c,opacity=1){const o=new T.Mesh(geom,new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1}));root.add(o);return o}
 const sheep=Array.from({length:8},(_,i)=>{
  const model=SheepRace.makeSheep(T,i);root.add(model.root);
  const shadow=mesh(new T.CircleGeometry(.78,24),0x112343,.34);shadow.rotation.x=-PI/2;
  const bubble=mesh(new T.SphereGeometry(1.49,18,12),0x43eaff,.34);
  return {...model,shadow,bubble};
 });
 const arrow=mesh(new T.ConeGeometry(.32,.51,5),0xffda00);arrow.rotation.z=PI;
 const ring=mesh(new T.RingGeometry(.81,.96,32),0xffdb36);ring.rotation.x=-PI/2;
 const ramp=group(({box,bar})=>{
  for(let j=0;j<10;j++)box(0xe89849,0,-.12-j*.24,-j-.5,6,.32,.98);
  for(const k of [-3,3]){bar(gold,[k,1,0],[k,-1.4,-10],.1);for(const d of [0,5,10])bar(navy,[k,-d*.24,-d],[k,1-d*.24,-d],.1)}
 });ramp.position.set(0,5.4,16);
 const fans=R.fans.map(f=>{const o=group(({bar,cyl,ball})=>{
  cyl(navy,0,-.52,0,1.1,.32);cyl(gold,0,0,0,.87,1.2);cyl(0xff357f,0,.69,0,.78,.2);
  bar(0xff357f,[-7.2,0,0],[7.2,0,0],.41);
  for(const k of [-1,1]){ball(0xff8a16,k*7.2,0,0,.54,.54,.54);for(const r of [2,4,6])bar(white,[k*r-.24,0,0],[k*r+.24,0,0],.425)}
 });o.position.set(f.x,3.69,-f.s);return o});
 const gates=R.doors.map(s=>[0xf34b53,0x168cda,0xffae12,0x64bc33,0x9259d6].map((c,j)=>{
  const o=group(({put,box})=>{put('soft',c,0,0,0,3.93,4.36,.74);for(const k of [-1,1]){box(white,0,0,.44+.04*k,.22,4.45,.085,0,0,k*.73);box(navy,k*1.8,0,.37,.12,4.13,.13)}});
  o.position.set(j*4-8,5.18,-s);return o;
 }));
 const hammers=R.swings.map(s=>{const o=group(({cyl,bar})=>{for(const k of [-1,1]){bar(navy,[0,0,k*.45],[0,-6,k*.45],.15);cyl(gold,0,-6,k*1.15,1.53,.32,0,PI/2);cyl(navy,0,-6,k*1.35,1.25,.14,0,PI/2);cyl(gold,0,-6,k*1.45,.56,.15,0,PI/2)}cyl(0x466784,0,-6,0,1.46,2.3,0,PI/2)});o.position.set(0,10.1,-s);return o});
 const rocks=Array.from({length:9},(_,i)=>group(({rock,cyl,box})=>{
  if(i%2){cyl(0xc57b37,0,0,0,1.52,3.64,0,0,PI/2);for(let j=0;j<14;j++){const a=j*PI/7;box(j%2?0xb7662d:0xdf9343,0,-1.49*sin(a),1.49*cos(a),3.55,.64,.21,0,a)}for(const k of [-1,1])cyl(navy,k*1.28,0,0,1.66,.31,0,0,PI/2)}
  else rock(i%4?0x90736a:0xb18769,0,0,0,1.68,1.7,1.68,i,.4);
 }));
 const items=R.items.map(([s,x,b])=>{const o=group(({ball,ring})=>{ball(b?0x159fff:gold,0,0,0,.55,.55,.55);ring(white,0,0,0,.65,0,.7)});o.position.set(x,0,-s);return o});
 const ball=group(({ball})=>{ball(white,0,0,0,.72,.72,.72);for(const k of [-1,1])for(let j=0;j<3;j++){const v=[0,0,0];v[j]=.56*k;ball(0x1e2841,...v,.28,.28,.28)}});
 const aim=new T.Vector3(),dest=new T.Vector3();let angle=0;
 function render(g,id,menu,snap,dt){
  const p=g.players[0],t=g.t,clock=menu?performance.now()/1000:t;
  const close=(s,d=75)=>!menu&&s>p.s-1&&s<p.s+d;
  ramp.visible=!menu; ramp.rotation.x=(1-R.clamp((t-30)/.75,0,1))*1.35;
  ball.visible=!menu&&t<30;ball.position.set(g.ball.x,6.17,-g.ball.s);ball.rotation.x=-g.ball.s;
  fans.forEach((o,i)=>{o.visible=close(R.fans[i].s+8);o.rotation.y=t*R.fans[i].w});
  gates.forEach((row,i)=>row.forEach((o,j)=>{const d=g.rows[i][j];o.visible=close(R.doors[i])&&!(d.seen&&d.good);o.scale.y=d.seen?.88:1;o.children.forEach(m=>m.material.color.setHex(d.seen?0x722e44:0xffffff))}));
  hammers.forEach((o,i)=>{o.visible=close(R.swings[i]);o.rotation.z=R.swing(R.swings[i],t)});
  rocks.forEach((o,i)=>{const b=g.rocks[i];o.visible=close(b.s);if(o.visible){o.position.set(b.x,R.height(b.s)+1.65,-b.s);o.rotation.x=t*5}});
  items.forEach((o,i)=>{const s=R.items[i][0];o.visible=close(s)&&!p.taken.has(i);o.position.y=R.height(s)+1.25+.22*sin(t*3+i);o.rotation.y=t*3});
  arrow.visible=ring.visible=!menu&&!p.dead&&!p.done;
  for(const q of g.players){const {root:o,shadow,bubble,update}=sheep[(id+q.i)%8];
   const visible=!q.done&&(!menu||!q.i)&&Math.hypot(p.s-q.s,p.x-q.x)<80;
   o.visible=visible;shadow.visible=visible&&!q.dead;bubble.visible=visible&&!menu&&!!(q.dead||q.shield||q.safe);
   if(!visible)continue;
   const h=R.height(q.s,q.x),y=q.dead?h+1.7*sin(q.dead*PI/48):h+q.y;
   o.position.set(q.x,y,-q.s);o.rotation.order='YXZ';o.rotation.y=menu?PI+.38*sin(clock):Math.atan2(-q.fx,q.fs);
   o.rotation.x=q.dive?-1.15:q.lock?.45:0;o.rotation.z=q.cd>.61?sin(q.cd*14)*.55:0;
   shadow.position.set(q.x,h+.08,-q.s);bubble.position.copy(o.position);bubble.position.y+=1.08;
   update(clock,!menu&&Math.hypot(q.vx,q.vs)>1?'run':'idle');
   if(!q.i){arrow.position.set(q.x,y+3.12+.1*sin(t*5),-q.s);ring.position.copy(shadow.position);ring.position.y+=.015}
  }
  const x=X+p.x,z=Z-p.s,h=R.height(p.s,p.x);
  if(menu){cam.position.set(x,7.1,z+4.8);aim.set(x-1.22*cam.aspect,6.65,z);angle=0}
  else {
   const deck=p.s<-10,blend=snap?1:1-Math.exp(-dt*9);
   angle+=((p.turn?PI/2:0)-angle)*blend;
   const follow=deck?12:8.7,up=deck?14:5.7;
   dest.set(x-follow*sin(angle),h+up+Math.max(0,p.y)*.52,z+follow*cos(angle));
   cam.position.lerp(dest,blend);
   dest.set(x+sin(angle)*3,h+1.55+Math.max(0,p.y)*.42,z-cos(angle)*(deck?1:3));aim.lerp(dest,blend);
  }
  cam.lookAt(aim);renderer.render(scene,cam);
 }
 return render;
}

'use strict';
function harborScene({T,scene,layout,renderer},cam){
 const R=HarborPlay,{sin,cos,PI}=Math,X=layout.deckX,Z=layout.walk.startZ;
 const root=new T.Group();root.name='harborActors';root.position.set(X,0,Z);scene.add(root);
 const gold=0xffc527,navy=0x193859,white=0xfff2d6;
 function group(draw){const o=new T.Group(),m=createGeometry(T,o);draw(m);m.flush();o.children.forEach(c=>c.castShadow=false);root.add(o);return o}
 function mesh(geom,c,opacity=1){const o=new T.Mesh(geom,new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1}));root.add(o);return o}
 // Camera-facing badges keep the symbol and name legible even at low angles.
 function badge(blue,label){
  const c=document.createElement('canvas');c.width=192;c.height=240;
  const ctx=c.getContext('2d');ctx.lineJoin='round';
  ctx.fillStyle=blue?'#027edc':'#ff9c00';ctx.strokeStyle='#142950';ctx.lineWidth=14;
  const icon=new Path2D(blue?'M96 12 L167 38 Q167 137 96 170 Q25 137 25 38 Z':'M91 11 L159 11 L117 75 L164 75 L49 172 L77 102 L32 102 Z');
  ctx.stroke(icon);ctx.fill(icon);ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.stroke(icon);
  if(blue){ctx.lineWidth=13;ctx.stroke(new Path2D('M60 81 L86 107 L134 54'))}
  if(label){
   // Football patch, with high contrast panels even when the badge is distant.
   ctx.save();ctx.translate(141,133);ctx.fillStyle='white';ctx.strokeStyle='#112343';ctx.lineWidth=6;
   ctx.beginPath();ctx.arc(0,0,43,0,2*PI);ctx.fill();ctx.stroke();ctx.clip();ctx.fillStyle='#112343';
   for(let i=0;i<5;i++){
    ctx.rotate(2*PI/5);ctx.fill(new Path2D('M0 -18 L18 -6 L0 0 L-18 -6 Z M-15 -45 L0 -30 L15 -45 Z'));
    ctx.lineWidth=3;ctx.stroke(new Path2D('M0 -16 L0 -34'));
   }
   ctx.restore();ctx.font='900 48px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#102953';ctx.lineWidth=13;
   ctx.strokeText(label,96,221);ctx.fillStyle='#fff';ctx.fillText(label,96,221)}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));root.add(o);return o;
 }
 const sheep=Array.from({length:8},(_,i)=>{
  const model=SheepRace.makeSheep(T,i);root.add(model.root);
  const shadow=mesh(new T.CircleGeometry(.78,24),0x112343,.34);shadow.rotation.x=-PI/2;
  const buoy=group(({bar})=>{for(let j=0;j<32;j++){
   const at=a=>[1.12*cos(a*PI/16),0,1.12*sin(a*PI/16)];
   bar(j%8<3?0xffffff:0xff4621,at(j),at(j+1),.24);
  }});
  const splash=mesh(new T.RingGeometry(.82,1,32),0xffffff,.9);splash.rotation.x=-PI/2;
  const guard=badge(true,'');guard.scale.set(1.12,1.4,1);
  const shell=new T.Mesh(new T.SphereGeometry(1.38,24,16),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying float rim;void main(){vec4 v=modelViewMatrix*vec4(position,1.);rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying float rim;void main(){gl_FragColor=vec4(mix(vec3(.04,.55,1.),vec3(.68,1.,1.),rim),.11+.88*rim*rim);}`
  }));root.add(shell);
  const jets=group(({box})=>{for(const k of [-1,1])for(let j=0;j<3;j++)box(j===1?0xff9822:0xffed58,k*(.4+j*.18),.34+j*.31,1.16+j*.23,.095,.085,1.95-j*.35)});
  return {...model,shadow,buoy,splash,guard,shell,jets};
 });
 const arrow=mesh(new T.ConeGeometry(.32,.51,5),0xffda00);arrow.rotation.z=PI;
 const ring=mesh(new T.RingGeometry(.81,.96,32),0xffdb36);ring.rotation.x=-PI/2;
 const ramp=group(({box,bar})=>{
  const d=R.span/10;
  for(let j=0;j<10;j++)box(j%2?0xe89849:0xf1aa56,0,-.16,-(j+.5)*d,6,.32,d-.012);
  for(const k of [-3,3]){bar(gold,[k,1,0],[k,1,-R.span],.1);for(const z of [0,R.span/2,R.span])bar(navy,[k,0,-z],[k,1,-z],.1)}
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
 const items=R.items.map(([s,x,b])=>{const o=badge(b,b?'护盾':'加速');o.position.set(x,0,-s);return o});
 // Truncated icosahedron panel layout: 12 black pentagons and 20 white hexagons.
 function football(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),img=ctx.createImageData(512,256),verts=[],faces=[];
  const geo=new T.IcosahedronGeometry(1),attr=geo.attributes.position;
  for(let i=0;i<attr.count;i+=3){
   const center=new T.Vector3();
   for(let j=i;j<i+3;j++){
    const v=new T.Vector3().fromBufferAttribute(attr,j);center.add(v);
    if(!verts.some(w=>w.distanceTo(v)<.001))verts.push(v);
   }
   faces.push(center.normalize());
  }
  geo.dispose();const n=new T.Vector3();
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
   const a=PI*(x+.5)/256,b=PI*(y+.5)/256;n.set(-cos(a)*sin(b),cos(b),sin(a)*sin(b));
   let first=-2,second=-2,corner=-2;
   for(const v of verts)corner=Math.max(corner,v.dot(n));
   for(const v of faces){const d=v.dot(n);if(d>first){second=first;first=d}else second=Math.max(d,second)}
   const color=corner>first*1.042?16:first-second<.012?125:255;
   const k=(y*512+x)*4;img.data.set([color,color,Math.min(255,color+12),255],k);
  }
  ctx.putImageData(img,0,0);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const o=new T.Mesh(new T.SphereGeometry(R.radius,40,28),new T.MeshPhongMaterial({map,shininess:8}));root.add(o);return o;
 }
 const ball=football();
 const tail=Array.from({length:7},(_,i)=>mesh(new T.SphereGeometry(.48-i*.05,10,6),i<3?0xffea64:0xff6217,.86-i*.1));
 // Shared radial spark texture, fixed pool: no per-hit geometry allocation.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ink=canvas.getContext('2d');ink.translate(128,128);ink.fillStyle='white';
 for(let i=0;i<16;i++){
  ink.rotate(PI/8);ink.beginPath();ink.moveTo(-6,41);ink.lineTo(0,i%2?87:124);ink.lineTo(7,41);ink.fill();
 }
 ink.strokeStyle='white';ink.lineWidth=6;ink.beginPath();ink.arc(0,0,37,0,2*PI);ink.stroke();
 const mapFX=new T.CanvasTexture(canvas);
 const bursts=Array.from({length:10},()=>{
  const flash=new T.Sprite(new T.SpriteMaterial({map:mapFX,depthWrite:false}));root.add(flash);flash.renderOrder=4;
  const wave=mesh(new T.RingGeometry(.89,1,40),gold,.8);wave.rotation.x=-PI/2;
  return {flash,wave};
 });
 function effects(g,b){
  ball.visible=!b.wait;
  tail.forEach((o,i)=>{o.visible=!!b.hot;if(o.visible)o.position.set(b.x-(i+1)*b.vx*.013,6.04,-b.s+(i+1)*b.vs*.013)});
  let jolt=0;
  bursts.forEach(({flash,wave},i)=>{
   const e=g.effects[g.effects.length-1-i];flash.visible=wave.visible=!!e;if(!e)return;
   const u=(g.t-e.t)/.4,big=e.kind==='boom',blue=e.kind==='block'||e.kind==='shield';
   const c=blue?0x44eaff:big?0xff6319:0xffdb31;
   flash.visible=e.kind!=='kick';
   flash.position.set(e.x,e.y,-e.s);flash.scale.setScalar((big?5.2:3.1)*(.45+Math.sqrt(u)));
   wave.position.set(e.x,e.y-.39,-e.s);wave.scale.setScalar((big?3.15:e.kind==='kick'?.78:1.55)*(.25+u));
   flash.material.color.setHex(u<.1?0xffffff:c);wave.material.color.setHex(c);
   flash.material.opacity=wave.material.opacity=1-u;
   if(e.local&&(big||e.kind==='bash'))jolt=Math.max(jolt,(big?.28:.14)*Math.max(0,1-u*2.4));
  });return jolt;
 }
 const smooth=v=>{const u=R.clamp(v,0,1);return u*u*(3-2*u)};
 const mix=(a,b,t)=>a+(b-a)*t;
 function rescue(q,o,buoy,splash){
  const f=q.fall,u=1-q.dead/138,drop=smooth((u-.15)/.21),out=smooth(u/.21);
  const lift=smooth((u-.41)/.19),back=smooth((u-.55)/.34),land=smooth((u-.85)/.15);
  const h=R.height(f.ts,f.tx),peak=Math.max(h,f.h)+4;
  const y=mix(mix(mix(f.h+sin(out*PI)*1.25,-.45,drop),peak,lift),h,land);
  o.position.set(mix(mix(f.x,f.wx,out),f.tx,back),y,-mix(mix(f.s,f.water,out),f.ts,back));
  o.rotation.x=-.47*sin(drop*PI);buoy.position.copy(o.position);buoy.position.y+=.75;
  buoy.scale.setScalar(smooth((u-.32)/.09)*(1-land));
  const wave=smooth((u-.31)/.22);splash.position.set(f.wx,.29,-f.water);
  splash.scale.setScalar(wave*3.3);splash.material.opacity=1-wave;
 }
 const upAxis=new T.Vector3(0,1,0),normal=new T.Vector3(),tilt=new T.Quaternion();
 const aim=new T.Vector3(),dest=new T.Vector3();let angle=0;
 function render(g,id,snap,dt){
  const p=g.players[0],t=g.t,clock=t-g.ready/60;
  ramp.rotation.x=R.slope(t);
  const b=g.ball;
  const shake=effects(g,b);
  ball.position.set(b.x,5.49+R.radius,-b.s);
  ball.rotation.set(-ball.position.z*.9,ball.position.x,.28);
  fans.forEach((o,i)=>o.rotation.y=t*R.fans[i].w);
  gates.forEach((row,i)=>row.forEach((o,j)=>{
   const d=g.rows[i][j],u=d.seen?smooth((t-d.at)/.32):0;
   o.scale.y=d.good?1-u:1-.1*u;o.position.y=3+2.18*o.scale.y;
   o.children.forEach(m=>m.material.color.setHex(d.seen&&!d.good?0x722e44:0xffffff));
  }));
  hammers.forEach((o,i)=>o.rotation.z=R.swing(R.swings[i],t));
  rocks.forEach((o,i)=>{const b=g.rocks[i],s=b.s??324;
   o.position.set(b.x||0,R.height(s)+1.65-3.7*(1-smooth((s-234)/5)*smooth((324-s)/5)),-s);o.rotation.x=t*5;
  });
  items.forEach((o,i)=>{const s=R.items[i][0],u=p.taken.has(i)?smooth((t-p.taken.get(i))/.36):0;
   o.position.y=R.height(s)+1.52+.13*sin(t*3+i)+u*1.8;o.scale.set(2.18,2.72,1).multiplyScalar(1-u);
  });
  ring.visible=!p.dead&&!p.done;
  arrow.visible=ring.visible&&!R.items.some(([s,x],i)=>!p.taken.has(i)&&s>p.s&&s-p.s<9&&Math.abs(x-p.x)<1.5);
  for(const q of g.players){const {root:o,shadow,buoy,splash,guard,shell,jets,update}=sheep[(id+q.i)%8];
   const s=q.s,z=-R.projected(s,t),a=R.slope(t),on=s>=-16&&s<-6;
   const dy=on?Math.tan(a):s>=240&&s<320?.18:0,dx=q.turn&&q.x>=10&&q.x<90?-.18:0;
   const deckEdge=s<-16&&(Math.abs(s+23)>5.6||Math.abs(q.x)>17.65);
   const hatch=s<-16&&Math.hypot(q.x+13,s+23)<2.32;
   const h=R.height(s,q.x,t)+(hatch?.53:deckEdge?.1:dx?.12:.035),y=h+q.y,thrust=q.head?Math.min(1,(.235-q.head)*24,Math.pow(q.head/.17,2)):0;
   const runout=q.done?Math.min(24-2.2*g.arrivals.indexOf(q.i),(t-q.done)*6):0;
   o.position.set(q.x+runout+q.fx*.34*thrust,y,z-q.fs*.34*thrust);
   o.rotation.set(0,0,0);
   o.rotation.order='YXZ';o.rotation.y=q.done?-PI/2:Math.atan2(-q.fx,q.fs);
   o.rotation.x=q.dive?-1.15:q.lock?.68:-.99*thrust-.61*sin(PI*q.shot/.32);o.rotation.z=0;
   // Align hoof plane, contact shadow and player marker to the actual incline.
   normal.set(-dx,1,dy).normalize();tilt.setFromUnitVectors(upAxis,normal);
   if(!q.dead){
    if(q.y<.45)o.quaternion.premultiply(tilt);
    if(q.y<.45)o.position.y+=.24*thrust+.06*Math.abs(dy)+.04*Math.abs(dx);
    if(s<-16&&s>-16.85&&Math.abs(q.x)<3.7&&a>0)o.position.y+=Math.max(0,s+16.5)*Math.tan(a);
   }
   shadow.visible=!q.dead;shadow.position.set(o.position.x,h+.035,z);
   shadow.rotation.set(-PI/2,0,0);shadow.quaternion.premultiply(tilt);
   buoy.visible=splash.visible=!!q.dead;
   if(q.dead)rescue(q,o,buoy,splash);
   shell.visible=!!q.shield&&!q.dead;shell.position.copy(o.position);shell.position.y+=1.22;
   shell.scale.setScalar(1.04+.035*sin(t*8));
   jets.visible=!!q.rush&&!q.dead;jets.position.copy(o.position);jets.rotation.copy(o.rotation);jets.scale.z=1+.18*sin(32*t);
   guard.visible=!!q.shield;guard.position.copy(o.position);guard.position.y+=2.92;guard.position.x+=q.i?0:.82;
   update(clock,!q.dead&&(q.done?runout<24-2.2*g.arrivals.indexOf(q.i):Math.hypot(q.vx,q.vs)>1)?'run':'idle');
   if(!q.i){arrow.position.set(q.x,o.position.y+3.12+.1*sin(t*5),z);ring.quaternion.copy(shadow.quaternion);ring.position.copy(shadow.position);ring.position.y+=.015}
  }
  const anchor=sheep[id].root.position,x=X+anchor.x,z=Z+anchor.z,h=p.dead?anchor.y:R.height(p.s,p.x,t);
  const deck=1-smooth((p.s+16)/11),blend=snap?1:1-Math.exp(-dt*9);
  angle+=((p.turn?PI/2:0)-angle)*blend;
  // Look down over the hull or bridge lip while the swimmer is below it.
  const water=p.dead?smooth((138-p.dead)/34)*smooth((p.dead-52)/24):0;
  const follow=mix(mix(8.7,12,deck),1.5,water),up=mix(mix(5.7,14,deck),14,water),jump=p.dead?0:Math.max(0,p.y);
  dest.set(x-follow*sin(angle),h+up+jump*.52,z+follow*cos(angle));
  cam.position.lerp(dest,blend);
  dest.set(x+sin(angle)*3,h+1.55+jump*.42,z-cos(angle)*(3-2*deck));aim.lerp(dest,blend);
  cam.lookAt(aim);cam.translateX(shake*cos(t*125));cam.translateY(shake*sin(t*101));renderer.render(scene,cam);
 }
 return render;
}

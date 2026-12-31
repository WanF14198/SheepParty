'use strict';
function startCamera(world){
 const {renderer,T}=world,R=HarborPlay,$=id=>document.getElementById(id);
 const cam=new T.PerspectiveCamera(52,1,.1,750),render=harborScene(world,cam);
 // Reuse B's portrait renderer and turntable. Only idle/run are exposed here.
 const drivers=Array.from({length:8},(_,i)=>SheepRace.makeSheep(T,i));
 const names=drivers.map(d=>d.root.name);
 const mounts=drivers.map(()=>({root:new T.Group(),seat:new T.Group(),setDriver(d){if(d)this.seat.add(d.root);else this.seat.clear()}}));
 const picker=SheepRace.garage(world,drivers,mounts,cam,{touch:false});
 // Clear portrait poses before the first selection, not only when reselecting a card.
 for(const d of drivers)d.root.quaternion.identity();
 picker.select(0);
 let id=0,game=R.create(),state='menu',practice=false,snap=true,last=0,acc=0;
 const keys=new Set();let guardFinger=null,climbFinger=null,jump=false,fire=false,finger=null,dx=0,dz=0;
 function resetInput(){keys.clear();guardFinger=climbFinger=null;jump=fire=false;releaseStick()}
 function change(mode){
  state=mode;resetInput();acc=0;last=performance.now();snap=true;
  world.scene.getObjectByName('harborActors').visible=mode!=='menu';
  if(mode==='menu'){
   picker.show();$('hint').textContent=matchMedia('(pointer: coarse)').matches?'拖动旋转 · 左手移动，右手头顶或跳跃':'WASD 移动 · J 头顶 / 射门 · 空格跳跃 / 再按飞扑';
  }
  $('hud').hidden=mode!=='play';$('dialog').hidden=!['pause','done'].includes(mode);
  $('resume').hidden=mode==='done';$('race').hidden=mode!=='done';
  $('title').textContent=mode==='done'?`第 ${game.arrivals.indexOf(0)+1} 名过门`:'比赛暂停';
  $('detail').textContent=mode==='done'?`${names[id]} · ${Math.ceil(game.t-(practice?31:0))} 秒 · 已记录本局到达顺序`:'跳跃后再按一次可飞扑 · 蜂窝变红时及时离开';

 }
 // Short synthesized impact sounds; unlock only from a user gesture.
 let audio;
 function sound(e){
  if(!e.local||!audio||audio.state!=='running')return;
  const spec=({boom:[175,32,.31],bash:[265,48,.17],kick:[390,78,.13],block:[850,510,.15],
   crash:[210,40,.23],slam:[145,42,.16],land:[120,56,.09]})[e.kind];
  if(!spec)return;
  const [from,to,len]=spec,now=audio.currentTime;
  function layer(hz,end,duration,peak,type,delay=0){
   const tone=audio.createOscillator(),gain=audio.createGain(),at=now+delay;
   tone.type=type;tone.frequency.setValueAtTime(hz,at);tone.frequency.exponentialRampToValueAtTime(end,at+duration);
   gain.gain.setValueAtTime(.001,at);gain.gain.linearRampToValueAtTime(peak,at+.004);gain.gain.exponentialRampToValueAtTime(.001,at+duration);
   tone.connect(gain).connect(audio.destination);tone.start(at);tone.stop(at+duration);
  }
  layer(from,to,len,e.kind==='land'?.085:.21,'sine');
  if(e.kind==='block')layer(1100,1450,.12,.075,'sine',.045);
  else if(e.kind!=='land')layer(from*4,to*2,.056,.093,'triangle');
  if(e.kind==='boom'||e.kind==='crash')layer(96,34,.22,.15,'triangle',.045);
 }
 function start(short){
  if(window.AudioContext){audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}
  if(state==='menu'){id=picker.id;picker.hide();cam.fov=52;resize()}
  practice=short;game=R.create(short);change('play');hud()}
 function pause(){if(state==='play')change('pause')}
 $('start').onclick=()=>start(false);$('practice').onclick=()=>start(true);
 $('retry').onclick=()=>start(practice);$('back').onclick=()=>{game=R.create();change('menu')};
 $('pause').onclick=pause;$('resume').onclick=()=>change('play');
 function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(1.35,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);if(cam.aspect<1)pause();snap=true}
 addEventListener('resize',resize);addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat){if(state==='pause')change('play');else pause();return}
  if(state!=='play')return;
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code);
  if(!e.repeat){if(e.code==='Space')jump=true;if(e.code==='KeyJ')fire=true}
 });addEventListener('keyup',e=>keys.delete(e.code));
 const strike=$('fire'),action=$('jump');
 strike.onpointerdown=e=>{fire=true;guardFinger=e.pointerId;strike.setPointerCapture(e.pointerId)};
 strike.onpointerup=strike.onpointercancel=strike.onlostpointercapture=e=>{if(guardFinger===e.pointerId)guardFinger=null};
 action.onpointerdown=e=>{
  const p=game.players[0];
  if(p.dead&&!p.cp){climbFinger=e.pointerId;action.setPointerCapture(e.pointerId)}else jump=true;
 };
 action.onpointerup=action.onpointercancel=action.onlostpointercapture=e=>{if(climbFinger===e.pointerId)climbFinger=null};
 const zone=$('moveZone'),stick=$('stick'),nub=$('nub');
 let originX,originY,travel;
 function releaseStick(){
  finger=null;dx=dz=0;stick.style.left=stick.style.top='';nub.style.transform='none';
 }
 zone.onpointerdown=e=>{
  if(finger!==null||e.button!==0||state!=='play')return;
  finger=e.pointerId;zone.setPointerCapture(finger);
  originX=e.clientX;originY=e.clientY;
  stick.style.left=originX+'px';stick.style.top=originY+'px';
  // Keep full speed within a short thumb stroke even with the larger ring.
  travel=Math.min(44,stick.clientWidth*.26);
 };
 zone.onpointermove=e=>{
  if(e.pointerId!==finger)return;
  const x=e.clientX-originX,y=e.clientY-originY,n=Math.hypot(x,y);
  const scale=n<=3?0:Math.min(1,(n-3)/(travel-3))/n;
  dx=x*scale;dz=-y*scale;
  nub.style.transform=`translate(${dx*travel}px,${-dz*travel}px)`;
 };
 zone.onpointerup=zone.onpointercancel=zone.onlostpointercapture=e=>{
  if(e.pointerId===finger)releaseStick();
 };
 const held=(...codes)=>+codes.some(c=>keys.has(c));
 function step(){
  game.step({x:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),go:climbFinger!==null&&game.players[0].dead&&!game.players[0].cp?1:dz+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),jump,fire,holdFire:guardFinger!==null||keys.has('KeyJ')});jump=fire=false;
  if(game.players[0].done)change('done');
 }
 function meter(key,value,label){
  const button=$(key),fraction=R.clamp(value,0,1);
  button.style.setProperty('--fill',fraction+'turn');button.textContent=label;
 }
 function bulletin(e){
  const name=i=>names[(i+id)%8].replace(/绵羊$|山羊$/,'')+(i===0?'（你）':'');
  const a=name(e.source),b=name(e.victim);
  if(e.shot)return `⚽ ${a} 一脚送 ${b} 下海！`;
  return [`${a} 请 ${b} 喝了口海水！`,`${a} 把 ${b} 顶去游泳了！`,`${a} 一顶，${b} 扑通！`,`${a} 给 ${b} 办了张泳卡！`][e.variant];
 }
 let lastFeed;
 function notices(p){
  const latest=game.feed.at(-1),feed=$('feed');
  if(latest!==lastFeed||feed.childElementCount!==game.feed.length){
   const previous=lastFeed;lastFeed=latest;
   feed.replaceChildren(...game.feed.slice().reverse().map((e,i)=>{
    const row=document.createElement('div');row.textContent=bulletin(e);
    if(!i&&e!==previous)row.className='pop';
    return row;
   }));
  }
  $('fire').classList.toggle('loaded',game.canShoot(p)&&!p.cd&&!p.lock);
 }
 function hud(){const p=game.players[0],t=game.t,s=p.s,deck=t<30&&s<-16;
  for(const e of game.effects)if(!e.played){sound(e);e.played=true}
  const timer=$('gateTimer'),left=Math.max(0,Math.ceil(30-t)),timing=!practice&&!game.ready&&left>0&&s<4&&R.gateGap(game.gate.angle)<R.hatch.clearance;
  timer.hidden=!timing;$('seconds').textContent=left;timer.classList.toggle('urgent',left<=5);
  $('hud').classList.toggle('timing',timing);
  $('hud').classList.toggle('rescue',!!(p.dead&&p.cp));
  $('hud').classList.toggle('hurt',t-p.struck<.15);
  $('hud').classList.toggle('impact',t-p.connected<.11);
  const label=p.turn?'出口引桥':s<0?'登岸阶梯':s<76?'双跷跷板':s<131?'旋转横杆':s<193?'大摆锤':s<272?'蜂窝碎地':s<348?'障碍登山':'真假门';
  $('count').textContent=game.ready?Math.ceil(game.ready/60):t-(practice?31:0)<.6?'出发！':'';
  $('buttons').hidden=zone.hidden=!!game.ready;
  $('phase').textContent=game.ready?'全员就位':deck?'甲板乱斗':label;
  $('bar').style.width=(deck?t/30:R.clamp(R.progress(p)/532,0,1))*100+'%';
  $('rank').textContent=deck?'抢占阶梯口':`第 ${1+game.players.filter(q=>R.progress(q)>R.progress(p)).length} / 8`;
  if(p.dead&&!p.cp){
   const f=p.fall;
   $('phase').textContent=f.crest?'翻上甲板':f.grip?'艇尾攀爬':'落水 · 顺流回船';
   $('bar').style.width=(f.grip?f.rung*10:f.travel/f.route.length*100)+'%';
   $('rank').textContent=f.grip?`${Math.floor(f.rung)} / 10 级`:f.route.length-f.travel<8?'旋涡靠梯':'前往艇尾';
   $('note').textContent=f.crest?'抓稳，回到甲板！':!f.grip?'靠梯后上推摇杆或按住 W':f.stun?'被肘击！抓紧梯子':f.success>game.frame?'肘击命中！快爬':
    f.guard?'短暂保护 · 继续向上':matchMedia('(pointer: coarse)').matches?'按住攀爬 · 松手停住 · 肘击对手':'W / ↑ 爬梯 · 松手停住 · J 肘击';
   meter('fire',f.grip&&!f.stun&&!f.crest?1-f.cool/68:0,'肘击');
   meter('jump',f.grip?f.rung/10:0,f.crest?'登船':'攀爬');
   return;
  }
  $('note').textContent=$('count').textContent?'':p.dead?'落水 · 返回检查点':p.turn?'引桥加速 · 按住前进冲过牌楼':t<game.until?game.msg:s>=-16&&s<4&&t<30&&R.slope(t)<=0?(R.gateGap(game.gate.angle)>=R.hatch.clearance?'对准门缝，向前冲！':'向前跳撞开岸门 · 阶梯停稳自动开门'):s<-6&&s>=-16&&R.slope(t)>0?'上坡会滑，准备再跳！':t<3?'靠近足球，按头顶键或 J 爆射':s<-16&&!deck?(p.x<-2.5?'向右靠近阶梯 →':p.x>2.5?'← 向左靠近阶梯':'向前登岸'):s>=0&&s<24?'靠左侧白线跑，倾斜时往高处跳':s>=24&&s<36?'向右跳过缺口，空中再按飞扑':s>189&&s<201?'绕开缺口，跳起再按可飞扑':s>272&&s<284?'躲开足球、弹跳篮球和滚动哑铃':'';
  notices(p);
  const air=p.y>0||p.v>0,busy=p.dead||p.lock;
  const guard=!p.dead&&HarborCourse.onLanding(p.x,p.s);
  if(guard&&t>=game.until&&!p.lock)$('note').textContent='按住头顶，拦截翻上平台的羊';
  meter('fire',busy||p.dive?0:1-p.cd/R.cooldown,guard?'头顶':game.canShoot(p)?'爆射':'头顶');
  const remaining=(p.v+Math.sqrt(p.v*p.v+46*Math.max(0,p.y)))/23;
  meter('jump',busy?0:air?1-remaining/.85:1,p.dive?'飞扑中':air?'飞扑':'跳跃');

 }
 function frame(now){const dt=Math.min(.2,Math.max(0,(now-last)/1000));last=now;
  if(state==='play'){acc+=dt;while(acc>=1/60&&state==='play'){acc-=1/60;step()}hud()}
  if(state==='done'&&(game.arrivals.length<8||game.t-game.players[game.arrivals[7]].done<4.1)){
   acc+=dt;while(acc>=1/60){game.step();acc-=1/60}
   $('detail').textContent=`${names[id]} · ${Math.ceil(game.players[0].done-(practice?31:0))} 秒 · 已到达 ${game.arrivals.length} / 8`;
   snap=true;
  }
  if(state==='menu'){picker.update(dt,now/1000);renderer.render(world.scene,cam)}
  else if(snap||state==='play'){render(game,id,snap,dt);snap=false}
  requestAnimationFrame(frame);
 }
 change('menu');resize();requestAnimationFrame(frame);return cam;
}

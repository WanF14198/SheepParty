'use strict';

// Split large scene-wide batches only in this entry, before the first draw.
// A chase camera often has most of the long pier and half the island behind it.
function splitRaceBatches({scene,T}){
  const matrix=new T.Matrix4(),colour=new T.Color();
  for(const source of [...scene.children]){
    if(!source.isInstancedMesh||source.count<350)continue;
    const cells=new Map();
    for(let i=0;i<source.count;i++){
      source.getMatrixAt(i,matrix);
      const x=matrix.elements[12],z=matrix.elements[14];
      const cell=x<-71?(z<70?'gate':z<232?'pier':'deck'):((x>6?2:0)+(z>0?1:0));
      if(!cells.has(cell))cells.set(cell,[]);
      cells.get(cell).push(i);
    }
    for(const indices of cells.values()){
      const batch=new T.InstancedMesh(source.geometry,source.material,indices.length);
      batch.castShadow=source.castShadow;batch.receiveShadow=source.receiveShadow;
      indices.forEach((i,j)=>{
        source.getMatrixAt(i,matrix);batch.setMatrixAt(j,matrix);
        if(source.instanceColor){source.getColorAt(i,colour);batch.setColorAt(j,colour)}
      });
      batch.computeBoundingSphere();scene.add(batch);
    }
    scene.remove(source);source.dispose();
  }
}

// B-side entry, using the same scene and renderer as the three-stage harbour.
// The shared map viewer retains its original camera and input bindings.
function startCamera(world){
  const {T,renderer,scene,layout}=world,R=window.SheepRace;
  splitRaceBatches(world);
  const course=createCoastCourse(T,layout.joint);
  const $=id=>document.getElementById(id);
  const hud=$('hud'),ctx=hud.getContext('2d'),motion=new R.Motion();
  const camera=new T.PerspectiveCamera(56,1,.09,1600);
  const drivers=Array.from({length:8},(_,i)=>R.makeSheep(T,i));
  const karts=drivers.map((d,i)=>R.makeKart(T,i,d));
  const garage=R.garage(world,drivers,karts,camera,motion);
  const group=new T.Group();scene.add(group);
  const shadow=new T.CircleGeometry(1,24),dark=new T.MeshBasicMaterial({
    color:0x112038,transparent:true,opacity:.44,depthWrite:false});
  const shadows=karts.map(()=>{
    const disc=new T.Mesh(shadow,dark);
    disc.rotation.x=-Math.PI/2;disc.scale.set(1.13,1.63,1);group.add(disc);
    return disc;
  });
  let seats,nick='',lastRank=8,passAt=0,passText='',podium=[];
  const runnerName=a=>a===race.player&&nick?nick:drivers[seats[a.id]].root.name;
  const grid=R.grid(world,course,drivers,karts,camera,schedule);
  const keys=new Set(),fingers=new Map(),once=new Set();
  let mode='garage',race,fx,clock=0,acc=0,elapsed=0,last=performance.now(),dpr=1;
  let usePending=false,turboPending=false,message='',notice=0,announced=false;
  // Single-session local event stream for the standalone third stage.
  function track(name){
    if(name!=='LevelRetry'&&once.has(name))return;
    once.add(name);
    try{window.dispatchEvent(new CustomEvent('kart:level',{detail:{name,level:3}}))}catch{}
  }
  function resize(){
    dpr=Math.min(devicePixelRatio||1,1.5,1500/Math.max(innerWidth,innerHeight));
    renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    hud.width=Math.round(innerWidth*dpr);hud.height=Math.round(innerHeight*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  resize();addEventListener('resize',resize);
  function clear(){keys.clear();fingers.clear();usePending=turboPending=false}
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{clear();last=performance.now()});
  function say(text,seconds=1.15){message=text;notice=seconds}
  function controls(){
    const held=(key,...codes)=>[...fingers.values()].includes(key)||codes.some(k=>keys.has(k));
    const steer=+held('right','ArrowRight','KeyD')-held('left','ArrowLeft','KeyA');
    return {touch:motion.touch,tilt:motion.active,calibrating:motion.raw===null||motion.cal>0,
      steer:steer||motion.output,drift:held('drift','Space','ShiftLeft','ShiftRight'),
      use:usePending||held('use','KeyE'),turbo:held('turbo','KeyF'),turboTap:turboPending};
  }
  function hit(e){
    const b=R.buttons(innerWidth,innerHeight,controls());
    for(const [key,p] of Object.entries(b)){
      if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=p.r)return key;
    }
  }
  hud.onpointerdown=e=>{
    if(!motion.touch&&e.pointerType==='touch')motion.touch=true;
    const key=hit(e);
    if(key==='center'){motion.resetCenter();return}
    if(key==='keys'){motion.stop();motion.use=false;return}
    hud.setPointerCapture(e.pointerId);fingers.set(e.pointerId,key);
    if(key==='use'&&mode==='race')usePending=true;
    if(key==='turbo'&&mode==='race')turboPending=true;
  };
  hud.onpointermove=e=>{
    const old=fingers.get(e.pointerId);
    if(old==='left'||old==='right'||old==='steer'){
      const key=hit(e);fingers.set(e.pointerId,key==='left'||key==='right'?key:'steer');
    }
  };
  hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=e=>fingers.delete(e.pointerId);
  addEventListener('keydown',e=>{
    if(mode==='garage'){
      if(e.target===$('nick')){
        if(e.key==='Enter'&&!e.isComposing)e.target.blur();
        return;
      }
      if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();garage.select(garage.id+(e.code==='ArrowRight'?1:-1))}
      if(e.code==='Enter'&&!e.repeat&&document.activeElement?.tagName!=='BUTTON')start();
      return;
    }
    if(mode!=='race')return;
    if(['Space','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
    if(e.code==='KeyF'&&e.repeat)return;
    if(e.code==='KeyF'&&mode==='race')turboPending=true;
    if(e.code==='KeyE'&&!e.repeat&&mode==='race')usePending=true;
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));

  function leave(){
    motion.stop();clear();fx?.dispose();fx=null;
    for(const a of podium)karts[a.id].setDriver(drivers[seats[a.id]]);
    podium=[];camera.clearViewOffset();
    for(const kart of karts)kart.root.removeFromParent();
    group.visible=false;$('result').hidden=true;hud.hidden=true;
  }
  function schedule(slot,at,isPlayer){
    if(!race.schedule(slot,at,isPlayer))throw new Error('Invalid car assignment');
    if(isPlayer)fx=R.makeFX(T,scene,race);
  }
  function depart(){
    mode='race';hud.hidden=false;clear();
    camera.fov=innerWidth<innerHeight?65:58;
    lastRank=race.rank;passAt=0;passText='';
    track('LevelStart');race.events.push({type:'go'});say('出发！',.71);
  }
  async function start(){
    if(mode!=='garage'&&mode!=='result')return;
    const retry=mode==='result';
    mode='prepare';leave();
    const permission=motion.enable();
    await permission;
    if(!retry)nick=$('nick').value.trim().slice(0,8);
    garage.hide();
    karts.forEach((k,i)=>{
      group.add(k.root);
      const p=course.main.at(course.main.marks.grid,(i-3.5)*2.55);
      k.root.position.set(p.x,p.y+.055,p.z);
      k.root.rotation.set(0,p.yaw-Math.PI/2,0);
      k.update(0,0,0,false,false,clock);
      const d=shadows[i];d.rotation.set(-Math.PI/2,0,0);d.position.set(p.x,p.y+.08,p.z);d.visible=true;
    });
    group.visible=true;
    race=new R.Heat(course,null);
    mode='grid';acc=0;notice=0;announced=false;
    grid.begin(garage.id,garage.order,retry);
    // Late arrivals see the lead already earned by earlier racers.
    race.time=Math.min(0,-grid.firstAt);
    seats=grid.seats;
    if(retry)track('LevelRetry');
    last=performance.now();
  }
  $('start').onclick=$('again').onclick=start;
  $('back').onclick=()=>{
    leave();mode='garage';garage.show();
  };

  function format(t){
    const ms=Math.round(t*1000);
    return Math.floor(ms/60000)+':'+(ms%60000/1000).toFixed(3).padStart(6,'0');
  }
  function result(){
    mode='result';clear();hud.hidden=true;motion.stop();
    $('result').hidden=false;
    $('title').textContent=race.rank===1?'海港冠军！':'第 '+race.rank+' 名';
    const time=race.player.finish?'用时 '+format(race.player.finish):'完成 '+Math.floor(race.player.progress*100)+'%';
    $('score').textContent=time+'　·　漂移小喷 × '+race.player.drifts;
    $('ranking').replaceChildren(...race.positions().map((a,i)=>{
      const li=document.createElement('li');
      if(a===race.player)li.className='me';
      const name=runnerName(a)+(a===race.player?' · 我':'');
      const score=a.finish?format(a.finish):Math.floor(a.progress*100)+'%';
      const pos=document.createElement('b'),label=document.createElement('span'),time=document.createElement('span');
      pos.textContent=i+1;label.textContent=name;time.textContent=score;
      li.append(pos,label,time);
      return li;
    }));
    podium=race.positions().slice(0,3);
    podium.forEach((a,i)=>{
      const d=drivers[seats[a.id]];
      karts[a.id].setDriver(null);scene.add(d.root);d.root.scale.setScalar(1.27);
      d.root.rotation.set(0,Math.PI/2+[0,-.13,.13][i],0);
    });
    celebrate();
  }
  function celebrate(){
    // On the three pads at the medal plaza, looking from the end of the race.
    const w=innerWidth,h=innerHeight;
    const bounds=$('result').firstElementChild.getBoundingClientRect();
    const wide=w>h,ww=wide?bounds.left:w,hh=wide?h:bounds.top;
    const height=Math.max(10*h/Math.max(1,hh),17.8*h/Math.max(1,ww));
    const line=course.main.at(course.main.marks.finish);
    camera.position.set(line.x+11.6,line.y+4.1,line.z);
    camera.fov=360/Math.PI*Math.atan(height/32);
    camera.setViewOffset(w,h,(w-ww)*.5,(h-hh)*.5,w,h);
    camera.lookAt(line.x+28,line.y+3.2,line.z);
    podium.forEach((a,i)=>{
      const d=drivers[seats[a.id]],t=clock*4.6+i*2;
      const bounce=Math.pow(Math.max(0,Math.sin(t)),2);
      d.root.position.set(line.x+27.6,line.y+[4.305,3.215,2.735][i]+bounce*(i?.22:.44),line.z+[0,-4.75,4.75][i]);
      d.root.rotation.z=.085*Math.sin(t);d.update(clock,'idle');
    });
    renderer.render(scene,camera);
  }

  const eye=new T.Vector3(),target=new T.Vector3();
  function chase(){
    const a=race.player, path=race.path(a), p=path.at(a.s);
    const portrait=innerWidth<innerHeight, gap=portrait?8.45:6.95;
    const tilt=a.finish?0:a.yaw*.29;
    let yaw=p.yaw-tilt;
    // Anticipate tight bends but stay behind the local car, including on the ramp.
    const q=path.at(a.s+5.4);
    yaw+=Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw))*.22;
    const zoom=Math.max(0,camera.fov-(portrait?65:58))*.1;
    eye.set(a.x-Math.cos(yaw)*(gap+zoom),p.y+(portrait?5.15:4.42)+a.air*.68,a.z+Math.sin(yaw)*(gap+zoom));
    const around=!!a.finish;
    if(around){
      const t=Math.min(1,(race.time-a.finish)/3.25),s=t*t*(3-2*t);
      const orbit=s*Math.PI;
      eye.set(a.x-6.65*Math.cos(orbit),a.y+4.05+Math.sin(orbit)*2.15,a.z*(1-s)+63*s+Math.sin(orbit)*5.82);
      target.set(a.x+5.5-6.8*s,a.y+1.03,a.z*(1-s)+63*s);
    }else target.set(a.x+Math.cos(yaw)*5.5,p.y+1.03+a.air*.57+(q.y-p.y)*.7,a.z-Math.sin(yaw)*5.5);
    camera.position.copy(eye);camera.lookAt(target);
    camera.fov+=((portrait?65:58)+R.speedBonus(a)*.65-camera.fov)*.23;
    camera.updateProjectionMatrix();
  }
  function drawCars(dt){
    for(const a of race.cars){
      if(!a.started)continue;
      const kart=karts[a.id],disc=shadows[a.id];
      kart.root.position.set(a.x,a.y+.055,a.z);
      kart.root.rotation.set(a.pitch,a.heading,0,'YXZ');
      kart.update(dt,a.v,a.steer,a.drift,R.speedBonus(a)>0,clock);
      disc.position.set(a.x,a.y-a.air+.081,a.z);
      disc.rotation.set(-Math.PI/2+a.pitch,a.heading,0,'YXZ');disc.visible=a.air===0;
    }
  }
  function feedback(){
    for(const e of race.events){
      if(e.car===race.player){
        if(e.type==='speed'&&e.kind!=='ramp')say({turbo:'氮气加速！',rocket:'火箭冲刺！',drift:(e.tier||1)+' 级小喷！',pad:'加速带！',landing:'完美落地！'}[e.kind]||'冲刺！',.84);
        if(e.type==='pickup')say({ball:'足球追击',rocket:'火箭冲刺',shield:'防护盾',banana:'香蕉皮',reverse:'反向弹'}[e.kind]+' · '+(motion.touch?'点击使用':'按 E 使用'));
        if(e.type==='shield')say('护盾开启！');
        if(e.type==='block')say('挡住了！');
        if(e.type==='banana')say('已放下香蕉皮');
        if(e.type==='strike')say(e.kind==='banana'?'踩到香蕉皮了！':'被足球击中！',.88);
        if(e.type==='reverse')say('方向反转！',1.1);
        if(e.type==='kick')say('追击发射！',.77);
        if(e.type==='fork')say('花园近路',.88);
        if(e.type==='jump')say('飞越荷塘！',.7);
        if(e.type==='finish'&&race.rank===1)track('LevelWon');
      }
      if((e.type==='strike'||e.type==='reverse')&&e.owner===race.player)say('命中对手！',.86);
      if(e.type==='block'&&e.owner===race.player)say('对手用护盾挡住了',.82);
    }
  }
  function label(str,y,size,color='#fff6ab'){
    ctx.save();
    ctx.font='italic 1000 '+size+'px "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.lineWidth=Math.max(3,size*.16);ctx.strokeStyle='#102350';
    ctx.strokeText(str,innerWidth/2,y);ctx.fillStyle=color;ctx.fillText(str,innerWidth/2,y);
    ctx.restore();
  }
  function distHint(r){
    const d=course.main.marks.fork-r.player.s;
    return !r.player.cut&&d<34&&d>6&&notice>0&&!message.includes('花园');
  }
  // A quick tap can begin and end between render frames. Consume it once,
  // on the first physics step, including while other drivers approach the grid.
  function stepRace(duration){
    race.step(mode==='race'?controls():{},duration);
    usePending=turboPending=false;
  }
  function frame(now){
    const dt=Math.min(.10,Math.max(0,(now-last)/1000));
    last=now;clock+=dt;
    if(mode==='garage'||mode==='prepare'){
      if(!$('garage').hidden)garage.update(dt,clock);
      renderer.render(scene,camera);
    }else if(mode!=='result'){
      motion.update(dt);
      notice=Math.max(0,notice-dt);
      // The track is live before our own departure. Later arrivals and their
      // animations continue in the same scene after the camera starts chasing.
      if(grid.active){
        const targetTime=grid.update(dt,clock,now);
        while(!race.done&&targetTime-race.time>=R.STEP-1e-10){
          stepRace();
        }
        // An arrival may fall between two fixed physics ticks.
        if(race.cars.some(a=>!a.started&&a.startAt<=targetTime+1e-10)){
          stepRace(targetTime-race.time);
        }
        acc=Math.max(0,targetTime-race.time);
        if(mode==='grid'&&grid.released)depart();
        if(mode==='grid'){
          drawCars(dt);race.events.length=0;
          renderer.render(scene,camera);
          requestAnimationFrame(frame);return;
        }
      }else if(mode==='race'){
        const remain=course.main.marks.finish-race.player.s;
        const close=!race.player.cut&&!race.player.finish&&remain>0&&remain<4.2;
        acc+=dt*(close?.58:1);
        while(acc>=R.STEP&&!race.done){
          stepRace();acc-=R.STEP;
        }
      }
      if(mode==='race'){
        if(race.time-race.player.startAt>2.5&&race.rank<lastRank&&!race.player.finish&&race.time-passAt>.97){
          const passed=race.positions()[race.rank];
          if(passed){passText='超越 '+runnerName(passed)+'！';passAt=race.time}
        }
        lastRank=race.rank;
        const dist=course.main.marks.fork-race.player.s;
        if(dist<33&&dist>7&&!announced&&!race.player.cut){say('靠右转入花园近路 ↗',1.9);announced=true}
        if(race.done){mode='settle';elapsed=0}
      }else elapsed+=dt;
      drawCars(dt);chase();feedback();fx.update(dt,race.events);race.events.length=0;
      renderer.render(scene,camera);
      const w=innerWidth,h=innerHeight,u=Math.min(h/520,w/470);
      ctx.clearRect(0,0,w,h);
      R.hud(ctx,w,h,race,controls());
      if(race.time-race.player.startAt<6&&!race.player.finish){
        const x=w*.5,y=h*.418+Math.sin(now*.008)*3*u;
        ctx.save();ctx.translate(x,y);ctx.scale(u,u);
        ctx.beginPath();ctx.moveTo(-11,-8);ctx.lineTo(11,-8);ctx.lineTo(0,6);ctx.closePath();
        ctx.lineWidth=3;ctx.strokeStyle='#102348';ctx.stroke();ctx.fillStyle='#57ffe3';ctx.fill();ctx.restore();
      }
      if(race.player.finish){
        label('第 '+race.rank+' 名冲线！',h*.34,35*u);
        if(!race.done)label('等待其余选手抵达',h*.44,17*u,'#fff');
      }else if(notice>0)label(message,h*.29,23*u);
      if(passAt&&race.time-passAt<.92&&!race.player.finish)
        label(passText,h*.37,17*u,'#8bffea');
      if(distHint(race))label('右转进入花园 ↗',h*.17,16*u,'#86fff3');
      if(motion.noticeTime>0)label(motion.notice,h*.65,16*u,'#fff');
      if(mode==='settle'&&elapsed>1.15)result();
    }
    else if(podium.length)celebrate();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return camera;
}

'use strict';
function startCamera(world){
 const {renderer,T}=world,R=HarborPlay,$=id=>document.getElementById(id);
 const cam=new T.PerspectiveCamera(52,1,.1,750),render=harborScene(world,cam);
 const names=Array.from({length:8},(_,i)=>SheepRace.makeSheep(T,i).root.name);
 let id=0,game=R.create(),state='menu',practice=false,snap=true,last=0,acc=0;
 const keys=new Set();let jump=false,fire=false,finger=null,dx=0,dz=0;
 function resetInput(){keys.clear();jump=fire=false;finger=null;dx=dz=0;$('nub').style.transform='none'}
 function change(mode){
  state=mode;resetInput();acc=0;last=performance.now();snap=true;
  $('menu').hidden=mode!=='menu';$('hud').hidden=mode!=='play';$('dialog').hidden=!['pause','done'].includes(mode);
  $('resume').hidden=mode==='done';$('race').hidden=mode!=='done';
  $('title').textContent=mode==='done'?`第 ${game.arrivals.indexOf(0)+1} 名过门`:'比赛暂停';
  $('detail').textContent=mode==='done'?`${names[id]} · ${Math.ceil(game.t-(practice?31:0))} 秒 · 已记录本局到达顺序`:'前进靠近阶梯 · 金球加速 · 蓝球护盾';
  $('who').textContent=names[id];
 }
 function start(short){practice=short;game=R.create(short);change('play')}
 function pause(){if(state==='play')change('pause')}
 $('start').onclick=()=>start(false);$('practice').onclick=()=>start(true);
 $('retry').onclick=()=>start(practice);$('back').onclick=()=>{game=R.create();change('menu')};
 $('pause').onclick=pause;$('resume').onclick=()=>change('play');
 for(const [el,k] of [['prev',7],['next',1]])$(el).onclick=()=>{id=(id+k)%8;$('who').textContent=names[id]};
 function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(1.35,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);if(cam.aspect<1)pause();snap=true}
 addEventListener('resize',resize);addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat){if(state==='pause')change('play');else pause();return}
  if(state!=='play')return;
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code);
  if(!e.repeat){if(e.code==='Space')jump=true;if(e.code==='KeyJ')fire=true}
 });addEventListener('keyup',e=>keys.delete(e.code));
 $('fire').onpointerdown=()=>fire=true;$('jump').onpointerdown=()=>jump=true;
 const stick=$('stick');function move(e){if(e.pointerId!==finger)return;const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,k=b.width*.3,n=Math.max(k,Math.hypot(x,y));dx=x/n;dz=-y/n;$('nub').style.transform=`translate(${dx*k}px,${-dz*k}px)`}
 stick.onpointerdown=e=>{finger=e.pointerId;stick.setPointerCapture(finger);move(e)};stick.onpointermove=move;
 stick.onlostpointercapture=stick.onpointercancel=e=>{if(finger===e.pointerId){dx=dz=0;finger=null;$('nub').style.transform='none'}};
 const held=(...codes)=>+codes.some(c=>keys.has(c));
 function step(){
  game.step({x:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),go:dz+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),jump,fire});jump=fire=false;
  if(game.players[0].done)change('done');
 }
 function hud(){const p=game.players[0],t=game.t,s=p.s,deck=t<30;
  const label=p.turn?'出口引桥':s<0?'登岸阶梯':s<77?'旋转横杆':s<149?'真假门':s<234?'摆锤窄桥':s<330?'滚石长坡':'弹射断桥';
  $('phase').textContent=deck?`甲板乱斗 · ${Math.ceil(30-t)} 秒`:label;
  $('bar').style.width=(deck?t/30:R.clamp(R.progress(p)/532,0,1))*100+'%';
  $('rank').textContent=deck?'抢占阶梯口':`第 ${1+game.players.filter(q=>R.progress(q)>R.progress(p)).length} / 8`;
  $('note').textContent=t<game.until?game.msg:deck&&t>25?'靠近中央阶梯！':t<3?'靠近足球按 J 爆射':s<-16&&!deck?(p.x<-2.5?'向右靠近阶梯 →':p.x>2.5?'← 向左靠近阶梯':'向前登岸'):'';
  $('status').textContent=[p.shield?`护盾 ${Math.ceil(p.shield)}s`:'',p.rush?`加速 ${Math.ceil(p.rush)}s`:''].filter(Boolean).join(' · ');
  $('fire').textContent=p.cd?p.cd.toFixed(1):deck&&!game.ball.hot&&Math.hypot(game.ball.x-p.x,game.ball.s-p.s)<2.6?'爆射':'肘击';
 }
 function frame(now){const dt=Math.min(.2,Math.max(0,(now-last)/1000));last=now;
  if(state==='play'){acc+=dt;while(acc>=1/60&&state==='play'){acc-=1/60;step()}hud()}
  if(state==='done'&&game.arrivals.length<8){
   acc+=dt;while(acc>=1/60){game.step();acc-=1/60}
   $('detail').textContent=`${names[id]} · ${Math.ceil(game.players[0].done-(practice?31:0))} 秒 · 已到达 ${game.arrivals.length} / 8`;
   snap=true;
  }
  if(snap||state==='play'||state==='menu'){render(game,id,state==='menu',snap,dt);snap=false}
  requestAnimationFrame(frame);
 }
 change('menu');resize();requestAnimationFrame(frame);return cam;
}

'use strict';

function startCamera({T, scene, renderer}) {
  const V = T.Vector3;
  const camera=new T.PerspectiveCamera(48,1,.15,1600), canvas=renderer.domElement;
  camera.rotation.order='YXZ';
  const keys=new Set(), touches=new Map();let dirty=true,initial=true;
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);if(initial){camera.position.set(-24,198,150).multiplyScalar(Math.max(1,1.42/camera.aspect));camera.lookAt(-5,0,3)}dirty=true}
  resize();addEventListener('resize',resize);
  addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));
  function clear(){keys.clear();touches.clear()}
  addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;touches.set(e.pointerId,{x,y,x0:x,y0:y,move:e.pointerType==='touch'&&x<innerWidth*.45})};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  canvas.onpointermove=e=>{let t=touches.get(e.pointerId);if(!t)return;
   if(!t.move){camera.rotation.y-=(e.clientX-t.x)*.004;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-(e.clientY-t.y)*.004,-1.566,1.566);dirty=true;initial=false}
   t.x=e.clientX;t.y=e.clientY};
  canvas.onwheel=e=>{e.preventDefault();camera.translateZ(T.MathUtils.clamp(e.deltaY*.044,-14,14));dirty=true;initial=false};
  let last=performance.now();function frame(now){const dt=Math.min(.08,(now-last)/1000);last=now;
   const held=(...a)=>+a.some(k=>keys.has(k));let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp'),y=held('KeyE')-held('KeyQ');
   for(let t of touches.values())if(t.move){x+=(t.x-t.x0)/54;z+=(t.y-t.y0)/54}
   if(x||y||z){let v=dt*(held('ShiftLeft','ShiftRight')?95:29)/Math.max(1,Math.hypot(x,y,z));camera.translateX(x*v);camera.translateZ(z*v);camera.position.y+=y*v;dirty=true;initial=false}
   if(dirty){renderer.render(scene,camera);dirty=false}requestAnimationFrame(frame)}requestAnimationFrame(frame);
  return camera;
}

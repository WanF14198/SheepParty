'use strict';

function startCamera({T, scene, renderer}) {
  const V = T.Vector3;
  const camera=new T.PerspectiveCamera(48,1,.15,1600), canvas=renderer.domElement;
  camera.rotation.order='YXZ';
  const keys=new Set(), touches=new Map();let dirty=true,initial=true;
  function overview(){
    const centre=new V(-35,0,143);
    camera.position.set(-352,352,96).multiplyScalar(Math.max(1,1.58/Math.max(.6,camera.aspect))).add(centre);
    camera.lookAt(centre);dirty=true;
  }
  function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.6?64:48;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);if(initial)overview();dirty=true}
  // Optional viewpoints only; no race state or player input.
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||!/^Digit[0-8]$/.test(e.code))return;
    const i=Number(e.code.slice(-1));initial=i===0;
    if(initial)return overview();
    const views=[null,[-142,24,414,-159,4,373],[-159,44,364,-159,3,325],[-159,13,286,-159,4,254],[-153,12,207,-159,5,173],[-156,22,176,-159,3,145],[-150,22,92,-159,9,49],[-159,32,18,-159,17,-22],[-177,36,-49,-113,8,-59]];
    const v=views[i];camera.position.set(...v.slice(0,3));camera.lookAt(...v.slice(3));dirty=true;
  });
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
  let lastPreview=0,last=performance.now();function frame(now){const dt=Math.min(.08,(now-last)/1000);last=now;
   const held=(...a)=>+a.some(k=>keys.has(k));let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp'),y=held('KeyE')-held('KeyQ');
   for(let t of touches.values())if(t.move){x+=(t.x-t.x0)/54;z+=(t.y-t.y0)/54}
   if(x||y||z){let v=dt*(held('ShiftLeft','ShiftRight')?95:29)/Math.max(1,Math.hypot(x,y,z));camera.translateX(x*v);camera.translateZ(z*v);camera.position.y+=y*v;dirty=true;initial=false}
   if(scene.userData.harborPreview&&now-lastPreview>50){
    scene.userData.harborPreview(now/1000);lastPreview=now;dirty=true;
   }
   if(dirty){renderer.render(scene,camera);dirty=false}requestAnimationFrame(frame)}requestAnimationFrame(frame);
  return camera;
}

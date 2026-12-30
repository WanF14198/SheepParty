'use strict';
(function(R){
  // A real turntable in the existing harbour. Portraits are rendered from the same sheep.
  R.garage=function({T,renderer,scene},drivers,karts,camera,motion){
    const $=id=>document.getElementById(id);
    const panel=$('garage'),turn=$('turn'),pedestal=new T.Group(),actor=new T.Group();
    pedestal.position.set(-23,3.3,122);
    pedestal.add(actor);scene.add(pedestal);
    function disc(radius,y,height,color){
      const disc=new T.Mesh(new T.CylinderGeometry(radius,radius,height,80),new T.MeshPhongMaterial({color}));
      disc.position.y=y;pedestal.add(disc);
    }
    disc(1.98,-.36,.44,0x143567);
    disc(1.995,-.219,.063,0x3beee3);
    disc(2,-.087,.18,0xffc638);
    disc(1.88,-.018,.052,0xfff6de);
    disc(1.66,0,.024,0xf3e8cc);
    const shade=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x986446,transparent:true,opacity:.24,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.position.y=.016;pedestal.add(shade);

    const colors=['#ffaf68','#ffa8a1','#6bdab6','#ffc568','#ec86bb','#65c4f2','#a38bfc','#f5a253'];
    const portrait=new T.Scene(),cam=new T.OrthographicCamera(-1.07,1.07,1.07,-1.07,.02,10);
    const light=new T.DirectionalLight(0xfff6eb,2.05);light.position.set(3,5,4);
    portrait.add(light,new T.HemisphereLight(0xffffff,0xffe3cc,1.9));
    cam.position.set(0,1.68,5);cam.lookAt(0,1.34,0);
    renderer.setSize(224,224,false);
    const cards=drivers.map((d,i)=>{
      d.root.removeFromParent();d.root.scale.setScalar(1);d.root.rotation.y=Math.PI-.13;
      portrait.add(d.root);d.update(1.25,'idle');
      portrait.background=new T.Color(colors[i]).lerp(new T.Color(0xffffff),.3);
      renderer.render(portrait,cam);
      const button=document.createElement('button'),img=new Image();
      img.src=renderer.domElement.toDataURL();img.alt=d.root.name;button.title=d.root.name;
      button.append(img);button.style.setProperty('--tint',colors[i]);
      button.onclick=()=>select(i);
      $('cards').append(button);portrait.remove(d.root);
      return button;
    });
    let id=0,mode='idle',angle=Math.PI-.32,drag=null;
    const modes=[...panel.querySelectorAll('[data-mode]')];
    for(const b of modes)b.onclick=()=>{mode=b.dataset.mode;select(id)};
    let order=1,previewKart=null;
    const ranks=[...$('order').querySelectorAll('button')];
    for(const button of ranks)button.onclick=()=>{
      order=Number(button.dataset.rank);
      if(mode==='drive')select(id);
      ranks.forEach(b=>b.setAttribute('aria-pressed',b===button));
    };
    function select(i) {
      actor.clear();
      if(previewKart){previewKart.setDriver(null);previewKart=null}
      id=(i+8)%8;
      const drive=mode==='drive';
      if(drive){
        previewKart=karts[R.gridSlot(order)];
        previewKart.setDriver(drivers[id]);actor.add(previewKart.root);
      }else {
        const body=drivers[id].root;
        body.rotation.set(0,0,0);body.position.set(0,0,0);
        body.scale.setScalar(1);actor.add(body);
      }
      angle=Math.PI-(drive?.64:.27);
      actor.position.y=.025;shade.scale.set(drive?1.06:.71,drive?1.55:.51,1);
      $('name').textContent=drivers[id].root.name;
      cards.forEach((b,j)=>b.setAttribute('aria-pressed',j===id));
      modes.forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode));
    }
    function control(){
      $('control').textContent=motion.use?'体感转向 ⇄':'按键转向 ⇄';
      $('control').hidden=!motion.touch;
      const steer=motion.touch?(motion.use?'左右倾斜转向':'按左右键转向'):'← → 转向';
      $('hint').textContent='自动前进　·　'+steer+'　·　'+(motion.touch?'点闪电加速':'F 加速');
    }
    $('control').onclick=()=>{motion.use=!motion.use;control()};
    turn.onpointerdown=e=>{
      turn.setPointerCapture(e.pointerId);drag={x:e.clientX,a:angle};
    };
    turn.onpointermove=e=>{if(drag)angle=drag.a+(e.clientX-drag.x)*.014};
    turn.onpointerup=turn.onpointercancel=turn.onlostpointercapture=()=>{drag=null};
    function show(){
      for(const kart of karts)kart.setDriver(null);
      panel.hidden=false;pedestal.visible=true;control();select(id);
    }
    function hide(){
      panel.hidden=true;pedestal.visible=false;actor.clear();
      for(const kart of karts)kart.setDriver(null);
      previewKart=null;camera.clearViewOffset();
    }
    function update(dt,t){
      const rect=turn.getBoundingClientRect(),w=innerWidth,h=innerHeight;
      const drive=mode==='drive';
      actor.rotation.y=angle+Math.sin(t*.86)*.085;
      if(drive){
        previewKart.root.rotation.set(0,0,0);previewKart.root.position.set(0,0,0);
        previewKart.update(dt,3,Math.sin(t*1.85)*.45,false,false,t);
      }else drivers[id].update(t,mode);
      shade.rotation.z=actor.rotation.y;
      camera.fov=36;
      const zoom=Math.max((drive?4.05:3.36)*h/rect.height,4.6*h/rect.width);
      const d=zoom/(2*Math.tan(camera.fov*Math.PI/360)),p=pedestal.position;
      camera.position.set(p.x,p.y+1.11+d*.224,p.z+d*.974);
      camera.lookAt(p.x,p.y+1.11,p.z);
      camera.setViewOffset(w,h,w*.5-rect.left-rect.width*.5,h*.5-rect.top-rect.height*.5,w,h);
    }
    show();
    return {show,hide,select,update,get id(){return id},get order(){return order}};
  };
})(window.SheepRace);

'use strict';

(function (R) {
  const tau = 2 * Math.PI;
  const white = 0xfffaf0, red = 0xff3453, navy = 0x122144, gold = 0xffce1d;
  const tints = {ball:0x23e7ff, rocket:0xffac22, magnet:0xe782ff,
    banana:0xffde32, shield:0x39ffc1, reverse:0xff487b};
  const driftColors = [white,0x42eaff,0xff9e1d,0xff45d0];

  // Bake the small models once per race. Each kind then needs just one draw call.
  function pickupGeometry(T, kind) {
    const verts = [], colors = [], normals = [], indices = [];
    const tint = new T.Color();
    function add(geo, color, x=0, y=0, z=0) {
      const start = verts.length/3, {position:p, normal:n} = geo.attributes;
      tint.set(color);
      for (let i=0; i<p.count; i++) {
        verts.push(p.getX(i)+x, p.getY(i)+y, p.getZ(i)+z);
        normals.push(n.getX(i), n.getY(i), n.getZ(i));
        colors.push(tint.r,tint.g,tint.b);
      }
      if (geo.index) for (const idx of geo.index.array) indices.push(idx+start);
      else for (let i=0; i<p.count; i++) indices.push(start+i);
      geo.dispose();
    }
    const disk = (radius,depth,color,z=0) =>
      add(new T.CylinderGeometry(radius,radius,depth,20).rotateX(Math.PI/2),color,0,0,z);
    const slab = (points,depth,color,yaw=0) => {
      const shape = new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      const g = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
      add(g.translate(0,0,-depth/2).rotateY(yaw),color);
    };

    if (kind==='coin' || kind==='star') {
      if (kind==='coin') {
        disk(.84,.26,0xff9f09);
        disk(.77,.29,gold);
        disk(.65,.31,0xffb415);
      }
      const star = Array.from({length:10},(_,i)=>{
        const radius = i%2 ? .306 : .59, angle = i*tau/10;
        return [Math.sin(angle)*radius, Math.cos(angle)*radius];
      });
      slab(star,kind==='coin' ? .36 : .18,kind==='coin' ? 0xffffaa : 0xffdf28);
    } else if (kind==='ball') {
      // Truncated icosahedron: every original face has a white hexagon and
      // three dark triangular wedges, shared by the neighbouring pentagons.
      const base = new T.IcosahedronGeometry(1,0), pos = base.attributes.position;
      const point = i=>new T.Vector3().fromBufferAttribute(pos,i);
      function panel(center, a, b, color) {
        tint.set(color);
        for (const v of [center,a,b]) {
          indices.push(verts.length/3);
          normals.push(v.x,v.y,v.z);
          verts.push(v.x*.77,v.y*.77,v.z*.77);
          colors.push(tint.r,tint.g,tint.b);
        }
      }
      const near = (a,b)=>a.clone().lerp(b,1/3).normalize();
      for (let i=0; i<pos.count; i+=3) {
        const corners = [point(i),point(i+1),point(i+2)];
        const center = corners[0].clone().add(corners[1]).add(corners[2]).normalize();
        for (let j=0; j<3; j++) {
          const a=corners[j], b=corners[(j+1)%3], c=corners[(j+2)%3];
          const first=near(a,b), last=near(a,c);
          panel(a,first,last,0x131c32);
          panel(center,first,near(b,a),white);
          panel(center,last,first,white);
        }
      }
      base.dispose();
    } else if (kind==='rocket') {
      const hull = (top,base,h,y,c) => add(new T.CylinderGeometry(top,base,h,12),c,0,y);
      hull(.334,.247,.75,.055,white);
      hull(.345,.345,.074,.417,gold);
      hull(.032,.341,.49,.691,red);
      hull(.21,.273,.145,-.367,navy);
      hull(.212,.016,.418,-.624,0xff801b);
      hull(.235,.09,.24,-.53,0xffec56);
      for(const sign of [-1,1]) {
        slab([[sign*.201,-.282],[sign*.59,-.51],[sign*.52,-.16],[sign*.263,.043]],.137,red);
        add(new T.TorusGeometry(.163,.036,5,14),gold,0,.145,sign*.288);
        add(new T.SphereGeometry(1,10,6).scale(.15,.15,.062),0x1cbbff,0,.145,sign*.29);
        add(new T.SphereGeometry(.043,6,4),white,-.052,.195,sign*.337);
      }
    } else if (kind==='banana') {
      // Three folded flaps read as a peel both floating and lying on the road.
      for(let i=0;i<3;i++) {
        const yaw=tau*i/3;
        slab([[0,.12],[.15,.05],[.46,-.34],[.76,-.31],[.89,-.16],
          [.83,-.46],[.44,-.54],[0,-.21]],.23,0xffae0b,yaw);
        slab([[0,.13],[.15,.09],[.47,-.29],[.76,-.26],[.89,-.16],
          [.76,-.37],[.42,-.4],[0,-.1]],.249,0xffed43,yaw);
      }
      add(new T.CylinderGeometry(.115,.21,.79,9).rotateZ(.18),tints.banana,-.038,.211);
      add(new T.CylinderGeometry(.155,.12,.15,9).rotateZ(.18),0x804125,-.123,.626);
    } else if (kind==='shield') {
      const outline=[[0,.87],[.709,.62],[.617,-.211],[.4,-.54],[0,-.91],
        [-.4,-.54],[-.617,-.211],[-.709,.62]];
      slab(outline,.22,white);
      slab(outline.map(([x,y])=>[x*.862,y*.862]),.25,0x077677);
      slab(outline.map(([x,y])=>[x*.715,y*.715]),.27,tints.shield);
      slab([[-.08,.45],[.28,.45],[.047,.079],[.238,.079],[-.19,-.46],
        [-.07,-.097],[-.265,-.097]],.305,white);
    } else if (kind==='reverse') {
      disk(.766,.24,0xb8115e);
      disk(.699,.265,tints.reverse);
      const arrow=[[-.51,.105],[.128,.105],[.128,-.064],[.535,.214],
        [.128,.508],[.128,.341],[-.51,.341]];
      for(const s of [-1,1])slab(arrow.map(([x,y])=>[x*s,y*s]),.31,white);
    } else if (kind==='magnet') {
      const arch=[];
      for (const r of [.684,.343]) {
        const line=[[r,.22]];
        for(let j=0; j<=12; j++) line.push([r*Math.cos(j*tau/24),-.051-r*Math.sin(j*tau/24)]);
        line.push([-r,.22]);
        arch.push(...(r>.5 ? line : line.reverse()));
      }
      slab(arch,.36,red);
      for(const sign of [-1,1]) {
        add(new T.BoxGeometry(.37,.115,.376),navy,sign*.514,.274);
        add(new T.BoxGeometry(.37,.277,.376),0xd9f6ff,sign*.514,.47);
        add(new T.BoxGeometry(.376,.054,.39),gold,sign*.514,.322);
      }
      slab([[.157,.674],[-.201,.251],[-.047,.251],[-.117,-.079],[.18,.343],[.031,.343]],.109,gold);
    }

    const result=new T.BufferGeometry();
    for (const [name,data] of [['position',verts],['normal',normals],['color',colors]]) {
      result.setAttribute(name,new T.Float32BufferAttribute(data,3));
    }
    result.setIndex(indices);
    return result;
  }

  // Small, local, non-musical synth. Unsupported audio must never block a run.
  function audio(race) {
    const player=race.player;
    let ctx;
    const silent={update(){},dispose(){}};
    try {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) return silent;
      ctx=new Audio();
      const master=ctx.createGain();
      master.gain.value=.46;
      master.connect(ctx.destination);
      const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let j=0;j<data.length;j++) data[j]=Math.random()*2-1;
      function voice(type,freq,volume=0) {
        const isNoise=type==='noise', src=isNoise ? ctx.createBufferSource() : ctx.createOscillator();
        const gain=ctx.createGain();
        gain.gain.value=volume;
        gain.connect(master);
        if (isNoise) {
          src.buffer=noise;
          src.loop=true;
          const filter=ctx.createBiquadFilter();
          filter.type='bandpass';
          filter.frequency.value=freq;
          src.connect(filter).connect(gain);
        } else {
          src.type=type;
          src.frequency.value=freq;
          src.connect(gain);
        }
        return {src,vol:gain.gain};
      }
      function hit(type,freq,end,duration,amount) {
        const t=ctx.currentTime, {src,vol}=voice(type,freq);
        if (src.frequency) src.frequency.exponentialRampToValueAtTime(end,t+duration);
        vol.linearRampToValueAtTime(amount,t+.009);
        vol.exponentialRampToValueAtTime(.0001,t+duration);
        src.start(t); src.stop(t+duration+.01);
      }
      const cues={
        tick:()=>hit('sine',580,575,.132,.35),
        go:()=>hit('triangle',1130,1170,.49,.42),
        coin:()=>hit('sine',1250,1840,.153,.33),
        pickup:()=>hit('sine',447,1510,.26,.42),
        speed:()=>hit('noise',1540,0,.47,.36),
        magnet:()=>hit('triangle',790,138,.37,.247),
        shield:()=>hit('sine',605,1320,.34,.235),
        block:()=>hit('triangle',1470,865,.243,.236),
        banana:()=>hit('sine',305,75,.146,.39),
        reverse:()=>hit('triangle',626,85,.361,.348),
        bump:()=>hit('triangle',164,44,.154,.54),
        kick:()=>hit('triangle',275,49,.205,.6),
        strike:()=>hit('noise',756,0,.259,.52),
        jump:()=>hit('sine',198,584,.336,.19),
        finish:()=>{ hit('noise',2600,0,.85,.32);hit('triangle',442,1260,.62,.39) }
      };
      const motor=voice('triangle',65), skid=voice('noise',2620);
      motor.src.start(); skid.src.start();
      function focus() {
        if(ctx.state==='closed')return;
        const action=document.hidden ? ctx.suspend() : ctx.resume();
        action?.catch(()=>{});
      }
      focus();
      document.addEventListener('visibilitychange',focus);
      // A timed vehicle assignment can happen outside a trusted tap. Resume
      // audio on the first race input if the browser kept this context locked.
      function unlock(){
        if(ctx.state==='suspended')focus();
        if(ctx.state==='running')removeUnlock();
      }
      function removeUnlock(){
        window.removeEventListener('pointerdown',unlock);
        window.removeEventListener('keydown',unlock);
      }
      if(ctx.state==='suspended'){
        window.addEventListener('pointerdown',unlock);
        window.addEventListener('keydown',unlock);
      }
      function update(events) {
        if(ctx.state!=='running')return;
        const t=ctx.currentTime, speed=player.finish||race.done?0:player.v;
        motor.src.frequency.setTargetAtTime(48+speed*3.76+(player.turbo?27:player.boost?16:0),t,.09);
        motor.vol.setTargetAtTime(Math.min(.126,speed*.009),t,.056);
        skid.vol.setTargetAtTime(player.drift&&speed>0 ? .155 : 0,t,.061);
        for(const {type,car,owner} of events) {
          // Count-down cues have no car. Ignore remote players' engine events.
          if(car===player||owner===player||type==='tick'||type==='go') cues[type]?.();
        }
      }
      function dispose(){
        removeUnlock();
        document.removeEventListener('visibilitychange',focus);
        if(ctx.state!=='closed')ctx.close().catch(()=>{});
      }
      return {update,dispose};
    } catch {
      if(ctx && ctx.state!=='closed') ctx.close().catch(()=>{});
      return silent;
    }
  }

  R.makeFX=function(T,scene,race) {
    const root=new T.Group(), dummy=new T.Object3D(), color=new T.Color();
    root.name='B • Pickup and race effects';
    scene.add(root);
    const lit=new T.MeshPhongMaterial({vertexColors:true,shininess:25,specular:0x354360});
    const bright=new T.MeshBasicMaterial({side:T.DoubleSide});
    const batches=[];
    function batch(name,geometry,material,count) {
      const b=new T.InstancedMesh(geometry,material,count);
      b.name=name;
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      // Positions change every frame, so avoid testing stale instance bounds.
      b.frustumCulled=false;
      b.count=0;
      root.add(b);
      batches.push(b);
      return b;
    }
    const pick={};
    for(const kind of ['coin',...Object.keys(tints)]) {
      const n=race.pickups.filter(p=>p.kind===kind).length;
      const spare=kind==='reverse'?24:kind==='ball'||kind==='banana'?16:0;
      pick[kind]=batch(kind,pickupGeometry(T,kind),lit,Math.max(1,n+spare));
    }
    const rings=batch('Halo',new T.RingGeometry(.924,1,28),bright,3*race.pickups.length+48);
    const film=new T.MeshBasicMaterial({transparent:true,opacity:.15,color:tints.shield,depthWrite:false});
    const bubbles=batch('Shield',new T.SphereGeometry(1,18,10),film,race.cars.length);
    const arcs=batch('Shield bands',new T.RingGeometry(.968,1,18,1,0,tau*.34),bright,2*race.cars.length);
    const chips=batch('Burst',new T.BoxGeometry(),bright,240);
    const trail=batch('Trail',new T.IcosahedronGeometry(1,0),bright,144);
    const stars=batch('Impact',pickupGeometry(T,'star'),lit,48);
    const sound=audio(race), bits=[];
    let time=0, seed=877;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    function place(b,x,y,z,yaw,pitch,roll,w,h=w,d=w,tint) {
      if(b.count>=b.instanceMatrix.count)return;
      dummy.position.set(x,y,z);
      dummy.rotation.set(pitch,yaw,roll,'YXZ');
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      if(tint!==undefined)b.setColorAt(b.count,color.set(tint));
      b.setMatrixAt(b.count++,dummy.matrix);
    }

    function drawPickups() {
      const player=race.player;
      for(const p of race.pickups) {
        const dx=player.x-p.x, dz=player.z-p.z;
        if(!p.active || (p.taken&(1<<player.id)) || dx*dx+dz*dz>98*98)continue;
        const wave=Math.sin(time*3.4+p.x*.46);
        const face=(p.yaw??0)-Math.PI/2;
        if(p.kind==='coin'){
          place(pick.coin,p.x,p.y+wave*.095,p.z,face+time*2.56+(p.s||0)*.057,0,0,1);
          continue;
        }
        const y=p.y+.132*wave, angle=face+.41*wave;
        const tint=tints[p.kind],size=player.item ? .91 : 1.06;
        const roll=p.kind==='ball'?time*1.5:p.kind==='rocket'||p.kind==='magnet'?-.28-wave*.11:wave*.14;
        place(pick[p.kind],p.x,y,p.z,angle,0,roll,size);
        place(rings,p.x,y,p.z,angle,0,0,1.138*size,1.138*size,1,tint);
        place(rings,p.x,y,p.z,angle,0,0,1.035*size,1.035*size,1,white);
        place(rings,p.x,p.y-1.402,p.z,face,Math.PI/2,0,1.14,1.14,1,tint);
      }
    }
    function drawShots() {
      for(const p of race.bananas) {
        const scale=Math.min(1,p.age*8,(p.life-p.age)*4);
        if(scale<=0)continue;
        place(pick.banana,p.x,p.y+.62*scale,p.z,p.yaw,0,0,1.12*scale);
        const radius=(1.07+.09*Math.sin(time*9))*scale;
        place(rings,p.x,p.y+.13,p.z,p.yaw,Math.PI/2,0,radius,radius,1,p.owner===race.player?gold:red);
      }
      for(const f of race.shots) {
        const reverse=f.kind==='reverse';
        if(reverse) {
          const face=Math.atan2(race.player.x-f.x,race.player.z-f.z);
          place(pick.reverse,f.x,f.y,f.z,face,0,time*5,1);
        } else place(pick.ball,f.x,f.y,f.z,time*6,time*14,0,1.05);
        const u=Math.min(1,f.age/f.duration);
        for(let i=1;i<=9;i++) {
          const weight=Math.max(0,1-i*.014/f.age);
          if(!weight)break;
          const a=f.origin, y=a[1]+(f.target.y+1-a[1])*u*weight+Math.sin(Math.PI*u*weight)*3.6;
          const size=.46-i*.044;
          place(trail,a[0]+(f.x-a[0])*weight,y,a[2]+(f.z-a[2])*weight,0,0,0,
                size,size,size,i%2?tints[f.kind]:white);
        }
      }
    }
    function burst(car,n,colors,size) {
      for(let i=0;i<n;i++){
        const angle=random()*tau, v=(2+random()*6)*size;
        bits.push({x:car.x, y:car.y+1.14, z:car.z,
          dx:Math.cos(angle)*v, dy:(2+random()*7)*size, dz:Math.sin(angle)*v,
          life:(.41+random()*.4)*size, size:.21*size, tint:colors[i%colors.length]});
      }
    }
    function racers(dt) {
      const player=race.player;
      for(const a of race.cars){
        if(a.finish)continue;
        if(a.shield>0){
          const r=1.94+.036*Math.sin(time*5);
          place(bubbles,a.x,a.y+1.19,a.z,0,0,0,r);
          for(const dir of [-1,1]){
            place(arcs,a.x,a.y+1.19,a.z,time*2.7+dir*Math.PI/2,
              Math.PI/2-.32,0,r,r,1,dir<0?white:tints.shield);
          }
          place(rings,a.x,a.y+.19,a.z,a.heading,Math.PI/2+a.pitch,0,1.64,1.64,1,tints.shield);
        }
        if(a.reverse>0&&a!==player){
          const yaw=Math.atan2(player.x-a.x,player.z-a.z);
          place(pick.reverse,a.x,a.y+3.22+.1*Math.sin(time*12),a.z,yaw,0,0,.67);
        }
        if (a.spin>0) for(let i=0;i<5;i++) {
          const angle=tau*i/5+time*8;
          place(stars,a.x+1.09*Math.cos(angle),a.y+3.25+.23*Math.sin(2*angle),a.z+1.09*Math.sin(angle),
                Math.atan2(player.x-a.x,player.z-a.z),0,angle,.49);
        }
        if(a.drift&&!a.air) {
          const sx=Math.sin(a.heading), sz=Math.cos(a.heading);
          const level=a.tier;
          for(const dir of [-1,1]){
            if(random()>dt*42)continue;
            bits.push({x:a.x+sx+dir*.88*sz,y:a.y+.25,z:a.z+sz-dir*.88*sx,
              dx:4*sx+dir*random()*3,dy:random()*3.5,dz:4*sz+dir*random()*3,
              life:.12+random()*.16+.027*level,size:.13+.045*level,tint:driftColors[level]});
          }
        }
      }
      if(player.magnet>0 && !player.finish){
        for(let i=0;i<2;i++) {
          const phase=(time*1.36+i/2)%1;
          const r=1.09+(1-phase)*1.94;
          place(rings,player.x,player.y+.2+phase*.36,player.z,player.heading,
                Math.PI/2+(player.pitch||0),0,r,r,1,0xde85ff);
        }
      }
    }
    function sparks(dt,events) {
      for(const {type,car,kind,tier} of events) {
        if(type==='strike')burst(car,21,[gold,0xff6944,white],1);
        if(type==='block'||type==='reverse')burst(car,26,[type==='block'?tints.shield:tints.reverse,white],1.18);
        if(type==='speed'&&kind==='drift')burst(car,6*tier,[driftColors[tier],white],.89);
        if(type==='speed'&&kind==='turbo')burst(car,12,[0x39efff,white,0x3d9dff],.88);
        if(car!==race.player)continue;
        if(type==='finish')burst(car,104,[0xfb4861,gold,0x79fff5,0x8b6ffc,0xffa2e3],1.83);
        if(type==='bump')burst(car,8,[gold,white],.57);
        if(type==='coin')burst(car,7,[gold,0xfffc8f],.67);
        if(type==='pickup')burst(car,16,[tints[kind]||white,white],.91);
      }
      for(let i=bits.length-1; i>=0; i--) {
        const b=bits[i];
        b.life-=dt;
        if(b.life<=0){
          const last=bits.pop();
          if(i<bits.length)bits[i]=last;
          continue;
        }
        b.dy-=14*dt;
        b.x+=b.dx*dt; b.y+=b.dy*dt; b.z+=b.dz*dt;
        const r=b.size*Math.min(1,b.life*8);
        place(chips,b.x,b.y,b.z,b.life*6,b.life*13,b.life*5,r,r*.55,r*.22,b.tint);
      }
    }
    function update(dt,events=[]) {
      time+=dt;
      for(const b of batches)b.count=0;
      drawPickups(); drawShots(); racers(dt); sparks(dt,events);
      for(const b of batches) {
        b.visible=b.count>0;
        if(!b.visible)continue;
        b.instanceMatrix.needsUpdate=true;
        if (b.instanceColor)b.instanceColor.needsUpdate=true;
      }
      sound.update(events);
    }
    function dispose() {
      scene.remove(root);
      for(const b of batches){b.geometry.dispose();b.dispose()}
      lit.dispose(); bright.dispose(); film.dispose();
      sound.dispose();
    }
    return {update,dispose};
  };
})(window.SheepRace=window.SheepRace||{});

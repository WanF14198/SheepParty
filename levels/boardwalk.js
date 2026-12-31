'use strict';

function buildBoardwalk({T,scene,models, layout}) {
  const {red,gold,white,navy,teal,pink,wood,blue,box,cyl,ring,bar,pi,pick,rnd,lantern,sailboat,lighthouse,put,ball}=models;
  const {deckX:X,joint}=layout;
  const sides=[-1,1], rope=0xffd58a, dark=0x72381e, soft=(...a)=>put('soft',...a);
  const boards=[0xe79c52,0xe59a53,0xde8e46,0xf1af65,0xe3954b];
  function post(x,z,y) {
    cyl(wood,x,y/2+.29,z,.55,y+1.1);
    cyl(0xffbb6b,x,y+.88,z,.57,.14);
    cyl(0xc47a36,x,y+.97,z,.37,.05);
    for(const h of [-.83,.33,.51]) cyl(h<0?dark:rope,x,y+h,z,.59,.145);
  }
  function plank(x,y,z,w,angle=0) {
    box(pick(boards),x,y-.14,z,w,.28,.961,0,angle);
    for(const s of sides) {
      const u=x+s*(w/2-1.05);
      put('pin',dark,u,y+.006,z,.092,.03,.092);
      const v=s*(.1+rnd()*.23);
      box(s>0?0xf7b96c:0xcb783a,x+(rnd()-.5)*w*.56,y+.009-Math.tan(angle)*v,z+v,w*(.09+.3*rnd()),.014,.033,0,angle);
    }
  }
  const C=HarborCourse,{startZ,finish}=layout.walk;
  const Z=s=>startZ-s,H=s=>3+C.rise(s);
  const gap=s=>C.channel(s)||C.boardAt(s)>=0||C.honey(s);
  const half=s=>C.narrow(s)?3.8:10;
  const accent=s=>s<76?teal:s<131?pink:s<193?0x7446ba:s<272?gold:s<348?0xf07328:blue;
  const pin=(c,x,y,z,r,h)=>put('pin',c,x,y,z,r,h,r);
  function pile(x,y,z) {
    pin(wood,x,y/2-.28,z,.43,y+.7);
    pin(dark,x,y-.94,z,.46,.32);
    pin(rope,x,y-.62,z,.47,.22);
  }
  function trestle(w,y,z) {
    box(dark,X,y-.96,z,2*w+.48,.48,.64);
    for(const k of sides) {
      pile(X+k*(w-.7),y-.9,z);
      if(y>5)bar(wood,[X+k*(w-.7),y-1,z],[X,y*.24,z],.23);
    }
  }
  // Every sloping plank is pitched about its centre. No beams span jump gaps.
  for(let s=-5.5;s<finish+10;s++) {
    if(gap(s))continue;
    const w=half(s),y=H(s),z=Z(s),a=s>280&&s<340?Math.atan(.24):0;
    plank(X,y,z,2*w,a);
    box(dark,X,y-.48,z,2*w-.12,.51,1.025,0,a);
    for(const k of sides) {
      box(Math.floor(s/2)%2?white:accent(s),X+k*(w-.31),y+.018,z,.54,.05,1.009,0,a);
      box(wood,X+k*(w-.22),y-.55,z,.4,.58,1.02,0,a);
    }
    if((s-.5)%8===0 || gap(s-1)||gap(s+1)||s===429.5)trestle(w,y,z);
    if(s<418 && (s-.5)%10===4 && w>4) {
      for(const k of sides) box(white,X+.53*k,y+.044,z,1.38,.035,.32,-k*.52,a);
    }
  }
  // Underlap the scalloped hex edges without covering the first and last tiles.
  for(const s of [196.30,267.70])box(wood,X,2.83,Z(s),20,.3,.64);
  for(const s of [5,finish])for(let i=0;i<40;i++){
    const row=Math.floor(i/20);
    box((row+i)%2?navy:white,X+i%20-9.5,H(s)+.065,Z(s+row),1,.045,1);
  }
  if (!window.HarborPlay) {
    const root=new T.Group();root.position.set(X,0,startZ);scene.add(root);
    scene.userData.harborPreview=harborProps(T,root,harborBall(T,.56));
    C.fans.forEach((s,i)=>{
      const x=X+(i%2?2:-2),z=Z(s),a=[.28,-.57,.65,-.19][i];
      const at=r=>[x+r*Math.cos(a),3.69,z+r*Math.sin(a)];
      cyl(navy,x,3.15,z,1.13,.3);cyl(gold,x,3.74,z,.87,1.12);
      cyl(pink,x,4.35,z,.76,.21);cyl(white,x,4.48,z,.37,.07);
      for(const k of sides){
        bar(0xff357f,at(.68*k),at(7.2*k),.41);
        for(const r of [2,4,6])bar(white,at(k*(r-.24)),at(k*(r+.24)),.425);
        ball(0xff8628,...at(k*7.2),.54,.54,.54);
      }
    });
    for(const s of C.doors)for(let j=0;j<5;j++)harborDoor(models,j,X+j*4-8,H(s)+2.18,Z(s));
  }
  C.swings.forEach((s,i)=>{
    const z=Z(s),a=[-.49,.72,-.28,.52][i],x=X+6*Math.sin(a),y=10.1-6*Math.cos(a);
    box(navy,X,10.18,z,11,.63,.82);
    for(const k of sides){
      const u=X+k*4.8;
      cyl(wood,u,5.31,z,.38,10.98);
      for(const h of [3,9.8,10.84])cyl(gold,u,h,z,.49,.28);
      bar(wood,[u,2,z],[X+k*3,2.54,z],.31);
      if (!window.HarborPlay) {
        bar(navy,[X,10.1,z+k*.45],[x,y,z+k*.45],.15);
        cyl(gold,x,y,z+k*1.15,1.53,.32,0,pi/2);
        cyl(navy,x,y,z+k*1.35,1.25,.14,0,pi/2);
        cyl(gold,x,y,z+k*1.45,.56,.15,0,pi/2);
      }
    }
    cyl(gold,X,10.1,z,.62,1.46,0,pi/2);if (!window.HarborPlay) cyl(0x466784,x,y,z,1.46,2.3,0,pi/2);
  });
  for(const [i,s] of C.boards.entries())for(const k of sides)cyl(navy,X+C.axes[i],1.1,Z(s+k*9),.86,2.24);
  // The descent starts beyond the original finish. Keep the road datum fixed.
  const left=X+10,right=joint.x-12,run=right-left,drop=H(finish)-joint.y;
  const pitch=-Math.atan2(drop,run),length=Math.hypot(run,drop),gz=joint.z;
  const rampHeight=x=>H(finish)-drop*Math.min(1,(x-left)/run);
  for(let x=left+.5;x<joint.x;x++){
    const y=rampHeight(x),a=x<right?pitch:0,d=x<right?length/run:1;
    box(pick(boards),x+.15*Math.sin(a),y-.15*Math.cos(a),gz,d-.018,.3,14,0,0,a);
    box(dark,x+.51*Math.sin(a),y-.51*Math.cos(a),gz,d,.46,13.95,0,0,a);
    for(const k of sides)box(Math.floor(x/2)%2?teal:white,x,y+.04,gz+k*6.68,d,.075,.51,0,0,a);
    if(x<right && (x-left-.5)%9===4)for(const k of sides)box(white,x,y+.09,gz+k*.56,.39,.055,1.5,-k*.6,0,a);
  }
  for(const k of sides){
    const z=gz+k*6.8;
    for(let x=left;x<=right;x+=8){
      const y=rampHeight(x);pile(x,y,z);cyl(wood,x,y+.65,z,.23,1.55);cyl(gold,x,y+1.5,z,.27,.17);
      if(x<right)bar(rope,[x,y+1.24,z],[x+8,rampHeight(x+8)+1.24,z],.098);
    }
  }
  // Festival bunting at the stage boundaries; the middle stays open.
  // Keep both exit edges clear: the finish banner faces the incoming course,
  // seven units before the right turn, never through the descending span.
  for(const s of [0,76,131,193,272,348,413]){
    const y=H(s),z=Z(s),tint=accent(s);
    for(const k of sides){
      const x=X+10.15*k;pile(x,y,z);cyl(wood,x,y+4.14,z,.22,8.6);
      cyl(gold,x,y+8.56,z,.36,.29);lantern(x-k*.85,y+6.42,z);
      bar(wood,[x,y+7.27,z],[x-k*1.34,y+7.27,z],.11);
    }
    const cord=u=>[X+u,y+7.1+.011*u*u,z];
    for(let j=-7;j<=7;j++){
      const u=j*1.34,[x,h]=cord(u);bar(navy,cord(u-.67),cord(u+.67),.048);
      const c=[tint,white,gold,red][(j+8)%4];
      for(const k of sides)put('sail',c,x,h,z,.28,1.36,.66,k*pi/2,pi);
    }
  }
  for(const [x,z,c] of [[-61,6.5,red],[-61,17,blue],[-46,39,gold],[-126,-24,teal],[-193,328,red],[-131,311,blue],[-192,240,gold],[-132,177,red],[-202,112,teal],[-127,64,gold],[-192,12,blue]])sailboat(x,z,c);
  lighthouse(-211,366);lighthouse(-117,230);lighthouse(-210,-47);lighthouse(-31,69);
  // Small stilt villages frame the long open-water sections without narrowing them.
  for(const [x,z,side,count] of [[-128,332,-1,3],[-192,273,1,4],[-129,204,-1,3],[-193,145,1,3],[-125,22,-1,4]]){
    const len=count*11+4;
    box(dark,x,2.28,z,16,1.1,len);
    for(let n=0;n<len;n++)box(pick(boards),x,2.88,z+n-len/2+.5,16,.24,.96);
    for(let j=0;j<count;j++){
      const v=z+(j-(count-1)/2)*11;
      models.house(x-side*2,v,side*pi/2);
      for(const k of sides)pile(x+7*k,3,v);
      const u=x+side*7.7;
      post(u,v-5,3);
      if(j%2===0){
        box(wood,u+side*3.5,2.48,v,7,.68,3.4);
        for(const k of sides)post(u+side*6.8,v+1.4*k,2.8);
      }
    }
  }
  for(let i=0;i<22;i++)plank(-55,2.45,1+i,5);
  for(const z of [1,12,22]){
    box(wood,-56,1.94,z,13,.55,2);
    for(const x of [-62,-59,-55,-50])post(x,z,2.35);
  }
  for(let i=0;i<36;i++){
    const z=Z(i*12),x=X+(i%2?-1:1)*(19+2*Math.sin(i));
    cyl(red,x,.3,z,.51,.86);cyl(white,x,.85,z,.4,.37);ring(0x90e8ee,x,.05,z,1.04);
  }
  // One roofed gate. Keep both pillars outside the path into B's road.
  const gx=joint.x-2;
  for(const s of sides) {
    const z=gz+s*6.45;
    cyl(red,gx,7.98,z,.68,10);
    for(const h of [3.6,4.6,11.8]) cyl(gold,gx,h,z,.81,.42);
    for(const k of sides) {
      box(teal,gx+k*.77,11.21,z,.42,.52,3.4);
      bar(red,[gx+k*.76,9.4,z],[gx+k*.76,11.3,z-s*1.65],.24);
      lantern(gx+1.54*k,10.15,z-s*1.51);
    }
  }
  box(red,gx,12,gz,2.1,1.22,17);box(teal,gx,12.95,gz,3.14,.68,17.5);
  for(let i=-15;i<=15;i++) {
    const h=13.4+Math.pow(Math.abs(i)/15,4)*1.64,z=gz+i*.67;
    for(const s of sides) {
      box(0xe57c1b,gx+s*1.25,h,z,2.93,.45,.71,0,0,-s*.49);
      bar(gold,[gx,h+.96,z],[gx+s*2.61,h-.38,z],.16);
    }
    cyl(red,gx,h+.98,z,.29,.71,0,pi/2);
  }
  for(const k of sides) {
    box(gold,gx+k*1.21,12,gz,.24,1.73,5.1);
    box(navy,gx+k*1.36,12,gz,.12,1.4,4.76);
    for(let j=-1;j<=1;j++) box(gold,gx+k*1.46,12,gz+j*1.2,.11,.65,.65,0,pi/4);
  }
}

 // Truncated icosahedron panel layout: 12 black pentagons and 20 white hexagons.
 function harborBall(T,radius){
  const {cos,sin,PI}=Math;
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
  const o=new T.Mesh(new T.SphereGeometry(radius,40,28),new T.MeshPhongMaterial({map,shininess:8}));return o;
 }

// Static map and live play share the same pivot positions, honeycomb and slope props.
function harborProps(T,root,ball){
 const C=HarborCourse,white=0xfff8e6,navy=0x173661;
 function group(draw,parent=root){const o=new T.Group(),m=createGeometry(T,o);draw(m);m.flush();parent.add(o);return o}
 const boards=C.boards.map((s,i)=>{
  const o=group(({box,put,bar})=>{
   put('soft',navy,0,-.5,0,C.halfWidth*2,.86,C.halfLength*2);
   for(const side of [-1,1]){
    const color=i?side<0?0xffbc26:0xff9028:side<0?0xff5593:0xe63080;
    box(color,side*9,-.14,0,17.98,.28,21.95);
    for(let j=-5;j<=5;j++)box(j%2?white:navy,side*17.64,.016,j*2,.68,.04,1.99);
    for(let z=-7;z<=7;z+=7)for(const k of [-1,1])box(white,side*9,.025,z+k*.56,2,.04,.36,k*side*.63);
   }
   box(white,0,.024,0,.36,.055,22);bar(navy,[0,-.8,-11],[0,-.8,11],.51);
  });o.position.set(C.axes[i],3,-s);o.rotation.z=i?-.12:.12;return o;
 });
 const count=C.cells.length,temp=new T.Object3D(),color=new T.Color(),red=new T.Color(0xff1816);
 function layer(a,b,h){
  const m=new T.InstancedMesh(new T.CylinderGeometry(a,b,h,6),new T.MeshLambertMaterial(),count);
  m.frustumCulled=false;root.add(m);return m;
 }
 const h=C.hexRadius,base=layer(h-.02,h-.1,.68),cap=layer(h-.09,h-.04,.12);
 function tiles(cells,frame){
  for(const c of cells){
   const heat=c.breakAt?1-(c.breakAt-frame)/54:0;
   const drop=c.back?Math.min(1,(600-c.back+frame)/24):0;
   const size=c.hole?0:1-drop;
   temp.scale.setScalar(size);temp.rotation.set(drop*1.7,0,drop*(c.id%2?1:-1));
   temp.position.set(c.x,2.56-drop*drop*5,-c.s);temp.updateMatrix();base.setMatrixAt(c.id,temp.matrix);
   base.setColorAt(c.id,color.setHex(0xec741b).lerp(red,heat));
   temp.position.y+=.4*size;temp.updateMatrix();cap.setMatrixAt(c.id,temp.matrix);
   cap.setColorAt(c.id,color.setHex(c.id%3?0xffc238:0xffdc58).lerp(red,Math.sqrt(heat)));
  }
  for(const m of [base,cap])m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
 }
 tiles(C.honeyLayout(()=>.41),0);
 const current=harborWater(T,root);
 const {PI,sin,cos,sqrt,atan}=Math;
 const plastic=new T.MeshPhongMaterial({color:0xf07122,shininess:23});
 const seam=new T.MeshPhongMaterial({color:0x3d211c,shininess:7});
 const darkMetal=new T.MeshPhongMaterial({color:0x253958,shininess:25});
 const blueMetal=new T.MeshPhongMaterial({color:0x378cd3,shininess:55});
 const steel=new T.MeshPhongMaterial({color:0xdde9f0,shininess:74});
 function basketball(o,r){
  o.add(new T.Mesh(new T.SphereGeometry(r,40,28),plastic));
  function stripe(point){
   const points=Array.from({length:64},(_,k)=>point(k*PI/32));
   const curve=new T.CatmullRomCurve3(points,true);
   o.add(new T.Mesh(new T.TubeGeometry(curve,64,.032,5,true),seam));
  }
  stripe(a=>new T.Vector3(r*cos(a),0,r*sin(a)));
  stripe(a=>new T.Vector3(r*sin(a),r*cos(a),0));
  for(const k of [-1,1])stripe(a=>{
   const q=.66*sin(a);
   return new T.Vector3(k*r*q*sin(a),r*cos(a),r*sin(a)*sqrt(1-q*q));
  });
 }
 function dumbbell(o,{r,plateX,plateHalf,gripHalf,gripR}){
  function axle(x,r,w,m){
   const mesh=new T.Mesh(new T.CylinderGeometry(r,r,w,32),m);
   mesh.rotation.z=PI/2;mesh.position.x=x;o.add(mesh);
  }
  axle(0,gripR,2*gripHalf,steel);
  for(let j=-3;j<=3;j++)axle(j*.15,gripR,.062,darkMetal);
  for(const k of [-1,1]){
   axle(k*plateX,r,2*plateHalf,darkMetal);
   axle(k*(plateX+plateHalf-.105),r*.82,.22,blueMetal);
   axle(k*(plateX+plateHalf-.045),r*.39,.1,steel);
   for(let j=0;j<6;j++){
    const a=j*PI/3,mark=new T.Mesh(new T.BoxGeometry(.04,.30,.1),steel);
    mark.position.set(k*(plateX+plateHalf+.004),.69*cos(a),.69*sin(a));mark.rotation.x=a;o.add(mark);
   }
  }
 }
 const shadowGeo=new T.CircleGeometry(1,24);
 function place({o,shadow},b){
  o.visible=shadow.visible=b.scale>.025;if(!o.visible)return;
  o.position.set(b.x,b.y,-b.s);o.scale.setScalar(b.scale);
  o.rotation.set(b.roll,0,b.bank,'ZXY');
  shadow.position.set(b.x,3+C.rise(b.s)+.038,-b.s);
  shadow.rotation.x=-PI/2+(b.s>280&&b.s<340?atan(.24):0);
  const w=b.scale*(b.type.kind==='dumbbell'?2:b.type.r);
  shadow.scale.set(w,.79*w,1);shadow.material.opacity=.23/(1+.48*b.lift);
 }
 const props=Array.from({length:C.obstacles},(_,i)=>{
  const b=C.hillPose(i,.8),{type}=b,o=new T.Group();root.add(o);
  if(type.kind==='football'){
   const copy=ball.clone();copy.scale.setScalar(type.r/ball.geometry.parameters.radius);o.add(copy);
  }else if(type.kind==='basketball')basketball(o,type.r);
  else dumbbell(o,type);
  const shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0x241d32,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  root.add(shadow);const prop={o,shadow};place(prop,b);return prop;
 });
 return g=>{
  if(typeof g==='number'){
   current(g);props.forEach((prop,i)=>place(prop,C.hillPose(i,g)));return;
  }
  current(g.t);
  boards.forEach((o,i)=>o.rotation.z=g.boards[i].angle);
  if(g.players.some(p=>p.s>150&&p.s<290))tiles(g.cells,g.frame);
  props.forEach((prop,i)=>place(prop,g.obstacles[i]));
 };
}

// Same root as harborProps: (deckX, 0, walk.startZ), local Z=-s.
// All five mystery hatches use the same relief in map preview and play.
function harborDoor({put,box,cyl,bar,ball},j,x,y,z){
 const c=[0xf34b53,0x168cda,0xffae12,0x64bc33,0x9259d6][j],ink=0x183351,cream=0xfff5d6;
 const panel=(color,dy,dz,w,h,d)=>put('soft',color,x,y+dy,z+dz,w,h,d);
 panel(ink,0,0,3.98,4.32,.72);panel(c,0,.14,3.76,4.12,.66);
 for(const k of [-1,1]){
  panel(cream,k*1.72,.49,3.36,.13,.07);
  for(const l of [-1,1]){
   put('soft',ink,x+k*1.72,y+l*1.26,z+.48,.36,.5,.22);
   cyl(0xffc348,x+k*1.72,y+l*1.26,z+.62,.102,.09,0,Math.PI/2);
  }
  for(const h of [-1.12,1.12])box(cream,x+k*.94,y+h,z+.49,1.02,.21,.08,0,0,k*.56*Math.sign(h));
 }
 for(const [color,r,d] of [[ink,1.15,.52],[0xffb52b,1.05,.6],[ink,.83,.68]])cyl(color,x,y,z+d,r,.12,0,Math.PI/2);
 for(let i=0;i<8;i++)ball(cream,x+.94*Math.cos(i*Math.PI/4),y+.94*Math.sin(i*Math.PI/4),z+.68,.055,.055,.05);
 const mark=[[-.31,.26],[-.23,.46],[0,.54],[.24,.47],[.31,.28],[.25,.12],[0,-.04],[0,-.19]].map(([u,v])=>[x+u,y+v,z+.78]);
 mark.forEach((v,i)=>{ball(cream,...v,.105,.105,.105);if(i)bar(cream,mark[i-1],v,.104)});
 ball(cream,x,y-.48,z+.78,.13,.13,.13);
}

function harborWater(T,root){
 const w=HarborCourse.rescueWater, z=-w.s, lane=w.lane;
 const time={value:0};
 const water=new T.Mesh(new T.PlaneGeometry(74,52),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{tick:time,vx:{value:w.vortexX},vs:{value:w.ladderOffset},lane:{value:lane},vr:{value:w.radius}},
  vertexShader:`varying vec2 p;void main(){p=vec2(position.x-5.,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float tick,vx,vs,lane,vr;
   void main(){
    float side=sign(p.y), dz=abs(p.y)-lane;
    vec2 q=vec2(p.x-vx,p.y-vs);
    float r=length(q), a=atan(q.y,q.x+1e-6);
    float edge=1.-smoothstep(22.,30.,p.x), join=smoothstep(-24.,-21.,p.x);
    float band=(1.-smoothstep(1.55,3.15,abs(dz)))*edge*join;
    // Curve the two streams around the bow.
    vec2 bow=vec2((p.x-20.)*1.68,abs(p.y));
    float arc=1.-smoothstep(1.55,3.15,abs(length(bow)-lane));
    float blend=smoothstep(20.,24.,p.x);
    band=mix(band,arc,blend);dz=mix(dz,length(bow)-lane,blend);
    float path=mix(p.x,20.+lane*(1.570796-atan(bow.y,max(.001,bow.x))),blend);
    // Both return lanes converge on the same stern ladder.
    vec2 stern=vec2((-22.-p.x)/(-22.-vx),(abs(p.y)-vr-side*vs)/(lane-vr-side*vs));
    float tail=smoothstep(-.1,.15,stern.x)*smoothstep(-.15,.02,stern.y);
    float offset=(length(stern)-1.)*11.;
    band=max(band,tail*(1.-smoothstep(1.55,3.15,abs(offset))));
    dz=mix(dz,offset,tail);
    path=mix(path,-22.-14.*atan(max(0.,stern.x),max(.001,stern.y)),tail);
    float wash=1.-smoothstep(vr-.6,vr+1.85,r);
    // Break up the flow edges with two scales of travelling capillary waves.
    float t=tick, ripple=sin(2.2*p.x+1.8*p.y+2.3*t)+.48*sin(4.7*p.y-3.1*p.x-3.*t);
    float river=path+5.*t+.21*ripple, across=dz+.17*sin(path*1.8+t)+.1*ripple;
    float phase=mod(river-side*2.,7.4)-3.7;
    float arrow=(1.-smoothstep(.08,.24,abs(phase+.83-.87*abs(dz))))*(1.-smoothstep(.74,1.12,abs(dz)));
    float lace=sin(9.*across+sin(2.*river))+sin(4.*river+3.*across)+.5*ripple;
    float glints=smoothstep(1.37,2.2,lace);
    float banks=1.-smoothstep(.04,.53,abs(abs(across)-2.14));
    float strand=sin(5.*across+1.25*river+ripple*.4);
    float rr=r+.12*ripple+.13*sin(5.*a-t*2.);
    float curl=3.*a-4.5*t+rr*2.7;
    float foam=smoothstep(.57,.99,cos(curl)+.18*lace)*smoothstep(.28,1.,r);
    float rim=1.-smoothstep(.03,.48,abs(rr-vr));
    float white=band*(.64*arrow+.35*glints+banks*(.38+.27*strand));
    white+=wash*(foam*.82+rim*.67+.32*glints);
    vec3 cyan=mix(vec3(.01,.49,.77),vec3(.13,.88,.91),.48+.19*strand+.12*ripple);
    vec3 eddy=mix(vec3(.025,.26,.54),vec3(.02,.84,.87),smoothstep(.1,vr,rr)+.12*sin(curl));
    vec2 fade=smoothstep(vec2(0.),vec2(1.8),vec2(37.,26.)-abs(p+vec2(5.,0.)));
    gl_FragColor=vec4(mix(mix(cyan,eddy,wash),vec3(.91,1.,1.),min(white,1.)),
      fade.x*fade.y*min(.98,.48*band+.78*wash+.52*white));
   }`
 }));
 // Sea is y=0; the existing shadow plane is y=.018. Keep depth tests against hull/props.
 water.rotation.x=-Math.PI/2;water.position.set(-5,.045,z);water.renderOrder=2;root.add(water);
 const ladder=new T.Group();ladder.name='stern-rescue-ladder';ladder.position.z=z+w.ladderOffset;root.add(ladder);
 const steel=new T.MeshLambertMaterial({color:0x233f58}),gold=new T.MeshLambertMaterial({color:0xffc351});
 const tube=new T.CylinderGeometry(1,1,1,10),cube=new T.BoxGeometry(1,1,1);
 const up=new T.Vector3(0,1,0),d=new T.Vector3();
 function rail(mat,r,x,y,z,x2,y2,z2){
  const m=new T.Mesh(tube,mat);d.set(x2-x,y2-y,z2-z);m.scale.set(r,d.length(),r);
  m.position.set((x+x2)/2,(y+y2)/2,(z+z2)/2);m.quaternion.setFromUnitVectors(up,d.normalize());ladder.add(m);
 }
 function plate(mat,x,y,z,dx,dy,dz){const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(dx,dy,dz);ladder.add(m)}
 const top=w.y1, toe=w.y0-.15, edge=w.landingEnd;
 for(const k of [-1,1]){
  const side=k*2.16;
  rail(steel,.14,w.x0,toe,side,w.x1,top,side);
  rail(gold,.105,w.x0,toe+.37,side,w.x1,top+.91,side);
  rail(gold,.105,w.x1,top+.91,side,edge,top+.91,side);
  for(const x of [w.x1,-21.55,edge])rail(steel,.11,x,top-.14,side,x,top+.9,side);
  rail(steel,.15,w.x1,top-.24,side,-19.1,3.48,side);
 }
 for(let i=0;i<10;i++){
  const f=(i+.55)/10,x=w.x0+(w.x1-w.x0)*f,y=toe+(top-toe)*f;
  plate(steel,x,y,0,.44,.16,4.38);
  plate(gold,x-.19,y+.055,0,.09,.12,4.27);
  for(const k of [-1,1]){
   plate(gold,x,y+.09,k*1.04,.23,.04,1.34);
   rail(steel,.082,x,y,k*2.16,x,y+.37+.54*f,k*2.16);
  }
 }
 for(let i=0;i<9;i++){
  const dx=(edge-w.x1)/9;
  const x=w.x1+dx*(i+.5);
  plate(steel,x,top-.09,0,dx+.012,.18,2*w.landingHalf);
  for(const k of [-1,1])plate(i%2?steel:gold,x,top+.012,k*1.88,dx,.035,.42);
 }

 // Paired rescue beacons and contrasting sleeves mark the ladder from water level.
 const lamp=new T.MeshBasicMaterial({color:0xbffffa});
 for(const k of [-1,1]){
  const z=k*2.16;
  rail(steel,.16,w.x1,top,z,w.x1,top+1.55,z);
  rail(lamp,.145,w.x1,top+1.11,z,w.x1,top+1.49,z);
  rail(gold,.19,w.x1,top+1.49,z,w.x1,top+1.59,z);
  for(const h of [.45,.74])rail(gold,.17,w.x1,top+h,z,w.x1,top+h+.11,z);
 }
 return t=>{time.value=t;};
}

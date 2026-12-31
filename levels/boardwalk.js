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
  const gap=s=>C.boardAt(s)>=0||C.honey(s);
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
  for(const s of [196.24,267.76])box(wood,X,2.83,Z(s),20,.3,.56);
  for(const s of [5,finish])for(let i=0;i<40;i++){
    const row=Math.floor(i/20);
    box((row+i)%2?navy:white,X+i%20-9.5,H(s)+.065,Z(s+row),1,.045,1);
  }
  if (!window.HarborPlay) {
    const root=new T.Group();root.position.set(X,0,startZ);scene.add(root);
    harborProps(T,root,harborBall(T,.56));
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
    const colors=[0xf34b53,0x168cda,0xffae12,0x64bc33,0x9259d6];
    for(const s of C.doors)for(let i=-2;i<=2;i++) {
      const x=X+i*4,z=Z(s),c=colors[i+2];
      soft(c,x,H(s)+2.18,z,3.92,4.36,.68);
      for(const k of sides){
        box(c,x+k*1.79,H(s)+2.18,z,.31,4.28,.94);
        box(c,x,H(s)+2.18+k*1.99,z,3.84,.32,.93);
        for(const f of sides){
          box(0xffedba,x,H(s)+2.18,z+f*(.4+.046*k),.23,4.46,.082,0,0,k*.73);
          for(const h of [H(s)+.22,H(s)+4.13])put('pin',navy,x+k*1.75,h,z+f*.49,.108,.09,.108,0,pi/2);
        }
      }
    }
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
  for(const s of C.boards)for(const k of sides)cyl(navy,X,1.1,Z(s+k*12),.86,2.24);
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
   put('soft',navy,0,-.5,0,20,.86,30);
   for(const side of [-1,1]){
    const color=i?side<0?0xffbc26:0xff9028:side<0?0xff5593:0xe63080;
    box(color,side*5,-.14,0,9.98,.28,29.95);
    for(let j=-7;j<=7;j++)box(j%2?white:navy,side*9.64,.016,j*2,.68,.04,1.99);
    for(let z=-10;z<=10;z+=10)for(const k of [-1,1])box(white,side*5,.025,z+k*.56,2,.04,.36,k*side*.63);
   }
   box(white,0,.024,0,.36,.055,30);bar(navy,[0,-.8,-15],[0,-.8,15],.51);
  });o.position.set(0,3,-s);o.rotation.z=i?-.14:.16;return o;
 });
 const count=C.cells.length,temp=new T.Object3D(),color=new T.Color(),red=new T.Color(0xff1816);
 function layer(a,b,h){
  const m=new T.InstancedMesh(new T.CylinderGeometry(a,b,h,6),new T.MeshLambertMaterial(),count);
  m.frustumCulled=false;root.add(m);return m;
 }
 const base=layer(1.98,1.91,.68),cap=layer(1.83,1.96,.12);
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
 tiles(C.cells,0);
 const props=Array.from({length:C.obstacles},(_,i)=>{
  if(!(i%2)){const o=ball.clone();o.scale.setScalar(1.64/ball.geometry.parameters.radius);root.add(o);return o}
  const frame=group(({bar})=>{
   bar(white,[-3.25,3.6,0],[3.25,3.6,0],.17);
   for(const k of [-1,1]){
    const x=k*3.15;bar(white,[x,0,0],[x,3.6,0],.16);
    for(let j=0;j<4;j++)bar(0xf03536,[x,j+.05,0],[x,j+.45,0],.17);
    bar(navy,[x,.1,0],[x,.5,-2],.11);bar(white,[x,.5,-2],[x,3.6,0],.09);
   }
  });
  frame.net=group(({bar})=>{
   for(let j=0;j<=12;j++){
    const x=(j-6)*.525;bar(white,[x,3.55,0],[x,.51,-2],.036);
   }
   for(let j=1;j<=7;j++){const y=3.55-j*3.04/7,z=-2*j/7;bar(white,[-3.15,y,z],[3.15,y,z],.036)}
  },frame);return frame;
 });
 function place(o,b,t){
  o.visible=b.s!=null;if(!o.visible)return;
  o.position.set(b.x,3+C.rise(b.s)+(o.net?.04:1.66),-b.s);
  if(o.net)o.net.visible=!b.torn;else o.rotation.x=t*8/1.64;
 }
 props.forEach((o,i)=>place(o,{x:[-5,3,6,-4,1,5][i],s:282+i*11},0));
 return g=>{
  boards.forEach((o,i)=>o.rotation.z=g.boards[i].angle);
  if(g.players.some(p=>p.s>150&&p.s<290))tiles(g.cells,g.frame);
  props.forEach((o,i)=>place(o,g.obstacles[i],g.t));
 };
}

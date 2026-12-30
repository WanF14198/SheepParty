'use strict';

function buildBoardwalk({models, layout}) {
  const {red,gold,white,navy,teal,pink,wood,blue,box,rock,cyl,ring,bar,pi,tau,pick,rnd,lantern,sailboat,lighthouse,put,ball}=models;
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
  // s is the original course distance. Do not fit obstacle spacing to the overview art.
  const {startZ,finish,pads}=layout.walk;
  const Z=s=>startZ-s, H=s=>3+.18*Math.max(0,Math.min(80,s-240));
  const gap=s=>pads.some(p=>s>p+2 && s<p+10);
  const half=s=>s>156 && s<231 ? 3.8 : 10;
  const accent=s=>s<77?pink:s<147?blue:s<234?0x7446ba:s<330?0xf07328:teal;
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
    const w=half(s),y=H(s),z=Z(s),a=s>240&&s<320?Math.atan(.18):0;
    plank(X,y,z,2*w,a);
    box(dark,X,y-.48,z,2*w-.12,.51,1.025,0,a);
    for(const k of sides) {
      box(Math.floor(s/2)%2?white:accent(s),X+k*(w-.31),y+.018,z,.54,.05,1.009,0,a);
      box(wood,X+k*(w-.22),y-.55,z,.4,.58,1.02,0,a);
    }
    if((s-.5)%8===0 || gap(s-1)||gap(s+1)||s===429.5)trestle(w,y,z);
    if(s<418 && (s-.5)%10===4 && w>4 && (s<340||s>414)) {
      for(const k of sides) box(white,X+.53*k,y+.044,z,1.38,.035,.32,-k*.52,a);
    }
  }
  for(const s of [5,finish])for(let i=0;i<40;i++){
    const row=Math.floor(i/20);
    box((row+i)%2?navy:white,X+i%20-9.5,H(s)+.065,Z(s+row),1,.045,1);
  }
  if (!window.HarborPlay) {
    // Four alternating single sweepers, shown at different phases.
    [16,33,50,67].forEach((s,i)=>{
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
    for(const s of [94,117,140])for(let i=-2;i<=2;i++) {
      const x=X+i*4,z=Z(s),c=colors[i+2];
      soft(c,x,5.18,z,3.92,4.36,.68);
      for(const k of sides){
        box(c,x+k*1.79,5.18,z,.31,4.28,.94);
        box(c,x,5.18+k*1.99,z,3.84,.32,.93);
        for(const f of sides){
          box(0xffedba,x,5.18,z+f*(.4+.046*k),.23,4.46,.082,0,0,k*.73);
          for(const h of [3.22,7.13])put('pin',navy,x+k*1.75,h,z+f*.49,.108,.09,.108,0,pi/2);
        }
      }
    }
  }
  [171,188,205,222].forEach((s,i)=>{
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
  function barrel(x,y,z,a) {
    const axis=t=>[x+t*Math.cos(a),y,z-t*Math.sin(a)];
    cyl(dark,x,y,z,1.52,3.64,a,0,pi/2);
    for(let j=0;j<14;j++) {
      const t=j*tau/14, r=1.49;
      box(j%2?0xb7662d:0xd68942,x+r*Math.sin(a)*Math.cos(t),y-r*Math.sin(t),z+r*Math.cos(a)*Math.cos(t),3.55,.64,.21,a,t);
    }
    for(const k of sides) {
      cyl(0x37455a,...axis(k*1.28),1.66,.31,a,0,pi/2);
      cyl(0xe29a50,...axis(k*1.84),1.32,.1,a,0,pi/2);
      cyl(dark,...axis(k*1.91),.23,.08,a,0,pi/2);
    }
  }
  if (!window.HarborPlay) {
    [-5,2,6,-2,-6,3,0,6,-4].forEach((dx,i)=>{
      const s=243+i*10,x=X+dx,z=Z(s);
      if(i%2)barrel(x,H(s)+1.71,z,i%4===1?.16:-.17);
      else rock(i%4?0x90736a:0xb18769,x,H(s)+1.54,z,1.68,1.7,1.68,i,.4);
    });
  }
  for(const s of pads)for(let i=0;i<5;i++){
    const x=X+4*i-8,z=Z(s),y=H(s),c=i===0&&s!==403?gold:0x53d346;
    soft(navy,x,y+.14,z,3.88,.29,3.72);soft(c,x,y+.32,z,3.73,.25,3.59);
    for(const dz of [-.66,.66])for(const k of sides)box(white,x+k*.55,y+.47,z+dz,1.48,.06,.36,-k*.58);
  }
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
  for(const s of [0,77,149,234,330,413]){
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

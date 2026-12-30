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
  function deck(x,z,w,d) {
    box(dark,x,2.26,z,w,1,d);
    for(let j=0;j<d;j++) plank(x,3,z-d/2+j+.5,w);
    // The final span runs along +X, so its supports belong on the Z edges.
    if(x!==X) {
      for(const s of sides) {
        const v=z+s*(d/2-.36);
        box(wood,x,1.65,v,w,.51,.89);
        for(const dx of [-6.45,-1.5,6.45]) post(x+dx,v,3);
      }
      return;
    }
    for(const s of sides) {
      const u=x+s*(w/2-.36), count=Math.ceil(d/6);
      box(wood,u,1.65,z,.89,.51,d);
      for(let j=0;j<=count;j++) {
        const v=z-d/2+.38+j*(d-.76)/count;
        if(s===1 && z===-59 && x===X && Math.abs(v+59)<7) continue;
        post(u,v,3);
        if(j<count) bar(wood,[u,0,v],[u,1.85,v+(d-.76)/count],.23);
      }
    }
  }
  deck(X,34,26,30);deck(X,10,10,18);deck(X,-36,26,22);deck(X,-59,26,18);deck(-64,-59,14,14);

  // A. Padded, striped rotor arms around a steel bearing.
  for(const s of sides) {
    const x=X+s*6.35;
    cyl(navy,x,3.19,38,1.94,.38);cyl(0x7997b3,x,3.5,38,1.57,.37);
    for(let i=0;i<4;i++) {
      const a=pi/4+i*pi/2, point=r=>[x+r*Math.cos(a),4.48,38+r*Math.sin(a)];
      bar(0xd32b81,point(.7),point(7.18),.59);
      bar(0xff65ae,point(1.12),point(7.11),.57);
      for(const d of [1.5,4.95,6.62]) bar(d===1.5?navy:0xffcee3,point(d),point(d+.37),.624);
      ball(pink,...point(7.22),.67,.67,.67);
    }
    cyl(navy,x,4.52,38,1.12,2.06);cyl(gold,x,5.61,38,1.19,.22);
    cyl(pink,x,5.84,38,.97,.31);cyl(white,x,6.04,38,.44,.1);
  }
  // B. Painted crate doors, with rails, corner nails and contrasting braces.
  const colors=[red,blue,0xffae12,0x5bbc31,0x9951db];
  for(let i=-2;i<=2;i++) {
    const x=X+i*4.88,c=colors[i+2];
    for(let j=-2;j<=2;j++) box(c,x+j*.89,5.37,24,.87,4.65,1.08);
    for(const s of sides) {
      box(c,x+s*2.15,5.37,24,.34,4.74,1.48);
      box(c,x,5.37+s*2.19,24,4.62,.35,1.5);
      for(const k of sides) {
        box(0xffe5b3,x,5.37,24+s*(.593+.049*k),.25,5.36,.088,0,0,k*pi/4);
        for(const h of [3.2,7.53]) put('pin',navy,x+k*2.12,h,24+s*.766,.105,.1,.105,0,pi/2);
      }
    }
  }
  // C. Broad pivot posts, steel tie rods and brass-edged hammers.
  for(const s of sides) for(const z of [6,14]) {
    const u=X+s*5, v=X+s*(z===6?8.4:2.1);
    cyl(dark,u,6.55,z,.49,9.2);cyl(navy,u,11.1,z,.72,1.45,0,pi/2);
    for(const k of sides) {
      cyl(gold,u,11.1,z+k*.81,.48,.24,0,pi/2);
      bar(navy,[u,11.12,z+k*.52],[v,5.13,z+k*.52],.18);
    }
    cyl(0x54718a,v,5.13,z,1.43,3.69,0,pi/2);
    for(const k of sides) {
      cyl(gold,v,5.13,z+k*1.61,1.54,.42,0,pi/2);
      cyl(navy,v,5.13,z+k*1.89,1.36,.18,0,pi/2);
      cyl(0x93b0bf,v,5.13,z+k*2,1.06,.12,0,pi/2);
    }
  }
  // D. A continuous peaked ramp with hoop-bound, coopered barrels.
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
  for(let i=0;i<26;i++) {
    const z=.5-i,y=3+.23*Math.min(i+.5,25.5-i),a=Math.atan(i<13?.23:-.23);
    box(dark,X,(y+1.05)/2,z,25.95,y-1.47,1);
    plank(X,y,z,26,a);
    if(i%5===0) for(const s of sides) post(X+s*12.57,z,y);
    if(i%3===1) {
      const x=X+[-9,0,8,-5,5,-9,0,9,-5][(i-1)/3];
      if(i%2) rock(i%4===1?0x987760:0xba9372,x,y+1.56,z,1.93,1.91,2.01,i,.4);
      else barrel(x,y+1.7,z,i%4?.45:-.56);
    }
  }
  // E. Staggered spring pads and the open gap before the landing.
  for(const [dx,z] of [[-6,-32],[6,-32],[0,-39],[-6,-45],[6,-45],[0,-55],[6,-62]]) {
    const x=X+dx,c=dx>0?0xffbc13:0x4ccc4c;
    cyl(navy,x,3.19,z,2.61,.38);
    for(let i=0;i<6;i++) {
      const a=i*pi/3;
      cyl(0x7997a6,x+2.03*Math.cos(a),3.63,z+2.03*Math.sin(a),.33,.59);
    }
    cyl(c,x,4,z,2.68,.47);cyl(navy,x,4.26,z,2.12,.12);cyl(c,x,4.38,z,1.77,.16);
    for(const k of sides) box(white,x+k*.52,4.49,z,1.44,.08,.43,-k*.65);
  }
  // Local harbour dressing.
  for(let i=0;i<22;i++) plank(-55,2.45,1+i,5);
  for(const z of [1,12,22]) {
    box(wood,-56,1.94,z,13,.55,2);
    for(const x of [-62,-59,-55,-50]) post(x,z,2.35);
  }
  for(const [x,z,c] of [[-61,6.5,red],[-61,17,blue],[-46,39,gold],[-126,-24,teal]]) sailboat(x,z,c);
  lighthouse(-128,-74);lighthouse(-31,69);
  // One roofed gate. Keep both pillars outside the path into B's road.
  const gx=joint.x-2, gz=joint.z;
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
  for(let i=0;i<18;i++) {
    const z=-62+i*6,x=-105-3*Math.sin(i);
    cyl(red,x,.3,z,.51,.86);cyl(white,x,.85,z,.4,.37);ring(0x90e8ee,x,.05,z,1.04);
  }
}

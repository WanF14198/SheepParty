'use strict';

function buildSubmarine({T, scene, models, layout}) {
  const {gold, white, navy, box, ball, cyl, ring, bar, pi, put, tau} = models;
  const X = layout.deckX, Z = layout.deckZ, steel=0x48698a, trim=0x7793a7, ink=0x14293f;
  const soft = (...args)=>put('soft',...args);
  // Radius stations from the propeller shaft to the rounded bow. Flatten the
  // upper half so the hull stays below the deck and the descending gangway.
  const profile=[[-28,.05],[-27,2],[-24,5.5],[-21,7.6],[-18,8.8],[-15,9.35],[-10,9.6],[13,9.6],[17,9.45],[20,9],[23,8],[25,6.6],[26.5,5],[27.5,3],[28,0]];
  const shell=new T.LatheGeometry(profile.map(([u,r])=>new T.Vector2(r,u)),56);
  shell.rotateZ(-pi/2);
  shell.scale(1,.48,1);
  const hull=new T.Mesh(shell,new T.MeshPhongMaterial({color:0x29496a,specular:0x53789a,shininess:24}));
  hull.position.set(X,.48,Z); hull.castShadow=hull.receiveShadow=true; scene.add(hull);
  for(const [u,r] of profile.filter(([u])=>[-21,-15,17,20,23].includes(u))) {
    const seam=new T.Mesh(new T.TorusGeometry(r,.087,6,48),new T.MeshLambertMaterial({color:ink}));
    seam.rotation.y=pi/2; seam.scale.y=.48; seam.position.set(X+u,.48,Z);scene.add(seam);
  }
  for(const s of [-1,1]) {
    soft(steel,X-23,1.1,Z+s*8,5.6,.86,6,-s*.24);
    soft(steel,X+14,1,Z+s*10,5.1,.85,5.5,s*.18);
    soft(gold,X+14+s*s*.43,1,Z+s*12.54,4.6,.77,.53,s*.18);
    for(const u of [-13,-6,2,10,15]) {
      const x=X+u, z=Z+s*(u===15?8.85:9.08);
      for(const [c,r,d,t] of [[ink,1.18,0,.8],[trim,1.05,.41,.23],[0xf8bc57,.9,.54,.13],[0x17486b,.74,.63,.1]])
        cyl(c,x,1.82,z+s*d,r,t,0,pi/2);
      ball(0x32a4c0,x,1.82,z+s*.71,.66,.66,.16);
      ball(0xb2f9ff,x-.19,2.09,z+s*.86,.26,.12,.035,0,0,.45);
    }
  }
  soft(steel,X-24,3.1,Z,5,5.8,1.4,0,0,.34);
  cyl(ink,X-27,1,Z,1.7,3.8,0,0,pi/2);
  for(let i=0;i<4;i++) {
    const a=i*pi/2+.44;
    ball(0xe99d27,X-29,1+Math.sin(a)*1.75,Z+Math.cos(a)*1.75,.38,.88,1.8,0,-a);
  }
  cyl(gold,X-29.3,1,Z,.9,1.1,0,0,pi/2);

  // Inset metal panels and continuous safety band.
  soft(ink,X,4.36,Z,39,1.94,14.8);
  soft(0x344f6c,X,5.19,Z,38.6,.34,14.45);
  for(let i=0;i<9;i++) for(const s of [-1,1]) {
    const x=X-16+i*4;
    box(i%2?0x57728c:0x526e88,x,5.355,Z+s*2.97,3.964,.09,5.89);
    for(const j of [-1,1]) put('pin',trim,x+j*1.74,5.41,Z+s*5.62,.079,.038,.079);
  }
  for(const s of [-1,1]) {
    box(ink,X,5.375,Z+s*6.46,36,.14,1.04);
    box(ink,X+s*18.46,5.375,Z,1.02,.14,13.85);
    for(let i=-13;i<=13;i++) box(gold,X+i*1.31,5.466,Z+s*6.46,.66,.045,1.08,-.52);
    for(let i=-4;i<=4;i++) box(gold,X+s*18.46,5.467,Z+i*1.4,1.07,.045,.69,.52);
  }
  // Flush hatch with dog bolts.
  cyl(ink,X-13,5.45,Z,1.95,.13); cyl(trim,X-13,5.55,Z,1.7,.12);
  cyl(steel,X-13,5.63,Z,1.4,.08);
  for(let i=0;i<8;i++) put('pin',ink,X-13+1.54*Math.cos(i*pi/4),5.64,Z+1.54*Math.sin(i*pi/4),.094,.08,.094);
  bar(navy,[X-13.6,5.81,Z],[X-12.4,5.81,Z],.115);
  for(const u of [-.53,.53]) cyl(navy,X-13+u,5.72,Z,.11,.22);

  const bridge=X+11;
  for(const [c,y,w,h,d] of [[ink,5.76,10,.76,8.4],[steel,7.56,9.4,3.55,7.7],[ink,9.4,9.55,.55,7.87],[trim,9.74,9.36,.24,7.64],[steel,10,8.78,.45,7.2]])
    soft(c,bridge,y,Z,w,h,d);
  for(const s of [-1,1]) {
    for(let i=-1;i<=1;i++) {
      soft(ink,bridge+i*2.29,8.31,Z+s*3.86,2.22,1.32,.16);
      soft(0x42bad4,bridge+i*2.29,8.35,Z+s*3.96,1.89,.92,.09);
      box(0x97e8fc,bridge+i*2.29,8.64,Z+s*4.02,1.65,.09,.05);
    }
    for(let i=-2;i<=2;i++) box(ink,bridge+i*.55,6.81,Z+3.87*s,.24,.8,.085);
    soft(ink,bridge+s*4.7,8.26,Z,.15,1.4,5.58);
    soft(0x33adc9,bridge+s*4.79,8.26,Z,.12,1,5.12);
  }
  cyl(ink,bridge,10.47,Z,2.13,.51);cyl(trim,bridge,10.81,Z,1.83,.3);
  cyl(steel,bridge,12.3,Z,.54,3);ball(steel,bridge,13.8,Z,.56,.57,.56);
  bar(steel,[bridge,13.8,Z],[bridge-2,13.8,Z],.55);
  cyl(gold,bridge-2,13.8,Z,.69,.47,0,0,pi/2);
  cyl(ink,bridge-2.25,13.8,Z,.49,.05,0,0,pi/2);
  for(const u of [-2.85,3]) {
    cyl(ink,bridge+u,11.78,Z-1.55,.13,3.36);
    ball(u<0?gold:0xff5b46,bridge+u,13.51,Z-1.55,.44,.48,.44);
  }
  if (window.HarborPlay) return; // Play mode hinges the gangway at deck height.
  const end=Z-17;
  for(let i=0;i<10;i++) {
    const y=5.22-i*.24;
    box(0xa45629,X,y,end+9.5-i,6,.39,1.06);
    box(0xe69b52,X,y+.19,end+9.5-i,6,.1,.93);
    box(0xffc873,X,y+.19,end+9.04-i,6,.12,.08);
  }
  for(const x of [X+3,X-3]) {
    for(const h of [0,.72]) bar(h?gold:steel,[x,3.75+h,end],[x,6.12+h,end+10],.11);
    for(const z of [end,end+5,end+10]) cyl(navy,x,3.62+(z-end)*.24,z,.12,1.69);
  }
}

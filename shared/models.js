'use strict';

// Factories define shapes; levels own placement. Each build gets its own RNG.
function createModels(geometry, seed) {
  const {red,gold,white,navy,teal,pink,wood,blue,put,box,ball,rock,cyl,ring,bar} = geometry;
  const pi = Math.PI, tau = pi * 2;
  let state = seed;
  const rnd = () => (state = state * 16807 % 2147483647) / 2147483647;
  const pick = items => items[Math.floor(rnd() * items.length)];

  function lantern(x,y,z){ball(red,x,y,z,.58,.7,.58);for(const i of [-1,1])cyl(gold,x,y+i*.63,z,.29,.17);cyl(red,x,y-.96,z,.08,.58)}
  function palm(x,z,y=3){for(let i=0;i<8;i++){cyl(i%2?wood:0xbc773a,x,y+i*.82,z,.48-i*.023,.87);let a=i*pi/4;ball(i%2?0x53b534:0x87ce35,x+Math.sin(a)*1.63,y+6.22,z+Math.cos(a)*1.63,.73,.27,2.28,a,.32)}ball(0x84d631,x,y+6.8,z,1.1,.7,1.1)}
  function tree(x,z,c=0x67ba37){cyl(wood,x,5,z,.39,4);for(let j=0;j<6;j++)rock(c,x+Math.sin(j*1.26)*1.42,7+rnd()*1.65,z+Math.cos(j*1.26)*1.42,2.05,2,2.05,j)}

  function sailboat(x,z,c) {
    ball(c,x,.46,z,2.12,1.34,4.38);
    ball(white,x,.98,z,2.13,.97,4.39);
    ball(wood,x,1.43,z,1.86,.61,3.92);
    cyl(navy,x,5.36,z,.102,8.14);
    put('sail',white,x,2.32,z+.08,1.85,6.56,3.35);
    put('sail',c,x,2.34,z-.14,1.62,5.72,3.04,pi);
    put('sail',red,x,9.06,z,.54,.8,1.77,pi/2);
    bar(wood,[x,2.3,z-3.2],[x,2.3,z+3.46],.09);
    for(const i of [-1,1]) {
      bar(navy,[x,8.96,z],[x,1.64,z+i*3.74],.035);
      for(const j of [-1,0,1]) cyl(navy,x+i*(2.01-.14*j*j),1.13,z+j*1.58,.23,.14,0,0,pi/2);
    }
  }

  function lighthouse(x,z) {
    rock(0x947661,x,0,z,9,4,8);cyl(0x78c54a,x,3.35,z,6.1,.83);
    for(let j=0;j<5;j++) {
      const r=3.25-j*.22;
      cyl(j%2?red:white,x,5.2+j*3,z,r,3);
      for(const k of [-1,1]) {
        box(navy,x,5.2+j*3,z+k*r,.81,1.37,.18);
        box(0x75dfff,x,5.2+j*3,z+k*(r+.105),.56,1.11,.08);
      }
    }
    cyl(navy,x,18.8,z,3.25,.57);cyl(0xffdf79,x,20.4,z,1.86,2.8);
    for(let j=0;j<12;j++) {
      const a=j*pi/6;
      cyl(navy,x+3*Math.cos(a),19.66,z+3*Math.sin(a),.067,1.32);
      if(j%2) cyl(navy,x+1.85*Math.cos(a),20.46,z+1.85*Math.sin(a),.11,2.82);
    }
    put('ring',navy,x,20.29,z,3,3,.93,0,pi/2);
    cyl(navy,x,21.74,z,2.58,.32);
    put('cone',red,x,23.15,z,3,2.75,3);ball(gold,x,24.62,z,.42,.52,.42);
  }

  function house(x,z,a){let h=6+rnd()*5,c=pick([0xee593b,0x297ba1,0x008888,0xf58b27]),wall=pick([0xffcd79,0xffede0,0xff976d,0x94e3cd]);function block(col,u,y,v,w,b,d,r=0){box(col,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,b,d,a,r)}
   block(wall,0,3+h/2,0,8,h,7);block(wood,0,3.3,0,8.3,.65,7.3);block(white,0,h+3,0,8.7,.6,7.6);
   for(let s of [-1,1]){block(c,0,h+4,s*2.1,9.55,.58,5,s*.5);block(wood,0,h+2.82,s*4.22,9.7,.35,.33);for(let u of [-2.6,0,2.6]){block(white,u,h+1.1,s*3.54,1.73,2.38,.17);block(navy,u,h+1.1,s*3.66,1.41,2,.14);block(white,u,h+1.1,s*3.76,.12,2,.1)}}
   block(c,0,h+5.29,0,9.88,.46,.53);block(wood,0,5,3.54,6,4,.25);block(navy,0,5,3.73,5.42,3.57,.16);for(let i=-4;i<=4;i++)block(i%2?white:c,i*.88,6.88,4.5,.88,.28,2.3,.32);lantern(x+3.6*Math.sin(a)+3.4*Math.cos(a),6,z+3.6*Math.cos(a)-3.4*Math.sin(a))}
  return {...geometry, pi, tau, rnd, pick, lantern, palm, tree, sailboat, lighthouse, house};
}

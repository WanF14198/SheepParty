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
   ball(c,x,.52,z,2.1,1.35,4.38);ball(white,x,1,z,2.15,1,4.42);ball(wood,x,1.59,z,1.8,.54,3.64);cyl(navy,x,5.2,z,.106,7.4);
   for(let i=0;i<12;i++){let w=(12-i)*.23;box(white,x,2.6+i*.5,z+w/2+.15,.11,.51,w);box(c,x,2.6+i*.5,z-w*.43-.17,.11,.51,w*.86)}
  }

  function lighthouse(x,z) {rock(0x947661,x,0,z,9,4,8);cyl(0x78c54a,x,3.35,z,6.1,.83);for(let j=0;j<5;j++)cyl(j%2?red:white,x,5.2+j*3,z,3.25-j*.22,3);cyl(navy,x,18.8,z,3.25,.57);cyl(gold,x,20.4,z,1.86,2.8);put('cone',red,x,22.82,z,3,2.56,3);ball(gold,x,24.27,z,.42,.52,.42)}

  function house(x,z,a){let h=6+rnd()*5,c=pick([0xee593b,0x297ba1,0x008888,0xf58b27]),wall=pick([0xffcd79,0xffede0,0xff976d,0x94e3cd]);function block(col,u,y,v,w,b,d,r=0){box(col,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,b,d,a,r)}
   block(wall,0,3+h/2,0,8,h,7);block(wood,0,3.3,0,8.3,.65,7.3);block(white,0,h+3,0,8.7,.6,7.6);
   for(let s of [-1,1]){block(c,0,h+4,s*2.1,9.55,.58,5,s*.5);block(wood,0,h+2.82,s*4.22,9.7,.35,.33);for(let u of [-2.6,0,2.6]){block(white,u,h+1.1,s*3.54,1.73,2.38,.17);block(navy,u,h+1.1,s*3.66,1.41,2,.14);block(white,u,h+1.1,s*3.76,.12,2,.1)}}
   block(c,0,h+5.29,0,9.88,.46,.53);block(wood,0,5,3.54,6,4,.25);block(navy,0,5,3.73,5.42,3.57,.16);for(let i=-4;i<=4;i++)block(i%2?white:c,i*.88,6.88,4.5,.88,.28,2.3,.32);lantern(x+3.6*Math.sin(a)+3.4*Math.cos(a),6,z+3.6*Math.cos(a)-3.4*Math.sin(a))}
  return {...geometry, pi, tau, rnd, pick, lantern, palm, tree, sailboat, lighthouse, house};
}

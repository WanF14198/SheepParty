// A: deck faces north, then the last platform turns east.
(()=>{
const X=-84;
ball(0x234568,X,.6,66,28,4.6,10);box(navy,X,3.6,66,39,1.4,15);box(0x426584,X,4.34,66,37,.16,13.6);
// Keep the playable deck above the hull crown.
box(0x375676,X,4.75,66,38,1.24,14);box(0x617e91,X,5.38,66,36,.05,12);
for(let i of [-1,1]){
 for(let j=-17;j<=17;j++)box(j%2?gold:navy,X+j,5.43,66+i*6.43,.82,.06,.7,.35);
 for(let j=-2;j<=2;j++){cyl(navy,X+7*j,2,66+i*9.3,1.16,.54,0,pi/2);cyl(0x6bdfff,X+7*j,2,66+i*9.62,.79,.18,0,pi/2)}
 box(navy,X-23,2,66+9*i,5,1,5,.3*i);cyl(gold,X-27,1,66+4*i,2,1.5,0,0,pi/2);
}
ring(white,X,5.47,66,4);box(white,X,5.47,66,.15,.04,12);cyl(0x26455c,-70,7,66,3.4,4);cyl(0x44637d,-70,9,66,3.6,.65);cyl(navy,-70,11,66,.52,4);bar(navy,[-70,13,66],[-72,13,66],.56);cyl(gold,-72,13,66,.64,.4,0,0,pi/2);
for(let i=0;i<10;i++)box(0xd58a49,X,5.22-i*.24,58.5-i,6,.39,1.06);
function deck(x,z,w,d,y=3){box(wood,x,y-.59,z,w,1,d);for(let j=0;j<d;j++)box(pick([0xd88341,0xf1a659,0xe89650,0xe9995b]),x,y-.09,z-d/2+j+.5,w,.18,.95);
 for(let s of [-1,1])for(let j=0;j<=d;j+=6){let u=x+s*(w/2-.36),v=z-d/2+j;if((x===-64 || (s===1 && z===-59)) && Math.abs(v+59)<6)continue;cyl(wood,u,y/2,v,.5,y+1.55);cyl(0xffca7d,u,y+.81,v,.53,.18);cyl(navy,u,y+.43,v,.52,.16)} }
deck(X,34,26,30);deck(X,10,10,18);deck(X,-12,26,26,2.97);deck(X,-36,26,22);deck(X,-59,26,18);deck(-64,-59,14,14);
for(let s of [-1,1]){
 let x=X+s*6.3;cyl(gold,x,3.08,38,5.93,.16);cyl(0xff7551,x,3.2,38,5.5,.12);ring(white,x,3.31,38,4.8);
 for(let a of [.72,2.29]){box(pink,x,4.25,38,11.8,.93,1,a);for(let j of [-5,-3,3,5])box(white,x+j*Math.cos(a),4.25,38-j*Math.sin(a),.54,.99,1.06,a)}cyl(navy,x,4.41,38,1.08,2.78);cyl(gold,x,5.85,38,1.21,.35);
 for(let z of [7,15]){let u=X+s*5;box(teal,u,8,z,.48,10,.48);bar(gold,[u,13,z],[X+s*1.85,5.2,z],.18);cyl(blue,X+s*1.85,5.2,z,1.55,3.7,0,pi/2);for(let k of [-1,1])cyl(gold,X+s*1.85,5.2,z+k*1.72,1.65,.35,0,pi/2)}
 for(let z of [-27,-46,-52,-63]){let u=X+s*6;cyl(teal,u,3.25,z,2.76,.5);cyl(gold,u,3.6,z,2.34,.26);ring(white,u,3.78,z,1.76);for(let k of [-1,1])box(red,u+k*.53,3.81,z,1.42,.09,.45,-k*.63)}
}
for(let i=-2;i<=2;i++){let x=X+4.85*i;box([red,blue,gold,0x56c855,0xa86bea][i+2],x,5.6,24,4.56,5.2,.82);for(let k of [-1,1]){for(let side of [-1,1])box(white,x,5.55,24+side*.44,.22,5.58,.12,0,0,k*.74);box(wood,x+2.32*k,5.7,24,.22,5.5,1)}}
box(gold,X,8.45,24,25,.36,1.22);
// Ramp rises to a ridge and slopes back down to the jump platform.
for(let i=0;i<26;i++){let z=.5-i,y=3+Math.min(i,25-i)*.23;box(0xe89a55,X,y-.17,z,24,.34,.98);if(i%3===1){let x=X+pick([-8,-4,0,4,8]);if(i%2)rock(0x806153,x,y+1.51,z,1.83,1.8,1.8,i);else{cyl(wood,x,y+1.5,z,1.52,3.7,0,0,pi/2);for(let s of [-1,1])cyl(navy,x+s*1.32,y+1.5,z,1.58,.32,0,0,pi/2)}}}
// Pier, moorings and harbour beacons.
for(let i=0;i<22;i++)box(i%2?0xd8864a:0xe59d59,-57,2.17,1+i,5,.5,.98);
for(let z of [2,12,21]){
 box(wood,-56,1.94,z,13,.55,2);for(let x of [-62,-59,-55])cyl(wood,x,1.45,z,.31,3.42);
}
for(let [x,z,c] of [[-62,7,red],[-61,17,blue],[-46,39,gold],[-126,-24,teal]]){
 ball(c,x,.52,z,2.1,1.35,4.38);ball(white,x,1,z,2.15,1,4.42);ball(wood,x,1.59,z,1.8,.54,3.64);cyl(navy,x,5.2,z,.106,7.4);
 for(let i=0;i<12;i++){let w=(12-i)*.23;box(white,x,2.6+i*.5,z+w/2+.15,.11,.51,w);box(c,x,2.6+i*.5,z-w*.43-.17,.11,.51,w*.86)}
}
for(let x of [-81,-87]){bar(gold,[x,4.4,49],[x,6.77,59],.11);for(let z of [49,54,59])cyl(navy,x,3.62+(z-49)*.24,z,.12,1.61)}
for(let x of [-128,-31]){let z=x===-128?-74:69;rock(0x947661,x,0,z,9,4,8);cyl(0x78c54a,x,3.35,z,6.1,.83);for(let j=0;j<5;j++)cyl(j%2?red:white,x,5.2+j*3,z,3.25-j*.22,3);cyl(navy,x,18.8,z,3.25,.57);cyl(gold,x,20.4,z,1.86,2.8);put('cone',red,x,22.82,z,3,2.56,3);ball(gold,x,24.27,z,.42,.52,.42)}
// One east-facing gateway. The boundary is its outer edge.
for(let s of [-1,1]){let z=joint.z+s*6.45;cyl(red,-59,8,z,.63,10);for(let h of [3.6,4.6,11.8])cyl(gold,-59,h,z,.81,.42);lantern(-60,10.4,z-s*1.45)}
box(red,-59,12,-59,2,1.1,17);box(teal,-59,13,-59,2.55,1.08,15);for(let i=-10;i<=10;i++){let h=13.5+Math.pow(Math.abs(i)/10,5)*1.47;for(let s of [-1,1])box(i%2?0xff9923:gold,-59+s*.91,h,-59+i,2.36,.52,1.05,0,0,-s*.46);box(red,-59,h+.72,-59+i,.45,.38,1.05)}
for(let i=0;i<23;i++){let z=-62+i*5.6,x=-105-4*Math.sin(i);cyl(red,x,.3,z,.59,.86);cyl(white,x,.85,z,.42,.37);ring(0xa4f6ff,x,.05,z,1.4)}
})();

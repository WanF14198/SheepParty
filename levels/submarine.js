'use strict';

function buildSubmarine({models, layout}) {
  const {gold, white, navy, box, ball, cyl, ring, bar, pi} = models;
  const X = layout.deckX;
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
  for(let x of [X+3,X-3]){bar(gold,[x,4.4,49],[x,6.77,59],.11);for(let z of [49,54,59])cyl(navy,x,3.62+(z-49)*.24,z,.12,1.61)}
}

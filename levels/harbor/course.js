'use strict';
// Distances along the continuous pier. Both the overview and simulation use these cells.
const HarborCourse=window.HarborCourse=(()=>{
 const boards=[25,59],fans=[88,105,122],swings=[147,164,181],doors=[361,382,403];
 const boardAt=s=>boards.findIndex(c=>Math.abs(c-s)<15);
 const honey=s=>s>=196&&s<268, narrow=s=>s>135&&s<190;
 const rise=s=>.24*Math.max(0,Math.min(60,s-280));
 const rows=[],cells=[],pitch=Math.sqrt(12);
 for(let j=0;j<24;j++){
  const row=[];rows.push(row);
  for(let k=-5;k<=4;k++){
   const x=(k+(j%2)*.5)*pitch;
   if(Math.abs(x)>16)continue;
   // Leave continuous routes on both sides of centre, with staggered missing edge cells.
   const hole=Math.abs(x)>13&&j>0&&j<23&&(j*11+k*7+31)%13<2;
   const c={x,s:197.5+j*3,hole,id:cells.length};row.push(c);cells.push(c);
  }
 }
 function cellAt(s,x){
  if(!honey(s))return;
  const j=Math.floor((s-196)/3);
  for(let r=Math.max(0,j-1);r<=Math.min(23,j+1);r++){
   const c=rows[r][Math.round(x/pitch-(r%2)*.5)+4+r%2];if(!c)continue;
   const dx=Math.abs(x-c.x),ds=Math.abs(s-c.s);
   if(dx<=pitch/2+1e-7&&ds+dx/Math.sqrt(3)<=2.000001)return c;
  }
  // The wooden landing fills the scalloped ends of the first and last rows.
 }
 return {boards,boardAt,fans,swings,doors,honey,narrow,rise,cells,cellAt,obstacles:6};
})();

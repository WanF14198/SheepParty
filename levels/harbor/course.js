'use strict';
// Distances along the continuous pier. Both the overview and simulation use these cells.
const HarborCourse=window.HarborCourse=(()=>{
 const boards=[24,48],axes=[-6.5,6.5],halfWidth=18,halfLength=11,fans=[88,105,122],swings=[147,164,181],doors=[361,382,403];
 const boardAt=s=>boards.findIndex(c=>Math.abs(c-s)<halfLength);
 const channel=s=>s>=35&&s<=37;
 const honey=s=>s>=196&&s<268, narrow=s=>s>135&&s<190;
 const rise=s=>.24*Math.max(0,Math.min(60,s-280));
 const hexRadius=2.4,pitch=Math.sqrt(3)*hexRadius,stride=1.5*hexRadius;
 const rows=[],cells=[];
 for(let j=0;j<20;j++){
  const row=[];rows.push(row);
  for(let k=-4;k<=3;k++){
   const x=(k+(j%2)*.5)*pitch;
   if(Math.abs(x)>16)continue;
   const c={x,s:196+(j+.5)*stride,id:cells.length,hole:false};row.push(c);cells.push(c);
  }
 }
 // Always leave a full row between cuts. Never remove both forward neighbours.
 function honeyLayout(random){
  const live=cells.map(c=>({...c,breakAt:0,back:0}));
  for(let j=2+Math.floor(random()*2);j<19;j+=2){
   const pool=rows[j].slice();
   for(let n=2+Math.floor(random()*2);n&&pool.length;n--){
    const c=pool[Math.floor(random()*pool.length)];live[c.id].hole=true;
    for(let i=pool.length-1;i>=0;i--)if(Math.abs(pool[i].x-c.x)<pitch*1.1)pool.splice(i,1);
   }
  }
  return live;
 }
 // Test the nearest supporting face, not the nearest centre (which may be a hole).
 function cellAt(s,x,live=cells,foot=0){
  if(!honey(s))return;
  const j=Math.floor((s-196)/stride),limit=pitch/2+foot+1e-7;
  let best,dist=Infinity;
  for(let r=Math.max(0,j-1);r<=Math.min(rows.length-1,j+1);r++)for(const ref of rows[r]){
   const c=live[ref.id],dx=Math.abs(x-c.x),ds=Math.abs(s-c.s);
   if(c.hole||c.back||dx>limit||dx*.5+ds*Math.sqrt(.75)>limit)continue;
   const d=dx*dx+ds*ds;if(d<dist){dist=d;best=c}
  }
  return best;
 }
 // +x = bow, -x = propeller/stern. s = layout.walk.startZ - worldZ.
 const rescueWater=Object.freeze({s:-23,vortexX:-35.4,gripOffset:1.04,lane:18.6,radius:4.2,
  x0:-31.2,x1:-24.35,x2:-17.65,landingEnd:-18.45,landingHalf:2.2,ladderOffset:4.65,y0:-.45,y1:5.49});
 function onLanding(x,s){
  const w=rescueWater;
  return x>=w.x1&&x<=w.landingEnd&&Math.abs(s-w.s+w.ladderOffset)<=w.landingHalf+1e-7;
 }
 function crestProgress(frame){
  const u=Math.min(1,Math.max(0,(frame-1)/45));return u*u*(3-2*u);
 }
 // Sample once per splash, then travel by distance rather than by curve parameter.
 // The three cubic arcs share tangents at the side current and vortex entrance.
 function drift(x,s,stream=0){
  const w=rescueWater,k=s<w.s?-1:1,lane=w.s+k*(w.lane+stream*1.35),foot=w.s-w.ladderOffset;
  const path=[{x,s,d:0}];
  function arc(b,c,e){
   const a=path.at(-1);
   for(let i=1;i<=32;i++){
    const u=i/32,v=1-u,at=(start,j)=>start*v**3+3*b[j]*v*v*u+3*c[j]*v*u*u+e[j]*u**3;
    const prev=path.at(-1),x=at(a.x,0),s=at(a.s,1);
    path.push({x,s,d:prev.d+Math.hypot(x-prev.x,s-prev.s)});
   }
  }
  const dx=x+22;
  arc([x-dx*.16,lane],[-22+dx*.55,lane],[-22,lane]);
  const bend=foot+k*w.radius;
  arc([-29.4,lane],[w.vortexX-stream,bend+.55*(lane-bend)],[w.vortexX-stream,bend]);
  arc([w.vortexX-stream,foot+k*1.9],[w.x0-2.3,foot],[w.x0,foot]);
  const length=path.at(-1).d;
  function point(d){
   let lo=0,hi=path.length-1;
   while(hi-lo>1){const m=(lo+hi)>>1;if(path[m].d<d)lo=m;else hi=m}
   const a=path[lo],b=path[hi],u=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d)));
   return {x:a.x+(b.x-a.x)*u,s:a.s+(b.s-a.s)*u};
  }
  return {length,point};
 }

 const hillTypes=[
  {kind:'football',r:1.62},
  {kind:'basketball',r:1.34},
  {kind:'dumbbell',r:1.15,plateX:1.48,plateHalf:.47,gripHalf:1.05,gripR:.23}
 ];
 const hillCount=6,hillSpan=68,hillSpeed=8.6,hillNormal=Math.hypot(1,.24);
 const fadeHill=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
 function hillPose(i,t,o={}){
  const d=t*hillSpeed+i*hillSpan/hillCount,cycle=Math.floor(d/hillSpan),u=d-cycle*hillSpan;
  const type=hillTypes[i%hillTypes.length],seed=i*2.4+cycle*2.16;
  const phase=u*2.25/hillSpeed+i*.91;
  const hop=(u/hillSpeed/1.14+i*.29)%1;
  const ball=type.kind==='basketball',weight=type.kind==='dumbbell';
  const scale=fadeHill(u/3)*fadeHill((hillSpan-u)/3);
  const s=344-u,x=(ball?2.6:weight?6.5:6)*Math.sin(seed)+(ball?4.25*Math.sin(phase):0);
  const lift=ball?3.05*4*hop*(1-hop)*scale:0;
  o.type=type;o.x=x;o.s=s;o.scale=scale;o.lift=lift;
  o.y=3+rise(s)+type.r*scale*(s>280&&s<340?hillNormal:1)+lift;
  o.vx=ball?4.25*2.25*Math.cos(phase):0;
  o.roll=(u+Math.max(0,Math.min(60,u-4))*(hillNormal-1))/type.r;
  o.bank=ball?-4.25*Math.sin(phase)/type.r:0;
  return o;
 }
 return {drift,rescueWater,onLanding,crestProgress,axes,halfWidth,halfLength,channel,boards,boardAt,fans,swings,doors,honey,narrow,rise,cells,hexRadius,honeyLayout,cellAt,obstacles:hillCount,hillPose};
})();

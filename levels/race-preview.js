'use strict';

// B 区静态样板。路径为单程，以弧长定位，+l 在行驶方向右侧。数值均为临时场景单位。
// 将中心线、宽度与标记独立于布景，方便替换美术或单独检查近路。
function createCoastCourse(T, joint) {
  const {clamp, smoothstep} = T.MathUtils;
  const v = (x,z) => new T.Vector2(x,z);
  function path(start) {
    const curve = new T.CurvePath(), marks = {};
    let head=start, length=0;
    function add(label, segment) {
      curve.add(segment);
      head=segment.getPoint(1);
      length+=segment.getLength();
      marks[label]=length;
    }
    function bend(label, x1,z1,x2,z2,x,z) {
      add(label, new T.CubicBezierCurve(head,v(x1,z1),v(x2,z2),v(x,z)));
    }
    function line(label,x,z) { add(label,new T.LineCurve(head,v(x,z))); }
    function sample(width, height) {
      // Compute one table for all the ribbons, rails, vehicle poses and decorations.
      const count=Math.ceil(length*3);
      const points=Array.from({length:count+1}, (_,i)=>curve.getPoint(i/count));
      function at(s,l=0,h=0) {
        s=clamp(s,0,length);
        const u=s/length*count, k=Math.min(count-1,Math.floor(u)), f=u-k;
        const p=points[k], q=points[k+1], a=points[Math.max(0,k-1)], b=points[Math.min(k+2,count)];
        // Interpolate the two sample tangents so an offset car never snaps at a cell boundary.
        const dx=(q.x-a.x)*(1-f)+(b.x-p.x)*f, dz=(q.y-a.y)*(1-f)+(b.y-p.y)*f;
        const yaw=-Math.atan2(dz,dx);
        return {x:p.x+(q.x-p.x)*f+l*Math.sin(yaw), y:height(s)+h,
                z:p.y+(q.y-p.y)*f+l*Math.cos(yaw), yaw};
      }
      return {at,width,marks,length};
    }
    return {line,bend,sample,marks};
  }

  const route=path(v(joint.x,joint.z));
  route.line('grid',-27,-59);
  route.line('start',-18.5,-59);
  route.line('town',-9,-59);
  route.bend('square',-.72,-59, 6,-52.28, 6,-44);
  route.bend('shops',6,-35.72, -.72,-29, -9,-29);
  route.bend('port',-18.94,-29, -27,-20.94, -27,-11);
  route.bend('lanterns',-27,-1.06, -18.94,7, -9,7);
  route.bend('climb',6,7, 16,2, 24,-11);
  route.line('fork',38,-33.75);
  route.bend('cape',46,-46.75, 51,-56, 64,-56);
  route.bend('ocean',77,-56, 87,-45, 87,-32);
  route.bend('south',87,-17, 84,-7, 84,10);
  route.bend('return',84,21.6, 74.6,31, 63,31);
  route.line('join',36,31);
  route.line('bay',16,31);
  route.bend('palm',7.16,31, 0,38.16, 0,47);
  route.bend('sprint',0,55.84, 7.16,63, 16,63);
  route.line('finish',71,63);
  route.line('end',94,63);

  const m=route.marks;
  const main=route.sample(
    s=>7+3.8*smoothstep(s,0,16)-3.4*smoothstep(s,m.start+3,m.town+11),
    s=>3+(joint.y-3)*(1-smoothstep(s,0,14))+
      5.6*(smoothstep(s,m.fork+7,m.cape+13)-smoothstep(s,m.ocean+9,m.return+11))
  );
  // Both ends of the garden path share the asphalt edges. The ramp faces south.
  const a=main.at(m.fork,7.4), b=main.at(m.join,7.4);
  const garden=path(v(a.x,a.z));
  garden.bend('ramp',a.x+9.5,a.z+5.85, 53,-20, 53,-10);
  garden.line('landing',53,6);
  garden.bend('exit',53,16, 36,13.6, b.x,b.z);
  const g=garden.marks;
  const cut=garden.sample(
    s=>3.5+1.4*(1-smoothstep(s,0,6)+smoothstep(s,g.exit-6,g.exit)),
    s=>3+1.9*smoothstep(s,g.ramp-8,g.ramp)+.30*smoothstep(s,g.ramp-1,g.ramp)
          -2.2*smoothstep(s,g.ramp,g.landing)
  );
  const boosts=[[m.lanterns+15,0],[m.fork-13,-2.6],[m.south+12,1.7],[m.palm,0]];
  const coins=[[m.square+5,2],[m.port-7,-2.6],[m.climb-13,0],[m.cape-5,2.7],
               [m.ocean+16,-2.5],[m.return+7,2.3],[m.sprint-9,2.5]];
  const items=[m.shops+6,m.climb-17,m.cape+16,m.bay+5,m.finish-14];
  return {main,cut,boosts,coins,items};
}

function buildRace({models:m, T, scene, layout}) {
  const course=createCoastCourse(T, layout.joint);
  // The B-side test entry draws moving karts and pickups in this same world.
  const live=typeof SheepRace!=='undefined' && SheepRace.playable;
  const {main,cut,boosts,coins,items}=course, k=main.marks, g=cut.marks;
  const {box,put,cyl,rock,ball,bar,palm,tree,house,lantern,pi,tau,
    navy,white,red,gold,teal,wood,rnd,pick}=m;
  const stone=0xf4d3a0, cream=0xffedbb, ink=0x243453, sea=0x17cfd3;

  // Unique road and terrain faces go into one vertex-colour mesh. Repeated
  // scenery is instanced via the shared geometry factory at the end of main.js.
  const xyz=[], rgb=[], tint=new T.Color();
  function tri(color,a,b,c) {
    tint.set(color);
    for(const p of [a,b,c]) {
      xyz.push(p.x,p.y,p.z);
      rgb.push(tint.r,tint.g,tint.b);
    }
  }
  function quad(color,a,b,c,d) {tri(color,a,b,c);tri(color,a,c,d)}
  function surface(name) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.receiveShadow=true;
    mesh.name=name;
    scene.add(mesh);
  }

  function polygon(points,y,color,base,wall) {
    const ps=points.map(([x,z])=>({x,y,z}));
    const faces=T.ShapeUtils.triangulateShape(points.map(([x,z])=>new T.Vector2(x,z)),[]);
    for(const [i,j,l] of faces) tri(color,ps[l],ps[j],ps[i]);
    if(base===undefined)return;
    ps.forEach((p,i)=>{
      const q=ps[(i+1)%ps.length];
      quad(wall,p,q,{...q,y:base},{...p,y:base});
    });
  }
  function ribbon(from,to,left,right,color,step=.82) {
    const n=Math.ceil((to-from)/step);
    let a=left(from),b=right(from);
    for(let i=1;i<=n;i++) {
      const s=from+(to-from)*i/n, c=left(s),d=right(s);
      quad(typeof color==='function'?color(i,s):color,a,b,d,c);
      a=c;b=d;
    }
  }
  function strip(road,from,to,lo,hi,h,color) {
    ribbon(from,to,s=>road.at(s,lo,h),s=>road.at(s,hi,h),color);
  }

  function coast() {
    const rim=[[-57,-67],[-47,-76],[-40,-84],[-24,-87],[4,-86],[26,-82],[38,-77],[60,-76],
      [78,-72],[93,-59],[101,-48],[103,-29],[101,-10],[102,9],[98,22],[88,33],[83,39],
      [102,40],[111,47],[114,61],[111,77],[100,86],[68,89],[41,86],[14,87],[-4,81],[-14,69],
      [-18,50],[-24,38],[-38,27],[-47,14],[-49,0],[-47,-18],[-48,-35],[-44,-41],[-57,-51]];
    function offset(p,d) {
      const r=Math.hypot(p[0]-26,p[1]);
      return [p[0]+d*(p[0]-26)/r,p[1]+d*p[1]/r];
    }
    polygon(rim.map(p=>offset(p,4.5)),.67,0xffdb8c,-1.4,0xe7ad6c);
    polygon(rim,2.93,0x93ce50,.64,0xac855a);
    for(let i=0;i<rim.length;i++){
      const [x,z]=rim[i], [u,v]=rim[(i+1)%rim.length];
      if(x===-57 && u===-57)continue;
      const n=Math.ceil(Math.hypot(u-x,v-z)/3.6);
      for(let j=0;j<n;j++){
        const f=j/n, a=x+(u-x)*f, b=z+(v-z)*f;
        if(a< -48 && b> -70 && b< -49)continue;
        const [sx,sz]=offset([a,b],4.4);
        const height=1.3+rnd()*1.2;
        rock(pick([0x937462,0xa48b6c,0x866659]),a,.45,b,2.5,height,2.6,j);
        rock(pick([0x73b53c,0x83bf46,0x96cf56]),a,2.46,b,2.7,.76+rnd()*.4,2.7,j);
        if(j%3===0)rock(0xffe2a0,sx,.22,sz,2.18,.61,1.86,j);
        if(j%4===2 && (a>90 || b>80 || b< -77)) {
          const [rx,rz]=offset([a,b],6+rnd()*4);
          rock(0xa18165,rx,0,rz,1.7,1+rnd()*1.6,1.85,j);
        }
      }
    }
    // West quay and market square, flush with the boards.
    const paving=[[-57,-66],[-40,-81],[0,-80],[29,-75],[42,-61],[34,-35],[15,-7],
      [0,13],[-21,21],[-35,17],[-44,7],[-44,-33],[-41,-42],[-57,-52]];
    polygon(paving,2.969,0xeac69e,.69,0xa58667);
    for(const side of [-1,1]) {
      ribbon(2,k.climb-5,s=>main.at(s,side*(main.width(s)+.65),-.018),
        s=>main.at(s,side*(main.width(s)+2.56),-.018),i=>i%2?0xffdfb6:0xfbd7aa,1.7);
    }
    // Short forecourt: keep the 14-wide mouth of the boardwalk clear.
    for(const sign of [-1,1]) {
      for(const x of [-52,-48,-44]) {
        const z=-59+sign*(8.8+(52+x)*.55);
        cyl(wood,x,3.67,z,.23,1.48);
        cyl(gold,x,4.4,z,.27,.15);
        if(x< -44)bar(cream,[x,4.04,z],[x+4,4.04,z+sign*2.2],.1);
      }
    }
    // Tableland under the elevated cape. Vary the profile along the outside edge.
    for(let s=k.fork+9;s<k.return+7;s+=2.85) {
      const outer=main.at(s,-10.8-rnd()*.79);
      const {x,y,z}=outer;
      rock(pick([0x987363,0xa58470,0xba946d]),x,1.47,z,4.16,y-1.76,3.9,s);
      rock(pick([0x74b940,0x8ebf37,0x71ad40]),x,y-1.01,z,3.65,1.08,3.78,s);
      if(s>k.fork+23 && s<k.south+9) {
        const inner=main.at(s,12.24);
        rock(0x94735a,inner.x,2.27,inner.z,3.91,y-2.8,4.1,s);
        rock(0x75b536,inner.x,y-1.56,inner.z,3.93,1.4,3.64,s);
      }
    }
    for(const side of [-1,1]) {
      const edge=s=>main.at(s,side*8.25,-.03);
      ribbon(k.fork+6,k.return+13,edge,s=>({...edge(s),y:2.72}),0xb69374);
    }
  }

  function roadDeck() {
    const end=main.length-12;
    // Fill the last half-plank seam with the road edge. Keep the course origin at the gate.
    const lip=.018/2, gate=layout.joint;
    box(0x465265,gate.x-lip/2,gate.y-.04,gate.z,lip,.08,main.width(0)*2);
    ribbon(0,main.length,s=>main.at(s,-main.width(s)),s=>main.at(s,main.width(s)),0x465265);
    for(const side of [-1,1]) {
      const edge=(w,h)=>s=>main.at(s,side*(main.width(s)+w),h);
      // Keep the garden junctions open, including the shoulder lines.
      const parts=side===1?[[.6,k.fork-5],[k.fork+5,k.join-5],[k.join+5,end]]:[[.6,end]];
      for(const [a,b] of parts) {
        ribbon(a,b,edge(-.56,.032),edge(-.38,.032),white);
        ribbon(a,b,edge(-.04,.061),edge(.9,.061),
          i=>i%2?red:white,1.98);
        ribbon(a,b,edge(.9,.061),edge(.9,-.062),
          i=>i%2?0xb93c2f:0xdfcfb4,1.98);
      }
    }
    for(let s=k.town-2;s<k.finish-3;s+=6.25) {
      if(boosts.some(([at,l])=>Math.abs(l)<2 && Math.abs(s-at)<5))continue;
      strip(main,s,s+2.8,-.105,.105,.046,0xe4e7df);
    }

    // Metal rails, reflectors and turn boards also follow the height of the road.
    function rail(lo,hi,side) {
      const n=Math.ceil((hi-lo)/3.9);
      let last;
      for(let i=0;i<=n;i++) {
        const s=lo+i*(hi-lo)/n;
        const p=main.at(s,side*(main.width(s)+1.31));
        box(navy,p.x,p.y+.53,p.z,.22,1.48,.24,p.yaw);
        box(i%3?white:gold,p.x,p.y+1.32,p.z,.26,.19,.26,p.yaw);
        if(last) {
          const angle=-Math.atan2(p.z-last.z,p.x-last.x), len=Math.hypot(p.z-last.z,p.x-last.x);
          const grade=Math.atan2(p.y-last.y,len);
          for(const [h,w,c] of [[.86,.51,0x536980],[1.11,.12,0xcddce0]])
            box(c,(p.x+last.x)/2,(p.y+last.y)/2+h,(p.z+last.z)/2,Math.hypot(len,p.y-last.y)+.1,w,.28,angle,0,grade);
        }
        last=p;
      }
    }
    rail(k.lanterns-3,k.climb+9,-1);
    rail(k.climb+14,k.return+4,-1);
    rail(k.fork+10,k.south,1);
    rail(k.return+12,k.bay+15,-1);
    rail(k.palm-7,k.sprint+6,-1);
    function turns(center,side) {
      for(const s of [center-4,center,center+4]){
        const at=(l,h)=>main.at(s,side*l,h);
        for(const [c,l,w,h] of [[gold,9.94,3.67,1.94],[navy,9.78,3.43,1.7]]){
          const p=at(l,2.27);
          box(c,p.x,p.y,p.z,w,h,.18,p.yaw);
        }
        const p=at(9.65,2.27);
        for(const dir of [-1,1]) {
          const dx=-.26;
          box(white,p.x+dx*Math.cos(p.yaw),p.y+.33*dir,p.z-dx*Math.sin(p.yaw),1.26,.31,.15,p.yaw,0,-dir*.62);
        }
        const q=at(9.95,.64);
        box(navy,q.x,q.y,q.z,.21,1.47,.23,q.yaw);
      }
    }
    turns(k.cape,-1);turns(k.south+14,-1);turns(k.palm,-1);
  }

  function arrows(road,s,l,w,orange=false) {
    const size=orange?3:2.7;
    const accent=orange?0xff9015:0x03cffc;
    const end=orange?0xffef73:0x6fffff;
    strip(road,s-size,s+size,l-w,l+w,.047,ink);
    strip(road,s-size+.09,s+size-.09,l-w+.11,l+w-.11,.064,accent);
    for(const side of [-1,1]){
      const a=l+side*(w-.31);
      strip(road,s-size+.18,s+size-.18,a-.075,a+.075,.09,end);
      for(let j=-1;j<=1;j++){
        const mid=s+j*1.49, corner=l+side*(w-.47);
        quad(j===0?white:end,road.at(mid+.84,l,.114),road.at(mid-.18,corner,.114),
          road.at(mid-.94,corner,.114),road.at(mid+.08,l,.114));
      }
    }
  }

  function garden() {
    // Narrow stone lane with a real gap over the lily pond.
    const ramp=g.ramp, land=g.landing-3;
    for(const [from,to] of [[0,ramp],[land,g.exit]]) {
      const boundary=(side,h,pad=0)=>s=>cut.at(s,side*(cut.width(s)+pad),h);
      ribbon(from,to,boundary(-1,0),boundary(1,0),
        i=>i%2?0xe7b467:0xf3c781,.94);
      for(const side of [-1,1]){
        ribbon(from,to,boundary(side,.1),boundary(side,.1,-.32),cream);
        ribbon(from,to,boundary(side,.1),s=>({...boundary(side,0)(s),y:2.88}),wood);
        for(let s=from+2;s<to-1;s+=2.35){
          const p=cut.at(s,side*(cut.width(s)+.27));
          box(wood,p.x,p.y+.35,p.z,.3,1.22,.33,p.yaw);
          box(gold,p.x,p.y+.96,p.z,.34,.13,.37,p.yaw);
        }
      }
    }
    box(wood,53,4.02,-10,7.06,2.35,.16);
    arrows(cut,ramp-3.4,0,3.12,true);
    arrows(cut,land+3.1,0,2.7);
    for(const [r,y,c] of [[10.9,2.996,cream],[10.35,3.026,sea],[9.41,3.042,0x14bce2]]) {
      cyl(c,53,y-.13,-3,r,.26);
    }
    for(let j=0;j<26;j++){
      const a=tau*j/26,dx=Math.sin(a),dz=Math.cos(a);
      if(Math.abs(dx)<.5)continue;
      rock(pick([0x97ad96,0xccae8f,0x87bb45]),53+dx*10.6,3,-3+dz*10.6,1.67,1.02,1.42,a);
      if(j%2===0)cyl(0x80ce59,53+dx*7.9,3.074,-3+dz*7.9,1.13,.05);
    }
    for(let j=0;j<22;j++)
      box(0x92fbef,46+rnd()*14,3.069,-8+rnd()*11,.25+rnd(),.025,.093);
    for(const side of [-1,1]){
      const x=53+side*3.9;
      for(const z of [-10.6,3.8]){
        cyl(navy,x,4.91,z,.14,4.24);
        box(gold,x,6.38,z,.073,1.15,1.73);
        box(red,x,6.39,z,.09,.81,1.4);
      }
    }
    if(!live)for(let i=0;i<5;i++)coin(cut,ramp+1+i*2.65,0,1.28+Math.sin(i*pi/4)*2.73);
  }

  function coin(road,s,l,h=1.36) {
    const {x,y,z,yaw}=road.at(s,l,h);
    const a=yaw+.24;
    cyl(0xe58214,x,y,z,.86,.27,a,0,pi/2);
    cyl(0xffd527,x,y,z,.78,.294,a,0,pi/2);
    // A raised star facing the approaching driver.
    const point=(u,v,d)=>({x:x+u*Math.sin(a)-d*Math.cos(a),y:y+v,z:z+u*Math.cos(a)+d*Math.sin(a)});
    const center=point(0,0,.18),points=[];
    for(let i=0;i<10;i++){
      const r=i%2?.26:.57;
      points.push(point(r*Math.sin(pi*i/5),r*Math.cos(pi*i/5),.16));
    }
    for(let i=0;i<10;i++)tri(i%2?cream:white,center,points[i],points[(i+1)%10]);
  }

  function pickups() {
    for(const [s,l] of boosts)arrows(main,s,l,3.26);
    if(live)return;
    for(const [s,l] of coins)for(let i=0;i<4;i++)coin(main,s+3.38*i,l);
    for(const s of items)for(const l of [-4.2,0,4.2]){
      const {x,y,z,yaw}=main.at(s,l,1.72);
      const a=yaw+.21, c=l<0?0x19bdec:l>0?0xff7651:0x9953f5;
      // Static markers for future pickups. Keep them clear of the path surface.
      box(cream,x,y,z,1.84,1.84,1.84,a);
      box(c,x,y,z,1.90,1.63,1.63,a);
      box(c,x,y,z,1.63,1.90,1.63,a);
      box(c,x,y,z,1.63,1.63,1.90,a);
      const mark=(u,v,w,h)=>box(white,x-.975*Math.cos(a)+u*Math.sin(a),y+v,
        z+.975*Math.sin(a)+u*Math.cos(a),.025,h,w,a);
      mark(-.28,.32,.21,.29);mark(0,.5,.72,.21);mark(.28,.26,.21,.47);
      mark(.13,.013,.51,.18);mark(0,-.14,.22,.26);mark(0,-.49,.225,.22);
    }
  }

  function town() {
    // Two shop fronts face the grid, the other two follow the outside of the S.
    for(const x of [-35,-24.5,-14,-3.5,7])house(x,-77,0);
    for(const x of [-28.7,-17.4])house(x,-43.1,0);
    for(const z of [-26,-15,-4,7])house(-41.8,z,pi/2);
    for(const [x,z,a] of [[-32.5,14.7,2.45],[-22,20,2.94],[-11,23,pi],[-.4,21,pi],
      [16,-71,-.32],[27.2,-69,-.18],[38,-66,-.67], [6.35,-15,-.35],[15.3,-26,2.15]])
      house(x,z,a);

    // Fountain court. Concentric paving and low kerbs leave sight lines into the turn.
    const x=24,z=-48.5;
    for(const [r,h,c] of [[11,.045,0xcf9474],[10.7,.07,stone],[9.1,.09,cream],[8.8,.11,stone],
      [6.6,.22,cream],[5.65,.45,0xce8c66],[5.39,.79,white],[4.91,.83,sea],
      [1.11,1.95,cream],[2.92,2.12,white],[2.62,2.18,0x45cbff],[.42,2.77,cream]])
      cyl(c,x,2.91+h*.5,z,r,h);
    for(let i=0;i<8;i++){
      const a=tau*i/8,c=Math.cos(a),s=Math.sin(a);
      for(let j=0;j<4;j++){
        const t=j/4, u=(j+1)/4;
        const spray=f=>[x+c*(2.45+1.53*f),5.16+f*(1.18-2.49*f),z+s*(2.45+1.53*f)];
        bar(0x8cecf2,spray(t),spray(u),.081);
      }
      rock(0x9df7ff,x+c*3.99,3.87,z+s*3.99,.48,.32,.52,a);
    }
    ball(0x7becfe,x,6.35,z,.5,1.57,.5);
    for(let j=0;j<5;j++)rock(white,x+Math.sin(j*2.5),6.78+Math.sin(j)*.53,z+Math.cos(j*2.5),.16,.22,.16,j);

    // Lantern festoons follow the inside of the bend, not the centre of the street.
    function garland(a,b,n) {
      const at=f=>[a[0]+(b[0]-a[0])*f,9.24-1.32*4*f*(1-f),a[1]+(b[1]-a[1])*f];
      for(const [u,v] of [a,b]){
        cyl(navy,u,6.09,v,.156,6.6);
        cyl(gold,u,9.41,v,.238,.28);
      }
      for(let i=0;i<n;i++){
        bar(wood,at(i/n),at((i+1)/n),.046);
        const [u,h,v]=at((i+.5)/n);
        lantern(u,h-.81,v);
      }
    }
    garland([-39,-71.8],[-20,-72.4],6);
    garland([-21,-36.8],[-7,-38.9],5);
    garland([-36.8,-14.3],[-34.25,.3],5);
    garland([-26.6,11.9],[-10,16.7],6);
    garland([3,-7.3],[14.6,-17],5);
    for(const [a,b] of [[-46,-71.5],[-34,-45.9],[-36.9,-23],[-10.1,-18],
        [7.7,-26.4],[16,-57.5],[32,-56.7],[-5,17.6],[21,18],[31,44],[68,43],[75,78]]){
      cyl(navy,a,5.73,b,.123,5.6);
      cyl(teal,a,3.46,b,.26,1.04);
      cyl(navy,a,8.22,b,.52,.22);
      box(0xffed9d,a,8.78,b,.77,.92,.77,pi/4);
      put('cone',navy,a,9.57,b,.92,.79,.92);
      cyl(gold,a,10.02,b,.13,.19);
    }
  }

  function gardens() {
    const leaf=[0x75bf34,0x47a943,0x8bca30], blossom=[0xff8cb2,0xffa7b3,0xff7592];
    const patches=[
      [39,5,4.7,6.7],[29,11,4.8,6.1],[26,17,4.5,3],[66,11,6.3,4.2],
      [69,-5,3.4,7],[63,-23,4.3,6],[55,-35,2.1,2.43],[56,19.5,5.4,2.25],
      [5,-70,3.4,.97],[-4,-8,3.8,1.55],[4,19,1.34,3.4],[15,47,4.4,2.9],
      [37,80,5.2,2.1],[89,43,7,2.52],[86,82,5,1.72],[72,-75,7,3]
    ];
    for(const [x,z,w,d] of patches) {
      rock(0x6caf38,x,2.95,z,w,.73,d);
      for(let j=0;j<10;j++){
        const a=j*2.4,r=Math.sqrt(j/10);
        const u=x+Math.sin(a)*w*r, v=z+Math.cos(a)*d*r;
        rock(pick(leaf),u,3.52,v,1.41,.76,1.36,a);
        rock(pick([0xf74c66,white,gold,0xffa7cf]),u,4.14,v,.45,.46,.48,a);
      }
    }
    // Row of raised beds along the edge of the shortcut.
    for(let i=0;i<4;i++) {
      const a=-.89, x=21.8+i*4.33,z=9.75-i*5.48;
      box(0xa56536,x,3.08,z,6.1,.39,3.65,-a);
      box(wood,x,3.285,z,5.78,.055,3.29,-a);
      for(let u=-2;u<=2;u+=1.39)for(const v of [-.77,.77]){
        const px=x+u*Math.cos(a)-v*Math.sin(a),pz=z+u*Math.sin(a)+v*Math.cos(a);
        rock(pick(leaf),px,3.64,pz,.72,.61,.72,u);
        rock(i%2?0xff8817:gold,px,4.14,pz,.3,.34,.31,v);
      }
    }
    for(const [x,z] of [[-5.8,-44],[-13,-14],[-3,-13],[17.6,-38.7],[28,-61],[-33,-35],
        [10,-67],[-29,22],[-9,33],[16,19],[38,-11],[66,-36],[63,-16],[62,17],
        [25,47],[52,45],[97,44],[15,77],[76,82]])tree(x,z,pick(blossom));
    for(const [x,z] of [[-43,-74],[-39,-44],[-30,30],[-14,41],[-13,55],[-3,67],
        [14,82],[22,78],[46,82],[66,79],[99,78],[107,49],[93,33],
        [51,-69],[88,-58],[100,11],[45,-62],[1.4,-5.45],[59,-28],[69,3]])palm(x,z);
    for(const [x,z] of [[-6,-80],[1,-80],[31,-76],[53,-71],[76,-65],[94,-50],[99,-38],
        [99,-22],[97,-12],[97,3],[93,22],[73,43],[85,44],[102,77],[94,80],
        [58,81],[8,78],[-11,65],[-19,42],[55,19],[61.5,7.3],[69,-14],[58,-36],
        [60,-38],[35,-4],[42,-18],[65,-30],[64,-27],[70,15],[-4,-17]])
      tree(x,z,pick(leaf));
  }

  // Race-day bunting, fork signs and trackside planters.
  function dressing() {
    const flags=[0xff5145,0xffc735,0x0dcba9,white,0x228cea,0xff7287];
    function bunting(x,z0,z1,y,count) {
      const point=t=>({x,y:y-1.32*4*t*(1-t),z:z0+t*(z1-z0)});
      for(const z of [z0,z1]){
        box(navy,x,(3+y)*.5,z,.16,y-2.72,.16);
        cyl(gold,x,y+.19,z,.24,.39);
      }
      for(let j=0;j<count;j++){
        const a=point(j/count), b=point((j+1)/count);
        const c=point((j+.5)/count), d=point((j+.83)/count);
        quad(navy,a,b,{...b,y:b.y-.075},{...a,y:a.y-.075});
        tri(flags[j%6],point((j+.17)/count),d,{...c,y:c.y-1.25});
      }
    }
    bunting(-37.1,-71.3,-46.85,12,17);
    bunting(20,53.1,72.9,11.9,14);
    bunting(82,49.3,76.7,13,19);

    // A single arrow and twin ramps distinguish the fast line from the cliff.
    const sign=main.at(k.fork+7,9.46);
    const facing=main.at(k.fork).yaw;
    function board(color,u,v,z,w,h,d,roll=0){
      box(color,sign.x+u*Math.cos(facing)+z*Math.sin(facing),sign.y+v,
        sign.z-u*Math.sin(facing)+z*Math.cos(facing),w,h,d,facing,roll);
    }
    board(wood,0,1.56,0,.31,3.78,.38);
    board(gold,0,3.62,0,.32,2.86,5.3);
    board(ink,-.187,3.62,0,.18,2.53,4.92);
    for(let j=0;j<2;j++)for(const t of [-1,1])
      board(0x4bfff0,-.33,3.62+t*.435,1.08-j*2.03,.14,.4,1.47,t*.70);
    for(const [x,z,a] of [[-10.5,-45,0],[33,-51,1.1],[12,45,.5],[23.5,47,0],[72,80,0],
      [90,46,0],[100,79,-.2],[17,74,0],[-20,28,.2],[-39,-29,pi/2]]) {
      box(0xcf9b6a,x,3.31,z,5.24,.78,1.75,a);
      box(cream,x,3.72,z,5.43,.18,1.92,a);
      box(0x51ac42,x,4,z,5,.57,1.56,a);
      for(let j=-2;j<=2;j++)rock(pick([white,red,gold]),x+j*Math.cos(a),4.4,z-j*Math.sin(a),.42,.42,.42,j);
    }
  }


  coast();
  roadDeck();
  garden();
  town();
  gardens();
  pickups();
  dressing();
  drawGrid(m,live);
  drawFinish(m);
  surface('B • Seaside circuit');
}

function drawGrid(m,live) {
  const {box, put, cyl, pi, bar, navy, white, gold, red} = m;
  const soft = (...args) => put('soft', ...args);
  const ink = 0x17233d, tyre = 0x182033, steel = 0x93b2c1;
  const paint = [0xff5147, 0x28a6f7, 0xffbb1c, 0x9c61f3, 0x00c583, 0xff72aa, 0xff792c, 0x36dfdf];
  const sides = [-1, 1], line = -18.5, center = -59;

  // Local +X is the nose. These empty karts are replaceable scale references.
  function kart(x, z, color) {
    const shell = (c, u, h, v, w, b, d, pitch = 0) =>
      soft(c, x + u, 3 + h, z + v, w, b, d, 0, 0, pitch);
    shell(ink, 0, .29, 0, 2.87, .19, 1.41);
    shell(color, -.03, .46, 0, 2.73, .3, 1.19);
    shell(ink, -.14, .63, 0, 1.32, .18, .9);
    shell(ink, -.65, .91, 0, .23, .94, .9, .16);
    shell(color, -.79, .99, 0, .16, .87, .94, .16);
    shell(white, -.72, 1.35, 0, .24, .16, .62, .16);
    shell(color, .92, .68, 0, .97, .35, 1.19, -.2);
    shell(white, .93, .859, 0, .94, .025, .24, -.2);
    shell(white, 1.406, .596, 0, .03, .31, .24, -.2);
    shell(color, 1.396, .374, 0, .34, .24, 1.64);
    shell(ink, 1.521, .307, 0, .12, .095, 1.58);
    bar(steel, [x + .6, 3.62, z], [x + .244, 3.959, z], .063);
    put('ring', ink, x + .244, 3.959, z, .243, .243, .52, pi / 2, -.76);
    shell(ink, .244, .96, 0, .08, .081, .455);
    shell(gold, .244, .96, 0, .098, .106, .13);
    shell(color, -1.247, 1.083, 0, .407, .11, 1.78, -.18);
    shell(white, -1.349, 1.163, 0, .119, .019, 1.76, -.18);
    shell(ink, -1.35, .47, 0, .33, .29, 1.12);
    for (const side of sides) {
      for (const axle of [-.97, .975]) {
        const rim = (c, v, r, w) => cyl(c, x + axle, 3.361, z + side * v, r, w, 0, pi / 2);
        rim(tyre, .805, .36, .365);
        rim(color, .992, .24, .021);
        rim(ink, 1.005, .182, .015);
        rim(steel, 1.017, .102, .015);
      }
      shell(color, -.016, .537, side * .717, 1.2, .39, .411);
      shell(white, 0, .489, side * .923, 1.12, .089, .025);
      shell(white, 1.407, .625, side * .409, .088, .133, .243);
      shell(ink, -1.155, .787, side * .45, .094, .52, .102, .25);
      shell(white, -1.257, 1.127, side * .87, .47, .225, .078, -.18);
      shell(0xff3038, -1.525, .52, side * .398, .04, .124, .24);
      for (const [c, u, r] of [[steel, -1.457, .117], [ink, -1.462, .076]]) {
        cyl(c, x + u, 3.703, z + side * .165, r, .198, 0, 0, pi / 2);
      }
    }
  }

  paint.forEach((color, i) => {
    const z = center + (i - 3.5) * 2.55;
    for (const s of sides) {
      box(white, -26.975, 3.035, z + s * 1.153, 3.95, .024, .087);
      box(white, -24.886, 3.035, z + s * .9365, .228, .024, .52);
    }
    box(color, -29.13, 3.035, z, .36, .024, 2.398);
    if(!live)kart(-27, z, color);
  });
  for (let i = 0; i < 28; i++) {
    for (let j = -1; j <= 1; j++) {
      box((i + j) % 2 ? white : ink, line + j * .73, 3.041, center + (i - 13.5) * .73, .73, .038, .73);
    }
  }

  // Open gantry with starting lights, above the sightline into the first turn.
  soft(navy, line, 9.25, center, .72, .73, 24.38);
  box(gold, line, 9.68, center, .48, .15, 24);
  for (const s of sides) {
    const z = center + s * 11.96;
    cyl(navy, line, 6.43, z, .29, 7.05);
    for (const h of [3.56, 8.98, 9.91]) cyl(gold, line, h, z, .417, .31);
    soft(red, line, 3.42, z, 1.47, .96, 1.39);
    bar(navy, [line, 7.3, z], [line, 9.32, z - s * 2.83], .14);
    for (let i = 0; i < 7; i++) {
      box(i % 2 ? white : red, line, 9.25, center + s * (4 + i * 1.072), .745, .58, 1.072);
    }
  }
  soft(gold, line, 9.01, center, .92, 1.925, 7.54);
  soft(ink, line, 9.01, center, 1.02, 1.65, 7.288);
  // In a rolling start the route is open as soon as each driver arrives.
  const lamp = live ? 0x20ed89 : 0xff3835;
  for (let i = -2; i <= 2; i++) {
    for (const [c, x, r] of [[0x486079, -.526, .607], [lamp, -.629, .46]]) {
      cyl(c, line + x, 9.01, center + i * 1.351, r, .16, 0, 0, pi / 2);
    }
    box(live ? 0xc2ffda : 0xff9586, line - .711, 9.23, center + i * 1.351, .018, .104, .344);
  }
}

function drawFinish(m) {
  const {box, put, cyl, ring, ball, bar, white, navy, gold, red, pink, teal, pi} = m;
  const soft = (...args) => put('soft', ...args);
  const black = 0x182339, blue = 0x1ea8dd;
  const colors = [red, gold, teal, pink, blue], sides = [-1, 1];
  const line = 71, mid = 63;

  function balloons(x, y, z, color) {
    for (const [u, v, h, c] of [[-.72, -.69, 4, color], [.87, .12, 4.39, pink], [-.41, .77, 5.97, gold]]) {
      bar(white, [x, y, z], [x + u, y + h, z + v], .032);
      ball(c, x + u, y + h, z + v, .947, 1.17, .947);
      put('cone', c, x + u, y + h - 1.16, z + v, .162, .335, .162);
    }
  }

  // The chequered stripe and gantry share their centre plane.
  for (let i = 0; i < 16; i++) {
    for (let j = -1; j <= 1; j++) {
      box((i + j) % 2 ? white : black, line + j * .9, 3.049, mid + (i - 7.5) * .9, .9, .05, .9);
    }
  }
  for (const s of sides) {
    const z = mid + 9 * s;
    soft(black, line, 8.07, z, 1.5, 10.3, 1.37);
    soft(red, line, 7.8, z, 1.58, 7.9, 1.46);
    soft(navy, line, 3.79, z, 2.81, 1.73, 1.98);
    for (const h of [4.69, 9.03, 12.99]) soft(gold, line, h, z, 1.91, .42, 1.78);
    for (const h of [5.55, 6.66, 7.77]) {
      for (const d of sides) box(white, line - .807, h, z + d * .24, .082, .28, .71, 0, d * .64);
    }
    cyl(navy, line, 14.37, z, .094, 3.08);
    ball(gold, line, 15.97, z, .21, .21, .21);
    for (let j = 0; j < 6; j++) {
      const w = Math.sin(j * 1.09);
      box(s === 1 ? red : teal, line + .34 * w, 14.86 - .055 * j, z + s * (.25 + .49 * j), .1, 1.68 - .152 * j, .65, .62 * s * Math.cos(j * 1.09));
    }
    balloons(line - .6, 3.31, z + 2.67 * s, blue);
  }
  soft(navy, line, 11.466, mid, 1.89, 3.346, 19.58);
  box(navy, line, 9.585, mid, 1.913, .425, 18.725);
  for (let j = 0; j < 20; j++) {
    const z = mid + (j - 9.5) * .925;
    for (let k = -1; k <= 1; k++) {
      box((k + j) % 2 ? white : black, line, 11.466 + k * .925, z, 1.936, .925, .925);
    }
    if (j > 0 && j < 19) box(white, line - .98, 9.577, z, .125, .195, .45);
  }
  for (const h of [9.893, 13.039]) soft(gold, line, h, mid, 2.077, .33, 19.94);
  // Winged gold cup against a dark enamel medallion, facing approaching karts.
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      soft(gold, line - 1.1, 11.29 + j * .71, mid + s * (2.85 + j * .39), .3, .52, 2.47 + .79 * j, 0, -.19 * s);
    }
  }
  cyl(gold, line - 1.01, 12.12, mid, 3.01, .73, 0, 0, pi / 2);
  cyl(navy, line - 1.39, 12.12, mid, 2.74, .13, 0, 0, pi / 2);
  for (const s of sides) ring(gold, line - 1.664, 12.7, mid + s * 1.103, .607, pi / 2, 0);
  put('pin', gold, line - 1.62, 12.981, mid, .438, 1.335, 1.19, 0, pi);
  ball(gold, line - 1.62, 12.369, mid, .365, .91, 1.00);
  cyl(gold, line - 1.73, 11.22, mid, .238, 1.28);
  soft(white, line - 1.734, 13.68, mid, .693, .22, 2.77);
  soft(gold, line - 1.73, 10.585, mid, .6, .365, 1.78);

  // Tiered stands with striped canopies. The spectator areas stay clear of the kerbs.
  for (const s of sides) {
    for (let bank = 0; bank < 3; bank++) {
      const x = 35.6 + 11.95 * bank, color = bank === 1 ? teal : red;
      for (let row = 0; row < 3; row++) {
        const z = mid + s * (10.915 + 1.586 * row), h = .91 + row * .823;
        box(navy, x, 3 + h / 2, z, 11.29, h, 1.58);
        box(white, x, 3 + h, z, 11.4, .15, 1.59);
        for (let i = -4; i <= 4; i++) {
          const c = row === 1 ? gold : color;
          box(c, x + i * 1.231, 3.255 + h, z, 1.085, .355, .938);
          box(c, x + i * 1.231, 3.679 + h, z + s * .457, 1.085, .735, .209, 0, s * .146);
        }
      }
      for (const d of sides) {
        const u = x + d * 5.355;
        cyl(navy, u, 5.99, mid + s * 14.992, .133, 6.05);
        bar(navy, [u, 7.68, mid + s * 14.992], [u, 9.48, mid + s * 11.65], .107);
      }
      for (let i = -5; i <= 5; i++) {
        const c = i % 2 ? color : white, u = x + 1.05 * i;
        box(c, u, 9.32, mid + s * 13.35, 1.05, .238, 4.21, s * .139);
        box(c, u, 9.32, mid + s * 11.317, 1.05, .54, .17);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = 31.1 + 2.991 * i, z = mid + 10.158 * s;
      box(i % 2 ? blue : navy, x, 3.728, z, 2.99, 1.53, .313);
      for (const d of sides) box(white, x, 3.78 + d * .224, z - .164 * s, .828, .239, .055, 0, 0, -d * .637);
    }
  }

  // A flush run-out onto the medal plaza. The three ranks read 2, 1, 3 from the road.
  cyl(gold, 94, 3.015, mid, 13, .17);
  cyl(0xffdc70, 94, 3.102, mid, 12.5, .036);
  for (let j = 0; j < 40; j++) {
    const a = j * 2.4, r = 5.54 + (j * 11 % 7);
    box(colors[j % 5], 94 - Math.abs(Math.cos(a) * r), 3.141, mid + Math.sin(a) * r, .65, .032, .291, a);
  }
  for (const [offset, rank, h, c] of [[-4.75, 2, 2.93, blue], [0, 1, 4.02, red], [4.75, 3, 2.45, teal]]) {
    const z = mid + offset, y = 3.12 + h / 2;
    box(navy, 99, y, z, 4.36, h, 4.7);
    box(c, 96.82, y, z, .17, h - .465, 4.3);
    box(gold, 99, y + h / 2, z, 4.65, .33, 4.69);
    if (rank === 1) {
      box(white, 96.69, y, z, .14, 2.24, .489);
      box(white, 96.69, y + .769, z - .35, .14, .417, .75, 0, -.549);
      box(white, 96.69, y - 1.056, z, .14, .31, 1.328);
    } else {
      for (const k of [-1, 0, 1]) box(white, 96.69, y + k * .709, z, .14, .31, 1.34);
      for (const k of sides) box(white, 96.69, y + k * .359, z + (rank === 2 ? k : 1) * .53, .14, .63, .29);
      balloons(100.5, 3.12, z + offset * .795, red);
    }
  }
}

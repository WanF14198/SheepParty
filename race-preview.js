// Removable scenic proxy only. No vehicle, collision or race logic.
(()=>{
const outline=[[-57,-69],[-39,-80],[-8,-86],[35,-85],[69,-80],[91,-72],[104,-49],[102,-9],[104,33],[113,62],[99,84],[63,88],[8,85],[-13,72],[-17,47],[-28,34],[-43,26],[-53,6],[-53,-23],[-46,-41],[-57,-49]];
function island(scale,y,depth,color){const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2((x-25)*scale,-z*scale)));const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});g.rotateX(-pi/2);const m=new T.Mesh(g,new T.MeshLambertMaterial({color}));m.position.set(25,y-depth,0);m.receiveShadow=true;scene.add(m)}
island(1.052,.65,2,0xffdc88);island(1,2.94,2.42,0x95ce4c);
for(let i=0;i<outline.length;i++){let [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];for(let j=0;j<10;j++){let a=x+(u-x)*j/10,b=z+(v-z)*j/10;if(a<-49&&b<-47&&b>-71)continue;let h=a>85&&b<35?4+rnd()*6:1.3+rnd()*1.5;rock(0x987968,a,.4,b,3,h,3,j);rock(0x75bd45,a,h+.19,b,3,.8,3,j)}}
const pts=[[joint.x,joint.z],[-36,-59],[-12,-59],[2,-55],[6,-42],[-3,-32],[-22,-23],[-25,-8],[-13,4],[10,3],[30,-12],[57,-55],[72,-58],[83,-47],[79,-20],[78,18],[69,30],[46,31],[16,31],[4,39],[4,53],[14,62],[41,63],[88,63]];
const path=new T.CatmullRomCurve3(pts.map(([x,z])=>new V(x,3,z))), steps=540;
const points=path.getSpacedPoints(steps),normals=points.map((p,i)=>{let t=path.getTangentAt(i/steps);return new V(-t.z,0,t.x)});
function at(i,w,h){let p=points[i].clone().addScaledVector(normals[i],w);p.y+=h;return p}
function strip(lo,hi,h,c,start=0,end=steps){let p=[],idx=[];for(let i=start;i<=end;i++){for(let w of [lo,hi])p.push(...at(i,w,h).toArray());let j=2*(i-start);if(i<end)idx.push(j,j+1,j+2,j+2,j+1,j+3)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();let m=new T.Mesh(g,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));m.receiveShadow=true;scene.add(m)}
strip(-9.4,9.4,-.035,0xe3c695);strip(-8,8,0,0x48556a);
for(let s of [-1,1]){strip(s*7.35,s*7.54,.03,white);strip(s*8,s*8.84,.045,white);let verts=[];for(let i=0;i<steps;i+=6){for(let j=i;j<i+3;j++){for(let [k,w] of [[0,8],[0,8.84],[1,8],[1,8],[0,8.84],[1,8.84]])verts.push(...at(j+k,w*s,.064).toArray())}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();scene.add(new T.Mesh(g,new T.MeshLambertMaterial({color:red,side:T.DoubleSide})))}
for(let i=62;i<steps-26;i+=7){let p=points[i],n=normals[i],a=Math.atan2(n.x,n.z);box(white,p.x,3.045,p.z,2.85,.03,.2,a);if(i%35===6){for(let j of [-1,1]){let q=at(i,10*j,0);cyl(navy,q.x,5.1,q.z,.14,4.4);ball(white,q.x,7.45,q.z,.5,.65,.5)}}}
for(let x of [-17,76])for(let i=0;i<16;i++)for(let j=0;j<3;j++)box((i+j)%2?white:navy,x+j,3.07,(x<0?-59:63)+i-7.5,1,.09,1);
for(let i=0;i<8;i++){let z=-66+i*2;box(gold,-27,3.06,z,3,.08,1.66);box(navy,-27.25,3.12,z,2.55,.05,1.38)}
for(let z of [54,72]){cyl(red,78,8,z,.59,10);cyl(gold,78,12,z,.85,.7)}
for(let i=-10;i<=10;i++)for(let j=0;j<3;j++)box((i+j)%2?white:navy,78,12+j,63+i,1.1,1,1);
function house(x,z,a){let h=6+rnd()*5,c=pick([0xee593b,0x297ba1,0x008888,0xf58b27]),wall=pick([0xffcd79,0xffede0,0xff976d,0x94e3cd]);function block(col,u,y,v,w,b,d,r=0){box(col,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,b,d,a,r)}
 block(wall,0,3+h/2,0,8,h,7);block(wood,0,3.3,0,8.3,.65,7.3);block(white,0,h+3,0,8.7,.6,7.6);
 for(let s of [-1,1]){block(c,0,h+4,s*2.1,9.55,.58,5,s*.5);block(wood,0,h+2.82,s*4.22,9.7,.35,.33);for(let u of [-2.6,0,2.6]){block(white,u,h+1.1,s*3.54,1.73,2.38,.17);block(navy,u,h+1.1,s*3.66,1.41,2,.14);block(white,u,h+1.1,s*3.76,.12,2,.1)}}
 block(c,0,h+5.29,0,9.88,.46,.53);block(wood,0,5,3.54,6,4,.25);block(navy,0,5,3.73,5.42,3.57,.16);for(let i=-4;i<=4;i++)block(i%2?white:c,i*.88,6.88,4.5,.88,.28,2.3,.32);lantern(x+3.6*Math.sin(a)+3.4*Math.cos(a),6,z+3.6*Math.cos(a)-3.4*Math.sin(a))}
for(let x=-37;x<21;x+=10)house(x,-75,0);
for(let z=-32;z<13;z+=11)house(-42,z,pi/2);
for(let x=-19;x<10;x+=11)house(x,20,pi);
for(let x=-31;x<-10;x+=10)house(x,-43,pi);
for(let x=22;x<=63;x+=10)house(x,46,0);
for(let [x,z] of [[-39,-46],[-42,-72],[-30,16],[-36,23],[-7,36],[19,75],[37,77],[92,46],[96,69],[47,-72],[76,-74],[94,-20]])palm(x,z);
for(let [x,z] of [[-9,-14],[2,-18],[14,-25],[23,-39],[12,-66],[31,-67],[43,16],[65,10],[62,-22],[34,18],[14,17],[54,75],[92,-34],[-7,64]])tree(x,z,0xff92b3);
for(let i=0;i<94;i++){let x=-48+rnd()*144,z=-78+rnd()*156;if(points.some(p=>(p.x-x)**2+(p.z-z)**2<202)||x<12||z>38||z< -65)continue;tree(x,z,pick([0x49a945,0x85bf32,0x348b56]))}
// Fountain square and garden shortcut.
for(let [r,y,c] of [[8,3,0xf3cd9e],[5,3.45,white],[4.48,3.62,0x4acfee],[1,4.4,white],[2.6,5.56,white],[2.27,5.72,blue]])cyl(c,24,y,-53,r,.55);ball(0x77e3ff,24,6.8,-53,.68,1.35,.68);
for(let i=0;i<13;i++){let a=i*tau/13;rock(0x66bc34,51+13*Math.cos(a),3.55,2+9*Math.sin(a),3,1.55,2.36,a);for(let j=0;j<5;j++)ball(pick([pink,gold,white]),51+13*Math.cos(a)+rnd(),5,2+9*Math.sin(a)+rnd(),.4,.39,.4)}
for(let x of [24,34,44,54,64]){box(wood,x,4,78,9,.6,3);box(gold,x,5,80,9,.65,3)}
})();

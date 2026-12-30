'use strict';
// B 区试车用车壳。沿用羊羊飞车的独立车轮和烤漆分组，驾驶员可以单独替换。
(function (R,T) {
const schemes=[
  [0xf53132,0x981628,0xfff9e6,0xffbf14],
  [0x269aff,0x1a397b,0xebffff,0x95faff],
  [0xffba14,0xc24f10,0xfffee4,0x0e957f],
  [0x9053ff,0x5723a2,0xffeaff,0xffcf2f],
  [0x00c986,0x087353,0xfffbe0,0xfcdb33],
  [0xff5b9b,0xb41467,0xffeff4,0x93e5f9],
  [0xff711a,0xad3621,0xfff4e7,0xffe260],
  [0x0cdad6,0x007e92,0xf7fff9,0xfd4e58]
];
const metal = new T.MeshPhongMaterial({vertexColors:true,shininess:40,specular:0x353039});
const luminous = new T.MeshBasicMaterial({vertexColors:true});
const pi = Math.PI, both = [-1,1];
const rubber=0x221e2c, black=0x121121, trim=0x423b50, chrome=0xc5d2e2, gold=0xffbf33;
const boxGeo = new T.BoxGeometry();
const wheelCache = new Map();

// Bake local primitives into an indexed vertex-colour mesh for each moving part.
function batch(parent,material) {
  const p=[], n=[], c=[], ix=[];
  const temp=new T.Vector3(), m=new T.Matrix4(), normal=new T.Matrix3(), tint=new T.Color();
  function add(geo,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    tint.set(color);
    m.makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(temp.set(w,h,d)).setPosition(x,y,z);
    normal.getNormalMatrix(m);
    const base = p.length/3, a=geo.attributes;
    for(let j=0;j<a.position.count;j++){
      temp.fromBufferAttribute(a.position,j).applyMatrix4(m);
      p.push(temp.x,temp.y,temp.z);
      temp.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();
      n.push(temp.x,temp.y,temp.z);
      c.push(tint.r,tint.g,tint.b);
    }
    for(const k of geo.index.array) ix.push(base+k);
  }
  function box(color,...args){add(boxGeo,color,...args)}
  function cyl(color,x,y,z,r,h,rx=0,rz=0,top=r,segments=12){
    add(new T.CylinderGeometry(top,r,h,segments),color,x,y,z,1,1,1,rx,0,rz);
  }
  function ring(color,x,y,z,r,thick,rx=0,ry=0,count=16){
    add(new T.TorusGeometry(r,thick,6,count),color,x,y,z,1,1,1,rx,ry);
  }
  function round(color,x,y,z,w,h,d,r,rx=0,ry=0,rz=0){
    r=Math.min(r,w*.49,h*.49,d*.49);
    const geo=new T.BoxGeometry(w,h,d,3,3,3), a=geo.attributes;
    const core=new T.Vector3(w/2-r,h/2-r,d/2-r), lo=core.clone().negate();
    const v=new T.Vector3(), q=v.clone();
    for(let j=0;j<a.position.count;j++){
      v.fromBufferAttribute(a.position,j);
      // Keep the central quadrilateral flat for painted stripes.
      if (Math.abs(v.x)<w*.4) v.x=Math.sign(v.x)*core.x;
      if (Math.abs(v.y)<h*.4) v.y=Math.sign(v.y)*core.y;
      if (Math.abs(v.z)<d*.4) v.z=Math.sign(v.z)*core.z;
      q.copy(v).clamp(lo,core);
      v.sub(q).normalize();
      a.normal.setXYZ(j,v.x,v.y,v.z);
      v.multiplyScalar(r).add(q);
      a.position.setXYZ(j,v.x,v.y,v.z);
    }
    add(geo,color,x,y,z,1,1,1,rx,ry,rz)
  }
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [key,val] of [['position',p],['normal',n],['color',c]]) geo.setAttribute(key,new T.Float32BufferAttribute(val,3));
    geo.setIndex(ix);
    const mesh=new T.Mesh(geo,material);
    parent.add(mesh);return mesh;
  }
  return {box,cyl,round,ring,finish}
}

function tire(color,accent,back) {
  const key=color+':'+back;
  if(wheelCache.has(key))return new T.Mesh(wheelCache.get(key),metal);
  const b=batch(new T.Group(),metal);
  const r=back ? .345 : .298,w=back ? .366 : .31;
  b.cyl(rubber,0,0,0,r,w,0,pi/2,r,20);
  for(const s of both){
    b.ring(rubber,s*(w/2-.028),0,0,r-.044,.044,0,pi/2,20);
    b.ring(black,s*w*.23,0,0,r-.008,.008,0,pi/2,20);
  }
  const x=w/2;
  b.cyl(black,x+.006,0,0,r*.76,.02,0,pi/2,r*.76,20);
  b.ring(accent,x+.022,0,0,r*.73,.018,0,pi/2);
  b.ring(trim,x+.018,0,0,r*.56,.019,0,pi/2);
  b.cyl(color,x+.033,0,0,.099,.058,0,pi/2);
  b.cyl(chrome,x+.067,0,0,.056,.021,0,pi/2,.056,6);
  for(let j=0;j<6;j++){
    let a=j*pi/3;
    b.box(color,x+.032,.139*Math.cos(a),.139*Math.sin(a),.028,.14,.046,a+.21);
    b.box(0x35313e,0,(r-.005)*Math.cos(a),(r-.005)*Math.sin(a),w*.61,.01,.06,a);
  }
  const mesh=b.finish();wheelCache.set(key,mesh.geometry);return mesh
}

// Raised racing number on the spoiler. Segments project toward the chase camera.
function raceNo(b,id,color) {
  const patterns=['bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg'];
  const strokes=[[0,.059,.08,.023],[.034,.029,.023,.063],[.034,-.029,.023,.063],
    [0,-.059,.08,.023],[-.034,-.029,.023,.063],[-.034,.029,.023,.063],[0,0,.08,.023]];
  for(const letter of patterns[id]){
    const [x,y,w,h]=strokes[letter.charCodeAt(0)-97];
    b.box(color,x+y*.2-(id===0?.034:0),1.025+y,1.364,w,h,.01,0,0,-.12)
  }
  if(!id)b.box(color,-.019,1.076,1.364,.056,.024,.01,0,0,.48);
}

function bodywork(root,id){
  const [red,deep,white,accent]=schemes[id];
  const b=batch(root,metal), led=batch(root,luminous);
  b.round(black,0,.251,.01,1.37,.24,2.53,.092);
  b.round(red,0,.454,.04,1.32,.366,1.96,.124);
  b.round(black,0,.634,.02,1.09,.135,1.16,.065);
  b.round(trim,0,.79,.42,.83,.47,.185,.086,-.14);
  b.round(black,0,.806,.44,.7,.446,.182,.082,-.14);
  b.round(deep,0,.61,.895,1.19,.36,.72,.123);
  b.round(red,0,.718,.856,1.24,.27,.764,.107);
  b.round(red,0,.49,-.907,1.16,.355,.969,.136,-.137);
  b.round(black,0,.235,-1.276,1.53,.112,.305,.05);
  b.round(red,0,.338,-1.312,1.57,.164,.232,.073);
  b.box(accent,0,.268,-1.432,1.47,.036,.029);
  b.round(black,0,.412,1.191,1.37,.405,.25,.087);
  b.round(deep,0,.643,1.193,1.35,.205,.187,.065);
  b.round(black,0,.666,1.265,1.28,.159,.11,.046);
  b.round(black,0,1.003,1.152,1.914,.093,.41,.035,-.119);
  b.round(red,0,1.064,1.154,1.911,.102,.412,.04,-.119);
  b.box(white,0,1.117,1.154,.251,.009,.407,-.119);
  b.box(black,0,1.025,1.341,.238,.167,.036);
  raceNo(led,id,white);
  for(const s of both){
    b.round(red,s*.686,.411,.015,.371,.426,1.059,.124);
    b.round(deep,s*.786,.327,.055,.242,.225,1.056,.096);
    b.box(accent,s*.895,.342,.041,.031,.057,.893);
    b.box(white,s*.793,.591,.017,.059,.047,.882);
    b.box(white,s*.101,.665,-.971,.123,.019,.779,-.137);
    b.box(accent,s*.195,.665,-.971,.028,.018,.773,-.137);
    b.box(white,s*.101,.855,.865,.123,.014,.65);
    b.box(accent,s*.195,.855,.865,.028,.014,.65);
    b.round(black,s*.411,.454,-1.366,.313,.13,.083,.041);
    led.box(0xfff6bd,s*.418,.456,-1.416,.248,.062,.015);
    b.box(black,s*.458,.889,1.059,.093,.362,.154,.38);
    b.box(accent,s*.458,.896,1.127,.058,.321,.038,.38);
    b.round(deep,s*.927,1.043,1.142,.081,.237,.509,.038,-.119);
    b.box(accent,s*.928,1.162,1.142,.061,.021,.452,-.119);
    b.box(accent,s*.176,1.117,1.154,.042,.009,.407,-.119);
    b.box(white,s*.353,1.047,1.361,.367,.025,.014);
    b.box(accent,s*.649,1.047,1.361,.193,.025,.014);
    for(let j=0;j<3;j++){
      led.box(0xff2443,s*(.261+j*.13),.668,1.326,.101,.097,.017,0,0,-s*.27);
      led.box(0xffbfb2,s*(.259+j*.13),.691,1.337,.091,.022,.008,0,0,-s*.27);
    }
    b.cyl(trim,s*.43,.39,1.303,.162,.223,pi/2,0,.14,16);
    b.ring(chrome,s*.43,.39,1.407,.129,.024);
    b.cyl(black,s*.43,.39,1.413,.116,.013,pi/2);
    b.ring(0xe86a29,s*.43,.39,1.422,.071,.011);
    b.box(trim,s*.141,.305,1.303,.039,.167,.105,.32);
    b.box(red,s*.425,.702,-.41,.124,.144,.21,-.172);
  }
  b.ring(black,0,1.058,-.342,.296,.041,-.44);
  b.cyl(accent,0,1.052,-.342,.079,.06,pi/2);
  b.box(trim,0,1.049,-.342,.55,.045,.039);
  b.cyl(black,0,.884,-.396,.047,.377,.31);
  b.finish();led.finish();
}


const glow=new T.MeshBasicMaterial({color:0x29d6ff,transparent:true,opacity:.84,depthWrite:false});
const core=new T.MeshBasicMaterial({color:0xfffede});
const jetGeo=new T.ConeGeometry(1,1,9);
R.makeKart=function(T,i,driver){
  const root=new T.Group(), cabin=new T.Group(), racer=new T.Group();
  root.name='Kart '+(i+1);
  root.add(cabin);cabin.add(racer);
  racer.position.set(0,.705,.066);
  racer.add(driver.root);driver.root.scale.setScalar(.86);
  bodywork(cabin,i);
  const flames=new T.Group();
  cabin.add(flames);flames.position.set(0,.39,1.405);
  for(const side of both){
    for(const [mat,length,radius] of [[glow,1.93,.148],[core,1.28,.102]]){
      const cone=new T.Mesh(jetGeo,mat);
      cone.rotation.x=pi/2;cone.scale.set(radius,length,radius);cone.position.set(side*.43,0,length/2);
      flames.add(cone);
    }
  }
  const wheels=[];
  for(const back of [true,false])for(const side of both){
    const pivot=new T.Group(), r=back ? .345 : .298;
    pivot.position.set(side*(back ? .787 : .795),r,back ? .855 : -.902);
    root.add(pivot);
    const wheel=tire(schemes[i][0],schemes[i][3],back);
    if(side<0)wheel.rotation.y=pi;
    pivot.add(wheel);wheels.push({pivot,wheel,r,back,side});
  }

  let spin=0;
  function update(dt,speed,steer,drifting,boost,t){
    flames.visible=Boolean(boost);
    flames.scale.z=1+Math.sin(t*47)*.21;
    spin=(spin+speed*dt)%100000;
    for(const {pivot,wheel,r,back} of wheels){
      pivot.rotation.y=back?0:(drifting ? .43 : -.35)*steer;
      wheel.rotation.x=-spin/r;
    }
    const turn=steer*Math.min(1,speed/11);
    const bob=Math.sin(t*15+i)*.009*Math.min(speed/18,1);
    cabin.position.y=bob;
    cabin.rotation.z=turn*(drifting ? .056 : .029);
    cabin.rotation.x=boost ? .035 : 0;
    driver.update(t,'drive',steer);
    racer.rotation.z=-turn*(drifting ? .243 : .156);
    racer.rotation.y=-steer*.28;
    racer.rotation.x=(boost?-.098:-.018)+.021*Math.sin(t*5.3+i);

  }
  update(0,0,0,false,false,0);
  return {root,update,driver,seat:racer};
};
})(window.SheepRace=window.SheepRace||{},THREE);

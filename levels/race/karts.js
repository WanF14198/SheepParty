'use strict';
// B 区八个车位。每个车位的车身、轮胎和喷口保持不变，乘员可单独更换。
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
const wheelCache = new Map(), bodyCache = new Map();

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
  function ring(color,x,y,z,r,thick,rx=0,ry=0,count=12){
    add(new T.TorusGeometry(r,thick,5,count),color,x,y,z,1,1,1,rx,ry);
  }
  // Five-point badge facing the chase camera.
  function star(color,x,y,z,r,rx=0){
    const geo=new T.BufferGeometry(),pos=[0,0,.23],tri=[];
    for(let k=0;k<10;k++){
      const a=k*pi/5,scale=k%2 ? .54 : 1;
      pos.push(-Math.sin(a)*scale,Math.cos(a)*scale,0);
      tri.push(0,k+1,(k+1)%10+1);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(tri);geo.computeVertexNormals();
    add(geo,color,x,y,z,r,r,r,rx);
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
  return {box,cyl,round,ring,star,finish}
}

function tire(id,back) {
  const [color,,,accent]=schemes[id],knobby=id===1||id===5;
  const key=id+':'+back;
  if(wheelCache.has(key))return new T.Mesh(wheelCache.get(key),metal);
  const b=batch(new T.Group(),metal);
  const r=back ? .345 : .298,w=back ? .366 : .31;
  b.cyl(rubber,0,0,0,r,w,0,pi/2,r,16);
  if(knobby)for(let k=0;k<12;k++){
    const a=k*pi/6;
    b.box(trim,0,r*Math.cos(a),r*Math.sin(a),w*1.02,.061,.104,a,0,k%2 ? .14 : -.14);
  }
  const x=w/2;
  b.cyl(black,x+.006,0,0,r*.76,.02,0,pi/2,r*.76,16);
  b.ring(accent,x+.022,0,0,r*.73,.021,0,pi/2,16);
  b.cyl(color,x+.033,0,0,.099,.058,0,pi/2);
  b.cyl(chrome,x+.067,0,0,.056,.021,0,pi/2,.056,6);
  for(let j=0;j<6;j++){
    let a=j*pi/3;
    b.box(color,x+.032,.139*Math.cos(a),.139*Math.sin(a),.028,.14,.046,a+.21);
    if(!knobby)b.box(0x35313e,0,(r-.005)*Math.cos(a),(r-.005)*Math.sin(a),w*.61,.01,.06,a);
  }
  const mesh=b.finish();wheelCache.set(key,mesh.geometry);return mesh
}

// Shared number plate below the signature rear attachment.
function raceNo(b,id,color) {
  const patterns=['bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg'];
  const strokes=[[0,.059,.08,.023],[.034,.029,.023,.063],[.034,-.029,.023,.063],
    [0,-.059,.08,.023],[-.034,-.029,.023,.063],[-.034,.029,.023,.063],[0,0,.08,.023]];
  for(const letter of patterns[id]){
    const [x,y,w,h]=strokes[letter.charCodeAt(0)-97];
    b.box(color,x+y*.2-(id===0?.034:0),.66+y,1.37,w,h,.01,0,0,-.12)
  }
  if(!id)b.box(color,-.019,.711,1.37,.056,.024,.01,0,0,.48);
}

// The silhouette above the rear axle is what remains visible in the chase view.
function detail(b,led,id){
  const [paint,deep,white,accent]=schemes[id];
  const stripe=(color,x,z,w,d,yaw=0)=>b.box(color,x,.674+.138*(z+.907),z,w,.013,d,-.137,yaw);
  if(id===0){ // Split aerofoil, swept side fins, gold flash down the bonnet.
    b.round(black,0,1,.99,.34,.18,.53,.07,-.27);
    b.round(paint,0,1.09,1.11,.33,.13,.48,.055,-.27);
    b.round(black,0,.433,-1.38,.499,.115,.064,.033);
    for(const s of both){
      stripe(white,s*.097,-.949,.122,.703);
      stripe(accent,s*.195,-.949,.045,.703);
      led.box(0xfff8c2,s*.453,.54,-1.316,.199,.027,.04,0,0,-s*.153);
      b.box(black,s*.456,.879,1.039,.084,.37,.18,.39);
      b.round(deep,s*.525,1.091,1.098,1.01,.135,.4,.052,-.18,s*.23,s*.19);
      b.round(paint,s*.525,1.16,1.103,1.01,.085,.42,.035,-.18,s*.23,s*.19);
      b.box(white,s*.536,1.182,1.297,.78,.034,.032,-.18,s*.23,s*.19);
      b.round(accent,s*.965,1.239,.997,.067,.298,.56,.031,-.38,s*.15,-s*.13);
      b.round(paint,s*.721,.598,-.826,.22,.176,.91,.08,-.19,-s*.21);
      b.box(white,s*.864,.461,-.021,.036,.056,.732,-.13);
    }
  }else if(id===1){ // Off-road truck with strapped-on spare and rally lights.
    b.round(deep,0,.597,-.969,1.388,.435,.944,.09);
    b.round(paint,0,.786,-.97,1.394,.129,.962,.057);
    b.box(black,0,.582,-1.445,.61,.271,.034);
    for(let k=-2;k<=2;k++)b.box(chrome,k*.115,.582,-1.465,.043,.211,.033);
    b.round(trim,0,.304,-1.385,1.706,.226,.23,.051);
    b.ring(accent,0,.291,-1.496,.075,.021);
    b.round(deep,0,.943,.93,1.29,.43,.53,.09);
    b.ring(rubber,0,1.108,1.215,.261,.126,0,0,16);
    b.cyl(trim,0,1.108,1.242,.224,.131,pi/2);
    b.cyl(chrome,0,1.108,1.315,.158,.058,pi/2);
    b.cyl(paint,0,1.108,1.351,.091,.043,pi/2,0,.082,6);
    for(let k=0;k<12;k++){
      const angle=k*pi/6;
      b.box(trim,.386*Math.sin(angle),1.108+.386*Math.cos(angle),1.215,.131,.051,.223,0,0,-angle);
    }
    for(const s of both){
      b.round(paint,s*.745,.929,.847,.514,.155,.88,.071);
      b.round(paint,s*.725,.806,-.89,.543,.145,.86,.068);
      b.cyl(black,s*.481,.592,-1.445,.152,.066,-pi/2);
      led.cyl(0xfffbb2,s*.481,.592,-1.49,.104,.031,-pi/2);
      b.box(white,s*.421,.852,-.962,.095,.014,.701);
      b.cyl(black,s*.501,1.066,.892,.054,.702,0,-s*.048);
      b.cyl(trim,s*.52,1.376,.896,.155,.157,pi/2);
      led.cyl(0xfff6aa,s*.52,1.376,.798,.116,.048,pi/2);
      b.box(chrome,s*.945,.441,.01,.133,.142,.838);
      b.box(white,s*.891,.561,.01,.033,.11,.826);
    }
  }else if(id===2){ // Compact open kart, padded crash bars and exposed engine.
    for(let j=0;j<8;j++)for(let k=0;k<2;k++){
      stripe((j+k)%2?white:black,(j-3.5)*.102,-.953+.103*k,.102,.103);
    }
    b.round(accent,0,.314,-1.397,1.762,.204,.152,.074);
    b.round(black,0,.941,.923,.578,.217,.389,.063);
    for(let j=0;j<4;j++)b.box(chrome,0,.887+j*.054,.984,.615,.022,.408);
    b.round(paint,0,.802,1.213,.873,.128,.143,.051);
    for(const s of both){
      b.round(accent,s*.884,.316,0,.141,.181,1.046,.067);
      b.round(paint,s*.784,.471,-.056,.271,.227,.897,.092);
      b.round(accent,s*.465,.914,.955,.194,.163,.392,.077);
      b.cyl(gold,s*.448,.708,.839,.046,.432);
    }
    for(let j=0;j<7;j++)for(let k=0;k<2;k++){
      b.box((j+k)%2?white:black,(j-3)*.109,.796+k*.054,1.29,.108,.054,.02);
    }
  }else if(id===3){ // Twin boosters share their origins with the exhaust VFX.
    for(const s of both){
      for(const j of [-1,0,1])stripe(j===0?white:accent,s*.164,-.957+j*.199,.371,.087,-s*.461);
      b.round(paint,s*.56,.413,-1.161,.153,.328,.656,.073,-.228,s*.139);
      const x=.693*s;
      b.cyl(deep,x,.99,.774,.294,.99,pi/2);
      b.cyl(white,x,.99,.741,.283,.74,pi/2);
      b.cyl(accent,x,.99,.25,.026,.277,pi/2,0,.286);
      b.cyl(paint,x,.99,.687,.299,.375,pi/2);
      b.cyl(black,x,.99,1.258,.216,.298,pi/2,0,.304);
      b.ring(accent,x,.99,1.395,.271,.041);
      led.cyl(0x3595ff,x,.99,1.405,.212,.028,pi/2);
      led.cyl(0xafffff,x,.99,1.424,.127,.016,pi/2);
      b.round(paint,x+s*.169,1.259,.86,.084,.495,.429,.035,-.471,0,-s*.26);
      b.box(white,s*.901,.475,.023,.05,.061,.815);
    }
    b.star(accent,0,.917,1.233,.164);
  }else if(id===4){ // Raised drift wing, chrome supports and asymmetric livery.
    stripe(white,.195,-.948,.135,.604,-.321);
    stripe(accent,.319,-.948,.042,.604,-.321);
    for(let k=0;k<3;k++)stripe(deep,-.211,-1.096+k*.114,.298,.059,-.211);
    b.round(deep,0,.21,-1.336,1.85,.102,.351,.045);
    b.round(black,0,1.312,1.116,2.017,.094,.341,.033,-.214);
    b.round(paint,0,1.381,1.109,2.013,.092,.367,.037,-.214);
    b.box(accent,0,1.4,1.301,1.87,.04,.032,-.214);
    for(const s of both){
      b.box(trim,s*.443,1.023,1.027,.085,.667,.133,.341,0,-s*.137);
      b.box(chrome,s*.447,1.029,1.099,.061,.637,.04,.341,0,-s*.137);
      b.round(deep,s*.951,1.333,1.082,.103,.348,.569,.043,-.324);
      b.box(accent,s*.95,1.503,1.048,.117,.035,.531,-.324);
      b.round(deep,s*.873,.234,.022,.263,.112,1.144,.046);
      for(let k=0;k<3;k++)b.box(k===0?accent:white,s*.877,.416,k*.194-.229,.067,.31,.092,.534);
    }
    for(let k=0;k<3;k++)b.box(k===2?accent:white,.17+k*.197,1.432,1.114,.113,.014,.354,-.214,-.26);
  }else if(id===5){ // Armoured ram, steel shoulder pads and spring-loaded bumper.
    b.round(paint,0,.733,-.929,1.16,.33,.825,.083,-.095);
    b.round(trim,0,.872,-1.048,.581,.181,.336,.052,-.11);
    for(let k=-1;k<=1;k++)b.box(chrome,k*.143,.86,-1.219,.069,.092,.032);
    b.round(trim,0,1.008,.956,1.49,.476,.611,.082);
    b.round(paint,0,1.174,.939,1.526,.205,.619,.073);
    b.round(black,0,.468,-1.379,1.967,.507,.266,.059);
    b.box(chrome,0,.614,-1.493,1.83,.083,.065);
    for(const s of both){
      b.round(deep,s*.751,.899,.879,.535,.264,.91,.102);
      b.round(paint,s*.766,.844,-.905,.541,.28,.856,.081);
      b.round(trim,s*.637,.47,-1.491,.239,.631,.139,.056);
      led.box(0x8ef6ff,s*.333,.484,-1.521,.311,.087,.042);
      b.round(paint,s*.764,1.123,.965,.232,.418,.551,.075);
      for(const k of [-1,0,1])b.cyl(chrome,s*.767,1.112+k*.138,1.245,.041,.051,pi/2,0,.041,6);
      for(const i of [0,1,2])b.box(i===1?gold:white,s*(.14+i*.165),.988,1.278,.098,.269,.034,0,0,-s*.43);
      b.round(trim,s*.871,.432,.004,.269,.371,.838,.067);
      for(const j of [-1,0,1])b.box(chrome,s*1.008,.472,.236*j,.026,.208,.104,.34);
    }
  }else if(id===6){ // Lucky chest, golden clasps and star pennants.
    b.cyl(deep,0,.655,-.949,.303,.077,-.137);
    b.ring(gold,0,.697,-.951,.251,.034,-pi/2-.137);
    led.star(0xfff4ab,0,.699,-.953,.222,-pi/2-.137);
    b.round(deep,0,1.052,.985,1.103,.456,.621,.076);
    b.round(paint,0,1.231,.997,1.127,.25,.641,.119);
    b.box(gold,0,1.128,1.307,1.098,.052,.061);
    b.cyl(0xc73f25,0,1.115,1.34,.243,.067,pi/2);
    b.ring(gold,0,1.115,1.384,.22,.032);
    led.star(0xffe654,0,1.115,1.389,.193);
    for(const s of both){
      b.round(gold,s*.427,1.098,.991,.109,.539,.681,.048);
      b.cyl(gold,s*.776,1.024,.836,.026,.856,0,-s*.296);
      b.cyl(gold,s*.894,1.42,.836,.035,.091,pi/2);
      for(const a of [0,pi]){
        b.star(accent,s*.894,1.42,.836,.191,a);
        led.star(0xfffcdc,s*.894,1.42,a===0 ? .872 : .8,.091,a);
      }
      b.round(gold,s*.735,.694,.875,.49,.203,.688,.081);
    }
  }else{ // Harbour runabout with side pontoons and a striped lifebuoy.
    b.round(white,0,.421,-1.247,1.685,.278,.543,.128);
    b.round(paint,0,.572,-1.216,1.591,.202,.532,.091);
    b.round(deep,0,.669,-.754,1.15,.21,.265,.084,-.36);
    b.box(accent,0,.668,-1.165,.189,.026,.49);
    b.round(white,0,.919,.999,1.461,.249,.566,.118);
    b.round(deep,0,1.019,1.002,1.409,.195,.486,.091);
    b.ring(white,0,1.093,1.235,.272,.098,0,0,24);
    for(const s of both){
      b.cyl(chrome,s*.418,.442,-1.515,.113,.043,-pi/2);
      led.cyl(0x84ebff,s*.418,.442,-1.54,.072,.033,-pi/2);
      b.round(paint,s*.731,.646,.872,.522,.22,.755,.102);
      b.round(white,s*.798,.409,.019,.415,.422,1.051,.2);
      b.box(deep,s*1.006,.417,.019,.016,.065,.662);
      b.round(accent,s*.274,1.092,1.235,.189,.157,.21,.072);
      b.round(accent,0,1.092+s*.274,1.235,.157,.189,.21,.072);
      b.cyl(chrome,s*.485,1.143,1.021,.031,.367);
      led.cyl(s===1?0x3eff92:0xff4155,s*.485,1.304,1.021,.078,.094);
    }
  }
}

function bodywork(root,id){
  if(bodyCache.has(id)){
    const [shell,lights]=bodyCache.get(id);
    root.add(new T.Mesh(shell,metal),new T.Mesh(lights,luminous));
    return;
  }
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
  b.box(black,0,.66,1.341,.238,.167,.036);
  raceNo(led,id,white);
  for(const s of both){
    if(id!==2&&id!==7){
      b.round(red,s*.686,.411,.015,.371,.426,1.059,.124);
      b.round(deep,s*.786,.327,.055,.242,.225,1.056,.096);
      b.box(accent,s*.895,.342,.041,.031,.057,.893);
    }
    if(id===0||id===4){
      b.box(white,s*.101,.855,.865,.123,.014,.65);
      b.box(accent,s*.195,.855,.865,.028,.014,.65);
    }
    if(id!==1&&id!==5&&id!==7){
      b.round(black,s*.411,.454,-1.366,.313,.13,.083,.041);
      led.box(0xfff6bd,s*.418,.456,-1.416,.248,.062,.015);
    }
    for(let j=0;j<3;j++){
      led.box(0xff2443,s*(.261+j*.13),.668,1.326,.101,.097,.017,0,0,-s*.27);
      led.box(0xffbfb2,s*(.259+j*.13),.691,1.337,.091,.022,.008,0,0,-s*.27);
    }
    if(id!==3){
      b.cyl(trim,s*.43,.39,1.303,.162,.223,pi/2,0,.14,16);
      b.ring(chrome,s*.43,.39,1.407,.129,.024);
      b.cyl(black,s*.43,.39,1.413,.116,.013,pi/2);
      b.ring(0xe86a29,s*.43,.39,1.422,.071,.011);
    }else led.box(0x5defff,s*.413,.401,1.316,.351,.047,.027);
    b.box(trim,s*.141,.305,1.303,.039,.167,.105,.32);
    b.box(red,s*.425,.702,-.41,.124,.144,.21,-.172);
  }
  b.ring(black,0,1.058,-.342,.296,.041,-.44);
  b.cyl(accent,0,1.052,-.342,.079,.06,pi/2);
  b.box(trim,0,1.049,-.342,.55,.045,.039);
  b.cyl(black,0,.884,-.396,.047,.377,.31);
  detail(b,led,id);
  // Cache only the geometries. Keeping a parented mesh would also retain its scene.
  bodyCache.set(id,[b.finish().geometry,led.finish().geometry]);
}


const glow=new T.MeshBasicMaterial({color:0x29d6ff,transparent:true,opacity:.84,depthWrite:false});
const core=new T.MeshBasicMaterial({color:0xfffede});
const jetGeo=new T.ConeGeometry(1,1,9);
R.makeKart=function(T,i,driver=null){
  const root=new T.Group(), cabin=new T.Group(), racer=new T.Group();
  root.name='Kart '+(i+1);
  root.add(cabin);cabin.add(racer);
  racer.position.set(0,.705,.066);
  let rider=null;
  function occupant(){
    // Another car or the garage turntable may already have taken the driver.
    return rider?.root.parent===racer?rider:null;
  }
  function setDriver(next){
    const old=occupant();
    if(old&&old!==next){
      racer.remove(old.root);
      old.root.scale.setScalar(1);
    }
    rider=next||null;
    if(!rider)return;
    const model=rider.root;
    if(model.parent!==racer)racer.add(model);
    model.position.set(0,0,0);
    model.rotation.set(0,0,0);
    model.scale.setScalar(.86);
    rider.update(0,'drive',0);
  }
  setDriver(driver);
  bodywork(cabin,i);
  const flames=new T.Group();
  const rocket=i===3;
  cabin.add(flames);flames.position.set(0,rocket ? .99 : .39,1.405);
  for(const side of both){
    for(const [mat,length,radius] of [[glow,1.93,.148],[core,1.28,.102]]){
      const cone=new T.Mesh(jetGeo,mat);
      const r=radius*(rocket?1.55:1);
      cone.rotation.x=pi/2;cone.scale.set(r,length,r);cone.position.set(side*(rocket ? .693 : .43),0,length/2);
      flames.add(cone);
    }
  }
  const wheels=[];
  for(const back of [true,false])for(const side of both){
    const scale=i===1 ? 1.18 : i===5 ? 1.1 : i===2 ? .89 : 1;
    const pivot=new T.Group(), r=((back ? .345 : .298)+(i===1||i===5 ? .031 : 0))*scale;
    pivot.position.set(side*(back ? .787 : .795),r,back ? .855 : -.902);
    root.add(pivot);
    const wheel=tire(i,back);
    wheel.scale.set(1,scale,scale);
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
    occupant()?.update(t,'drive',steer);
    racer.rotation.z=-turn*(drifting ? .243 : .156);
    racer.rotation.y=-steer*.28;
    racer.rotation.x=(boost?-.098:-.018)+.021*Math.sin(t*5.3+i);

  }
  update(0,0,0,false,false,0);
  return {root,update,get driver(){return occupant()},setDriver,seat:racer};
};
})(window.SheepRace=window.SheepRace||{},THREE);

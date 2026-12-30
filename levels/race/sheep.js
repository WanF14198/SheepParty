'use strict';

// B-side character study for the race. Y up, forward -Z. No outside assets.
// One indexed mesh per moving part, sharing baked geometry across instances.
(function (api) {
  const {sin,cos,PI:pi}=Math, tau=2*pi, sides=[-1,1];
  const designs=[
    ['雪团白绵羊',0xfff2d9,0xffd5ad,0xe8a58c],
    ['煤球黑面羊',0x40353a,0x684c45,0x3f2d2b],
    ['花斑小山羊',0xffe6bd,0xffe6bd,0x673d31],
    ['疾风小羚羊',0xd88b45,0xe6a25f,0x55312c],
    ['蜜桃粉绵羊',0xffb1b8,0xffd8b5,0xf8b99c],
    ['晴空水手羊',0x92c9ed,0xffebce,0xffdac5],
    ['芋泥大角羊',0xc4a0ee,0xffd9d7,0xab7c85],
    ['奶黄贝雷羊',0xffd466,0xffe0b5,0xffb884]
  ];
  const white=0xfff6e3, gold=0xffb32b, red=0xd62a39, navy=0x233e76;
  const cache=new WeakMap();

  function sculpt(T,id) {
    const [,wool,skin,hoof]=designs[id], curly=id===0||id===1||id===4||id===7;
    const v=new T.Vector3(), m=new T.Matrix4(), nm=new T.Matrix3(), color=new T.Color();
    const shape=new Map(), parts={};
    const p=[], n=[], c=[], ix=[];
    function add(geo,paint,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0) {
      m.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(v.set(w,h,d)).setPosition(x,y,z);
      nm.getNormalMatrix(m);
      const start=p.length/3,{position,normal}=geo.attributes;
      if(typeof paint!=='function')color.set(paint);
      for(let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j);
        if(typeof paint==='function')paint(color,v.x,v.y,v.z,j);
        v.applyMatrix4(m);
        p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,j).applyMatrix3(nm).normalize();
        n.push(v.x,v.y,v.z);
        c.push(color.r,color.g,color.b);
      }
      for(const k of geo.index.array)ix.push(start+k);
    }
    function bake(part){
      const geo=new T.BufferGeometry();
      for(const [attr,data] of [['position',p],['normal',n],['color',c]]){
        geo.setAttribute(attr,new T.Float32BufferAttribute(data,3));
        data.length=0;
      }
      geo.setIndex(ix);ix.length=0;
      parts[part]=geo;
    }
    function oval(width,...args) {
      if(!shape.has(width))shape.set(width,new T.SphereGeometry(1,width,Math.ceil(width*.68)));
      add(shape.get(width),...args);
    }
    const egg=(...args)=>oval(14,...args), puff=(...args)=>oval(9,...args);
    const band=(paint,x,y,z,r,h,top=r,rx=0,rz=0,segments=20)=>
      add(new T.CylinderGeometry(top,r,h,segments),paint,x,y,z,1,1,1,rx,0,rz);
    const hoop=(paint,x,y,z,r,t,rx=0,ry=0,rz=0)=>
      add(new T.TorusGeometry(r,t,6,22),paint,x,y,z,1,1,1,rx,ry,rz);
    function cord(paint,pts,r,steps=8){
      const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
      add(new T.TubeGeometry(path,steps,r,6,false),paint,0,0,0);
    }
    function fleece(paint){
      return (col,x,y,z)=>col.set(paint).multiplyScalar(.90+.115*y+.016*sin(x*14+y*21+z*17));
    }
    // Tapered ribbon of ridged horn, curved in three dimensions.
    function horn(side,pts,r,base,ridges,tip){
      const segments=ridges*4;
      const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(side*x,y,z)));
      const horn=new T.TubeGeometry(curve,segments,1,10,false);
      const {position,normal}=horn.attributes;
      for(let i=0;i<=segments;i++){
        const t=i/segments, a=curve.getPointAt(t), size=r*(.11+.89*Math.pow(1-t,.63))*(1-.075*cos(tau*t*ridges));
        for(let j=0;j<=10;j++){
          const k=i*11+j;
          v.fromBufferAttribute(normal,k).multiplyScalar(size).add(a);
          position.setXYZ(k,v.x,v.y,v.z);
        }
      }
      const end=pts[pts.length-1],tipColor=new T.Color(tip);
      add(horn,(col,x,y,z,i)=>{
        const f=Math.floor(i/11)/segments;
        col.set(base).lerp(tipColor,f*f).multiplyScalar(.89-.13*cos(tau*f*ridges));
      },0,0,0);
      puff(tip,side*end[0],end[1],end[2],r*.115,r*.115,r*.115);
    }

    // Peach muzzle, with cheek colour and the mountain goat's two eye patches
    // painted onto the curved face so that it still reads from the side.
    const blush=new T.Color(id===4?0xff6275:0xff8d79), spot=new T.Color(0xbe723e);
    const snout=new T.Color(white), iris=0x2c1720;
    const shortHair=id===2||id===3;
    const dome=shortHair?.434:.461;
    oval(20,fleece(wool),0,.023,0,dome,shortHair?.47:.445,dome*.942);
    if(!shortHair){
      for(const [y,r,hits,size] of [[.016,.413,12,.17],[.232,.361,10,.166],[-.196,.355,11,.161],[.361,.215,7,.159]]){
        for(let j=0;j<hits;j++){
          const a=j*tau/hits+y*1.32;
          if(cos(a)<-.526 && y<.22)continue;
          const s=size*(1+.047*sin(j*4.9+y));
          puff(fleece(wool),r*sin(a),y+.012*sin(a*3),r*cos(a),s*1.11,s*1.11,s*1.069);
        }
      }
      for(const side of sides){
        for(let j=0;j<3;j++){
          const a=.911+j*.518;
          puff(fleece(wool),side*.398*sin(a),.383*cos(a)-.022,-.30,.124,.134,.14);
        }
      }
      for(let j=-2;j<=2;j++) {
        const lateral=j*.149;
        egg(fleece(wool),lateral,.318-.025*j*j+.015*sin(j*4+id),-.342+.003*j*j,.182,.164,.155);
      }
    }else{
      for(let j=-1;j<=1;j++)egg(wool,j*.092,.407-.024*j*j,-.135,.092,.108,.096,0,0,-.35);
    }
    oval(42,(col,x,y,z)=>{
      const u=Math.abs(x), soft=T.MathUtils.smoothstep;
      col.set(skin);
      if(id===2){
        const d=Math.hypot((u-.562)*1.07,y-.29);
        col.lerp(spot,1-soft(d,.392,.532));
      }
      if(id===3){
        col.lerp(snout,.97*(1-soft(Math.hypot((u-.494)*1.1,y-.11),.244,.401)));
        col.lerp(snout,1-soft(Math.hypot(x*.92,y+.57),.34,.56));
      }
      if(id!==1 && !shortHair && z<0){
        const d=((u-.656)*.76)**2+(y+.22)**2;
        col.lerp(blush,(id===4?.83:.51)*Math.exp(-d*14));
      }
      col.multiplyScalar(.99+Math.min(0,y)*.13-.14*soft(u,.62,1));
    },0,-.021,-.217,.395,.381,.339);
    const muzzle=id===3?white:skin;
    for(const a of sides)egg(muzzle,.066*a,-.158,-.457,.131,.099,.116);
    const nose=id===1||id===3?0x361f21:0xb65548;
    egg(nose,0,-.094,-.563,.052,.028,.024);
    for(const s of sides){
      puff(nose,s*.026,-.092,-.563,.026,.021,.02);
      cord(0x663231,[[0,-.168,-.561],[.027*s,-.189,-.563],[.073*s,-.194,-.563],[.106*s,-.179,-.566]],.0051);
    }
    cord(0x663231,[[0,-.117,-.56],[0,-.138,-.558],[0,-.172,-.562]],.0055,4);
    for(const s of sides){
      const up=id===3;
      const cx=s*(up?.426:.568),cy=up?.315:.047,cz=up?.046:-.076,tilt=s*(up?.93:-.32);
      egg(wool,cx,cy,cz,.244,.104,.107,0,0,tilt);
      egg(id===1?0xb96b60:0xf59c8d,cx+s*.023,cy-.015,cz-.057,.171,.065,.074,0,0,tilt);
      if(id===1)horn(s,[[.285,.31,.02],[.412,.43,.05],[.532,.41,.067],[.617,.28,.094]],.11,0xad7755,6,0x5b332a);
      if(id===2)horn(s,[[.146,.35,0],[.259,.505,0],[.41,.522,.073],[.525,.4,.18]],.096,0xba764b,7,0x75452e);
      if(id===3)horn(s,[[.143,.331,.028],[.191,.521,.08],[.276,.696,.111],[.244,.86,.132]],.076,0x86533d,10,0x43261f);
      if(id===5)horn(s,[[.309,.295,.063],[.443,.418,.087],[.579,.442,.112]],.08,0xf3ca99,5,0xb68564);
      if(id===6)horn(s,[[.305,.309,.02],[.542,.435,.061],[.721,.311,.051],[.764,.067,0],
        [.7,-.108,-.127],[.562,-.094,-.225],[.545,.024,-.269],[.625,.078,-.29]],.166,0xd4935e,13,0x995837);
    }
    if(id===2||id===6){
      for(let j=-1;j<=1;j++)egg(id===2?white:wool,j*.052,-.351+.047*Math.abs(j),-.341,.054,.151,.056,-.27,0,j*.21);
    }

    // Accessories share the head pivot except for the little spinning propeller.
    if(id===0){
      // Continuous coronet with seven raised tips, pitched to sit on the fleece.
      const crown=new T.CylinderGeometry(.193,.165,.131,14,1,true);
      const a=crown.attributes.position;
      for(let j=0;j<15;j++){
        if(j%2) a.setY(j,-.005);
        else a.setY(j,.109);
      }
      crown.computeVertexNormals();
      add(crown,gold,-.137,.53,0,1,1,1,0,0,.201);
      add(crown.clone().scale(-.943,.947,.941),0xe59817,-.137,.53,0,1,1,1,0,0,.201);
      hoop(0xffd33a,-.122,.471,0,.172,.024,pi/2,0,.201);
      for(let i=0;i<7;i++){
        const angle=i*tau/7,x=.193*sin(angle),z=.193*cos(angle);
        puff(0xffd83e,x*cos(.201)-.159,.637+x*sin(.201),z,.025,.025,.025);
      }
    } else if(id===1){
      hoop(0x743923,0,.163,0,.53,.043,pi/2);
      for(const s of sides){
        const x=.179*s,y=.322;
        egg(0x874526,x,y,-.391,.195,.149,.088,.51,-s*.28,0);
        egg(0x385375,x,y+.041,-.433,.146,.109,.079,.51,-s*.28,0);
        hoop(gold,x,y+.036,-.452,.139,.019,.51,-s*.28);
        egg(0xbbe6fa,x-.049,y+.067,-.513,.035,.019,.018);
      }
      egg(0x874526,0,.362,-.432,.091,.043,.05);
    } else if(id===3){
      band(red,0,.234,-.025,.466,.108,.431,.084);
    } else if(id===4){
      const x=-.373,y=.28;
      for(let j=0;j<7;j++){
        const a=j*tau/7;
        puff(white,x+.083*sin(a),y+.083*cos(a),-.396,.038,.072,.041,0,0,-a);
      }
      puff(gold,x,y,-.427,.059,.059,.042);
      egg(0x65ac32,x+.076,y-.114,-.365,.089,.037,.034,0,0,.62);
    } else if(id===5){
      egg(white,-.082,.456,0,.289,.202,.284,0,0,.23);
      band(white,-.113,.529,0,.28,.15,.338,0,.23);
      band(navy,-.116,.544,0,.317,.033,.334,0,.23);
    } else if(id===6){
      egg(gold,0,.459,0,.321,.176,.308);
      egg(gold,0,.496,-.236,.303,.042,.24);
      band(0x365887,0,.656,0,.029,.091);
      puff(gold,0,.704,0,.05,.053,.05);
    } else if(id===7){
      egg(red,-.125,.501,.013,.375,.131,.351,0,0,.245);
      band(0xa01f26,-.114,.448,.01,.284,.066,.32,0,.245);
      cord(red,[[-.174,.592,.013],[-.16,.661,.013],[-.191,.707,.013]],.021);
    }
    bake('head');
    for(const side of sides){
      const x=side*.175,ry=-side*.36;
      egg(0x27171d,x,0,-.524,.053,.075,.031,0,ry);
      puff(0x805036,x,-.029,-.545,.033,.032,.015,0,ry);
      egg(iris,x,.012,-.546,.041,.055,.016,0,ry);
      puff(0xffffff,x+.012,.038,-.557,.0115,.015,.011);
      if(id===4){
        for(let j=0;j<2;j++)cord(iris,[[x,.02,-.51],[x+side*.042,.028-j*.024,-.514],
          [x+side*(.063+j*.014),.058-j*.038,-.504]],.009,4);
      }
    }
    bake('eyes');
    if(id===6) {
      for(const side of sides)puff(0xffdf56,side*.146,0,0,.177,.018,.036,.248);
      bake('propeller');
    }

    // Body coordinates start at the hip pivot.
    const belly=new T.Color(white);
    const torso=new T.SphereGeometry(1,curly?52:32,curly?34:22);
    const points=torso.attributes.position;
    for(let i=0;i<points.count;i++){
      const {x,y,z}=v.fromBufferAttribute(points,i);
      // Smooth ripples in object coordinates keep the wool continuous across the belly.
      const wave=sin(x*12-z*4)*sin(y*12+x*3)*cos(z*13-y*3);
      const curl=sin((x+y)*19)*sin((z-y)*14);
      const fluff=curly?1+.052*wave+.022*curl:1;
      points.setXYZ(i,x*fluff*(1-.116*y),y*fluff,z*fluff*(1-.084*y));
    }
    torso.computeVertexNormals();
    // The duplicated UV seam leaves an unreferenced vertex at each pole.
    const normals=torso.attributes.normal;
    for(let i=0;i<normals.count;i++){
      if(v.fromBufferAttribute(normals,i).lengthSq()<1e-8)normals.setXYZ(i,0,Math.sign(points.getY(i)),0);
    }
    add(torso,(col,x,y,z)=>{
      col.set(wool);
      if(id===2 && Math.abs(x+.2*y)>.68)col.lerp(spot,T.MathUtils.smoothstep(Math.abs(x+.2*y),.68,.94));
      if(id!==0 && id!==4 && id!==7 && z<0){
        col.lerp(belly,1-T.MathUtils.smoothstep(Math.hypot(x/.704,(y-.018)/.798),.86,1.075));
      }
      col.multiplyScalar(1-.24*y*y-.14*Math.max(0,y));
    },0,.235,0,.491,.495,.436);
    egg(fleece(wool),0,.565,0,.358,.207,.347);
    egg(wool,0,.044,.448,.139,.153,.163);
    if(id===0){
      for(const y of [.534,.59,.645])egg(y===.59?0xb8172e:red,0,y,0,.483,.107,.458);
      egg(red,-.223,.361,-.392,.119,.227,.053,0,.23,-.128);
      for(let i=0;i<5;i++)puff(red,-.317+i*.044,.168,-.414,.017,.052,.016);
    } else if([1,2,7].includes(id)){
      egg(red,0,.591,0,.441,.11,.445);
      if(id===1) {
        band(gold,0,.541,-.407,.054,.037,.055,pi/2);
        egg(red,0,.445,-.395,.054,.09,.039);
      } else {
        hoop(gold,0,.49,-.423,.046,.011);
        if(id===2){
          band(gold,0,.388,-.455,.111,.143,.05);
          hoop(0xffde69,0,.318,-.455,.106,.013,pi/2);
          puff(0xd77627,0,.301,-.455,.038,.038,.039);
        }else {
          egg(gold,0,.398,-.454,.098,.09,.098);
          hoop(0xffde69,0,.4,-.453,.095,.012,pi/2);
          puff(iris,0,.371,-.546,.019,.021,.011);
        }
      }
    }else if(id===4||id===5){
      const blue=id===4?0x469cdb:navy;
      egg(blue,0,.567,0,.451,.119,.445);
      for(const s of sides) {
        egg(blue,s*.09,.41,-.429,.046,.122,.039,0,0,s*.49);
        if(id===4)egg(blue,s*.105,.526,-.443,.108,.086,.059);
        else cord(white,[[0,.537,-.412],[s*.282,.534,-.322],[s*.444,.533,-.019],[s*.276,.51,.254]],.014);
      }
      egg(blue,0,.516,-.478,.061,.069,.049);
    }
    bake('body');
    egg(fleece(wool),0,-.201,0,.165,.339,.164);
    egg(hoof,0,-.514,0,.127,.143,.138);
    bake('arm');
    egg(fleece(wool),0,-.139,0,.19,.246,.188);
    for(const s of sides)egg(hoof,s*.046,-.353,-.03,.077,.076,.132);
    bake('leg');
    return parts;
  }

  api.makeSheep=function makeSheep(T,id=0){
    id=(id|0)&7;
    if(!cache.has(T))cache.set(T,{
      shapes:[], material:new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x111111})
    });
    const {shapes,material}=cache.get(T);
    const pieces=shapes[id]??=sculpt(T,id);
    const root=new T.Group(), hip=new T.Group();
    root.name=designs[id][0];root.add(hip);
    function part(parent,name,x=0,y=0,z=0){
      const mesh=new T.Mesh(pieces[name],material);
      mesh.name=name;
      mesh.position.set(x,y,z);parent.add(mesh);
      return mesh;
    }
    const chest=part(hip,'body');
    const head=part(chest,'head',0,1.066,-.061);
    head.scale.setScalar(1.074);
    const eyes=part(head,'eyes',0,.006,0);
    const rotor=id===6&&part(head,'propeller',0,.692,0);
    const limbs=sides.map(s=>({s,arm:part(chest,'arm',s*.4,.52),leg:part(hip,'leg',s*.244,0)}));
    function update(clock,mode='idle',steer=0) {
      const run=mode==='run', seat=mode==='drive', t=clock+id*.73;
      const stride=sin(t*10.9), hop=stride*stride, breath=sin(t*3.5);
      hip.position.y=seat?.335:.429+(run?.086*hop:0);
      chest.scale.y=run?1+.019*hop:1+.011*breath;
      chest.rotation.x=seat?-.07:run?-.155:-.009*breath;
      chest.rotation.z=seat?-.115*steer:run?-.058*stride:.015*sin(t*1.75);
      chest.rotation.y=run?.145*stride:0;
      head.rotation.set(run?.087+.052*hop:.027*breath,seat?-.27*steer:run?-.13*stride:.116*sin(t*1.43),
        seat?-.145*steer:run?.036*stride:.042*sin(t*2));
      const blink=(t+id)%3.7;
      eyes.scale.y=blink<.167?Math.max(.041,Math.abs(blink-.083)*12):1;
      if(rotor)rotor.rotation.y=clock*(run?15:seat?25:3.3);
      for(const {s,arm,leg} of limbs){
        leg.rotation.x=seat?1.319:run?s*stride*.792:0;
        arm.position.y=seat?.455:.52;
        arm.rotation.z=s*(seat?-.137:.29+.023*breath);
        arm.rotation.x=seat?.931+s*steer*.18:run?-.15-s*stride*.89:-.068+breath*.048;
      }
    }
    update(0);
    return {root,update};
  };
})(window.SheepRace=window.SheepRace||{});

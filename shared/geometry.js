'use strict';

// Share static draw batches across levels.
function createGeometry(T, scene) {
  const V = T.Vector3, pi = Math.PI;
  const red=0xee4338,gold=0xffba22,white=0xfff9dc,navy=0x183451,teal=0x009f99,pink=0xff5994,wood=0xaa5532,blue=0x228ed2;
  const geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,16,10),tube:new T.CylinderGeometry(1,1,1,20),cone:new T.CylinderGeometry(.07,1,1,10),rock:new T.DodecahedronGeometry(1),ring:new T.TorusGeometry(1,.085,8,32)};
  // Rounded rectangular mouldings and a low-cost fastener for repeated details.
  geo.soft = new T.BoxGeometry(1,1,1,3,3,3);
  const {position,normal} = geo.soft.attributes;
  for(let i=0;i<position.count;i++) {
    const v=new V().fromBufferAttribute(position,i);
    const core=v.clone().multiplyScalar(2.4).clampScalar(-.4,.4);
    const n=v.sub(core).normalize();
    position.setXYZ(i,...core.addScaledVector(n,.1).toArray());
    normal.setXYZ(i,...n.toArray());
  }
  geo.pin = new T.CylinderGeometry(.85,1,1,7);
  geo.sail = new T.BufferGeometry();
  geo.sail.setAttribute('position',new T.Float32BufferAttribute([0,0,0, 0,0,1, 0,1,0, .16,.32,.33],3));
  geo.sail.setIndex([0,1,3,1,2,3,2,0,3]);
  geo.sail.computeVertexNormals();
  const batches={}, temp=new T.Object3D(), paint=new T.MeshLambertMaterial({side:T.DoubleSide});
  const enamel=new T.MeshPhongMaterial({specular:0x364452,shininess:38});
  function put(k,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
   temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix();
   (batches[k]??=[]).push([temp.matrix.clone(),new T.Color(c)]);
  }
  function flush(){for(const [k,list] of Object.entries(batches)){
   const m=new T.InstancedMesh(geo[k],k==='soft'?enamel:paint,list.length);list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});m.castShadow=m.receiveShadow=true;scene.add(m);list.length=0;
  }}
  const box=(...a)=>put('box',...a),ball=(...a)=>put('ball',...a),rock=(...a)=>put('rock',...a),cyl=(c,x,y,z,r,h,...a)=>put('tube',c,x,y,z,r,h,r,...a),ring=(c,x,y,z,r,ry=0,rx=pi/2)=>put('ring',c,x,y,z,r,r,r,ry,rx);
  function bar(c,a,b,r){let v=new V(...a),u=new V(...b),l=u.distanceTo(v);temp.position.lerpVectors(v,u,.5);temp.scale.set(r,l,r);temp.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());temp.updateMatrix();(batches.tube??=[]).push([temp.matrix.clone(),new T.Color(c)])}
  return {red,gold,white,navy,teal,pink,wood,blue,put,box,ball,rock,cyl,ring,bar,flush};
}

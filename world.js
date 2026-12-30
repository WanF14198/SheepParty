'use strict';
const T=THREE, scene=new T.Scene(), V=T.Vector3, pi=Math.PI, tau=pi*2;
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
document.body.append(renderer.domElement);
scene.background=new T.Color(0x96dcff); scene.fog=new T.FogExp2(0xb9edff,.00132);
scene.add(new T.HemisphereLight(0xfffaff,0xffdece,1.74));
const sun=new T.DirectionalLight(0xfff1d7,2.04);sun.position.set(-78,165,70);scene.add(sun);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-151,right:151,bottom:-143,top:143,near:1,far:410});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.09;
const red=0xee4338,gold=0xffba22,white=0xfff9dc,navy=0x183451,teal=0x009f99,pink=0xff5994,wood=0xaa5532,blue=0x228ed2;
let state=137;const rnd=()=> (state=state*16807%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
const geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,16,10),tube:new T.CylinderGeometry(1,1,1,20),cone:new T.CylinderGeometry(.07,1,1,10),rock:new T.DodecahedronGeometry(1),ring:new T.TorusGeometry(1,.085,8,32)};
const batches={}, temp=new T.Object3D(), paint=new T.MeshLambertMaterial({side:T.DoubleSide});
function put(k,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){
 temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix();
 (batches[k]??=[]).push([temp.matrix.clone(),new T.Color(c)]);
}
function flush(){for(const [k,list] of Object.entries(batches)){
 const m=new T.InstancedMesh(geo[k],paint,list.length);list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});m.castShadow=m.receiveShadow=true;scene.add(m);list.length=0;
}}
const box=(...a)=>put('box',...a),ball=(...a)=>put('ball',...a),rock=(...a)=>put('rock',...a),cyl=(c,x,y,z,r,h,...a)=>put('tube',c,x,y,z,r,h,r,...a),ring=(c,x,y,z,r,ry=0,rx=pi/2)=>put('ring',c,x,y,z,r,r,r,ry,rx);
function bar(c,a,b,r){let v=new V(...a),u=new V(...b),l=u.distanceTo(v);temp.position.lerpVectors(v,u,.5);temp.scale.set(r,l,r);temp.quaternion.setFromUnitVectors(new V(0,1,0),u.sub(v).normalize());temp.updateMatrix();(batches.tube??=[]).push([temp.matrix.clone(),new T.Color(c)])}
function lantern(x,y,z){ball(red,x,y,z,.58,.7,.58);for(const i of [-1,1])cyl(gold,x,y+i*.63,z,.29,.17);cyl(red,x,y-.96,z,.08,.58)}
function palm(x,z,y=3){for(let i=0;i<8;i++){cyl(i%2?wood:0xbc773a,x,y+i*.82,z,.48-i*.023,.87);let a=i*pi/4;ball(i%2?0x53b534:0x87ce35,x+Math.sin(a)*1.63,y+6.22,z+Math.cos(a)*1.63,.73,.27,2.28,a,.32)}ball(0x84d631,x,y+6.8,z,1.1,.7,1.1)}
function tree(x,z,c=0x67ba37){cyl(wood,x,5,z,.39,4);for(let j=0;j<6;j++)rock(c,x+Math.sin(j*1.26)*1.42,7+rnd()*1.65,z+Math.cos(j*1.26)*1.42,2.05,2,2.05,j)}
// Static shallow-water bands, flecks and ripples in world space.
const sea=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.ShaderMaterial({vertexShader:`varying vec2 p;void main(){p=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;void main(){float d=length(p-vec2(8.,0.));float n=sin(.6*p.x+sin(.85*p.y))+sin(1.7*p.y+.7*sin(.8*p.x))+sin(2.4*p.y+.35*p.x);vec3 c=mix(vec3(.07,.79,.82),vec3(.025,.44,.78),smoothstep(60.,185.,d+n*3.));c+=.025*n+.4*smoothstep(2.62,2.95,n);gl_FragColor=vec4(mix(c,vec3(.73,.93,1.),smoothstep(190.,530.,distance(cameraPosition.xz,p))),1.);}`}));sea.rotation.x=-pi/2;scene.add(sea);
for(let i=0;i<50;i++){let a=i*2.4,r=245+rnd()*170,x=r*Math.cos(a),z=r*Math.sin(a);rock(0x669ea9,x,-5,z,36,14+rnd()*31,30,a);rock(0x70b772,x,5,z,29,10+rnd()*19,24,a);if(i%2)for(let j=-2;j<=2;j++)ball(0xffffff,x+j*9,56+Math.cos(j)*4,z,13,6+rnd()*6,10)}
const joint={x:-57,y:3,z:-59};

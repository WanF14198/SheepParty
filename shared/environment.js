'use strict';

function buildEnvironment({models, T, scene, renderer}) {
  const {ball, rock, pi, rnd} = models;
  scene.background=new T.Color(0x96dcff); scene.fog=new T.FogExp2(0xb9edff,.00132);
  scene.add(new T.HemisphereLight(0xfffaff,0xffdece,1.74));
  const sun=new T.DirectionalLight(0xfff1d7,2.04);sun.position.set(-78,165,70);scene.add(sun);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-151,right:151,bottom:-143,top:143,near:1,far:410});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.09;

  // Static shallow-water bands, flecks and ripples in world space.
  const sea=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.ShaderMaterial({vertexShader:`varying vec2 p;void main(){p=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 p;void main(){float d=length(p-vec2(8.,0.));float n=sin(.6*p.x+sin(.85*p.y))+sin(1.7*p.y+.7*sin(.8*p.x))+sin(2.4*p.y+.35*p.x);vec3 c=mix(vec3(.07,.79,.82),vec3(.025,.44,.78),smoothstep(60.,185.,d+n*3.));c+=.025*n+.4*smoothstep(2.62,2.95,n);gl_FragColor=vec4(mix(c,vec3(.73,.93,1.),smoothstep(190.,530.,distance(cameraPosition.xz,p))),1.);}`}));sea.rotation.x=-pi/2;scene.add(sea);
  for(let i=0;i<50;i++){let a=i*2.4,r=245+rnd()*170,x=r*Math.cos(a),z=r*Math.sin(a);rock(0x669ea9,x,-5,z,36,14+rnd()*31,30,a);rock(0x70b772,x,5,z,29,10+rnd()*19,24,a);if(i%2)for(let j=-2;j<=2;j++)ball(0xffffff,x+j*9,56+Math.cos(j)*4,z,13,6+rnd()*6,10)}
}

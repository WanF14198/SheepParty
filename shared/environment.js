'use strict';

function buildEnvironment({models, T, scene, renderer, layout}) {
  const {ball,rock,pi,rnd,palm}=models;
  scene.background=new T.Color(0xbbeafa);
  scene.fog=new T.FogExp2(0xc1ebff,.00136);
  scene.add(new T.HemisphereLight(0xfffaff,0xffdece,1.68));
  const sun=new T.DirectionalLight(0xfff1d7,2.08);
  sun.position.set(-78,165,70);scene.add(sun);
  Object.assign(renderer.shadowMap,{enabled:true,type:T.PCFShadowMap,autoUpdate:false,needsUpdate:true});
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-151,right:151,bottom:-143,top:143,near:1,far:410});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00022;sun.shadow.normalBias=.09;
  const sky=new T.Mesh(new T.SphereGeometry(1100,28,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){vec3 d=normalize(dir);
        vec3 c=mix(vec3(.79,.94,1.),vec3(.16,.61,.95),smoothstep(-.04,.64,d.y));
        c+=vec3(.22,.15,.05)*pow(max(dot(d,normalize(vec3(-.7,.43,.6))),0.),32.);
        gl_FragColor=vec4(c,1.);}`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);

  // Static wave field; an SDF follows the hull rather than painting foam on the sky.
  const water=new T.ShaderMaterial({
    uniforms:{deckX:{value:layout.deckX}},
    vertexShader:`varying vec2 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float deckX;
      float hash(vec2 q){vec3 a=fract(q.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 q){vec2 i=floor(q),t=fract(q);t=t*t*(3.-2.*t);
        return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}
      void main(){
        vec2 v=p-vec2(deckX,66.);
        float bow=length(vec2(max(0.,abs(v.x)-14.)*.68,v.y))-9.55;
        float waves=noise(p*vec2(.52,1.73));
        float swell=noise(p*vec2(.11,.19));
        float d=length((p-vec2(32.,-1.))*vec2(.92,1.));
        float shore=min(d-77.,min(length(p-vec2(-128.,-74.))-9.,length(p-vec2(-31.,69.))-9.));
        vec3 c=mix(vec3(.02,.47,.71),vec3(.025,.73,.78),1.-smoothstep(5.,94.,shore+14.*swell));
        c=mix(c,vec3(.3,.88,.82),1.-smoothstep(0.,12.,shore+3.*swell));
        c+=.067*(swell-.5)+.047*(waves-.5);
        float ripples=sin(p.y*4.+swell*9.+waves*2.+.32*p.x);
        c+=vec3(.33,.3,.26)*smoothstep(.81,.99,ripples)*smoothstep(.56,.84,waves);
        float f=bow+.7*waves+.36*sin(v.x*1.3);
        float edge=1.-smoothstep(.08,.43,abs(f-1.));
        edge+=.61*(1.-smoothstep(.04,.3,abs(f-2.1)))*smoothstep(.28,.63,waves);
        c=mix(c,vec3(.84,1.,1.),clamp(edge,0.,1.));
        gl_FragColor=vec4(mix(c,vec3(.79,.94,1.),smoothstep(175.,590.,distance(cameraPosition.xz,p))),1.);
      }`
  });
  const sea=new T.Mesh(new T.PlaneGeometry(4000,4000),water);
  sea.rotation.x=-pi/2;scene.add(sea);
  const shadow=new T.Mesh(new T.PlaneGeometry(310,310),new T.ShadowMaterial({color:0x064566,opacity:.4,depthWrite:false}));
  shadow.rotation.x=-pi/2;shadow.position.y=.018;shadow.receiveShadow=true;scene.add(shadow);
  for(let i=0;i<44;i++) {
    const a=i*2.4,r=258+rnd()*140,x=r*Math.cos(a),z=r*Math.sin(a),h=12+rnd()*31;
    rock(0x70929f,x,-3,z,39,h,34,a);rock(0x73af71,x,h*.41,z,33,h*.58,29,a);
    if(i%2) for(let j=-2;j<=2;j++) ball(0xfffefa,x+j*10,64+Math.cos(j)*4,z,14,5+rnd()*6,10);
  }
  for(const [x,z] of [[-155,24],[-140,102],[-94,-132],[12,136]]) {
    ball(0xffda8f,x,-2,z,17,4,12);ball(0x90c849,x,.42,z,12,2.5,8);
    for(let i=-1;i<=1;i++) palm(x+5*i,z+i*i*3,2.33);
    for(let j=0;j<6;j++) rock(0x917e6d,x-13+j*4,.38,z-7+3*Math.sin(j),2+rnd(),1+rnd()*2,2,j);
  }
}

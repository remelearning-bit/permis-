import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const cv=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio||1,1.25);R.setPixelRatio(ratio);
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const BG=0xb9bec2;
const scene=new THREE.Scene();scene.background=new THREE.Color(BG);scene.fog=new THREE.Fog(BG,50,150);
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;scene.environmentIntensity=.55;
const cam=new THREE.PerspectiveCamera(34,16/9,.1,300);
const sun=new THREE.DirectionalLight(0xfff4e8,2.1);sun.position.set(-8,18,12);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-14;sc.right=14;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=60;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
scene.add(sun,new THREE.HemisphereLight(0xffffff,0x8d9398,.7));
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({color:0xa4a9ad,roughness:.95}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const NAVY=0x1d2a57,YEL=0xf5b800,ORA=0xe8531a;
const R80=3.6,R56=R80*1.72,M=1.3;
const CZ=-1.2; // centre du rotor (z)
/* enveloppes de souffle */
const env=new THREE.Group();env.position.set(0,.03,CZ);scene.add(env);
function disc(r,col,op){const m=new THREE.Mesh(new THREE.CircleGeometry(r,96),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-Math.PI/2;return m}
function dashed(r,col){const g=new THREE.Group();const mt=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.95,depthWrite:false});const N=Math.round(r*7);
 for(let i=0;i<N;i++){const d=new THREE.Mesh(new THREE.RingGeometry(r-.07,r+.07,4,1,i/N*Math.PI*2,Math.PI*2/N*.55),mt);d.rotation.x=-Math.PI/2;g.add(d)}return g}
const e56=disc(R56,YEL,.2),e80=disc(R80,NAVY,.26);e80.position.y=.004;
env.add(e56,e80,dashed(R56*M,YEL),dashed(R80*M,NAVY));
const envMats=[];env.traverse(o=>{if(o.material){o.material.userData.o=o.material.opacity;envMats.push(o.material)}});
/* disque du rotor mis en évidence (même risque que l'hélice) */
const warn=new THREE.Group();warn.position.set(0,2.92,CZ);scene.add(warn);
const wd=new THREE.Mesh(new THREE.CircleGeometry(2.3,64),new THREE.MeshBasicMaterial({color:ORA,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));wd.rotation.x=-Math.PI/2;warn.add(wd);
const wr=new THREE.Mesh(new THREE.RingGeometry(2.3,2.42,96),new THREE.MeshBasicMaterial({color:ORA,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));wr.rotation.x=-Math.PI/2;warn.add(wr);
/* poussière et gravillons soufflés par le rotor */
const NP=900;const pg=new THREE.BufferGeometry();const pp=new Float32Array(NP*3);const st=[];
for(let i=0;i<NP;i++){st.push({a:Math.random()*6.283,r:Math.random()*R80*1.2,v:2+Math.random()*6,h:.03+Math.random()*.25,l:Math.random()})}
pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const pm2=new THREE.PointsMaterial({color:0xe7e2d6,size:.11,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
const pts=new THREE.Points(pg,pm2);pts.frustumCulled=false;scene.add(pts);
const maxR=R56*M*1.05;
let heli=null,rotor=null,tail=null,rg=null,tg=null;const spin={main:{mats:[],disc:null,ghosts:[]},tail:{mats:[],disc:null,ghosts:[]}};
function prep(node,axis,rad,spinObj,blades){
 node.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.transparent=true;spinObj.mats.push(m)})}});
 const d=new THREE.Mesh(new THREE.CircleGeometry(rad,64),new THREE.MeshBasicMaterial({color:0xe9edf0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
 if(axis==='y')d.rotation.x=-Math.PI/2;else d.rotation.y=Math.PI/2;node.add(d);spinObj.disc=d;
 blades.forEach(b=>{for(let k=-9;k<=9;k++){if(!k)continue;const g=b.clone();g.userData.k=k;g.traverse(o=>{if(o.isMesh){o.castShadow=false;const mk=m=>{const c=m.clone();c.transparent=true;c.opacity=0;c.depthWrite=false;return c};o.material=Array.isArray(o.material)?o.material.map(mk):mk(o.material)}});g.rotation[axis]=k*.12;g.visible=false;node.add(g);spinObj.ghosts.push(g)}})}
new GLTFLoader().loadAsync(window.GLB).then(gl=>{heli=gl.scene;
 heli.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material&&o.material.map)o.material.map.anisotropy=4}});
 const bb=new THREE.Box3().setFromObject(heli);heli.position.y=-bb.min.y;scene.add(heli);heli.updateMatrixWorld(true);
 rotor=heli.getObjectByName('Rotor_Principal');tail=heli.getObjectByName('Rotor_Queue');if(rotor){warn.position.y=new THREE.Vector3().setFromMatrixPosition(rotor.matrixWorld).y+.02}
 if(rotor){const bl=['Pale_1','Pale_2'].map(n=>rotor.getObjectByName(n)).filter(Boolean);prep(rotor,'y',2.3,spin.main,bl)}
 if(tail){const bl=['Pales_Queue'].map(n=>tail.getObjectByName(n)).filter(Boolean);prep(tail,'x',.85,spin.tail,bl)}
 try{parent.postMessage({h3d:'ready'},'*')}catch(e){}});
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const a_=()=>Math.max(1,1.35/cam.aspect);
function pose(n){const a=a_();
 if(n===0)return{p:V(6.4*a,3.7,6.8*a+CZ),t:V(0,1.9,CZ+.2)};
 if(n===1)return{p:V(10*a,6.5*a,13*a+CZ),t:V(0,.4,CZ)};
 if(n===2)return{p:V(13*a,15*a,15*a+CZ),t:V(0,0,CZ)};
 return{p:V(.01,24*Math.max(1,a*.9),CZ+3),t:V(0,0,CZ)}}
let shot=0,from=null,to=null,t0=0,dur=2000,flying=false,tShot=performance.now(),spinT0=performance.now();
const look=pose(0).t.clone();cam.position.copy(pose(0).p);
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
function go(n){if(n!==0&&shot===0&&false){}from={p:cam.position.clone(),t:look.clone()};to=pose(n);t0=performance.now();dur=1900;flying=true;shot=n;if(n===0)spinT0=performance.now();
 document.getElementById('lg').style.opacity=n===2?1:0}
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
let paused=false;addEventListener('message',e=>{const d=e.data;if(d&&typeof d.pause==='boolean')paused=d.pause;if(d&&typeof d.shot==='number')go(d.shot)});
let last=performance.now(),fc=0,acc=0;
const rot={m:0,t:0};
function frame(now){requestAnimationFrame(frame);if(paused){last=now;return}const raw=now-last;const dt=Math.min(.05,raw/1000);last=now;
 acc+=raw;fc++;if(fc>=24){const avg=acc/fc;fc=0;acc=0;if(avg>26&&ratio>.55){ratio=Math.max(.55,ratio*.8);R.setPixelRatio(ratio);size()}}
 if(flying){const u=Math.min(1,(now-t0)/dur),e=ease(u);const p=from.p.clone().lerp(to.p,e);p.y+=Math.sin(e*Math.PI)*.6;cam.position.copy(p);look.copy(from.t).lerp(to.t,e);if(u>=1)flying=false}
 else{const s=pose(shot);const k=Math.sin(now/3600)*.04;const r=s.p.clone().sub(s.t);r.applyAxisAngle(V(0,1,0),k);cam.position.copy(s.t).add(r);look.copy(s.t)}
 cam.lookAt(look);
 /* rotors : montée en régime puis flou */
 const u=Math.min(1,(now-spinT0)/2600),w=u*u*(3-2*u)*60,blur=Math.min(1,Math.max(0,(w-12)/30));
 if(rotor){rotor.rotation.y+=w*dt;spin.main.mats.forEach(m=>m.opacity=1-blur*.88);spin.main.disc.material.opacity=blur*.3;spin.main.ghosts.forEach(g=>{g.visible=blur>0;g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.opacity=blur*.16*(1-Math.abs(g.userData.k)/10))})})}
 if(tail){tail.rotation.x+=w*1.6*dt;spin.tail.mats.forEach(m=>m.opacity=1-blur*.85);spin.tail.disc.material.opacity=blur*.28;spin.tail.ghosts.forEach(g=>{g.visible=blur>0;g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.opacity=blur*.16*(1-Math.abs(g.userData.k)/10))})})}
 if(spin.main.ghosts.length&&(blur>0))R.shadowMap.needsUpdate=true;
 /* surbrillance du rotor (shot 0) et enveloppes (shot 2) */
 const pu=.5+.5*Math.sin(now/420);
 const ow=shot===0?1:0;wd.material.opacity+=((ow*(.12+.14*pu))-wd.material.opacity)*Math.min(1,dt*6);wr.material.opacity+=((ow*.95)-wr.material.opacity)*Math.min(1,dt*6);
 const oe=shot>=1?1:0;envMats.forEach(m=>{m.opacity+=((m.userData.o*oe)-m.opacity)*Math.min(1,dt*5)});
 /* poussière */
 const op=shot===0?0:1;pm2.opacity+=((op*.7)-pm2.opacity)*Math.min(1,dt*4);
 if(pm2.opacity>.01){for(let i=0;i<NP;i++){const s=st[i];s.r+=s.v*dt*(1-Math.min(.8,s.r/maxR));if(s.r>maxR){s.r=Math.random()*R80*.9;s.a=Math.random()*6.283;s.v=2+Math.random()*6;s.h=.03+Math.random()*.25}
  const y=s.h+Math.min(.9,s.r*.04)*(.5+.5*Math.sin(s.l*20+now/300));pp[i*3]=Math.cos(s.a)*s.r;pp[i*3+1]=y;pp[i*3+2]=CZ+Math.sin(s.a)*s.r}pg.attributes.position.needsUpdate=true}
 R.render(scene,cam)}
requestAnimationFrame(frame);
window.__h3d={go,get loaded(){return !!heli},cam};

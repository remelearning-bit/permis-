import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const cv=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio||1,1.25);R.setPixelRatio(ratio);
R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const BG=0xb9bec2;
const scene=new THREE.Scene();scene.background=new THREE.Color(BG);scene.fog=new THREE.Fog(BG,45,130);
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;scene.environmentIntensity=.55;
const cam=new THREE.PerspectiveCamera(34,16/9,.1,300);
const sun=new THREE.DirectionalLight(0xfff4e8,2.1);sun.position.set(-14,24,18);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-18;sc.right=18;sc.top=18;sc.bottom=-18;sc.near=1;sc.far=80;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
scene.add(sun,new THREE.HemisphereLight(0xffffff,0x8d9398,.7));
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({color:0xa4a9ad,roughness:.95,metalness:0}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

const PROP_Z=3.88,PROP_Y=2.5,PX=3.63,PR=1.43;
const props=[];let zones=[];
/* zones de 4 m : disque orange, contour en tirets, règle blanche et pastille « 4 m » */
function pill(txt){const c=document.createElement('canvas');c.width=256;c.height=112;const g=c.getContext('2d');
 g.fillStyle='#e8531a';const r=52,x=8,y=8,w=240,h=96;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill();
 g.fillStyle='#fff';g.font='bold 62px Barlow, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,58);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(1.9,.83,1);s.renderOrder=10;return s}
function makeZone(x){const g=new THREE.Group();g.position.set(x,.03,PROP_Z);
 const fill=new THREE.Mesh(new THREE.CircleGeometry(4,96),new THREE.MeshBasicMaterial({color:0xe8531a,transparent:true,opacity:.22,depthWrite:false}));fill.rotation.x=-Math.PI/2;g.add(fill);
 const dm=new THREE.MeshBasicMaterial({color:0xe8531a,transparent:true,opacity:.95,depthWrite:false});
 const N=40;for(let i=0;i<N;i++){const d=new THREE.Mesh(new THREE.RingGeometry(3.9,4.1,4,1,i/N*Math.PI*2,Math.PI*2/N*.55),dm);d.rotation.x=-Math.PI/2;d.position.y=.005;g.add(d)}
 const ruler=new THREE.Mesh(new THREE.PlaneGeometry(.1,4),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}));ruler.rotation.x=-Math.PI/2;ruler.position.set(0,.01,2);g.add(ruler);
 const lab=pill('4 m');lab.position.set(0,.55,4.1);g.add(lab);
 g.userData={fill,dm,lab};scene.add(g);return g}
zones=[makeZone(-PX),makeZone(PX)];

let plane=null,loaded=false;
new GLTFLoader().loadAsync(window.GLB).then(gl=>{plane=gl.scene;
 plane.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material&&o.material.map)o.material.map.anisotropy=4}});
 scene.add(plane);
 ['Helice_G','Helice_D'].forEach(n=>{const node=plane.getObjectByName(n);if(!node)return;
  const mats=[];node.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.transparent=true;mats.push(m)})}});
  const disc=new THREE.Mesh(new THREE.CircleGeometry(PR*1.02,64),new THREE.MeshBasicMaterial({color:0xe9edf0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
  disc.rotation.y=0;node.add(disc);
  const blades=node.getObjectByName('Helice_Pales_'+n.slice(-1));const ghosts=[];
  if(blades){for(let k=-5;k<=5;k++){if(!k)continue;const gm=blades.clone();gm.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material=Array.isArray(o.material)?o.material.map(m=>{const c=m.clone();c.transparent=true;c.opacity=0;c.depthWrite=false;return c}):(()=>{const c=o.material.clone();c.transparent=true;c.opacity=0;c.depthWrite=false;return c})()}});gm.rotation.z=k*.095;gm.visible=false;node.add(gm);ghosts.push(gm)}}
  props.push({node,mats,disc,ghosts})});
 loaded=true;try{parent.postMessage({h3d:'ready'},'*')}catch(e){}});

/* caméra : trois plans, reliés par un seul mouvement continu */
const aspect=()=>cam.aspect;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function shotPose(n){const a=Math.max(1,1.35/aspect());
 if(n===0)return{p:V(9.6*a,5.2*(a>1?1.12:1),24*a),t:V(0,1.5,1.2)};
 return{p:V(11.2+(a-1)*3.5,3.4,13+(a-1)*3.5),t:V(PX-.3,1.9,PROP_Z+.2)}}
let spinT0=0,spinning=false;let shot=0,from=null,to=null,t0=0,dur=2600,flying=false;
function go(n){if(n===0)spinning=false;if(n===1||n===0){from={p:cam.position.clone(),t:look.clone()};to=shotPose(n);t0=performance.now();dur=n===1?2800:1400;flying=true;shot=n}
 else if(n===2){spinT0=performance.now();spinning=true;shot=2}}
const look=V(0,1.5,1.2);
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
{const s=shotPose(0);cam.position.copy(s.p);look.copy(s.t)}
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
addEventListener('message',e=>{const d=e.data;if(d&&typeof d.shot==='number')go(d.shot);if(d&&d.at!=null&&window.__still)window.__still(d)});
let ang=0,last=performance.now(),fc=0,acc=0,sf=0;
function frame(now){requestAnimationFrame(frame);const raw=now-last;const dt=Math.min(.05,raw/1000);last=now;
 acc+=raw;fc++;if(fc>=24){const avg=acc/fc;fc=0;acc=0;if(avg>26&&ratio>.55){ratio=Math.max(.55,ratio*.8);R.setPixelRatio(ratio);size()}}
 if(spinning&&(++sf%3===0))R.shadowMap.needsUpdate=true;
 if(flying){const u=Math.min(1,(now-t0)/dur),e=ease(u);
  const p=from.p.clone().lerp(to.p,e);p.y+=Math.sin(e*Math.PI)*.9;
  cam.position.copy(p);look.copy(from.t).lerp(to.t,e);if(u>=1)flying=false}
 else if(shot===0){const k=Math.sin(now/3200)*.045;const s=shotPose(0);const r=s.p.clone().sub(s.t);r.applyAxisAngle(V(0,1,0),k);cam.position.copy(s.t).add(r);look.copy(s.t)}
 cam.lookAt(look);
 /* hélices : à l'arrêt, puis montée en régime jusqu'à ne plus se voir */
 let w=0,blur=0;if(spinning){const u=(now-spinT0)/1000;w=Math.min(1,u/2.4);w=w*w*(3-2*w)*72;blur=Math.min(1,Math.max(0,(w-14)/34))}
 props.forEach((p,i)=>{p.node.rotation.z+=w*dt*(i?1:1);p.mats.forEach(m=>m.opacity=1-blur*.9);p.disc.material.opacity=blur*.3;
  p.ghosts.forEach(g=>{g.visible=blur>0;g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.opacity=blur*.1)})})});
 /* zones qui pulsent doucement */
 const pu=.5+.5*Math.sin(now/420);zones.forEach(z=>{z.userData.fill.material.opacity=.14+.2*pu;z.userData.lab.visible=shot===0||flying&&shot===0});
 R.render(scene,cam)}
requestAnimationFrame(frame);
window.__h3d={go,get loaded(){return loaded},cam,look,props};

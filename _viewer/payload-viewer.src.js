// Source for assets/js/payload-viewer.js. Not published by Jekyll (underscore folder).
// Rebuild: npm i three@0.160.0 esbuild && npx esbuild _viewer/payload-viewer.src.js --bundle --minify --format=esm --outfile=assets/js/payload-viewer.js
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const STEPS=[
 {t0:2,t1:8,name:'Inject resin',d:'Pump pushes resin from the bladder tank into the tube cavity around the core pin.'},
 {t0:8,t1:12,name:'UV cure',d:'UV LED boards built into both mold halves cure through the clear silicone; heat conducts into the frame.',uv:1},
 {t0:12,t1:21,name:'Arm opens mold',d:'Gripper takes the handle bar and swings the lid 100° on its back-edge hinge.'},
 {t0:21,t1:27.8,name:'Pull core pin',d:'Arm grips the knob and slides the core pin out of the bore; the end wall strips the tube off it.'},
 {t0:27.8,t1:32.2,name:'Extract tube',d:'Gripper lifts the hollow tube out of the cavity. Nothing is let go in microgravity.'},
 {t0:32.2,t1:43.5,name:'Optical inspection',d:'Tube clips into a V-block on the stage, spins, and three cameras measure it against the ArUco markers.'},
 {t0:43.5,t1:57.1,name:'Hardness test',d:'Tube clips into the V-anvil; the indenter drives down and the S-beam load cell reads force.'},
 {t0:57.1,t1:79,name:'Stow and reset',d:'Tube snaps into a spring-clip rack, the arm re-inserts the core pin and closes the lid.'}];
const TOTAL=79;

const V=(x,y,z)=>new THREE.Vector3(x,z,-y);   // layout (Z-up, mm) -> world
const xray={checked:false},frameCb={checked:true};
let scene;
let R=null; // rig
const D2R=Math.PI/180,A0=75*D2R,L1=170,L2=170,ZS=160,OFF=24,GRIP=91,EX=110+170*Math.cos(A0),EZ=160+170*Math.sin(A0);
const MX=-100,MY=-40,ZP=91,HY=6,HZ=91,TL=50,BAR=[-100,-88,121],TRAV=104.7;
const HOME=[EX+170,-24,EZ-GRIP],ST=[235,80,78.3],AN=[375,95,76.3],AA=[375,25,180],AB=[375,25,80],AC=[375,95,82],PK=[290,-40,175],RK=[370,-155,76.3];
function rig(root){
  const frame=root.getObjectByName('frame');
  root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.metalness=.25;o.material.roughness=.5;}});
  const get=n=>frame.getObjectByName(n);
  const piv=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);g.updateMatrixWorld(true);return g;};
  const grab=(g,names)=>names.forEach(n=>{const o=get(n);if(o)g.attach(o);});
  const under=(o,pre)=>{const out=[];if(!o)return out;o.traverse(n=>{if(n.name.startsWith(pre))n.traverse(m=>{if(m.isMesh&&!out.includes(m.material))out.push(m.material);});});return out;};
  const GRIPPER=['Gripper_Body','Gripper_Micro_Servo','Gripper_Finger_Front','Gripper_Finger_Back'];
  const WRIST=['Wrist_Servo_Pitch',...GRIPPER];
  const yaw=piv(frame,110,0,0); grab(yaw,['Arm_Turntable','Arm_Shoulder_Yoke','NEMA17_Arm_Shoulder','Arm_Link_1','NEMA17_Arm_Elbow','Arm_Link_2',...WRIST]);
  const sh=piv(yaw,0,0,160); grab(sh,['Arm_Link_1','NEMA17_Arm_Elbow','Arm_Link_2',...WRIST]);
  const el=piv(sh,EX-110,0,EZ-160); grab(el,['Arm_Link_2',...WRIST]);
  const wr=piv(el,170,-24,0); grab(wr,WRIST);
  const roll=piv(wr,0,0,0); grab(roll,GRIPPER);
  const fF=get('Gripper_Finger_Front'),fB=get('Gripper_Finger_Back');const fF0=fF.position.clone(),fB0=fB.position.clone();
  const lid=piv(frame,MX,HY,HZ); grab(lid,['Mold_Lid_Frame','Mold_Lid_Insert_Silicone','Mold_Lid_LED_PCB','Mold_Lid_UV_LEDs','Mold_Lid_Cover_Spreader','Mold_Lid_Handle_Bar','Mold_Magnet_Catch_Lid']);
  const core=piv(frame,0,0,0); grab(core,['Mold_Core_Pin']);
  const spin=piv(frame,ST[0],ST[1],0); grab(spin,['Inspection_Stage_Top','Stage_V_Block','Stage_Spring_Clips']);
  const car=piv(frame,0,0,0); grab(car,['MGN12_Carriage_and_Bracket','S_Beam_Load_Cell','Indenter_Tip']);
  const tr=get('Part_Tube_UV_Resin'); const hold=piv(frame,MX,MY,ZP); hold.attach(tr);
  const clip=new THREE.Plane(new THREE.Vector3(-1,0,0),-200);
  const trMats=[];tr.traverse(o=>{if(o.isMesh){o.material.clippingPlanes=[clip];o.material.transparent=true;trMats.push(o.material);}});
  const see=[];[['Mold_Lid_Frame',.18],['Mold_Bottom_Frame',.18],['Mold_Lid_Insert_Silicone',.42],['Mold_Bottom_Insert_Silicone',.42],['Mold_Lid_Cover_Spreader',.15],['Mold_Lid_LED_PCB',.3],['Mold_Base_Spreader',.5]]
    .forEach(([n,op])=>{const o=get(n);o&&o.traverse(m=>m.isMesh&&see.push([m.material,op]));});
  const leds=[...under(get('Mold_Bottom_UV_LEDs'),'Mold_Bottom_UV_LEDs'),...under(get('Mold_Lid_UV_LEDs'),'Mold_Lid_UV_LEDs')];
  const uvL=[V(MX,MY,ZP-25),V(MX,MY,ZP+25)].map(p=>{const l=new THREE.PointLight(0x9b6bff,0,260,1.4);l.position.copy(p);scene.add(l);return l;});
  const lens=[];for(let i=1;i<=3;i++)lens.push(...under(get('Camera_'+i),'Lens'));
  const tubes=['Tube_Tank_to_Pump_IN','Tube_Pump_OUT_to_Mold'].map(get).filter(Boolean).map(o=>{let mm;o.traverse(m=>{if(m.isMesh)mm=m.material;});return mm;});
  const frameParts=[];frame.children.forEach(o=>{if(/^2020_|^Corner_Brackets/.test(o.name)&&!/Riser|Column/.test(o.name))frameParts.push(o);});
  return {yaw,sh,el,wr,roll,fF,fB,fF0,fB0,lid,core,spin,car,hold,clip,trMats,see,leds,uvL,lens,tubes,frameParts};
}

// ---------- kinematics (layout mm)
function ik(T){
  const dx=T[0]-110,dy=T[1],rho=Math.hypot(dx,dy),r=Math.sqrt(Math.max(rho*rho-OFF*OFF,1));
  const yaw=Math.atan2(dy,dx)+Math.atan2(OFF,r);
  const h=T[2]+GRIP-ZS,D=Math.min(Math.hypot(r,h),L1+L2-0.5);
  const a=Math.atan2(h,r)+Math.acos(Math.min(1,Math.max(-1,(L1*L1+D*D-L2*L2)/(2*L1*D))));
  const c=Math.atan2(h-L1*Math.sin(a),r-L1*Math.cos(a));
  return {yaw,a,c};
}
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
const lerp3=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,p[2]+(q[2]-p[2])*u];
const up=(p,dz)=>[p[0],p[1],p[2]+dz];
function barAt(th){const ry=BAR[1]-HY,rz=BAR[2]-HZ,c=Math.cos(th*D2R),s=Math.sin(th*D2R);return [BAR[0],HY+ry*c+rz*s,HZ-ry*s+rz*c];}
const B100=barAt(100),BUP=up(BAR,70),K0=[MX+87,MY,ZP],K1=[MX+147,MY,ZP],TB=[MX,MY,ZP];
const SEG=[[0,12,HOME,HOME],[12,14.5,HOME,BUP],[14.5,15.5,BUP,BAR],[15.5,16,BAR,BAR],[16,19.5,'lid',0,100],[19.5,20,B100,B100],[20,21,B100,up(B100,40)],
 [21,23,up(B100,40),up(K0,80)],[23,24,up(K0,80),K0],[24,24.4,K0,K0],[24.4,26.4,K0,K1],[26.4,26.8,K1,K1],[26.8,27.8,K1,up(K1,80)],
 [27.8,29.8,up(K1,80),up(TB,90)],[29.8,30.8,up(TB,90),TB],[30.8,31.2,TB,TB],[31.2,32.2,TB,up(TB,90)],
 [32.2,34.7,up(TB,90),up(ST,100)],[34.7,35.7,up(ST,100),ST],[35.7,36.1,ST,ST],[36.1,37.1,ST,up(ST,100)],[37.1,41.1,up(ST,100),up(ST,100)],
 [41.1,42.1,up(ST,100),ST],[42.1,42.5,ST,ST],[42.5,43.5,ST,up(ST,100)],[43.5,45.5,up(ST,100),AA],[45.5,46.3,AA,AB],[46.3,47.3,AB,AC],[47.3,47.8,AC,AN],[47.8,48.2,AN,AN],
 [48.2,48.8,AN,AC],[48.8,49.3,AC,AB],[49.3,49.9,AB,PK],[49.9,53.3,PK,PK],[53.3,53.9,PK,AB],[53.9,54.3,AB,AC],[54.3,54.6,AC,AN],[54.6,55,AN,AN],[55,55.5,AN,AC],[55.5,56.3,AC,AB],[56.3,57.1,AB,AA],
 [57.1,59.3,AA,up(RK,100)],[59.3,60.3,up(RK,100),RK],[60.3,60.7,RK,RK],[60.7,61.7,RK,up(RK,100)],
 [61.7,63.7,up(RK,100),up(K1,80)],[63.7,64.7,up(K1,80),K1],[64.7,65.1,K1,K1],[65.1,67.1,K1,K0],[67.1,67.5,K0,K0],[67.5,68.5,K0,up(K0,80)],
 [68.5,70.5,up(K0,80),up(B100,40)],[70.5,71.5,up(B100,40),B100],[71.5,71.9,B100,B100],[71.9,75.4,'lid',100,0],[75.4,75.8,BAR,BAR],[75.8,76.8,BAR,BUP],[76.8,79,BUP,HOME]];
function armT(t){for(const s of SEG){if(t>=s[0]&&t<=s[1]){const u=ease((t-s[0])/(s[1]-s[0]));return s[2]==='lid'?barAt(s[3]+(s[4]-s[3])*u):lerp3(s[2],s[3],u);}}return HOME;}
function lidA(t){if(t<16)return 0;if(t<19.5)return 100*ease((t-16)/3.5);if(t<71.9)return 100;if(t<75.4)return 100*(1-ease((t-71.9)/3.5));return 0;}
function coreX(t){if(t<24.4)return 0;if(t<26.4)return 60*ease((t-24.4)/2);if(t<65.1)return 60;if(t<67.1)return 60*(1-ease((t-65.1)/2));return 0;}
const GR=[[15.5,1],[19.5,0],[24,1],[26.4,0],[30.8,1],[35.7,0],[42.1,1],[47.8,0],[54.6,1],[60.3,0],[64.7,1],[67.1,0],[71.5,1],[75.4,0]];
function gripAmt(t){let v=0;for(const [tt,s] of GR){if(t>=tt)v=s===1?ease((t-tt)/.4):1-ease((t-tt)/.4);}return v;}
const spinR=t=>t<37.1?0:t<41.1?2*Math.PI*ease((t-37.1)/4):0;
function tubePose(t){
  if(t<31)return {p:TB,r:0};
  if(t<35.9)return {p:armT(t),r:0};
  if(t<42.3)return {p:ST,r:spinR(t)};
  if(t<48)return {p:armT(t),r:0};
  if(t<54.8)return {p:AN,r:0};
  if(t<60.5)return {p:armT(t),r:0};
  return {p:RK,r:0};
}
const AMBER=new THREE.Color(0xffa31a),CURED=new THREE.Color(0xf1e2b0);
function apply(t){
  const k=ik(armT(t)),thS=A0-k.a,thT=-k.c;
  R.yaw.rotation.z=k.yaw;R.sh.rotation.y=thS;R.el.rotation.y=thT-thS;R.wr.rotation.y=-thT;R.roll.rotation.z=-k.yaw;
  const g=(1-gripAmt(t))*4;R.fF.position.set(R.fF0.x,R.fF0.y-g,R.fF0.z);R.fB.position.set(R.fB0.x,R.fB0.y+g,R.fB0.z);
  R.lid.rotation.x=-lidA(t)*D2R;
  R.core.position.x=coreX(t);
  R.spin.rotation.z=spinR(t);
  const dz=t<49.9||t>53.3?0:t<51.3?-TRAV*ease((t-49.9)/1.4):t<52.1?-TRAV:-TRAV*(1-ease((t-52.1)/1.2));R.car.position.z=dz;
  const P=tubePose(t);R.hold.position.set(P.p[0],P.p[1],P.p[2]);R.hold.rotation.z=P.r;
  const fill=t<2?0:t<8?(t-2)/6:1,cure=t<8?0:t<12?(t-8)/4:1;
  R.clip.constant=t<31?(MX-TL/2-1)+(TL+2)*fill:1e5;
  R.trMats.forEach(m=>{m.color.copy(AMBER).lerp(CURED,cure);m.opacity=.8+.2*cure;m.emissive.setHex(0x3a1c00).multiplyScalar(1-cure);});
  const uv=t<8||t>12?0:Math.min(1,(t-8)/.4,(12-t)/.4);
  R.leds.forEach(m=>{m.emissive.setHex(0x9b6bff);m.emissiveIntensity=uv*2.5;});R.uvL.forEach(l=>l.intensity=uv*400);
  const fl=[37.7,39,40.3].some(f=>t>f&&t<f+.25)?1:0;R.lens.forEach(m=>{m.emissive.setHex(0xffffff);m.emissiveIntensity=fl*2;});
  const flow=t>2&&t<8?.5+.5*Math.sin(t*12):0;R.tubes.forEach(m=>{m.emissive.setHex(0xff9a1a);m.emissiveIntensity=flow*.6;});
  const xr=xray.checked;R.see.forEach(([m,o])=>{m.transparent=xr;m.opacity=xr?o:1;m.depthWrite=!xr;});
  R.frameParts.forEach(o=>o.visible=frameCb.checked);
}


// ---------- part names, taken from the CAD tree
function partName(n){
  if(/^Corner_Brackets|^2020_(?!Pump|Hardness)/.test(n))return 'Aluminum extrusion frame';
  if(n==='Part_Tube_UV_Resin')return 'Molded resin tube';
  if(/^(Cable|Tube)_/.test(n))n=n.replace('_',', ').replace(/_(IN|OUT)/g,'');
  const rack=n.match(/^Part_Rack_(REJECT|ACCEPT)/);
  if(rack)return rack[1]==='REJECT'?'Rejected parts rack':'Accepted parts rack';
  n=n.replace(/^2020_/,'').replace(/_\d{3}$/,'').replace(/^Station1/,'Station_1').replace(/_/g,' ');
  n=n.split(' ').map(w=>/[A-Z]/.test(w.slice(1))||w.length===1?w:w.toLowerCase()).join(' ');
  return n.charAt(0).toUpperCase()+n.slice(1);
}

const VIEW={target:[8,0,168],pos:[620,-1900,880],fov:18.2,aspect:2};

export async function mount(root,modelUrl,onProgress){
  const stage=root.querySelector('[data-stage]');
  const gltf=await new Promise((ok,err)=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .load(modelUrl,ok,e=>onProgress&&e.total&&onProgress(e.loaded/e.total),err));

  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.localClippingEnabled=true;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  scene=new THREE.Scene();scene.background=new THREE.Color('#24282a');
  scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
  scene.add(new THREE.HemisphereLight(0xdfe8ef,0x20262c,.35));
  const sun=new THREE.DirectionalLight(0xffffff,2.2);
  sun.position.copy(V(250,-700,1100));sun.target.position.copy(V(0,0,100));sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-650,right:650,top:650,bottom:-650,near:100,far:2500});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.8;
  scene.add(sun,sun.target);

  const model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);
  const meshes=[];
  model.getObjectByName('frame').children.forEach(c=>c.traverse(o=>{if(o.isMesh){o.userData.part=c.name;meshes.push(o);}}));
  R=rig(model);
  const lineMat=new THREE.LineBasicMaterial({color:0x101214,transparent:true,opacity:.55});
  meshes.forEach(o=>{
    o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.55;
    const l=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,32),lineMat);l.raycast=()=>{};o.add(l);
  });

  const cam=new THREE.PerspectiveCamera(VIEW.fov,VIEW.aspect,20,9000);
  const controls=new OrbitControls(cam,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.09;controls.zoomToCursor=true;
  controls.maxDistance=4200;controls.enableZoom=true;
  const canvas=renderer.domElement;
  canvas.style.touchAction='pan-y';           // vertical swipes still scroll the page
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interactive 3D model of the payload');
  // The wheel only zooms once the viewer has been clicked, so it never traps page scrolling.
  let engaged=false;
  stage.addEventListener('wheel',e=>{if(!engaged)e.stopPropagation();},{capture:true});
  canvas.addEventListener('pointerdown',()=>{engaged=true;});
  // three r160 reads pinch position in page coordinates, which breaks zoom-to-cursor on a scrolled page.
  canvas.addEventListener('pointerdown',e=>{controls.zoomToCursor=e.pointerType==='mouse';},{capture:true});
  stage.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')engaged=false;});

  // ---------- state
  let t=37,playing=false,dirty=true,last=0,played=false;
  const q=s=>root.querySelector(s);
  const playB=q('[data-play]'),scrub=q('[data-scrub]'),step=q('[data-step]'),part=q('[data-part]');
  scrub.max=TOTAL;
  let picked=null;
  function highlight(){if(picked)meshes.forEach(m=>{if(m.userData.part===picked)m.material.emissive.setHex(0x8a4a00);});}
  function update(){
    xray.checked=t>=2&&t<12;                  // see through the mold while it fills and cures
    apply(t);highlight();renderer.shadowMap.needsUpdate=true;dirty=true;
    const s=STEPS.find(s=>t>=s.t0&&t<s.t1);
    const name=s?s.name:'Idle, mold closed';
    if(step.textContent!==name)step.textContent=name;
    scrub.value=t;scrub.setAttribute('aria-valuetext',name);
  }
  function setPlaying(p){playing=p;playB.textContent=p?'Pause':'Play cycle';playB.setAttribute('aria-pressed',p);}
  playB.onclick=()=>{if(!played){t=0;played=true;}setPlaying(!playing);};
  scrub.oninput=()=>{played=true;t=+scrub.value;setPlaying(false);update();};
  function pick(name){
    if(picked)meshes.forEach(m=>{if(m.userData.part===picked)m.material.emissive.copy(m.userData.em);});
    picked=name;part.textContent=name?partName(name):'';part.hidden=!name;update();
  }
  meshes.forEach(m=>{m.userData.em=m.material.emissive.clone();});

  // ---------- tap a part
  const ray=new THREE.Raycaster();let down=null;
  canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null;});
  canvas.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);
    const hits=ray.intersectObjects(meshes,false),isFrame=h=>/^2020_(?!Pump|Hardness)|^Corner/.test(h.object.userData.part);
    const hit=hits.find(h=>!isFrame(h))||hits[0];   // reach parts behind the open frame
    const n=hit&&hit.object.userData.part;pick(n&&n!==picked?n:null);
  });

  // ---------- camera
  function fit(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);cam.aspect=w/h;
    const half=Math.tan(VIEW.fov*Math.PI/360);  // keep the full frame width in view on narrow screens
    cam.fov=2*Math.atan(half*Math.max(1,1.58/cam.aspect))*180/Math.PI;
    lineMat.opacity=w<640?.25:.55;
    cam.updateProjectionMatrix();dirty=true;
  }
  function reset(){controls.target.copy(V(...VIEW.target));cam.position.copy(V(...VIEW.pos));controls.update();dirty=true;}
  q('[data-reset]').onclick=()=>{pick(null);reset();};
  const lo=new THREE.Vector3(-450,0,-200),hi=new THREE.Vector3(450,400,200);   // keep the view centered on the payload
  controls.addEventListener('change',()=>{controls.target.clamp(lo,hi);dirty=true;});
  function keepOutside(){                     // closest zoom stops just outside the frame, from any angle
    const d=cam.position.clone().sub(controls.target).normalize(),c=controls.target;let e=1e9;
    for(const k of ['x','y','z'])if(Math.abs(d[k])>1e-4)e=Math.min(e,((d[k]>0?hi[k]:lo[k])-c[k])/d[k]);
    controls.minDistance=Math.max(60,e+50);
  }
  reset();fit();update();
  stage.appendChild(canvas);
  new ResizeObserver(fit).observe(stage);
  let visible=true;new IntersectionObserver(e=>{visible=e[0].isIntersecting;}).observe(stage);

  function loop(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(visible){
      if(playing){t+=dt;if(t>=TOTAL)t=0;update();}
      keepOutside();controls.update();
      if(dirty){dirty=false;renderer.render(scene,cam);}
    }
    requestAnimationFrame(loop);
  }
  renderer.render(scene,cam);requestAnimationFrame(loop);
}

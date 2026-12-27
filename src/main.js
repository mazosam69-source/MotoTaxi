import * as THREE from 'three';

const $ = (selector) => document.querySelector(selector);
const viewport = $('#viewport');
const speedLabel = $('#speed');
const loadingLabel = $('#loading');
const errorLabel = $('#error-message');
const missionLabel = $('#mission-text');
const missionStatus = $('#mission-status');
const callButton = $('#call-moto');
const balanceLabel = $('#fare');

let scene, camera, renderer, bike, clock;
let speed=0, heading=0, steering=0, elapsed=0, cash=0;
let cameraLook=new THREE.Vector3();
let viewportAspect=1;
let mission=null, passenger=null, destinationMarker=null;
const traffic=[], lights=[];
const input={left:false,right:false,accelerate:false,brake:false};

const PHYSICS={maxSpeed:14,acceleration:3.2,braking:7.5,drag:1.15,wheelbase:2.15,maxSteer:.30,steerResponse:5.5,lean:.19};

function material(color,roughness=.88,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function addBox(parent,size,pos,mat,name=''){
  const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.position.set(...pos);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function addCylinder(parent,rt,rb,h,pos,mat,rot=[0,0,0],segments=12){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);m.position.set(...pos);m.rotation.set(...rot);m.castShadow=true;parent.add(m);return m;
}
function addRod(parent,a,b,r,mat){
  const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),9),mat);
  m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;parent.add(m);return m;
}
function makeText(text,width=5.8){
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
  x.fillStyle='rgba(20,29,32,.86)';x.fillRect(0,0,512,128);x.strokeStyle='#e5c36c';x.lineWidth=7;x.strokeRect(4,4,504,120);
  x.fillStyle='#fff';x.font='bold 43px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,65);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sprite.scale.set(width,1.45,1);return sprite;
}
function createBike(){
  const g=new THREE.Group(),rubber=material('#17191c'),metal=material('#aeb7bd',.32,.75),dark=material('#343b40',.4,.65),red=material('#bd2929',.38,.18),seat=material('#242326');
  g.userData.wheels=[];
  for(const z of [-.92,.92]){
    const w=new THREE.Group();w.position.set(0,.48,z);
    const tire=new THREE.Mesh(new THREE.TorusGeometry(.39,.105,10,24),rubber);tire.rotation.y=Math.PI/2;tire.castShadow=true;w.add(tire);
    addCylinder(w,.12,.12,.18,[0,0,0],metal,[0,0,Math.PI/2]);addCylinder(w,.055,.055,.2,[0,0,0],dark,[0,0,Math.PI/2]);
    g.add(w);g.userData.wheels.push(w);
  }
  addRod(g,[0,.52,.9],[0,.88,-.35],.075,dark);addRod(g,[0,.52,-.9],[0,.88,-.35],.065,metal);
  addRod(g,[0,.88,-.35],[0,.72,.65],.065,dark);addRod(g,[0,.52,.9],[0,.73,.12],.045,metal);
  addBox(g,[.48,.48,.55],[0,.72,.2],dark);addBox(g,[.55,.42,.72],[0,1.16,-.22],red);
  addBox(g,[.48,.16,.85],[0,1.22,.48],seat);addBox(g,[.52,.08,.65],[0,.94,.95],red);
  addBox(g,[.48,.07,.72],[0,.91,-.98],red);addRod(g,[.29,.54,.65],[.29,.65,-.1],.055,metal);
  addBox(g,[.2,.12,.08],[0,1.05,1.32],material('#ef4545'));
  addCylinder(g,.17,.17,.13,[0,1.16,-1.24],material('#fff0c0'),[Math.PI/2,0,0]);
  addRod(g,[0,1.28,-.8],[0,1.48,-.8],.045,metal);addRod(g,[-.52,1.48,-.8],[.52,1.48,-.8],.045,dark);
  const rider=new THREE.Group();
  addCylinder(rider,.19,.2,.58,[0,1.68,.25],material('#263f68'));
  const head=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),material('#9a6545'));head.position.set(0,2.08,-.08);rider.add(head);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),material('#e5e8e9',.25,.2));helmet.scale.set(1,.82,1.05);helmet.position.set(0,2.17,-.08);rider.add(helmet);
  addRod(rider,[-.12,1.88,.1],[-.36,1.49,-.72],.085,material('#263f68'));addRod(rider,[.12,1.88,.1],[.36,1.49,-.72],.085,material('#263f68'));
  addRod(rider,[-.1,1.42,.35],[-.16,.83,.78],.11,material('#252a32'));addRod(rider,[.1,1.42,.35],[.16,.83,.78],.11,material('#252a32'));
  g.add(rider);g.name='MotoTaxi';return g;
}
function createHouse(x,z,i,axis='x'){
  const w=10+(i%3)*1.2,d=9+(i%4)*.8,h=i%7===0?7.1:4.2+(i%3)*.25;
  const palette=['#d8c6a5','#e0d8c8','#c7d0bf','#d49b7c','#d7c4a6','#b7c8c2','#e0b87f','#c9b4a0'];
  addBox(scene,[w,h,d],[x,h/2,z],material(palette[i%palette.length]),'casa');
  addBox(scene,[w+.25,.22,d+.25],[x,h+.11,z],material(['#8c5947','#777b78','#a28d70','#b3a38a'][i%4]));
  const win=material('#526b70',.3,.12),door=material('#76513a');
  if(axis==='x'){
    const face=x+(x<0?w/2+.04:-w/2-.04);
    [-2.5,2.5].forEach(o=>addBox(scene,[.06,1.15,1.25],[face,2.1,z+o],win));
    addBox(scene,[.07,2,1],[face,1,z],door);
  }else{
    const face=z+(z<0?d/2+.04:-d/2-.04);
    [-2.5,2.5].forEach(o=>addBox(scene,[1.25,1.15,.06],[x+o,2.1,face],win));
    addBox(scene,[1,2,.07],[x,1,face],door);
  }
}
function createTree(x,z,s=1){
  addCylinder(scene,.15*s,.2*s,2.1*s,[x,1.05*s,z],material('#68472f'));
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.2*s,10,8),material('#4d7d49'));crown.position.set(x,2.55*s,z);crown.scale.y=1.15;crown.castShadow=true;scene.add(crown);
}
function createPark(x,z,w,d,name){
  addBox(scene,[w,.16,d],[x,.03,z],material('#789b64'),name);
  addBox(scene,[1.8,.04,d-2],[x,.13,z],material('#d6ceb9'));
  addBox(scene,[w-2,.04,1.8],[x,.14,z],material('#d6ceb9'));
  for(const [dx,dz] of [[-w*.34,-d*.32],[w*.34,-d*.32],[-w*.34,d*.32],[w*.34,d*.32]])createTree(x+dx,z+dz,.72);
  const sign=makeText(name,7.2);sign.position.set(x,2.8,z-d/2-1);scene.add(sign);
}
function road(x,z,length,width,axis,kind='paved'){
  const asphalt=material(kind==='paved'?'#454747':'#8b806d');
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(axis==='x'?length:width,axis==='x'?width:length),asphalt);plane.rotation.x=-Math.PI/2;plane.position.set(x,.012,z);plane.receiveShadow=true;scene.add(plane);
  for(const side of [-1,1]){
    const walk=new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?length:1.8,.16,axis==='x'?1.8:length),material('#bcb7a8'));
    walk.position.set(x+(axis==='z'?side*(width/2+.9):0),.04,z+(axis==='x'?side*(width/2+.9):0));walk.receiveShadow=true;scene.add(walk);
  }
  if(kind==='paved'){
    for(let i=0;i<Math.floor(length/11);i++){const o=-length/2+5+i*11;const dash=new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?4.2:.12,.025,axis==='x'?.12:4.2),material('#e9e2ce'));dash.position.set(x+(axis==='x'?o:0),.03,z+(axis==='z'?o:0));scene.add(dash);}
  }
}
function createNeighborhood(){
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(440,440),material('#78935f'));ground.rotation.x=-Math.PI/2;ground.position.y=-.2;ground.receiveShadow=true;scene.add(ground);
  const xs=[-58,-20,18],zs=[-96,-72,-40,-8,24,56,88];
  xs.forEach((x,i)=>road(x,0,205,7.2,'z',i===1?'paved':'earth'));
  zs.forEach((z,i)=>road(0,z,205,7.2,'x',(i===1||i===3)?'paved':'earth'));
  createPark(-1,-24,27,24,'PARQUE GUAYACANES');createPark(37,8,27,25,'PARQUE DE LOS ENAMORADOS');
  let i=0;
  for(let a=0;a<xs.length-1;a++)for(let b=0;b<zs.length-1;b++){
    const cx=(xs[a]+xs[a+1])/2,cz=(zs[b]+zs[b+1])/2;
    if((Math.abs(cx+1)<17&&Math.abs(cz+24)<16)||(Math.abs(cx-37)<17&&Math.abs(cz-8)<17))continue;
    createHouse(cx-7,cz-6,i++,'x');createHouse(cx+7,cz+6,i++,'z');
    if((a+b)%2===0)createHouse(cx+7,cz-6,i++,'x');
    if(i%3===0)createTree(cx-12,cz+11,.65);
  }
  ['CALLE 31','CALLE 32','CALLE 33'].forEach((t,i)=>{const s=makeText(t,5.2);s.position.set(xs[i]+3,2.4,-94);scene.add(s);});
  ['CARRERA 2','CARRERA 2A','CARRERA 3','CARRERA 3A','CARRERA 4','CARRERA 4A','CARRERA 5'].forEach((t,i)=>{const s=makeText(t,5.2);s.position.set(-66,2.4,zs[i]+3);s.material.rotation=Math.PI/2;scene.add(s);});
}
function createCar(x,z,color,rotation=0){
  const g=new THREE.Group(),body=material(color,.48,.12),glass=material('#7b9ca6',.25,.1),tire=material('#202327');
  addBox(g,[2.05,.72,4.05],[0,.75,0],body);addBox(g,[1.7,.72,1.85],[0,1.38,-.12],glass);
  for(const wx of [-.88,.88])for(const wz of [-1.28,1.28]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,12),tire);w.rotation.z=Math.PI/2;w.position.set(wx,.42,wz);g.add(w);}
  g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
}
function createTraffic(){
  [[-27,14.5,'#d6d8d4',Math.PI/2],[10,46.5,'#315b85',Math.PI/2],[-50.5,-72,'#bd7a32',0],[10.5,72,'#e5e0d3',0]].forEach(v=>createCar(...v));
  const routes=[{x:-58,z:-90,axis:'z',dir:1,color:'#bd4038'},{x:18,z:82,axis:'z',dir:-1,color:'#326a9a'},{x:-90,z:-8,axis:'x',dir:1,color:'#d5d5cf'},{x:90,z:56,axis:'x',dir:-1,color:'#a9a34b'}];
  routes.forEach(r=>{const car=createCar(r.x,r.z,r.color,r.axis==='x'?(r.dir>0?-Math.PI/2:Math.PI/2):(r.dir>0?Math.PI:0));traffic.push({...r,car});});
}
function createLight(x,z){
  addCylinder(scene,.075,.075,4,[x,2,z],material('#30383b'));
  addBox(scene,[.48,1.22,.38],[x,3.75,z],material('#20282b'));
  const bulbs=[];
  [['#e33b35',4.12],['#e8bb36',3.76],['#48b96a',3.4]].forEach(([color,y])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.135,12,10),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.1}));m.position.set(x,y,z-.205);scene.add(m);bulbs.push(m);});
  lights.push({bulbs,offset:Math.random()*8});
}
function createStreetObjects(){[[-20,-8],[18,24],[-58,56]].forEach(([x,z])=>createLight(x+5,z+5));}
function updateTraffic(dt){
  traffic.forEach(t=>{if(t.axis==='z'){t.car.position.z+=t.dir*dt*4.2;if(t.car.position.z>105)t.car.position.z=-105;if(t.car.position.z< -105)t.car.position.z=105;}else{t.car.position.x+=t.dir*dt*4.2;if(t.car.position.x>105)t.car.position.x=-105;if(t.car.position.x< -105)t.car.position.x=105;}});
  lights.forEach(l=>{const p=(elapsed+l.offset)%12,active=p<5?2:p<6?1:0;l.bulbs.forEach((b,i)=>{b.material.emissiveIntensity=i===active?1.8:.04;});});
}
function randomRoadPoint(){
  const points=[[-58,-72],[-20,-40],[-20,24],[18,-8],[18,56],[-58,24],[-20,88],[18,-72]];
  const p=points[Math.floor(Math.random()*points.length)];return new THREE.Vector3(p[0],.04,p[1]);
}
function createPerson(pos){
  const g=new THREE.Group();addCylinder(g,.2,.23,.68,[0,1.05,0],material(['#e3a53c','#4b78a8','#a44e48','#55916a'][Math.floor(Math.random()*4)]));
  const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),material('#986b4c'));head.position.y=1.52;g.add(head);
  addRod(g,[-.13,.95,0],[-.19,.35,.05],.075,material('#303b48'));addRod(g,[.13,.95,0],[.19,.35,.05],.075,material('#303b48'));
  g.position.copy(pos);scene.add(g);
  const marker=new THREE.Mesh(new THREE.ConeGeometry(.35,.85,12),material('#f5bd45'));marker.position.set(pos.x,2.45,pos.z);scene.add(marker);
  return {person:g,marker,pos:pos.clone()};
}
function toast(message){const el=$('#toast');el.textContent=message;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,2800);}
function missionText(title,detail){missionLabel.textContent=title;missionStatus.textContent=detail;}
function requestMoto(){
  if(mission&&mission.phase!=='done'){toast('Terminá primero la carrera activa.');return;}
  const pickup=randomRoadPoint(),drop=randomRoadPoint();
  while(drop.distanceTo(pickup)<55)drop.copy(randomRoadPoint());
  const fare=3000+Math.floor(Math.random()*3)*1000;
  passenger=createPerson(pickup);
  const group=new THREE.Group();
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.12,20),material('#f5bd45'));disk.position.set(drop.x,.12,drop.z);group.add(disk);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,5,8),new THREE.MeshBasicMaterial({color:'#f5bd45',transparent:true,opacity:.42}));beam.position.set(drop.x,2.6,drop.z);group.add(beam);scene.add(group);destinationMarker=group;
  const name=['Don Carlos','Doña Marta','Kevin','La Mona','Andrés','Doña Gloria'][Math.floor(Math.random()*6)];
  mission={phase:'pickup',pickup,drop,fare,name};
  callButton.disabled=true;missionText('Recogé a '+name,'Pasajero esperando · Tarifa estimada $'+fare.toLocaleString('es-CO'));toast('¡Nueva carrera! Buscá el marcador amarillo.');
}
function finishMission(){
  const finished=mission;callButton.disabled=false;
  if(destinationMarker){scene.remove(destinationMarker);destinationMarker=null;}
  if(passenger){scene.remove(passenger.person);scene.remove(passenger.marker);passenger=null;}
  setTimeout(()=>{if(mission===finished&&mission?.phase==='done')mission=null;},2500);
}
function updateMission(dt){
  if(!mission)return;
  if(mission.phase==='pickup'&&passenger){
    passenger.marker.position.y=2.35+Math.sin(elapsed*3)*.18;
    if(bike.position.distanceTo(passenger.pos)<4.2){
      scene.remove(passenger.person);scene.remove(passenger.marker);passenger=null;mission.phase='drop';
      missionText('Llevá a '+mission.name+' al destino','Destino marcado · $'+mission.fare.toLocaleString('es-CO'));toast('Pasajero recogido. ¡A llevarlo!');
    }
  }else if(mission.phase==='drop'&&bike.position.distanceTo(mission.drop)<5.5){
    if(destinationMarker){scene.remove(destinationMarker);destinationMarker=null;}
    const outcome=Math.random();
    if(outcome<.55){
      mission.phase='done';cash+=mission.fare;balanceLabel.textContent='$'+cash.toLocaleString('es-CO');
      missionText('Carrera completada','Pagó $'+mission.fare.toLocaleString('es-CO'));toast('¡Pagó completo! +$'+mission.fare.toLocaleString('es-CO'));finishMission();
    }else if(outcome<.82){
      const paid=Math.max(1000,mission.fare-1000);mission.phase='done';cash+=paid;balanceLabel.textContent='$'+cash.toLocaleString('es-CO');
      missionText('Carrera completada','Regateó, pero pagó $'+paid.toLocaleString('es-CO'));toast('Regateó la tarifa. Recibiste $'+paid.toLocaleString('es-CO'));finishMission();
    }else{
      mission.phase='chase';passenger=createPerson(mission.drop.clone());missionText('¡No quiere pagar!','Perseguí al pasajero para recuperar $'+mission.fare.toLocaleString('es-CO'));toast('¡Se está volando sin pagar! ¡Alcanzalo!');
    }
  }else if(mission.phase==='chase'&&passenger){
    const away=new THREE.Vector3(passenger.person.position.x-bike.position.x,0,passenger.person.position.z-bike.position.z);
    if(away.length()>.01){away.normalize();passenger.person.position.addScaledVector(away,dt*2.6);passenger.marker.position.copy(passenger.person.position);passenger.marker.position.y=2.4;}
    if(bike.position.distanceTo(passenger.person.position)<2.8){
      mission.phase='done';cash+=mission.fare;balanceLabel.textContent='$'+cash.toLocaleString('es-CO');
      missionText('¡Lo alcanzaste!','Recuperaste $'+mission.fare.toLocaleString('es-CO'));toast('¡Cobro recuperado! +$'+mission.fare.toLocaleString('es-CO'));finishMission();
    }
  }
}
function setup(){
  scene=new THREE.Scene();scene.background=new THREE.Color('#a9c8d5');scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,700);
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;viewport.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);sun.position.set(-45,65,35);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;sun.shadow.normalBias=.04;scene.add(sun);
  createNeighborhood();createStreetObjects();createTraffic();
  bike=createBike();bike.position.set(-20,.02,82);scene.add(bike);camera.position.set(-20,5,91);cameraLook.set(-20,1.1,68);clock=new THREE.Clock();
}
function control(name,pressed){if(!(name in input))return;input[name]=pressed;document.querySelectorAll('[data-control="'+name+'"]').forEach(b=>b.classList.toggle('active',pressed));}
function bindControls(){
  const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const k=keys[e.code];if(k){e.preventDefault();control(k,true);}});
  addEventListener('keyup',e=>{const k=keys[e.code];if(k){e.preventDefault();control(k,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(k=>control(k,false)));
  document.querySelectorAll('[data-control]').forEach(btn=>{
    const k=btn.dataset.control;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);control(k,true);});
    const release=e=>{e.preventDefault();control(k,false);};btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',()=>control(k,false));
  });
  callButton.addEventListener('click',requestMoto);
}
function updateBike(dt){
  speed+=input.accelerate?PHYSICS.acceleration*dt:0;speed-=input.brake?PHYSICS.braking*dt:(!input.accelerate?PHYSICS.drag*dt:0);speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);
  const target=Number(input.right)-Number(input.left);steering=THREE.MathUtils.damp(steering,target,PHYSICS.steerResponse,dt);
  const angle=steering*PHYSICS.maxSteer;heading+=(speed/PHYSICS.wheelbase)*Math.tan(angle)*dt;
  const distance=speed*dt;bike.position.x+=Math.sin(heading)*distance;bike.position.z-=Math.cos(heading)*distance;
  bike.rotation.y=-heading;bike.rotation.z=-angle*Math.min(speed/11,1)*PHYSICS.lean;
  bike.userData.wheels.forEach(w=>w.rotation.x-=distance/.39);speedLabel.textContent=Math.round(speed*3.6);
}
function updateCamera(dt){
  const distance=viewportAspect>1.3?9.8:8.2;
  const desired=new THREE.Vector3(bike.position.x-Math.sin(heading)*distance,viewportAspect>1.3?4.7:4.1,bike.position.z+Math.cos(heading)*distance);
  camera.position.lerp(desired,1-Math.exp(-6.5*dt));
  const ahead=4.5+Math.min(speed*.18,3);
  const look=new THREE.Vector3(bike.position.x+Math.sin(heading)*ahead,1.15,bike.position.z-Math.cos(heading)*ahead);
  cameraLook.lerp(look,1-Math.exp(-7*dt));camera.lookAt(cameraLook);
}
function resize(){if(!camera||!renderer)return;viewportAspect=innerWidth/innerHeight;camera.aspect=viewportAspect;const fov=2*Math.atan(Math.tan(THREE.MathUtils.degToRad(85)/2)/viewportAspect)*180/Math.PI;camera.fov=THREE.MathUtils.clamp(fov,48,82);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);elapsed+=dt;
  updateBike(dt);updateTraffic(dt);updateMission(dt);updateCamera(dt);renderer.render(scene,camera);
}
function start(){
  try{setup();bindControls();resize();addEventListener('resize',resize);if(window.visualViewport)visualViewport.addEventListener('resize',resize);loadingLabel.hidden=true;animate();}
  catch(error){console.error(error);loadingLabel.hidden=true;errorLabel.hidden=false;errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;}
}
start();

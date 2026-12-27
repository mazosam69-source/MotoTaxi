import * as THREE from 'three';

const viewport = document.querySelector('#viewport');
const speedLabel = document.querySelector('#speed');
const loadingLabel = document.querySelector('#loading');
const errorLabel = document.querySelector('#error-message');

let scene, camera, renderer, motorcycle, clock;
let speed = 0;                 // metros por segundo
let heading = 0;               // radianes; 0 = norte (-Z)
let steering = 0;
let cameraLook = new THREE.Vector3();
const input = { left:false, right:false, accelerate:false, brake:false };
const missionLabel = document.querySelector('#mission-text');
const missionStatus = document.querySelector('#mission-status');
const callButton = document.querySelector('#call-moto');
const balanceLabel = document.querySelector('#fare');
let cashBalance = 0;
const toastLabel = document.querySelector('#toast');
let mission = null;
let passenger = null;
let destinationMarker = null;
let traffic = [];
let trafficLights = [];
let gameElapsed = 0;
let toastTimeout = 0;

const PHYSICS = {
  maxSpeed: 14,                // 50.4 km/h: límite urbano ajustable
  acceleration: 3.2,           // m/s²
  braking: 7.5,                // m/s²
  rollingResistance: 1.15,     // m/s²
  wheelbase: 2.15,              // metros
  maxSteerAngle: 0.30,         // radianes
  steeringResponse: 5.5,
  leanAngle: 0.19
};

const WORLD = {
  roadWidth: 7.2,
  avenueWidth: 8.5,
  blockDepth: 31,
  blockWidth: 28
};

function mat(color, roughness=0.9, metalness=0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function box(parent, size, position, material, name='') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, radiusTop, radiusBottom, height, position, material, rotation=[0,0,0], segments=12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,segments),material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function rod(parent,a,b,radius,material) {
  const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
  const direction=end.clone().sub(start);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),9),material);
  mesh.position.copy(start).add(end).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  mesh.castShadow=true;
  parent.add(mesh);
  return mesh;
}

function createMotorcycle() {
  const bike=new THREE.Group();
  bike.name='MotoTaxi - moto del jugador';
  const rubber=mat('#17191c'), metal=mat('#aeb7bd',.32,.75);
  const dark=mat('#343b40',.4,.65), red=mat('#bd2929',.38,.18);
  const black=mat('#171b20',.5,.1), seat=mat('#242326');
  const lamp=new THREE.MeshStandardMaterial({color:'#fff0c0',emissive:'#ffe3a0',emissiveIntensity:.5});
  const wheels=[];

  for(const z of [-.92,.92]){
    const wheel=new THREE.Group();
    wheel.position.set(0,.48,z);
    const tire=new THREE.Mesh(new THREE.TorusGeometry(.39,.105,10,24),rubber);
    tire.rotation.y=Math.PI/2; tire.castShadow=true; wheel.add(tire);
    cylinder(wheel,.12,.12,.18,[0,0,0],metal,[0,0,Math.PI/2]);
    cylinder(wheel,.055,.055,.2,[0,0,0],dark,[0,0,Math.PI/2]);
    bike.add(wheel); wheels.push(wheel);
  }
  bike.userData.wheels=wheels;

  rod(bike,[0,.52,.9],[0,.88,-.35],.075,dark);
  rod(bike,[0,.52,-.9],[0,.88,-.35],.065,metal);
  rod(bike,[0,.88,-.35],[0,.72,.65],.065,dark);
  rod(bike,[0,.52,.9],[0,.73,.12],.045,metal);
  box(bike,[.48,.48,.55],[0,.72,.2],dark,'motor');
  box(bike,[.55,.42,.72],[0,1.16,-.22],red,'tanque');
  box(bike,[.48,.16,.85],[0,1.22,.48],seat,'sillin');
  box(bike,[.52,.08,.65],[0,.94,.95],red,'guardabarros trasero');
  box(bike,[.48,.07,.72],[0,.91,-.98],red,'guardabarros delantero');
  rod(bike,[.29,.54,.65],[.29,.65,-.1],.055,metal);
  cylinder(bike,.075,.075,.28,[.29,.56,.76],dark,[Math.PI/2,0,0]);
  box(bike,[.2,.12,.08],[0,1.05,1.32],mat('#ef4545'),'stop');
  cylinder(bike,.17,.17,.13,[0,1.16,-1.24],lamp,[Math.PI/2,0,0]);
  rod(bike,[0,1.28,-.8],[0,1.48,-.8],.045,metal);
  rod(bike,[-.52,1.48,-.8],[.52,1.48,-.8],.045,dark);
  rod(bike,[-.4,1.48,-.8],[-.49,1.82,-.92],.025,metal);
  rod(bike,[.4,1.48,-.8],[.49,1.82,-.92],.025,metal);
  cylinder(bike,.14,.14,.035,[-.49,1.83,-.92],black,[0,0,Math.PI/2]);
  cylinder(bike,.14,.14,.035,[.49,1.83,-.92],black,[0,0,Math.PI/2]);

  const rider=new THREE.Group(), skin=mat('#9a6545'), shirt=mat('#263f68'), pants=mat('#252a32'), helmet=mat('#e5e8e9',.25,.2);
  cylinder(rider,.19,.2,.58,[0,1.68,.25],shirt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),skin); head.position.set(0,2.08,-.08); rider.add(head);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),helmet); cap.scale.set(1,.82,1.05); cap.position.set(0,2.17,-.08); rider.add(cap);
  rod(rider,[-.12,1.88,.1],[-.36,1.49,-.72],.085,shirt);
  rod(rider,[.12,1.88,.1],[.36,1.49,-.72],.085,shirt);
  rod(rider,[-.1,1.42,.35],[-.16,.83,.78],.11,pants);
  rod(rider,[.1,1.42,.35],[.16,.83,.78],.11,pants);
  bike.add(rider);
  return bike;
}

function makeTextSprite(text, width=5.8) {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='rgba(20,29,32,.84)'; ctx.fillRect(0,0,512,128);
  ctx.strokeStyle='#e5c36c'; ctx.lineWidth=7; ctx.strokeRect(4,4,504,120);
  ctx.fillStyle='#fff'; ctx.font='bold 43px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,256,65);
  const texture=new THREE.CanvasTexture(canvas);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
  sprite.scale.set(width,1.45,1);
  return sprite;
}
function addStreetSign(text,x,z,rotation=0) {
  const sprite=makeTextSprite(text);
  sprite.position.set(x,2.6,z); sprite.material.rotation=rotation; scene.add(sprite);
}

const buildingPalette=['#d8c6a5','#e0d8c8','#c7d0bf','#d49b7c','#d7c4a6','#b7c8c2','#e0b87f','#c9b4a0'];
function createHouse(x,z,index,frontAxis='x') {
  const width=10+(index%3)*1.2;
  const depth=9+(index%4)*.8;
  const floors=(index%7===0)?2:1;
  const height=floors===2?7.1:4.2+(index%3)*.25;
  const wall=mat(buildingPalette[index%buildingPalette.length]);
  const roof=mat(['#8c5947','#777b78','#a28d70','#b3a38a'][index%4]);
  box(scene,[width,height,depth],[x,height/2,z],wall,'casa Guayacanes');
  box(scene,[width+.25,.22,depth+.25],[x,height+.11,z],roof,'cubierta');

  const windowMat=mat('#526b70',.3,.12);
  const doorMat=mat(['#76513a','#5f4938','#8a6246'][index%3]);
  if(frontAxis==='x') {
    const face=x+(x<0?width/2+.035:-width/2-.035);
    for(const offset of [-2.5,2.5]) box(scene,[.06,1.15,1.25],[face,2.1,z+offset],windowMat,'ventana');
    box(scene,[.07,2.0,1.0],[face,1.0,z],doorMat,'puerta');
  } else {
    const face=z+(z<0?depth/2+.035:-depth/2-.035);
    for(const offset of [-2.5,2.5]) box(scene,[1.25,1.15,.06],[x+offset,2.1,face],windowMat,'ventana');
    box(scene,[1.0,2.0,.07],[x,1.0,face],doorMat,'puerta');
  }
  // Alero sencillo y zócalo para dar volumen a las fachadas.
  box(scene,[width+.35,.18,depth+.35],[x,height+.23,z],mat('#b7a58b'),'alero');
}

function createTree(x,z,scale=1) {
  const trunk=mat('#68472f');
  const foliage=[mat('#3f7045'),mat('#54834c'),mat('#668c50')];
  cylinder(scene,.15*scale,.2*scale,2.1*scale,[x,1.05*scale,z],trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.2*scale,10,8),foliage[Math.abs(Math.floor(x+z))%3]);
  crown.position.set(x,2.55*scale,z); crown.scale.y=1.15; crown.castShadow=true; scene.add(crown);
}
function createPark(cx,cz,width,depth,title,variant=0) {
  const grass=mat(variant?'#6b965c':'#789b64');
  const path=mat('#d6ceb9');
  const border=mat('#c4bba6');
  box(scene,[width,.16,depth],[cx,.03,cz],grass,title);
  box(scene,[1.8,.035,depth-2],[cx,.13,cz],path,'sendero longitudinal');
  box(scene,[width-2,.035,1.8],[cx,.14,cz],path,'sendero transversal');
  // Canteros, bancas y juegos del parque.
  for(const [dx,dz] of [[-width*.34,-depth*.32],[width*.34,-depth*.32],[-width*.34,depth*.32],[width*.34,depth*.32]]) {
    box(scene,[2.5,.22,2.5],[cx+dx,.24,cz+dz],border,'jardinera');
    createTree(cx+dx,cz+dz,.72);
  }
  for(const [dx,dz] of [[-2.8,-3.5],[2.8,3.5]]) {
    box(scene,[1.9,.15,.5],[cx+dx,.65,cz+dz],mat('#79553b'),'banca');
    box(scene,[1.9,.48,.12],[cx+dx,.38,cz+dz+.2],mat('#79553b'),'respaldo');
  }
  const sign=makeTextSprite(title,7.2); sign.position.set(cx,2.9,cz-depth/2-1.2); scene.add(sign);
}

function createRoadSegment(x,z,length,width,orientation,kind='paved') {
  const asphalt=mat(kind==='paved'?'#454747':'#8b806d',.98);
  const sidewalk=mat('#bcb7a8');
  const curb=mat('#ded8c8');
  const road=new THREE.Mesh(new THREE.PlaneGeometry(orientation==='x'?length:width,orientation==='x'?width:length),asphalt);
  road.rotation.x=-Math.PI/2; road.position.set(x,.012,z); road.receiveShadow=true; scene.add(road);

  const sideOffset=width/2+.9;
  for(const side of [-1,1]) {
    const walk=new THREE.Mesh(
      new THREE.BoxGeometry(orientation==='x'?length:1.8,.16,orientation==='x'?1.8:length),
      sidewalk
    );
    walk.position.set(x+(orientation==='z'?side*sideOffset:0),.04,z+(orientation==='x'?side*sideOffset:0));
    walk.receiveShadow=true; scene.add(walk);
    const curbMesh=new THREE.Mesh(
      new THREE.BoxGeometry(orientation==='x'?length:.16,.2,orientation==='x'?.16:length),
      curb
    );
    curbMesh.position.set(x+(orientation==='z'?side*(width/2):0),.08,z+(orientation==='x'?side*(width/2):0));
    scene.add(curbMesh);
  }

  // Eje central: línea discontinua en vías pavimentadas principales.
  if(kind==='paved' && width>=7) {
    const dashCount=Math.floor(length/11);
    for(let i=0;i<dashCount;i++) {
      const offset=-length/2+5+i*11;
      const dash=new THREE.Mesh(new THREE.BoxGeometry(orientation==='x'?4.2:.12,.025,orientation==='x'?.12:4.2),mat('#e9e2ce'));
      dash.position.set(x+(orientation==='x'?offset:0),.03,z+(orientation==='z'?offset:0));
      scene.add(dash);
    }
  }
}

function createNeighborhood() {
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(440,440),mat('#78935f'));
  ground.rotation.x=-Math.PI/2; ground.position.y=-.2; ground.receiveShadow=true; scene.add(ground);

  // La captura muestra carreras horizontales y calles verticales.
  // Coordenadas aproximadas: Calle 31 al oeste, Calle 32 al centro-este, Calle 33 al este.
  const calleX=[-58,-20,18];
  const carreraZ=[-96,-72,-40,-8,24,56,88];
  const calleNames=['CALLE 31','CALLE 32','CALLE 33'];
  const carreraNames=['CARRERA 2','CARRERA 2A','CARRERA 3','CARRERA 3A','CARRERA 4','CARRERA 4A','CARRERA 5'];

  // Calle 32 y Carrera 2A aparecen pavimentadas en las vistas de marzo de 2024.
  calleX.forEach((x,i)=>createRoadSegment(x,0,205,7.2,'z',i===1?'paved':'earth'));
  carreraZ.forEach((z,i)=>createRoadSegment(0,z,205,7.2,'x',(i===1||i===3)?'paved':'earth'));

  // Parque Guayacanes: manzana entre Carrera 3 y Carrera 3A, al costado de Calle 32.
  createPark(-1,-24,27,24,'PARQUE GUAYACANES',0);
  // Parque de los Enamorados en la manzana vecina, hacia Calle 33.
  createPark(37,8,27,25,'PARQUE DE LOS ENAMORADOS',1);

  // Manzanas: casas pequeñas y medianas, patios, separaciones y árboles.
  let index=0;
  for(let ix=0;ix<calleX.length-1;ix++) {
    for(let iz=0;iz<carreraZ.length-1;iz++) {
      const cx=(calleX[ix]+calleX[ix+1])/2;
      const cz=(carreraZ[iz]+carreraZ[iz+1])/2;
      const parkBlock=(Math.abs(cx+1)<17&&Math.abs(cz+24)<16)||(Math.abs(cx-37)<17&&Math.abs(cz-8)<17);
      if(parkBlock) continue;

      // Dos o tres casas por manzana; no se llena cada lote para conservar patios y vegetación.
      createHouse(cx-7,cz-6,index++,'x');
      createHouse(cx+7,cz+6,index++,'z');
      if((ix+iz)%2===0) createHouse(cx+7,cz-6,index++,'x');

      if(index%3===0) createTree(cx-12,cz+11,.65);
      if(index%4===0) createTree(cx+12,cz-11,.7);
    }
  }

  // Rótulos de calles en las esquinas, no sobre el centro de la calzada.
  calleX.forEach((x,i)=>{
    const sign=makeTextSprite(calleNames[i],5.2);
    sign.position.set(x+3,2.4,-94); scene.add(sign);
  });
  carreraZ.forEach((z,i)=>{
    const sign=makeTextSprite(carreraNames[i],5.2);
    sign.position.set(-66,2.4,z+3); sign.material.rotation=Math.PI/2; scene.add(sign);
  });

  // Referencia visual de zona verde y vegetación tropical periférica.
  for(let i=0;i<22;i++) {
    const x=-105+(i%11)*21;
    const z=-105+Math.floor(i/11)*210;
    createTree(x,z,.9);
  }
}

function createCar(x,z,color='#d84b3e',rotation=0) {
  const car=new THREE.Group();
  const body=mat(color,.48,.12), glass=mat('#7b9ca6',.25,.1), tire=mat('#202327');
  box(car,[2.05,.72,4.05],[0,.75,0],body,'carro');
  box(car,[1.7,.72,1.85],[0,1.38,-.12],glass,'cabina');
  for(const wx of [-.88,.88]) for(const wz of [-1.28,1.28]) {
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,12),tire);
    wheel.rotation.z=Math.PI/2; wheel.position.set(wx,.42,wz); car.add(wheel);
  }
  for(const lx of [-.68,.68]) {
    box(car,[.35,.18,.08],[lx,.86,-2.05],mat('#fff0bf'),'farola');
    box(car,[.35,.18,.08],[lx,.86,2.05],mat('#e33b35'),'stop');
  }
  car.position.set(x,0,z); car.rotation.y=rotation; scene.add(car);
  return car;
}
function createTraffic() {
  // Vehículos estacionados junto al andén, sin bloquear el carril.
  [[-27,8,'#d6d8d4',Math.PI/2],[10,40,'#315b85',Math.PI/2],[-48,-72,'#bd7a32',0],[12,72,'#e5e0d3',0]].forEach(v=>createCar(v[0],v[1],v[2],v[3]));
  // Tráfico sencillo en recorridos rectos del barrio.
  const routes=[
    {x:-58,z:-90,axis:'z',dir:1,color:'#bd4038'},
    {x:18,z:82,axis:'z',dir:-1,color:'#326a9a'},
    {x:-90,z:-8,axis:'x',dir:1,color:'#d5d5cf'},
    {x:90,z:56,axis:'x',dir:-1,color:'#a9a34b'}
  ];
  routes.forEach(route=>{
    const car=createCar(route.x,route.z,route.color,route.axis==='x'?(route.dir>0?-Math.PI/2:Math.PI/2):(route.dir>0?Math.PI:0));
    traffic.push({...route,car});
  });
}
function createTrafficLight(x,z,rotation=0) {
  const pole=mat('#30383b'), housing=mat('#20282b');
  cylinder(scene,.075,.075,4,[x,2,z],pole);
  box(scene,[.48,1.22,.38],[x,3.75,z],housing,'semaforo');
  const bulbs=[];
  [['#e33b35',4.12],['#e8bb36',3.76],['#48b96a',3.4]].forEach(([color,y])=>{
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.135,12,10),mat(color));
    bulb.position.set(x,y,z-.205); scene.add(bulb); bulbs.push(bulb);
  });
  trafficLights.push({bulbs,offset:Math.random()*8});
}
function createStreetInfrastructure() {
  // Semáforos en cruces principales y señales de PARE en vías secundarias.
  [[-20,-8],[18,24],[-58,56]].forEach(([x,z])=>createTrafficLight(x+5,z+5));
  const signMat=mat('#f4f0e6'), redMat=mat('#c93330');
  [[-24,-72],[14,40]].forEach(([x,z])=>{
    cylinder(scene,.055,.055,2.5,[x,1.25,z],mat('#555b5c'));
    cylinder(scene,.48,.48,.08,[x,2.45,z],redMat,[Math.PI/2,0,0],6);
    const label=makeTextSprite('PARE',2.2); label.position.set(x,2.45,z-.12); scene.add(label);
  });
}
function updateTraffic(dt) {
  for(const item of traffic) {
    if(item.axis==='z') {
      item.car.position.z+=item.dir*dt*4.2;
      if(item.car.position.z>105)item.car.position.z=-105;
      if(item.car.position.z< -105)item.car.position.z=105;
    } else {
      item.car.position.x+=item.dir*dt*4.2;
      if(item.car.position.x>105)item.car.position.x=-105;
      if(item.car.position.x< -105)item.car.position.x=105;
    }
  }
  trafficLights.forEach(light=>{
    const phase=(gameElapsed+light.offset)%12;
    const active=phase<5?2:phase<6?1:0;
    light.bulbs.forEach((bulb,i)=>{
      bulb.material.emissive=new THREE.Color(i===active?['#e33b35','#e8bb36','#48b96a'][i]:'#111111');
      bulb.material.emissiveIntensity=i===active?1.8:.05;
    });
  });
}
function randomRoadPoint() {
  const points=[[-58,-72],[-20,-40],[-20,24],[18,-8],[18,56],[-58,24],[-20,88],[18,-72]];
  const p=points[Math.floor(Math.random()*points.length)];
  return new THREE.Vector3(p[0]+(Math.random()-.5)*2,.04,p[1]+(Math.random()-.5)*2);
}
function makePassenger(position) {
  const person=new THREE.Group(), skin=mat('#986b4c'), shirt=mat(['#e3a53c','#4b78a8','#a44e48','#55916a'][Math.floor(Math.random()*4)]), pants=mat('#303b48');
  cylinder(person,.2,.23,.68,[0,1.05,0],shirt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),skin); head.position.y=1.52; person.add(head);
  rod(person,[-.13,.95,0],[-.19,.35,.05],.075,pants);
  rod(person,[.13,.95,0],[.19,.35,.05],.075,pants);
  rod(person,[-.17,1.25,0],[-.3,.8,-.05],.065,shirt);
  rod(person,[.17,1.25,0],[.3,.8,-.05],.065,shirt);
  person.position.copy(position); scene.add(person);
  const marker=new THREE.Mesh(new THREE.ConeGeometry(.35,.85,12),mat('#f5bd45'));
  marker.position.set(position.x,2.45,position.z); scene.add(marker);
  return {person,marker,position:position.clone(),running:false};
}
function showToast(message) {
  if(!toastLabel)return;
  toastLabel.textContent=message; toastLabel.hidden=false;
  clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>toastLabel.hidden=true,2800);
}
function updateMissionText(text,status='') {
  if(missionLabel)missionLabel.textContent=text;
  if(missionStatus)missionStatus.textContent=status;
}
function requestMoto() {
  if(mission && mission.phase!=='done') {
    showToast('Terminá primero la carrera que tenés activa.');
    return;
  }
  const pickup=randomRoadPoint(), dropoff=randomRoadPoint();
  while(dropoff.distanceTo(pickup)<55) dropoff.copy(randomRoadPoint());
  const fare=3000+Math.floor(Math.random()*3)*1000;
  passenger=makePassenger(pickup);
  const marker=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.12,20),mat('#f5bd45'));
  marker.position.set(dropoff.x,.12,dropoff.z); scene.add(marker);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,5,8),new THREE.MeshBasicMaterial({color:'#f5bd45',transparent:true,opacity:.42}));
  beam.position.set(dropoff.x,2.6,dropoff.z); scene.add(beam);
  destinationMarker=new THREE.Group(); destinationMarker.add(marker,beam); scene.add(destinationMarker);
  mission={phase:'pickup',pickup,dropoff,fare,passengerName:['Don Carlos','Doña Marta','Kevin','La Mona','Andrés','Doña Gloria'][Math.floor(Math.random()*6)],refused:false};
  if(callButton)callButton.disabled=true;
  if(fareLabel)fareLabel.textContent='
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  createStreetInfrastructure();
  createTraffic();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  gameElapsed+=dt;
  updateBike(dt);
  updateTraffic(dt);
  updateMission(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  const aspect=innerWidth/innerHeight;
  camera.fov=THREE.MathUtils.clamp(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(85)/2)/aspect)*180/Math.PI,48,82);
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    if(callButton)callButton.addEventListener('click',requestMoto);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+fare.toLocaleString('es-CO');
  updateMissionText('Recogé a '+mission.passengerName,'Pasajero esperando · Tarifa estimada 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+fare.toLocaleString('es-CO'));
  showToast('¡Nueva carrera! Buscá el marcador amarillo.');
}
function updateMission(dt) {
  if(!mission)return;
  if(mission.phase==='pickup') {
    passenger.marker.position.y=2.35+Math.sin(gameElapsed*3)*.18;
    if(motorcycle.position.distanceTo(passenger.position)<4.2) {
      scene.remove(passenger.marker); scene.remove(passenger.person); passenger=null;
      mission.phase='dropoff';
      updateMissionText('Llevá a '+mission.passengerName+' al destino','Destino marcado · 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
      showToast('Pasajero recogido. ¡A llevarlo!');
    }
  } else if(mission.phase==='dropoff') {
    if(motorcycle.position.distanceTo(mission.dropoff)<5.5) {
      scene.remove(destinationMarker); destinationMarker=null;
      const outcome=Math.random();
      if(outcome<.55) {
        mission.phase='done'; updateMissionText('Carrera completada','El pasajero pagó 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
        showToast('¡Pagó completo! +
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
        finishMission();
      } else if(outcome<.82) {
        const paid=Math.max(1000,mission.fare-1000);
        mission.phase='done'; updateMissionText('Carrera completada','Regateó, pero pagó 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+paid.toLocaleString('es-CO'));
        showToast('Regateó la tarifa. Recibiste 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+paid.toLocaleString('es-CO'));
        finishMission();
      } else {
        mission.phase='chase'; mission.refused=true;
        passenger=makePassenger(mission.dropoff.clone());
        passenger.running=true;
        updateMissionText('¡No quiere pagar!','Perseguí al pasajero para recuperar 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
        showToast('¡Se está volando sin pagar! ¡Alcanzalo!');
      }
    }
  } else if(mission.phase==='chase' && passenger) {
    const away=new THREE.Vector3(motorcycle.position.x-passenger.person.position.x,0,motorcycle.position.z-passenger.person.position.z);
    if(away.length()>0.01) {
      away.normalize(); passenger.person.position.addScaledVector(away,-dt*2.6);
      passenger.marker.position.copy(passenger.person.position); passenger.marker.position.y=2.4;
    }
    if(motorcycle.position.distanceTo(passenger.person.position)<2.8) {
      scene.remove(passenger.person); scene.remove(passenger.marker); passenger=null;
      mission.phase='done'; updateMissionText('¡Lo alcanzaste!','Recuperaste 
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
      showToast('¡Cobro recuperado! +
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();+mission.fare.toLocaleString('es-CO'));
      finishMission();
    }
  }
}
function finishMission() {
  if(callButton)callButton.disabled=false;
  if(destinationMarker){scene.remove(destinationMarker);destinationMarker=null;}
  if(passenger){scene.remove(passenger.person);scene.remove(passenger.marker);passenger=null;}
  const completedMission=mission;
  setTimeout(()=>{if(mission===completedMission&&mission?.phase==='done')mission=null;},2500);
}

function setupScene() {
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',95,260);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,700);

  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.0));
  const sun=new THREE.DirectionalLight('#fff0d2',2.8);
  sun.position.set(-45,65,35); sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90;
  sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  sun.shadow.normalBias=.04; scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  // Inicio sobre Calle 32, cerca del tramo que aparece al comienzo del recorrido del video.
  motorcycle.position.set(-20,.02,82);
  scene.add(motorcycle);
  camera.position.set(-20,5,78);
  cameraLook.set(-20,1.1,60);
  clock=new THREE.Clock();
}

function setControl(control,pressed) {
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls() {
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake'};
  addEventListener('keydown',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,true);}});
  addEventListener('keyup',e=>{const c=map[e.code];if(c){e.preventDefault();setControl(c,false);}});
  addEventListener('blur',()=>Object.keys(input).forEach(c=>setControl(c,false)));
  document.querySelectorAll('[data-control]').forEach(button=>{
    const c=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);setControl(c,true);});
    const release=e=>{e.preventDefault();setControl(c,false);};
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',()=>setControl(c,false));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
}

function updateBike(dt) {
  const throttle=input.accelerate?1:0;
  const brake=input.brake?1:0;
  const drag=PHYSICS.rollingResistance;
  speed+=throttle*PHYSICS.acceleration*dt;
  speed-=brake*PHYSICS.braking*dt;
  if(!throttle && !brake) speed-=drag*dt;
  speed=THREE.MathUtils.clamp(speed,0,PHYSICS.maxSpeed);

  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,PHYSICS.steeringResponse,dt);

  // Modelo bicicleta: girar depende de la velocidad y del ángulo de dirección.
  const steerAngle=steering*PHYSICS.maxSteerAngle;
  const yawRate=(speed/PHYSICS.wheelbase)*Math.tan(steerAngle);
  heading+=yawRate*dt;

  const distance=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*distance;
  motorcycle.position.z-=Math.cos(heading)*distance;
  motorcycle.rotation.y=-heading;
  motorcycle.rotation.z=-steerAngle*Math.min(speed/11,1)*PHYSICS.leanAngle;

  // Las ruedas giran visualmente según la distancia recorrida.
  for(const wheel of motorcycle.userData.wheels) wheel.rotation.x-=distance/.39;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt) {
  // Posición calculada desde el rumbo real: siempre detrás de la moto.
  const followDistance=8.6;
  const desired=new THREE.Vector3(
    motorcycle.position.x-Math.sin(heading)*followDistance,
    4.1+Math.min(speed*.035,1.0),
    motorcycle.position.z+Math.cos(heading)*followDistance
  );
  // Cámara con amortiguación estable: sin saltos ni retraso excesivo en curvas.
  const followBlend=1-Math.exp(-5.8*dt);
  camera.position.lerp(desired,followBlend);

  const lookAhead=4.5+Math.min(speed*.18,3.0);
  const desiredLook=new THREE.Vector3(
    motorcycle.position.x+Math.sin(heading)*lookAhead,
    1.15,
    motorcycle.position.z-Math.cos(heading)*lookAhead
  );
  cameraLook.lerp(desiredLook,1-Math.exp(-7.0*dt));
  camera.lookAt(cameraLook);
}

function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.033);
  updateBike(dt);
  updateCamera(dt);
  renderer.render(scene,camera);
}
function resize() {
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?74:68;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
}
function start() {
  try {
    setupScene(); bindControls(); resize(); addEventListener('resize',resize);
    loadingLabel.hidden=true; animate();
  } catch(error) {
    console.error(error); loadingLabel.hidden=true; errorLabel.hidden=false;
    errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;
  }
}
start();
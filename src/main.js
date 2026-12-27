import * as THREE from 'three';

const viewport = document.querySelector('#viewport');
const speedLabel = document.querySelector('#speed');
const loadingLabel = document.querySelector('#loading');
const errorLabel = document.querySelector('#error-message');

let scene, camera, renderer, motorcycle, clock;
let speed = 0;
let steering = 0;
let heading = 0;
const input = { left:false, right:false, accelerate:false, brake:false };
const ACCELERATION = 19;
const BRAKING = 31;
const ROLL_FACTOR = 0.16;

function mat(color, roughness=0.9, metalness=0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function box(parent, size, position, material, name='') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.name=name;
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, radiusTop, radiusBottom, height, position, material, rotation=[0,0,0], segments=12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,segments),material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow=true;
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

  for(const z of [-.92,.92]){
    const wheel=new THREE.Group(); wheel.position.set(0,.48,z);
    const tire=new THREE.Mesh(new THREE.TorusGeometry(.39,.105,10,24),rubber);
    tire.rotation.y=Math.PI/2; tire.castShadow=true; wheel.add(tire);
    cylinder(wheel,.12,.12,.18,[0,0,0],metal,[0,0,Math.PI/2]);
    cylinder(wheel,.055,.055,.2,[0,0,0],dark,[0,0,Math.PI/2]);
    bike.add(wheel);
  }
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

function addStreetLabel(text,x,z,rotation=0){
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='rgba(20,29,32,.82)'; ctx.fillRect(0,0,512,128);
  ctx.strokeStyle='#e5c36c'; ctx.lineWidth=7; ctx.strokeRect(4,4,504,120);
  ctx.fillStyle='#fff'; ctx.font='bold 48px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,256,65);
  const texture=new THREE.CanvasTexture(canvas);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
  sprite.position.set(x,3.2,z); sprite.scale.set(6.8,1.7,1); sprite.material.rotation=rotation;
  scene.add(sprite);
}

function createTree(x,z,scale=1){
  const trunk=mat('#68472f'), foliage=[mat('#3f7045'),mat('#54834c'),mat('#668c50')];
  cylinder(scene,.17*scale,.22*scale,2.1*scale,[x,1.05*scale,z],trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.2*scale,10,8),foliage[Math.abs(Math.floor(x+z))%3]);
  crown.position.set(x,2.55*scale,z); crown.scale.y=1.15; crown.castShadow=true; scene.add(crown);
}

function createPark(cx,cz,title,variant=0){
  const grass=mat(variant?'#65915a':'#719b61'), path=mat('#d4cdb7'), border=mat('#c1b99f');
  const park=new THREE.Group(); park.position.set(cx,0,cz); scene.add(park);
  box(park,[25,.18,25],[0,.03,0],grass,title);
  // Senderos que cruzan el parque y pequeños andenes.
  box(park,[2,.035,23],[0,.14,0],path);
  box(park,[23,.035,2],[0,.15,0],path);
  box(park,[25,.16,.35],[0,.12,-12.4],border);
  box(park,[25,.16,.35],[0,.12,12.4],border);
  for(const [x,z] of [[-8,-8],[8,-8],[-8,8],[8,8]]){
    createTree(cx+x,cz+z,.85);
  }
  // Bancas.
  for(const [x,z] of [[-3,-4],[3,4]]){
    box(park,[1.8,.16,.48],[x,.65,z],mat('#79553b'),'banca');
    box(park,[1.8,.55,.12],[x,.38,z+.2],mat('#79553b'),'respaldo banca');
  }
  // Letrero de parque.
  addStreetLabel(title,cx,cz-14);
}

function createBuilding(x,z,index){
  const colors=['#d5b88d','#d6c9ad','#b8c2a9','#c98f73','#d7d2c4','#a9b8b1','#d1a66f'];
  const wall=mat(colors[index%colors.length]);
  const roof=mat(['#86594a','#777b78','#a28d70'][index%3]);
  const width=13+(index%3)*1.4, depth=12+((index*3)%3)*1.3, height=4.8+(index%4)*.65;
  box(scene,[width,height,depth],[x,height/2,z],wall,'vivienda');
  box(scene,[width+.35,.28,depth+.35],[x,height+.13,z],roof,'cubierta');
  const front=x<0?x+width/2+.025:x-width/2-.025;
  const windowMat=mat('#526b70',.35,.1);
  for(const offset of [-3.5,3.5]) box(scene,[.06,1.15,1.5],[front,2.35,z+offset],windowMat,'ventana');
  box(scene,[.07,2.05,1.05],[front,1.03,z],mat('#76513a'),'puerta');
}

function createNeighborhood(){
  const ground= new THREE.Mesh(new THREE.PlaneGeometry(520,520),mat('#78935f'));
  ground.rotation.x=-Math.PI/2; ground.position.y=-.18; ground.receiveShadow=true; scene.add(ground);

  const asphalt=mat('#383b3c'), sidewalk=mat('#bcb7a8'), curb=mat('#ded8c8'), line=mat('#e8e0c6');
  const grid=[-80,-48,-16,16,48,80];
  // Malla vial en cuadrícula: calles longitudinales y transversales.
  for(const p of grid){
    const vertical=new THREE.Mesh(new THREE.PlaneGeometry(9,210),asphalt);
    vertical.rotation.x=-Math.PI/2; vertical.position.set(p,.005,0); vertical.receiveShadow=true; scene.add(vertical);
    const horizontal=new THREE.Mesh(new THREE.PlaneGeometry(210,9),asphalt);
    horizontal.rotation.x=-Math.PI/2; horizontal.position.set(0,.008,p); horizontal.receiveShadow=true; scene.add(horizontal);
    for(const side of [-1,1]){
      const sx=p+side*5.4, sz=p+side*5.4;
      const vwalk=new THREE.Mesh(new THREE.BoxGeometry(1.8,.16,210),sidewalk); vwalk.position.set(sx,.02,0); vwalk.receiveShadow=true; scene.add(vwalk);
      const hwalk=new THREE.Mesh(new THREE.BoxGeometry(210,.16,1.8),sidewalk); hwalk.position.set(0,.02,sz); hwalk.receiveShadow=true; scene.add(hwalk);
      const vcurb=new THREE.Mesh(new THREE.BoxGeometry(.16,.22,210),curb); vcurb.position.set(p+side*4.5,.04,0); scene.add(vcurb);
      const hcurb=new THREE.Mesh(new THREE.BoxGeometry(210,.22,.16),curb); hcurb.position.set(0,.04,p+side*4.5); scene.add(hcurb);
    }
  }
  // Manzanas residenciales con variación de alturas y fachadas.
  let index=0;
  for(let gx=0;gx<grid.length-1;gx++){
    for(let gz=0;gz<grid.length-1;gz++){
      const cx=(grid[gx]+grid[gx+1])/2, cz=(grid[gz]+grid[gz+1])/2;
      const isGuayacanesPark=(gx===1&&gz===1);
      const isEnamoradosPark=(gx===3&&gz===3);
      if(isGuayacanesPark||isEnamoradosPark) continue;
      createBuilding(cx-7,cz-7,index++);
      createBuilding(cx+7,cz+7,index++);
      if((gx+gz)%2===0) createBuilding(cx+7,cz-7,index++);
      if((gx+gz)%3===0) createBuilding(cx-7,cz+7,index++);
    }
  }
  createPark(-32,-32,'PARQUE GUAYACANES',0);
  createPark(32,32,'PARQUE DE LOS ENAMORADOS',1);

  // Rótulos viales visibles desde la moto.
  const carreraLabels=['CARRERA 2','CARRERA 3','CARRERA 3A','CARRERA 4','CARRERA 4A','CARRERA 5'];
  grid.forEach((p,i)=>addStreetLabel(carreraLabels[i],p+3,-91,0));
  const calleLabels=['CALLE 31','CALLE 32','CALLE 33','CALLE 34','CALLE 35','CALLE 36'];
  grid.forEach((p,i)=>addStreetLabel(calleLabels[i],-94,p+3,Math.PI/2));

  // Vegetación de andenes y separadores.
  for(let p=-80;p<=80;p+=32){
    for(const side of [-1,1]){
      createTree(p+side*7, -80+((p+80)%64), .75);
      createTree(-80+((p+80)%64), p+side*7, .75);
    }
  }
}

function setupScene(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#a9c8d5');
  scene.fog=new THREE.Fog('#a9c8d5',100,310);
  camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,900);
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  viewport.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight('#e7f4ff','#66764d',2.1));
  const sun=new THREE.DirectionalLight('#fff0d2',3.1);
  sun.position.set(-45,65,35); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-90; sun.shadow.camera.right=90; sun.shadow.camera.top=90; sun.shadow.camera.bottom=-90;
  scene.add(sun);

  createNeighborhood();
  motorcycle=createMotorcycle();
  motorcycle.position.set(0,0,62);
  scene.add(motorcycle);
  clock=new THREE.Clock();
}

function setControl(control,pressed){
  if(!(control in input)) return;
  input[control]=pressed;
  document.querySelectorAll('[data-control="'+control+'"]').forEach(b=>b.classList.toggle('active',pressed));
}
function bindControls(){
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

function updateBike(dt){
  if(input.accelerate) speed+=ACCELERATION*dt;
  else speed=Math.max(0,speed-2.8*dt);
  if(input.brake) speed=Math.max(0,speed-BRAKING*dt);
  const steerTarget=Number(input.right)-Number(input.left);
  steering=THREE.MathUtils.damp(steering,steerTarget,5.5,dt);
  const turnRate=steering*(.35+Math.min(speed/18,1.7));
  heading+=turnRate*dt;
  const velocity=speed*dt;
  motorcycle.position.x+=Math.sin(heading)*velocity;
  motorcycle.position.z-=Math.cos(heading)*velocity;
  motorcycle.rotation.y=heading;
  motorcycle.rotation.z=-steering*Math.min(speed/24,1)*ROLL_FACTOR;
  speedLabel.textContent=String(Math.round(speed*3.6));
}

function updateCamera(dt){
  const behind=new THREE.Vector3(-Math.sin(heading)*8.8,4.5,Math.cos(heading)*8.8);
  const desired=motorcycle.position.clone().add(behind);
  desired.y+=Math.min(speed*.025,2.5);
  camera.position.lerp(desired,1-Math.exp(-3.8*dt));
  const target=motorcycle.position.clone().add(new THREE.Vector3(Math.sin(heading)*5,1.25,-Math.cos(heading)*5));
  camera.lookAt(target);
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  updateBike(dt); updateCamera(dt); renderer.render(scene,camera);
}
function resize(){
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight; camera.fov=innerWidth<700?74:68; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
}
function start(){
  try{setupScene();bindControls();resize();addEventListener('resize',resize);loadingLabel.hidden=true;animate();}
  catch(error){console.error(error);loadingLabel.hidden=true;errorLabel.hidden=false;errorLabel.textContent='No se pudo iniciar el mundo 3D: '+error.message;}
}
start();

import * as THREE from 'three';
import { cargarModelos, crearMotoJugador, crearMotoCatalogo, crearPersonajeAPie, actualizarMotociclista } from './vehiculos.js';
import { construirGrafo } from './grafo.js';
import { crearEscenario, LIMITES } from './mundo.js';
import { crearTrafico, crearParqueados } from './trafico.js';
import { NEIGHBORHOODS } from './data/puerto-boyaca.js';

const $ = (selector) => document.querySelector(selector);
const viewport = $('#viewport');
const speedLabel = $('#speed');
const loadingLabel = $('#loading');
const errorLabel = $('#error-message');
const welcomeScreen = $('#welcome-screen');
const playButton = $('#play-game');
const cityButton = $('#enter-city');
const welcomeLoading = $('#welcome-loading');
const garageScreen = $('#garage-screen');
const motorcycleGrid = $('#motorcycle-grid');
const selectedBikeName = $('#selected-bike-name');
const selectedBikePrice = $('#selected-bike-price');
const rideBikeButton = $('#ride-bike');
const customizeButton = $('#customize-player');
const customizerPanel = $('#customizer');
const rideModeButton=$('#ride-mode'),helmetToggleButton=$('#helmet-toggle'),capToggleButton=$('#cap-toggle'),glassesToggleButton=$('#glasses-toggle');
const LOOK_OPTIONS = {
 shirt:[['negra','Negra oversize','#25272c'],['blanca','Blanca básica','#e8e8e4'],['gris','Gris jaspeada','#777d83'],['azul','Azul rey','#2454a4'],['roja','Roja urbana','#b73536'],['verde','Verde oliva','#596b4c'],['beige','Beige / arena','#c4b28e'],['hoodie','Hoodie morado','#694b83'],['chaqueta','Chaqueta negra','#30343b'],['denim','Chaqueta denim','#41617c'],['amarilla','Amarilla','#d6a72f'],['vinotinto','Vinotinto','#713342']],
 pants:[['cargo','Cargo negro','#292c32'],['jean','Jean azul clásico','#345477'],['claro','Jean claro','#8c9ba8'],['gris','Jogger gris','#777d83'],['beige','Cargo beige','#b9a783'],['verde','Cargo verde oliva','#59634a'],['negro','Jean negro','#202226'],['azul','Azul oscuro','#253b5b']],
 shoes:[['negro','Tenis negros','#202226'],['blanco','Tenis blancos','#e7e7e3'],['rojo','Tenis rojos','#a93232'],['azul','Tenis azul marino','#253e68'],['bota','Botas urbanas','#554437'],['gris','Tenis grises','#777d83'],['verde','Tenis verde oliva','#596b4c']],
 helmet:[['integral','Integral negro','#25272c'],['blanco','Integral blanco','#e8e8e4'],['rojo','Integral rojo','#b73536'],['azul','Integral azul','#2454a4'],['grafito','Integral grafito','#555b62'],['modular','Modular amarillo','#d6a72f'],['abierto','Abierto blanco','#e8e8e4'],['none','Sin casco (solo personalización)','#000000']],
 glasses:[['none','Sin gafas','#000000'],['black','Negras deportivas','#25272c'],['silver','Aviador plateadas','#aeb7bd'],['blue','Lentes azules','#315d91'],['clear','Transparentes','#b9cbd1']],
 cap:[['none','Sin gorra','#000000'],['black','Gorra negra','#25272c'],['red','Gorra roja','#b73536'],['blue','Gorra azul','#2454a4'],['beige','Gorra beige','#c4b28e']],
 bag:[['none','Sin bolso','#000000'],['backpack','Morral negro','#25272c'],['crossbody','Riñonera cruzada','#46515c'],['sport','Morral deportivo rojo','#a83232'],['olive','Morral verde oliva','#596b4c']]
};
let playerLook={shirt:'#d6a72f',pants:'#292c32',shoes:'#202226',helmet:'#e8e8e4',helmetType:'integral',glasses:'none',cap:'none',bag:'none'};
let playerOnFoot=null,isRiding=true;
let helmetStyle='integral',capStyle='black',glassesStyle='black';
let helmetOn=true,capOn=false,glassesOn=false;
function renderOutfitControls(){
 for(const [category,options] of Object.entries(LOOK_OPTIONS)){
  const select=$('#outfit-'+category);
  select.innerHTML=options.map(([id,label,color])=>`<option value="${id}" data-color="${color}">${label}</option>`).join('');
  select.addEventListener('change',()=>{
   const option=select.selectedOptions[0],value=select.value;
   if(['shirt','pants','shoes'].includes(category))playerLook[category]=option.dataset.color;
   else if(category==='helmet'){playerLook.helmetType=value==='modular'?'modular':value==='abierto'?'open':value==='none'?'none':'integral';playerLook.helmet=option.dataset.color;helmetStyle=playerLook.helmetType==='none'?'integral':playerLook.helmetType;helmetOn=playerLook.helmetType!=='none';if(helmetOn){capOn=false;playerLook.cap='none';}}
   else {playerLook[category]=value;if(category==='cap'){capStyle=value==='none'?'black':value;capOn=value!=='none';if(capOn){helmetOn=false;playerLook.helmetType='none';}}if(category==='glasses'){glassesStyle=value==='none'?'black':value;glassesOn=value!=='none';}}
   refreshPlayerAppearance();updatePlayerActionLabels();
  });
 }
 $('#outfit-shirt').value='amarilla';$('#outfit-pants').value='cargo';$('#outfit-shoes').value='negro';
 $('#outfit-helmet').value='blanco';$('#outfit-glasses').value='none';$('#outfit-cap').value='none';$('#outfit-bag').value='none';
 helmetStyle=playerLook.helmetType==='none'?'integral':playerLook.helmetType;capStyle=playerLook.cap==='none'?'black':playerLook.cap;glassesStyle=playerLook.glasses==='none'?'black':playerLook.glasses;
 helmetOn=playerLook.helmetType!=='none';capOn=playerLook.cap!=='none';glassesOn=playerLook.glasses!=='none';updatePlayerActionLabels();
}
renderOutfitControls();
const missionLabel = $('#mission-text');
const missionStatus = $('#mission-status');
const callButton = $('#call-moto');
const balanceLabel = $('#fare');
const barrioLabel = $('#barrio-actual');
const minimapCanvas = $('#minimap');
const miniCtx = minimapCanvas.getContext('2d');

// Física arcade de la moto (ligeramente más ágil que en la versión anterior
// para recorrer con soltura el casco urbano real, mucho más extenso).
const PHYSICS = { maxSpeed: 108 / 3.6, maxReverseSpeed: 3.2, acceleration: 3.4, reverseAcceleration: 2.4, braking: 8, drag: 1.2, wheelbase: 2.15, maxSteer: 0.30, steerResponse: 5.5, lean: 0.19 };
function aplicarFisicaMoto(moto) {
  PHYSICS.maxSpeed = moto.topSpeed / 3.6;
  PHYSICS.acceleration = moto.acceleration;
  PHYSICS.maxSteer = moto.steering;
  PHYSICS.steerResponse = moto.steerResponse;
  PHYSICS.wheelbase = moto.wheelbase;
}
// Arranque: sobre el puente de la Vía a Puerto Boyacá, mirando hacia el casco urbano.
const INICIO = { x: 1290, z: 358, rumbo: -1.365 };
const esMovil = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || innerWidth < 760;

let scene, camera, renderer, bike, clock, sol, escenario, grafo, trafico;
let speed = 0, heading = INICIO.rumbo, steering = 0, elapsed = 0, cash = 0;
let cameraLook = new THREE.Vector3();
let viewportAspect = 1;
// Cámara orbital: el giro horizontal acompaña la moto, pero permite mirar alrededor.
const cameraOrbit = { yaw: 0, pitch: 0.48, distance: 9.2, dragging: false, pointerId: null, lastX: 0, lastY: 0 };
let mission = null, passenger = null, destinationMarker = null;
let ultimoAvisoTope = -10, ultimoBarrio = -10, ultimoTextoMision = -10;
const input = { left: false, right: false, accelerate: false, brake: false };
const debug = { listo: false };
const MOTOS = [
  { id: 'xyz125', name: 'XYZ 125', brand: 'GENÉRICA', type: 'Urbana', color: '#d9dce0', accent: '#d33c35', topSpeed: 95, acceleration: 2.8, steering: 0.31, steerResponse: 5.4, wheelbase: 2.08, detail: 'Ligera para moverse por el barrio.' },
  { id: 'xr190', name: 'Honda XR190L', brand: 'HONDA', type: 'Doble propósito', color: '#e7e7e2', accent: '#c72e32', topSpeed: 110, acceleration: 3.45, steering: 0.28, steerResponse: 4.8, wheelbase: 2.25, detail: 'Hecha para calle y caminos destapados.' },
  { id: 'nkd125', name: 'AKT NKD 125', brand: 'AKT', type: 'Street', color: '#292d32', accent: '#d63b32', topSpeed: 100, acceleration: 3.0, steering: 0.32, steerResponse: 5.8, wheelbase: 2.05, detail: 'La compañera clásica del día a día.' },
  { id: 'libero125', name: 'Yamaha Libero 125', brand: 'YAMAHA', type: 'Urbana', color: '#e4e2d8', accent: '#285a9a', topSpeed: 87, acceleration: 2.55, steering: 0.32, steerResponse: 5.9, wheelbase: 2.02, detail: 'Sencilla, rendidora y cómoda.' },
  { id: 'fz', name: 'Yamaha FZ 2.0', brand: 'YAMAHA', type: 'Street', color: '#244d83', accent: '#e5e8ed', topSpeed: 108, acceleration: 3.4, steering: 0.29, steerResponse: 5.2, wheelbase: 2.15, detail: 'Diseño deportivo para la ciudad.' },
  { id: 'boxerct100', name: 'Bajaj Boxer CT100', brand: 'BAJAJ', type: 'Trabajo', color: '#b72e2e', accent: '#e7e7e0', topSpeed: 85, acceleration: 2.35, steering: 0.33, steerResponse: 6.0, wheelbase: 2.03, detail: 'Una mula para trabajar todo el día.' },
  { id: 'apache160', name: 'TVS Apache RTR 160', brand: 'TVS', type: 'Deportiva', color: '#24282d', accent: '#e13c32', topSpeed: 110, acceleration: 3.65, steering: 0.30, steerResponse: 5.7, wheelbase: 2.05, detail: 'Estilo deportivo y respuesta ágil.' },
  { id: 'gixxer150', name: 'Suzuki Gixxer 150', brand: 'SUZUKI', type: 'Street', color: '#c7cbd0', accent: '#2b5790', topSpeed: 108, acceleration: 3.35, steering: 0.29, steerResponse: 5.4, wheelbase: 2.05, detail: 'Líneas modernas para rodar con estilo.' },
  { id: 'cb125f', name: 'Honda CB125F', brand: 'HONDA', type: 'Urbana', color: '#d7d9db', accent: '#c82e32', topSpeed: 95, acceleration: 2.7, steering: 0.32, steerResponse: 5.7, wheelbase: 2.03, detail: 'Práctica para las vueltas de la ciudad.' },
  { id: 'hunk160', name: 'Hero Hunk 160R', brand: 'HERO', type: 'Street', color: '#292d32', accent: '#b83232', topSpeed: 107, acceleration: 3.5, steering: 0.29, steerResponse: 5.3, wheelbase: 2.08, detail: 'Presencia fuerte y look musculoso.' },
];
let motoSeleccionada = MOTOS[4];

// ---------------------------------------------------------------------------
// Utilidades de geometría
// ---------------------------------------------------------------------------
function material(color, roughness = 0.88, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function addBox(parent, size, pos, mat, rot) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m;
}
function addCylinder(parent, rt, rb, h, pos, mat, rot = [0, 0, 0], segments = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat);
  m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m;
}
function addRod(parent, a, b, r, mat) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 9), mat);
  m.position.copy(p).add(q).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; parent.add(m); return m;
}
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------------------------------------------------------------------------
// Personas y marcadores
// ---------------------------------------------------------------------------
function crearPersona(pos) {
  const g = new THREE.Group();
  const camisa = ['#e3a53c', '#4b78a8', '#a44e48', '#55916a', '#b06ab3', '#d9d4c7'][Math.floor(Math.random() * 6)];
  const piel = material('#9a6a49', 0.85), ropa = material(camisa, 0.86), pantalon = material('#2f3640', 0.9);
  addCylinder(g, 0.21, 0.24, 0.62, [0, 1.1, 0], ropa, [0, 0, 0], 10);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), piel);
  cabeza.position.y = 1.6; cabeza.castShadow = true; g.add(cabeza);
  addCylinder(g, 0.178, 0.182, 0.1, [0, 1.73, 0], material('#2c3743', 0.85), [0, 0, 0], 10);
  addRod(g, [-0.24, 1.34, 0], [-0.31, 0.9, 0.02], 0.07, ropa);
  addRod(g, [0.24, 1.34, 0], [0.31, 0.9, 0.02], 0.07, ropa);
  addRod(g, [-0.11, 0.82, 0], [-0.13, 0.1, 0.02], 0.085, pantalon);
  addRod(g, [0.11, 0.82, 0], [0.13, 0.1, 0.02], 0.085, pantalon);
  addBox(g, [0.13, 0.09, 0.26], [-0.13, 0.07, -0.04], material('#1c2026', 0.8));
  addBox(g, [0.13, 0.09, 0.26], [0.13, 0.07, -0.04], material('#1c2026', 0.8));
  g.position.set(pos.x, 0.07, pos.z);
  scene.add(g);
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#f5bd45', emissive: '#f5bd45', emissiveIntensity: 0.45, roughness: 0.5 }));
  marker.position.set(pos.x, 2.7, pos.z);
  scene.add(marker);
  return { person: g, marker, pos: new THREE.Vector3(pos.x, 0.07, pos.z) };
}

function crearMarcadorDestino(pos) {
  const grupo = new THREE.Group();
  grupo.position.set(pos.x, 0.075, pos.z);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 8, 28), new THREE.MeshStandardMaterial({ color: '#f5bd45', emissive: '#f5bd45', emissiveIntensity: 0.6, roughness: 0.4 }));
  anillo.rotation.x = -Math.PI / 2; grupo.add(anillo);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.05, 24), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.32, depthWrite: false }));
  disco.position.y = 0.02; grupo.add(disco);
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 16, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  haz.position.y = 8; grupo.add(haz);
  const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 16, 6), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.75, depthWrite: false }));
  nucleo.position.y = 8; grupo.add(nucleo);
  grupo.userData = { anillo, haz, disco };
  return grupo;
}

// ---------------------------------------------------------------------------
// Barrios
// ---------------------------------------------------------------------------
const BARRIOS = NEIGHBORHOODS.filter((h) => h.name && h.name !== 'Puerto Boyacá');

function barrioEn(x, z) {
  let nombre = '', mejor = Infinity;
  for (const h of BARRIOS) {
    const d = (h.x - x) ** 2 + (h.z - z) ** 2;
    if (d < mejor) { mejor = d; nombre = h.name; }
  }
  if (mejor > 680 * 680) return x > 1080 ? 'Entrada del puente' : 'Puerto Boyacá';
  return nombre;
}

// ---------------------------------------------------------------------------
// Misiones, tarifas y cobros
// ---------------------------------------------------------------------------
function renderGarage() {
  motorcycleGrid.innerHTML = MOTOS.map((moto) => `
    <button class="motorcycle-card ${moto.id === motoSeleccionada.id ? 'selected' : ''}" type="button" data-moto="${moto.id}" aria-pressed="${moto.id === motoSeleccionada.id}">
      <span class="bike-card-top"><small>${moto.brand}</small><span>✓</span></span>
      <span class="bike-silhouette" style="--bike-color:${moto.color};--bike-accent:${moto.accent}" aria-hidden="true">🏍</span>
      <strong>${moto.name}</strong>
      <span class="bike-type">${moto.type}</span>
      <span class="bike-top-speed">VELOCIDAD MÁX. APROX. <b>${moto.topSpeed} km/h</b></span>
      <span class="bike-price">PRECIO POR DEFINIR</span>
    </button>`).join('');
  motorcycleGrid.querySelectorAll('[data-moto]').forEach((card) => {
    card.addEventListener('click', () => {
      motoSeleccionada = MOTOS.find((moto) => moto.id === card.dataset.moto) || MOTOS[4];
      renderGarage();
    });
  });
  selectedBikeName.textContent = motoSeleccionada.name;
  selectedBikePrice.textContent = 'Precio por definir · Disponible para probar';
}
customizeButton.addEventListener('click',()=>{
 customizerPanel.hidden=!customizerPanel.hidden;
 customizeButton.setAttribute('aria-expanded',String(!customizerPanel.hidden));
 customizeButton.textContent=customizerPanel.hidden?'👕 PERSONALIZAR JUGADOR':'✕ CERRAR PERSONALIZACIÓN';
 if(!customizerPanel.hidden)customizerPanel.scrollIntoView({behavior:'smooth',block:'nearest'});
});
$('#garage-back').addEventListener('click',()=>{
  garageScreen.hidden = true;
  welcomeScreen.hidden = false;
});
rideBikeButton.addEventListener('click', () => {
  if (!bike || !debug.listo) return;
  const position = bike.position.clone();
  scene.remove(bike);
  bike = crearMotoCatalogo(motoSeleccionada,playerLook);
  playerOnFoot=null;isRiding=true;helmetOn=playerLook.helmetType!=='none';capOn=playerLook.cap!=='none';glassesOn=playerLook.glasses!=='none';updatePlayerActionLabels();
  bike.position.copy(position);
  bike.rotation.y = -heading;
  scene.add(bike);
  speed = 0;
  garageScreen.hidden = true;
  customizerPanel.hidden=true;customizeButton.setAttribute('aria-expanded','false');customizeButton.textContent='👕 PERSONALIZAR JUGADOR';
  toast('¡' + motoSeleccionada.name + ' lista! A rodar por Puerto Boyacá.');
});

function toast(message) {
  const el = $('#toast'); el.textContent = message; el.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, 3000);
}
function missionText(title, detail) { missionLabel.textContent = title; missionStatus.textContent = detail; }

function elegirPuntos() {
  const P = escenario.puntosMision;
  const bx = bike.position.x, bz = bike.position.z;
  const dist = (p) => Math.hypot(p.x - bx, p.z - bz);
  let recibos = P.filter((p) => { const d = dist(p); return d > 30 && d < 430; });
  if (recibos.length < 4) recibos = P.slice().sort((a, b) => dist(a) - dist(b)).slice(0, 8);
  recibos.sort((a, b) => dist(a) - dist(b));
  const recibo = recibos[Math.floor(Math.random() * Math.min(recibos.length, 14))];
  let destinos = P.filter((p) => { const d = Math.hypot(p.x - recibo.x, p.z - recibo.z); return d > 170 && d < 560; });
  if (!destinos.length) {
    destinos = P.slice().sort((a, b) => Math.hypot(b.x - recibo.x, b.z - recibo.z) - Math.hypot(a.x - recibo.x, a.z - recibo.z)).slice(0, 5);
  }
  const destino = destinos[Math.floor(Math.random() * destinos.length)];
  return { recibo, destino };
}

function requestMoto() {
  if (!debug.listo) return;
  if(!isRiding){toast('Subite a la moto para buscar una carrera.');return;}
  if (mission && mission.phase !== 'done') { toast('Terminá primero la carrera activa.'); return; }
  const { recibo, destino } = elegirPuntos();
  const pickup = new THREE.Vector3(recibo.x, 0.07, recibo.z);
  const drop = new THREE.Vector3(destino.x, 0.07, destino.z);
  const fare = 3000 + Math.floor(Math.random() * 3) * 1000;
  if (passenger) { scene.remove(passenger.person); scene.remove(passenger.marker); passenger = null; }
  if (destinationMarker) { scene.remove(destinationMarker); destinationMarker = null; }
  passenger = crearPersona(pickup);
  destinationMarker = crearMarcadorDestino(drop);
  scene.add(destinationMarker);
  const nombre = ['Don Carlos', 'Doña Marta', 'Kevin', 'La Mona', 'Andrés', 'Doña Gloria'][Math.floor(Math.random() * 6)];
  mission = {
    phase: 'pickup', pickup, drop, fare, nombre, recibo, destino,
    pickupLugar: recibo.via + ', ' + recibo.barrio, dropLugar: destino.via + ', ' + destino.barrio,
    inicio: elapsed,
  };
  callButton.disabled = true;
  missionLabel.textContent = 'Recogé a ' + nombre;
  actualizarTextoMision(true);
  toast('¡Nueva carrera! Buscá el marcador amarillo en el mapa.');
}

function actualizarTextoMision(forzar = false) {
  if (!mission) return;
  if (!forzar && elapsed - ultimoTextoMision < 0.18) return;
  ultimoTextoMision = elapsed;
  const objetivo = mission.phase === 'pickup' ? mission.pickup : mission.phase === 'drop' ? mission.drop : mission.phase === 'chase' && passenger ? passenger.person.position : null;
  const d = objetivo ? Math.round(distXZ(objetivo, bike.position)) : 0;
  const tarifa = '$' + mission.fare.toLocaleString('es-CO');
  if (mission.phase === 'pickup') missionStatus.textContent = `${mission.pickupLugar} · a ${d} m · ${tarifa}`;
  else if (mission.phase === 'drop') missionStatus.textContent = `${mission.dropLugar} · a ${d} m · ${tarifa}`;
  else if (mission.phase === 'chase') missionStatus.textContent = `Perseguí a ${mission.nombre} · a ${d} m · ${tarifa}`;
}

function finishMission() {
  const finished = mission;
  callButton.disabled = false;
  if (destinationMarker) { scene.remove(destinationMarker); destinationMarker = null; }
  if (passenger) { scene.remove(passenger.person); scene.remove(passenger.marker); passenger = null; }
  setTimeout(() => { if (mission === finished && mission?.phase === 'done') mission = null; }, 2500);
}

function cobrarCompleto(mensajeTitulo, detalle, aviso) {
  mission.phase = 'done';
  cash += mission.fare;
  balanceLabel.textContent = '$' + cash.toLocaleString('es-CO');
  missionText(mensajeTitulo, detalle);
  toast(aviso);
  finishMission();
}

function updateMission(dt) {
  if (destinationMarker) {
    destinationMarker.rotation.y += dt * 0.7;
    const pulso = 1 + Math.sin(elapsed * 3.2) * 0.1;
    destinationMarker.userData.anillo.scale.set(pulso, pulso, 1);
    destinationMarker.userData.haz.material.opacity = 0.24 + (Math.sin(elapsed * 2.6) + 1) * 0.05;
  }
  if (!mission) return;

  if (mission.phase === 'pickup' && passenger) {
    passenger.marker.position.y = 2.7 + Math.sin(elapsed * 3) * 0.18;
    passenger.marker.rotation.y += dt * 1.6;
    passenger.person.position.y = 0.07 + Math.abs(Math.sin(elapsed * 2.2)) * 0.035;
    if (distXZ(bike.position, passenger.pos) < 4.2) {
      scene.remove(passenger.person); scene.remove(passenger.marker); passenger = null; mission.phase = 'drop';
      missionLabel.textContent = 'Llevá a ' + mission.nombre + ' al destino';
      actualizarTextoMision(true);
      toast('Pasajero recogido. ¡A llevarlo!');
    }
  } else if (mission.phase === 'drop' && distXZ(bike.position, mission.drop) < 5.5) {
    if (destinationMarker) { scene.remove(destinationMarker); destinationMarker = null; }
    const outcome = Math.random();
    if (outcome < 0.55) {
      cobrarCompleto('Carrera completada', 'Pagó $' + mission.fare.toLocaleString('es-CO'), '¡Pagó completo! +$' + mission.fare.toLocaleString('es-CO'));
    } else if (outcome < 0.82) {
      const pagado = Math.max(1000, mission.fare - 1000);
      mission.phase = 'done'; cash += pagado;
      balanceLabel.textContent = '$' + cash.toLocaleString('es-CO');
      missionText('Carrera completada', 'Regateó, pero pagó $' + pagado.toLocaleString('es-CO'));
      toast('Regateó la tarifa. Recibiste $' + pagado.toLocaleString('es-CO'));
      finishMission();
    } else {
      mission.phase = 'chase';
      passenger = crearPersona(mission.drop.clone());
      missionLabel.textContent = '¡No quiere pagar!';
      actualizarTextoMision(true);
      toast('¡Se está volando sin pagar! ¡Alcanzalo!');
    }
  } else if (mission.phase === 'chase' && passenger) {
    const p = passenger.person.position;
    const ax = p.x - bike.position.x, az = p.z - bike.position.z, d = Math.hypot(ax, az);
    if (d > 0.01) {
      p.x += (ax / d) * dt * 2.7; p.z += (az / d) * dt * 2.7;
      p.x = THREE.MathUtils.clamp(p.x, LIMITES.minX + 2, LIMITES.maxX - 2);
      p.z = THREE.MathUtils.clamp(p.z, LIMITES.minZ + 2, LIMITES.maxZ - 2);
      escenario.colisionar(p, 0.35);
      p.y = 0.07 + Math.abs(Math.sin(elapsed * 12)) * 0.05;
      passenger.marker.position.set(p.x, 2.45 + Math.sin(elapsed * 9) * 0.12, p.z);
      passenger.marker.rotation.y += dt * 4;
    }
    if (distXZ(bike.position, p) < 2.8) {
      cobrarCompleto('¡Lo alcanzaste!', 'Recuperaste $' + mission.fare.toLocaleString('es-CO'), '¡Cobro recuperado! +$' + mission.fare.toLocaleString('es-CO'));
    }
  }
}

// ---------------------------------------------------------------------------
// Acciones rápidas del motociclista
// ---------------------------------------------------------------------------
function updatePlayerActionLabels(){
 if(!rideModeButton)return;
 rideModeButton.innerHTML=isRiding?'🧍 <span>BAJAR DE LA MOTO</span>':'🏍️ <span>SUBIR A LA MOTO</span>';rideModeButton.setAttribute('aria-label',isRiding?'Bajarse de la moto':'Subirse a la moto');
 helmetToggleButton.innerHTML=helmetOn?'🪖 <span>QUITAR CASCO</span>':'🪖 <span>PONER CASCO</span>';helmetToggleButton.setAttribute('aria-pressed',String(helmetOn));
 capToggleButton.innerHTML=capOn?'🧢 <span>QUITAR GORRA</span>':'🧢 <span>PONER GORRA</span>';capToggleButton.setAttribute('aria-pressed',String(capOn));
 glassesToggleButton.innerHTML=glassesOn?'🕶️ <span>QUITAR GAFAS</span>':'🕶️ <span>PONER GAFAS</span>';glassesToggleButton.setAttribute('aria-pressed',String(glassesOn));
}
function refreshPlayerAppearance(){if(!bike)return;actualizarMotociclista(bike,playerLook);if(playerOnFoot){const p=playerOnFoot.position.clone(),r=playerOnFoot.rotation.y;scene.remove(playerOnFoot);playerOnFoot=crearPersonajeAPie(playerLook);playerOnFoot.position.copy(p);playerOnFoot.rotation.y=r;scene.add(playerOnFoot);}}
function toggleRideMode(){
 if(!bike||!debug.listo)return;
 if(isRiding){if(Math.abs(speed)>0.35){toast('Frená por completo antes de bajarte.');return;}speed=0;Object.keys(input).forEach(k=>control(k,false));playerOnFoot=crearPersonajeAPie(playerLook);const rx=Math.cos(heading),rz=Math.sin(heading);playerOnFoot.position.set(bike.position.x+rx*1.35,0,bike.position.z+rz*1.35);playerOnFoot.rotation.y=-heading;scene.add(playerOnFoot);bike.userData.riderVisible=false;const rider=bike.getObjectByName('motociclista');if(rider)rider.visible=false;isRiding=false;toast('Te bajaste de la moto. Usá las flechas o WASD para caminar.');}
 else{if(Math.hypot(playerOnFoot.position.x-bike.position.x,playerOnFoot.position.z-bike.position.z)>3.2){toast('Acercate a la moto para volver a subirte.');return;}scene.remove(playerOnFoot);playerOnFoot=null;bike.userData.riderVisible=true;const rider=bike.getObjectByName('motociclista');if(rider)rider.visible=true;isRiding=true;speed=0;toast('Volviste a subirte a la moto.');}
 updatePlayerActionLabels();
}
function toggleHelmet(){helmetOn=!helmetOn;if(helmetOn){capOn=false;playerLook.cap='none';playerLook.helmetType=helmetStyle;}else playerLook.helmetType='none';refreshPlayerAppearance();updatePlayerActionLabels();}
function toggleCap(){capOn=!capOn;if(capOn){helmetOn=false;playerLook.helmetType='none';playerLook.cap=capStyle;}else playerLook.cap='none';refreshPlayerAppearance();updatePlayerActionLabels();}
function toggleGlasses(){glassesOn=!glassesOn;playerLook.glasses=glassesOn?glassesStyle:'none';refreshPlayerAppearance();updatePlayerActionLabels();}

// ---------------------------------------------------------------------------
// Entrada, cámara, HUD y brújula
// ---------------------------------------------------------------------------
function control(name, pressed) {
  if (!(name in input)) return;
  input[name] = pressed;
  document.querySelectorAll('[data-control="' + name + '"]').forEach((b) => b.classList.toggle('active', pressed));
}
function bindControls() {
  rideModeButton.addEventListener('click',toggleRideMode);helmetToggleButton.addEventListener('click',toggleHelmet);capToggleButton.addEventListener('click',toggleCap);glassesToggleButton.addEventListener('click',toggleGlasses);
  const canvas = renderer.domElement;
  canvas.classList.add('camera-look-active');
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    cameraOrbit.dragging = true;
    cameraOrbit.pointerId = e.pointerId;
    cameraOrbit.lastX = e.clientX;
    cameraOrbit.lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!cameraOrbit.dragging || e.pointerId !== cameraOrbit.pointerId) return;
    const dx = e.clientX - cameraOrbit.lastX;
    const dy = e.clientY - cameraOrbit.lastY;
    cameraOrbit.lastX = e.clientX;
    cameraOrbit.lastY = e.clientY;
    cameraOrbit.yaw -= dx * 0.006;
    cameraOrbit.pitch = THREE.MathUtils.clamp(cameraOrbit.pitch + dy * 0.005, 0.12, 1.32);
  });
  const stopCameraDrag = (e) => {
    if (e.pointerId !== cameraOrbit.pointerId) return;
    cameraOrbit.dragging = false;
    cameraOrbit.pointerId = null;
  };
  canvas.addEventListener('pointerup', stopCameraDrag);
  canvas.addEventListener('pointercancel', stopCameraDrag);
  canvas.addEventListener('lostpointercapture', () => { cameraOrbit.dragging = false; cameraOrbit.pointerId = null; });
  const keys = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'accelerate', KeyW: 'accelerate', ArrowDown: 'brake', KeyS: 'brake' };
  addEventListener('keydown', (e) => { const k = keys[e.code]; if (k) { e.preventDefault(); control(k, true); } });
  addEventListener('keyup', (e) => { const k = keys[e.code]; if (k) { e.preventDefault(); control(k, false); } });
  addEventListener('blur', () => Object.keys(input).forEach((k) => control(k, false)));
  document.querySelectorAll('[data-control]').forEach((btn) => {
    const k = btn.dataset.control;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture?.(e.pointerId); } catch {}
      control(k, true);
    });
    const release = (e) => { e.preventDefault(); control(k, false); };
    btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', () => control(k, false));
  });
  callButton.addEventListener('click', requestMoto);
}

function updateBike(dt) {
  if(!isRiding&&playerOnFoot){heading+=(Number(input.right)-Number(input.left))*2.15*dt;const movement=(Number(input.accelerate)-Number(input.brake))*2.35*dt;const next=new THREE.Vector3(playerOnFoot.position.x+Math.sin(heading)*movement,0,playerOnFoot.position.z-Math.cos(heading)*movement);if(next.x>=LIMITES.minX&&next.x<=LIMITES.maxX&&next.z>=LIMITES.minZ&&next.z<=LIMITES.maxZ&&!escenario.colisionar(next,0.34))playerOnFoot.position.copy(next);playerOnFoot.rotation.y=-heading;speed=0;speedLabel.textContent='0';return;}
  // El freno primero detiene la moto; una vez quieta, mantenerlo
  // acelera suavemente en reversa. La velocidad negativa representa
  // desplazamiento hacia atrás respecto al rumbo de la moto.
  if (input.brake) {
    if (speed > 0) {
      speed = Math.max(0, speed - PHYSICS.braking * dt);
    } else {
      speed = Math.max(-PHYSICS.maxReverseSpeed, speed - PHYSICS.reverseAcceleration * dt);
    }
  } else if (input.accelerate) {
    // Acelerar mientras se retrocede primero cancela la reversa.
    speed = Math.min(PHYSICS.maxSpeed, speed + PHYSICS.acceleration * dt);
  } else if (speed > 0) {
    speed = Math.max(0, speed - PHYSICS.drag * dt);
  } else if (speed < 0) {
    speed = Math.min(0, speed + PHYSICS.drag * dt);
  }

  const target = Number(input.right) - Number(input.left);
  steering = THREE.MathUtils.damp(steering, target, PHYSICS.steerResponse, dt);
  const angle = steering * PHYSICS.maxSteer;
  heading += (speed / PHYSICS.wheelbase) * Math.tan(angle) * dt;

  // La distancia conserva el signo: negativa cuando la moto va en reversa.
  const distance = speed * dt;
  bike.position.x += Math.sin(heading) * distance;
  bike.position.z -= Math.cos(heading) * distance;

  // Límites del área jugable (por ahora el casco urbano y la entrada del puente).
  let toco = false;
  if (bike.position.x < LIMITES.minX) { bike.position.x = LIMITES.minX; toco = true; }
  if (bike.position.x > LIMITES.maxX) { bike.position.x = LIMITES.maxX; toco = true; }
  if (bike.position.z < LIMITES.minZ) { bike.position.z = LIMITES.minZ; toco = true; }
  if (bike.position.z > LIMITES.maxZ) { bike.position.z = LIMITES.maxZ; toco = true; }
  if (toco) {
    speed *= 0.55;
    if (elapsed - ultimoAvisoTope > 5) { ultimoAvisoTope = elapsed; toast('Por ahora solo podés recorrer Puerto Boyacá y su entrada por el puente.'); }
  }

  // Colisiones con casas y edificios reales.
  if (escenario.colisionar(bike.position, 0.45)) speed *= 0.86;

  bike.rotation.y = -heading;
  bike.rotation.z = -angle * Math.min(Math.abs(speed) / 11, 1) * PHYSICS.lean;
  if (bike.userData.ruedas) for (const r of bike.userData.ruedas) r.obj.rotation.x -= distance / r.radio;
  speedLabel.textContent = Math.round(Math.abs(speed) * 3.6);
}

const sondaCamara = new THREE.Vector3();
const deseadaCamara = new THREE.Vector3();
function updateCamera(dt) {
  const target=playerOnFoot||bike,distanceBase=playerOnFoot?6.2:cameraOrbit.distance,yaw=heading+cameraOrbit.yaw;
  let distance=distanceBase;
  for(let i=0;i<5;i++){const h=Math.cos(cameraOrbit.pitch)*distance,y=Math.sin(cameraOrbit.pitch)*distance+1.05;sondaCamara.set(target.position.x-Math.sin(yaw)*h,target.position.y+y,target.position.z+Math.cos(yaw)*h);if(!escenario.colisionar(sondaCamara,0.55))break;distance*=0.72;}
  const h=Math.cos(cameraOrbit.pitch)*distance,y=Math.sin(cameraOrbit.pitch)*distance+1.05;
  deseadaCamara.set(target.position.x-Math.sin(yaw)*h,target.position.y+y,target.position.z+Math.cos(yaw)*h);
  camera.position.lerp(deseadaCamara,1-Math.exp(-6.5*dt));
  const ahead=2.2+THREE.MathUtils.clamp(speed*0.12,-1.2,2.2),look=new THREE.Vector3(target.position.x+Math.sin(yaw)*ahead,target.position.y+(playerOnFoot?1.25:1.0),target.position.z-Math.cos(yaw)*ahead);
  cameraLook.lerp(look,1-Math.exp(-7*dt));camera.lookAt(cameraLook);
}

function updateHUD(dt) {
  if (elapsed - ultimoBarrio > 0.35) {
    ultimoBarrio = elapsed;
    const actor=playerOnFoot||bike;const b = barrioEn(actor.position.x, actor.position.z);
    barrioLabel.textContent = 'PUERTO BOYACÁ · ' + b.toUpperCase();
  }
  actualizarTextoMision();
  dibujarMinimapa();
}

function dibujarMinimapa() {
  if (!escenario) return;
  const ctx = miniCtx, S = minimapCanvas.width, R = S / 2 - 8, actor=playerOnFoot||bike;
  const { canvas: base, esc, minX, minZ } = escenario.minimapa;
  const zoom = S / 2 / 240; // muestra unos 480 m de diámetro
  const factor = zoom / esc;

  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.beginPath(); ctx.arc(S / 2, S / 2, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#1a282c'; ctx.fillRect(0, 0, S, S);
  ctx.translate(S / 2, S / 2);
  ctx.rotate(-heading);
  ctx.scale(factor, factor);

  // Mapa base con el jugador en el centro.
  ctx.drawImage(base, -((actor.position.x - minX) * esc), -((actor.position.z - minZ) * esc));

  // Marcadores de la carrera activa.
  const pinR = 15, borde = 3.2;
  const marcar = (p, tipo) => {
    const x = (p.x - actor.position.x) * esc, y = (p.z - actor.position.z) * esc;
    const d = Math.hypot(x, y);
    if (d > R / factor * 3.2) return;
    ctx.strokeStyle = 'rgba(255,211,90,.55)'; ctx.lineWidth = 2.4; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    const pulso = 1 + Math.sin(elapsed * 5) * 0.12;
    ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#16232a'; ctx.lineWidth = borde;
    if (tipo === 'recogida') {
      ctx.beginPath(); ctx.arc(x, y, pinR * pulso, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#16232a'; ctx.beginPath(); ctx.arc(x, y, pinR * 0.38, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      const s = pinR * 0.92 * pulso;
      ctx.fillRect(-s, -s, s * 2, s * 2); ctx.strokeRect(-s, -s, s * 2, s * 2);
      ctx.restore();
    }
  };
  if (mission) {
    if (mission.phase === 'pickup') { marcar(mission.pickup, 'recogida'); marcar(mission.drop, 'destino'); }
    else if (mission.phase === 'drop') marcar(mission.drop, 'destino');
    else if (mission.phase === 'chase' && passenger) marcar(passenger.person.position, 'recogida');
  }
  ctx.restore();

  // Flecha del jugador (siempre mirando hacia arriba).
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12); ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#12202a'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // Norte: gira con el rumbo de la moto.
  const nx = S / 2 + (-Math.sin(heading)) * R * 0.8, ny = S / 2 + (-Math.cos(heading)) * R * 0.8;
  ctx.beginPath(); ctx.arc(nx, ny, 15, 0, Math.PI * 2); ctx.fillStyle = 'rgba(12,22,28,.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd24a'; ctx.font = '800 19px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', nx, ny + 1);
}

function resize() {
  if (!camera || !renderer) return;
  viewportAspect = innerWidth / innerHeight;
  camera.aspect = viewportAspect;
  const fov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(85) / 2) / viewportAspect) * 180 / Math.PI;
  camera.fov = THREE.MathUtils.clamp(fov, 48, 82);
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, esMovil ? 1.25 : 1.5));
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.033);
  elapsed += dt;
  updateBike(dt);
  if (trafico) trafico.actualizar(dt, bike.position);
  if (escenario) escenario.actualizar(dt, elapsed, bike.position);
  updateMission(dt);
  updateCamera(dt);
  updateHUD(dt);
  if (sol) {
    sol.position.set(bike.position.x - 38, 62, bike.position.z + 30);
    sol.target.position.set(bike.position.x, 0, bike.position.z);
    sol.target.updateMatrixWorld();
  }
  renderer.render(scene, camera);
}

async function start() {
  try {
    loadingLabel.textContent = 'Preparando Puerto Boyacá...';
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1500);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, esMovil ? 1.25 : 1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    viewport.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#e3f1ff', '#5f6c4c', 1.6));
    sol = new THREE.DirectionalLight('#fff0d0', 2.7);
    sol.castShadow = true;
    const tamSombra = esMovil ? 1024 : 2048;
    sol.shadow.mapSize.set(tamSombra, tamSombra);
    const sc = sol.shadow.camera;
    sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75; sc.near = 1; sc.far = 260;
    sol.shadow.normalBias = 0.05; sol.shadow.bias = -0.0004;
    scene.add(sol); scene.add(sol.target);

    // Un respiro para que el navegador pinte el texto de carga antes de armar el mundo.
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

    loadingLabel.textContent = 'Cargando vehículos...';
    await cargarModelos();

    loadingLabel.textContent = 'Armando las calles y los barrios...';
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

    grafo = construirGrafo();
    escenario = crearEscenario(scene, { grafo });
    crearParqueados(scene, grafo, 16);
    trafico = crearTrafico(scene, grafo, { maxVehiculos: 30 });

    bike = crearMotoCatalogo(motoSeleccionada);
    aplicarFisicaMoto(motoSeleccionada);
    bike.position.set(INICIO.x, 0.065, INICIO.z);
    heading = INICIO.rumbo;
    bike.rotation.y = -heading;
    scene.add(bike);
    cameraOrbit.yaw = 0;
    cameraOrbit.pitch = 0.48;
    camera.position.set(INICIO.x - Math.sin(heading) * 8.2, 5.3, INICIO.z + Math.cos(heading) * 8.2);
    cameraLook.set(INICIO.x + Math.sin(heading) * 2.2, 1.0, INICIO.z - Math.cos(heading) * 2.2);
    clock = new THREE.Clock();

    bindControls();
    const cameraHint = $('#camera-hint');
    if (cameraHint) setTimeout(() => cameraHint.classList.add('hidden'), 6500);
    resize();
    addEventListener('resize', resize);
    if (window.visualViewport) visualViewport.addEventListener('resize', resize);

    barrioLabel.textContent = 'PUERTO BOYACÁ · ENTRADA DEL PUENTE';
    missionLabel.textContent = 'Entrada del puente';
    missionStatus.textContent = 'Llamá a MOTO, MOTO y buscá pasajeros por el barrio';
    loadingLabel.hidden = true;
    debug.listo = true;
    playButton.disabled = false;
    cityButton.disabled = false;
    welcomeLoading.textContent = 'El motor está listo. Elegí dónde querés empezar.';
    renderGarage();
    playButton.addEventListener('click', () => {
      welcomeScreen.hidden = true;
      garageScreen.hidden = false;
    }, { once: true });
    cityButton.addEventListener('click', () => {
      welcomeScreen.hidden = true;
      garageScreen.hidden = true;
      toast('¡A rodar! ' + motoSeleccionada.name + ' está lista.');
    }, { once: true });
    animate();
  } catch (error) {
    console.error(error);
    loadingLabel.hidden = true;
    errorLabel.hidden = false;
    errorLabel.textContent = 'No se pudo iniciar el mundo 3D: ' + (error?.message || error);
  }
}

// Pequeño gancho de depuración y pruebas (no afecta la partida).
window.__mototaxi = {
  get estado() {
    return {
      listo: debug.listo,
      x: bike?.position.x, z: bike?.position.z, rumbo: heading, velocidad: speed, dinero: cash,
      mision: mission ? { fase: mission.phase, tarifa: mission.fare, recibo: mission.recibo, destino: mission.destino } : null,
      trafico: trafico?.vehiculos.length ?? 0,
      puntosMision: escenario?.puntosMision.length ?? 0,
      modeloMoto: bike?.userData?.clave ?? null,
      motoSeleccionada: motoSeleccionada?.name ?? null,
    };
  },
  render: () => renderer ? {
    llamadas: renderer.info.render.calls,
    triangulos: renderer.info.render.triangles,
    geometrias: renderer.info.memory.geometries,
    texturas: renderer.info.memory.textures,
  } : null,
  solicitar: () => requestMoto(),
  teletransportar: (x, z, r = heading) => {
    if (!bike) return;
    bike.position.x = x; bike.position.z = z; heading = r; speed = 0;
    camera.position.set(x - Math.sin(r) * 10.2, 4.8, z + Math.cos(r) * 10.2);
    cameraLook.set(x + Math.sin(r) * 4.6, 1.15, z - Math.cos(r) * 4.6);
  },
  recoger: () => { if (mission?.phase === 'pickup') { bike.position.x = mission.pickup.x; bike.position.z = mission.pickup.z; } },
  entregar: () => { if (mission?.phase === 'drop') { bike.position.x = mission.drop.x; bike.position.z = mission.drop.z; } },
  alcanzar: () => { if (mission?.phase === 'chase' && passenger) { const p = passenger.person.position; bike.position.x = p.x; bike.position.z = p.z; } },
};

start();

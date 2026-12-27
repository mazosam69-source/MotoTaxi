import * as THREE from 'three';

const viewport = document.querySelector('#viewport');
const speedLabel = document.querySelector('#speed');
const loadingLabel = document.querySelector('#loading');
const errorLabel = document.querySelector('#error-message');

let scene;
let camera;
let renderer;
let motorcycle;
let clock;
let speed = 0;
let steering = 0;
let distanceTravelled = 0;

const input = { left: false, right: false, accelerate: false, brake: false };
const MAX_SPEED = 34;
const ACCELERATION = 15;
const BRAKING = 27;
const DRAG = 5.5;
const ROAD_LIMIT = 7.2;

function material(color, roughness = 0.85, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addBox(parent, name, size, position, mat, castShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radiusTop, radiusBottom, height, position, mat, rotation = [0, 0, 0], segments = 16) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat
  );
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addRod(parent, start, end, radius, mat) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), 10),
    mat
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function createMotorcycle() {
  const bike = new THREE.Group();
  bike.name = 'MotoTaxi - motocicleta del jugador';

  const rubber = material('#17191c');
  const tireSide = material('#292d30');
  const metal = material('#aeb7bd', 0.35, 0.8);
  const darkMetal = material('#343b40', 0.42, 0.75);
  const red = material('#c52e2e', 0.38, 0.2);
  const black = material('#171b20', 0.55, 0.15);
  const seatMat = material('#242326');
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff1c2', emissive: '#ffe3a0', emissiveIntensity: 0.45 });

  // Ruedas: el frente de la moto apunta hacia -Z.
  for (const z of [-0.92, 0.92]) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.48, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.105, 10, 24), rubber);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);
    const hub = addCylinder(wheel, 0.12, 0.12, 0.18, [0, 0, 0], metal, [0, 0, Math.PI / 2]);
    hub.castShadow = true;
    const hubCore = addCylinder(wheel, 0.055, 0.055, 0.2, [0, 0, 0], darkMetal, [0, 0, Math.PI / 2]);
    hubCore.castShadow = true;
    bike.add(wheel);
  }

  // Chasis y suspensión.
  addRod(bike, [0, 0.52, 0.9], [0, 0.88, -0.35], 0.075, darkMetal);
  addRod(bike, [0, 0.52, -0.9], [0, 0.88, -0.35], 0.065, metal);
  addRod(bike, [0, 0.88, -0.35], [0, 0.72, 0.65], 0.065, darkMetal);
  addRod(bike, [0, 0.52, 0.9], [0, 0.73, 0.12], 0.045, metal);

  // Motor, tanque y sillín.
  addBox(bike, 'motor', [0.48, 0.48, 0.55], [0, 0.72, 0.2], darkMetal);
  addBox(bike, 'tanque rojo', [0.55, 0.42, 0.72], [0, 1.16, -0.22], red);
  addBox(bike, 'sillin', [0.48, 0.16, 0.85], [0, 1.22, 0.48], seatMat);
  addBox(bike, 'guardabarros trasero', [0.52, 0.08, 0.65], [0, 0.94, 0.95], red);
  addBox(bike, 'guardabarros delantero', [0.48, 0.07, 0.72], [0, 0.91, -0.98], red);

  // Escape y detalles laterales.
  addRod(bike, [0.29, 0.54, 0.65], [0.29, 0.65, -0.1], 0.055, metal);
  addCylinder(bike, 0.075, 0.075, 0.28, [0.29, 0.56, 0.76], darkMetal, [Math.PI / 2, 0, 0]);
  addBox(bike, 'luz trasera', [0.2, 0.12, 0.08], [0, 1.05, 1.32], material('#ef4545'));
  addCylinder(bike, 0.17, 0.17, 0.13, [0, 1.16, -1.24], lampMat, [Math.PI / 2, 0, 0]);

  // Manubrio y espejos.
  addRod(bike, [0, 1.28, -0.8], [0, 1.48, -0.8], 0.045, metal);
  addRod(bike, [-0.52, 1.48, -0.8], [0.52, 1.48, -0.8], 0.045, darkMetal);
  addRod(bike, [-0.4, 1.48, -0.8], [-0.49, 1.82, -0.92], 0.025, metal);
  addRod(bike, [0.4, 1.48, -0.8], [0.49, 1.82, -0.92], 0.025, metal);
  addCylinder(bike, 0.14, 0.14, 0.035, [-0.49, 1.83, -0.92], black, [0, 0, Math.PI / 2]);
  addCylinder(bike, 0.14, 0.14, 0.035, [0.49, 1.83, -0.92], black, [0, 0, Math.PI / 2]);

  // Conductor sencillo para dar escala y sensación de moto tripulada.
  const rider = new THREE.Group();
  const skin = material('#9a6545');
  const shirt = material('#263f68');
  const pants = material('#252a32');
  const helmet = material('#e5e8e9', 0.28, 0.25);
  addCylinder(rider, 0.19, 0.2, 0.58, [0, 1.68, 0.25], shirt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin);
  head.position.set(0, 2.08, -0.08);
  rider.add(head);
  const helmetTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), helmet);
  helmetTop.scale.set(1, 0.82, 1.05);
  helmetTop.position.set(0, 2.17, -0.08);
  rider.add(helmetTop);
  addRod(rider, [-0.12, 1.88, 0.1], [-0.36, 1.49, -0.72], 0.085, shirt);
  addRod(rider, [0.12, 1.88, 0.1], [0.36, 1.49, -0.72], 0.085, shirt);
  addRod(rider, [-0.1, 1.42, 0.35], [-0.16, 0.83, 0.78], 0.11, pants);
  addRod(rider, [0.1, 1.42, 0.35], [0.16, 0.83, 0.78], 0.11, pants);
  bike.add(rider);

  bike.position.set(0, 0, 0);
  return bike;
}

function createRoad() {
  const groundMat = material('#7b9660');
  const asphaltMat = material('#34383a', 0.98);
  const sidewalkMat = material('#b9b6a8');
  const lineMat = material('#e8e0c6', 0.8);
  const curbMat = material('#ded8c8');

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 900), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, -350);
  ground.receiveShadow = true;
  scene.add(ground);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 900), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.045, -350);
  road.receiveShadow = true;
  scene.add(road);

  for (const x of [-9.35, 9.35]) {
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 900), sidewalkMat);
    sidewalk.position.set(x, 0.02, -350);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 900), curbMat);
    curb.position.set(x > 0 ? -8.05 : 8.05, 0.04, -350);
    scene.add(curb);
  }

  // Línea central discontinua.
  for (let z = 12; z > -800; z -= 12) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 5.2), lineMat);
    dash.position.set(0, 0.005, z);
    scene.add(dash);
  }

  // Líneas de borde.
  for (const x of [-8.35, 8.35]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 900), lineMat);
    edge.position.set(x, 0.005, -350);
    scene.add(edge);
  }

  createStreetProps();
}

function createStreetProps() {
  const buildingColors = ['#d6a66e', '#d7c9a9', '#a9b7a0', '#c98568', '#d8d2bd', '#8fa7a1'];
  const wallMaterials = buildingColors.map((color) => material(color));
  const roofMaterials = [material('#8d5140'), material('#777b78'), material('#b4a17e')];
  const windowMat = material('#536a70', 0.3, 0.15);
  const treeTrunk = material('#654a34');
  const leaves = [material('#52784a'), material('#65894f'), material('#426b48')];

  for (let i = 0; i < 42; i++) {
    const z = -18 - i * 17;
    for (const side of [-1, 1]) {
      const width = 5 + (i % 3) * 1.3;
      const depth = 9 + (i % 4) * 1.5;
      const height = 5 + ((i * 7) % 5);
      const x = side * (13.5 + (i % 2) * 1.4);
      const wall = addBox(scene, 'fachada', [width, height, depth], [x, height / 2 - 0.05, z], wallMaterials[(i + (side > 0 ? 2 : 0)) % wallMaterials.length], false);
      wall.castShadow = true;
      addBox(scene, 'techo', [width + 0.35, 0.25, depth + 0.35], [x, height + 0.08, z], roofMaterials[i % roofMaterials.length], false);

      // Ventanas y puerta orientadas hacia la calle.
      const frontX = x - side * (width / 2 + 0.012);
      for (const offset of [-depth * 0.23, depth * 0.23]) {
        addBox(scene, 'ventana', [0.035, 1.15, 1.15], [frontX, 2.25, z + offset], windowMat, false);
      }
      addBox(scene, 'puerta', [0.045, 2.1, 0.95], [frontX, 1.0, z], material('#674b3a'), false);

      // Árboles ocasionales en los andenes.
      if (i % 2 === 0) {
        const tx = side * (8.9 + (i % 3) * 0.35);
        addCylinder(scene, 0.16, 0.22, 2.1, [tx, 1.05, z - 6], treeTrunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), leaves[i % leaves.length]);
        crown.position.set(tx, 2.8, z - 6);
        crown.scale.set(1, 1.15, 1);
        crown.castShadow = true;
        scene.add(crown);
      }
    }
  }
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9c8d5');
  scene.fog = new THREE.Fog('#a9c8d5', 65, 230);

  camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 700);
  camera.position.set(0, 4.2, 8.5);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  viewport.appendChild(renderer.domElement);

  const hemisphere = new THREE.HemisphereLight('#e7f4ff', '#63734b', 2.0);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#fff1d2', 3.0);
  sun.position.set(-35, 55, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  createRoad();
  motorcycle = createMotorcycle();
  scene.add(motorcycle);
  clock = new THREE.Clock();
}

function setControl(control, pressed) {
  if (!(control in input)) return;
  input[control] = pressed;
  document.querySelectorAll('[data-control="' + control + '"]').forEach((button) => {
    button.classList.toggle('active', pressed);
  });
}

function bindControls() {
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'accelerate', KeyW: 'accelerate',
    ArrowDown: 'brake', KeyS: 'brake'
  };

  window.addEventListener('keydown', (event) => {
    const control = keyMap[event.code];
    if (control) {
      event.preventDefault();
      setControl(control, true);
    }
  });
  window.addEventListener('keyup', (event) => {
    const control = keyMap[event.code];
    if (control) {
      event.preventDefault();
      setControl(control, false);
    }
  });
  window.addEventListener('blur', () => {
    Object.keys(input).forEach((control) => setControl(control, false));
  });

  document.querySelectorAll('[data-control]').forEach((button) => {
    const control = button.dataset.control;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      setControl(control, true);
    });
    const release = (event) => {
      event.preventDefault();
      setControl(control, false);
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', () => setControl(control, false));
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  });
}

function updateBike(delta) {
  if (input.accelerate) speed += ACCELERATION * delta;
  else speed -= DRAG * delta;
  if (input.brake) speed -= BRAKING * delta;
  speed = THREE.MathUtils.clamp(speed, 0, MAX_SPEED);

  const steerTarget = Number(input.right) - Number(input.left);
  steering = THREE.MathUtils.damp(steering, steerTarget, 8, delta);

  const speedFactor = 0.25 + speed / MAX_SPEED;
  motorcycle.position.x += steering * speedFactor * 7.2 * delta;
  motorcycle.position.x = THREE.MathUtils.clamp(motorcycle.position.x, -ROAD_LIMIT, ROAD_LIMIT);

  // La moto avanza hacia el fondo de la escena.
  motorcycle.position.z -= speed * delta * 0.48;
  distanceTravelled += speed * delta * 0.48;
  motorcycle.rotation.y = -steering * 0.22;
  motorcycle.rotation.z = -steering * Math.min(speed / MAX_SPEED, 1) * 0.12;

  speedLabel.textContent = String(Math.round(speed * 3.6));
}

function updateCamera(delta) {
  const desiredPosition = new THREE.Vector3(
    motorcycle.position.x * 0.72,
    4.0 + speed * 0.012,
    motorcycle.position.z + 8.2
  );
  camera.position.lerp(desiredPosition, 1 - Math.exp(-4.5 * delta));
  const lookTarget = new THREE.Vector3(
    motorcycle.position.x * 0.45,
    1.15,
    motorcycle.position.z - 4.5
  );
  camera.lookAt(lookTarget);
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  updateBike(delta);
  updateCamera(delta);
  renderer.render(scene, camera);
}

function handleResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerWidth < 700 ? 72 : 65;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
}

function start() {
  try {
    setupScene();
    bindControls();
    handleResize();
    window.addEventListener('resize', handleResize);
    loadingLabel.hidden = true;
    animate();
  } catch (error) {
    console.error(error);
    loadingLabel.hidden = true;
    errorLabel.hidden = false;
    errorLabel.textContent = 'No se pudo iniciar el juego 3D. Verificá que el navegador permita WebGL. Detalle: ' + error.message;
  }
}

start();
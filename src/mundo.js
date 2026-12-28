// Mundo 3D de Puerto Boyacá para MotoTaxi.
//
// Construye el escenario a partir de los datos reales de OpenStreetMap
// (src/data/puerto-boyaca.js, generado por tools/build_map.py): vías con
// andenes y señalización, río Magdalena y quebradas, parques y zonas verdes,
// edificios reales, casas y árboles, etiquetas de barrios y calles, semáforos,
// colisiones con construcciones y el mapa base de la brújula.
import * as THREE from 'three';
import {
  MAP_INFO, ROADS, AREAS, WATERS, BUILDINGS, NEIGHBORHOODS, POIS, HOUSES, TREES,
  HOUSE_COLORS, ROOF_COLORS,
} from './data/puerto-boyaca.js';

// Zona jugable principal: entrada del puente, corredor de la Vía a Puerto
// Boyacá y barrios Galán, El Instituto, Doce de Octubre, Villa Magdala,
// La Paz, Guayacanes, Los Pinos, Villa del Sol y Asofamilias.
export const REGION = { minX: -260, maxX: 1660, minZ: -840, maxZ: 1010 };
export const LIMITES = { minX: -290, maxX: 1690, minZ: -860, maxZ: 1020 };

const ESCALA_MAPA = 1.25; // píxeles por metro del mapa base de la brújula
const CELDA_COLISION = 22;

const COLOR_AREA = {
  park: '#6f9a5b', pitch: '#7fa85f', sports: '#6f9f8d', campus: '#cfc7b2',
  cemetery: '#9cae8e', wood: '#4f7c4a', recreation: '#7da467', water: '#3f82a8',
  hotel: '#c8bca6',
};

function materialPlano(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0 });
}

// ---------------------------------------------------------------------------
// Capas de cintas (vías, andenes, líneas, agua)
// ---------------------------------------------------------------------------
function nuevaCapa() { return { pos: [], idx: [] }; }

// Agrega una cinta plana (ancho constante) a lo largo de una polilínea, con
// discos en los vértices para redondear las uniones.
function agregarCinta(capa, puntos, ancho, y, discos = true) {
  const hw = ancho / 2, base = capa.pos.length / 3;
  let v = 0;
  for (let i = 0; i < puntos.length - 1; i++) {
    const ax = puntos[i][0], az = puntos[i][1], bx = puntos[i + 1][0], bz = puntos[i + 1][1];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 0.02) continue;
    const nx = (-dz / l) * hw, nz = (dx / l) * hw;
    const b0 = base + v;
    capa.pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
    capa.idx.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3);
    v += 4;
  }
  if (!discos) return;
  const seg = 8;
  for (const p of puntos) {
    const c = base + v;
    capa.pos.push(p[0], y, p[1]);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      capa.pos.push(p[0] + Math.cos(a) * hw, y, p[1] + Math.sin(a) * hw);
    }
    for (let k = 0; k < seg; k++) capa.idx.push(c, c + 1 + ((k + 1) % seg), c + 1 + k);
    v += 1 + seg;
  }
}

// Cinta desplazada lateralmente (para barandas de puente, bordillos, etc.).
function agregarCintaDesplazada(capa, puntos, desplazamiento, ancho, y) {
  const off = [];
  for (let i = 0; i < puntos.length; i++) {
    let nx = 0, nz = 0;
    for (const j of [i - 1, i]) {
      if (j < 0 || j >= puntos.length - 1) continue;
      const dx = puntos[j + 1][0] - puntos[j][0], dz = puntos[j + 1][1] - puntos[j][1];
      const l = Math.hypot(dx, dz) || 1;
      nx += -dz / l; nz += dx / l;
    }
    const l = Math.hypot(nx, nz) || 1;
    off.push([puntos[i][0] + (nx / l) * desplazamiento, puntos[i][1] + (nz / l) * desplazamiento]);
  }
  agregarCinta(capa, off, ancho, y, false);
}

// Muro o baranda vertical (con tapa superior) a lo largo de una polilínea
// desplazada lateralmente. Se usa para las barandas del puente.
function agregarMuroCinta(capa, puntos, desplazamiento, grosor, yBase, alto) {
  const lado = (puntos, off) => puntos.map((p, i) => {
    let nx = 0, nz = 0;
    for (const j of [i - 1, i]) {
      if (j < 0 || j >= puntos.length - 1) continue;
      const dx = puntos[j + 1][0] - puntos[j][0], dz = puntos[j + 1][1] - puntos[j][1];
      const l = Math.hypot(dx, dz) || 1;
      nx += -dz / l; nz += dx / l;
    }
    const l = Math.hypot(nx, nz) || 1;
    return [p[0] + (nx / l) * off, p[1] + (nz / l) * off];
  });
  const e = lado(puntos, desplazamiento + grosor / 2), d = lado(puntos, desplazamiento - grosor / 2);
  const y0 = yBase, y1 = yBase + alto;
  for (let i = 0; i < puntos.length - 1; i++) {
    // cara exterior, cara interior y tapa
    for (const [a, b] of [[e[i], e[i + 1]], [d[i + 1], d[i]]]) {
      const b0 = capa.pos.length / 3;
      capa.pos.push(a[0], y0, a[1], a[0], y1, a[1], b[0], y0, b[1], b[0], y1, b[1]);
      capa.idx.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3);
    }
    const t = capa.pos.length / 3;
    capa.pos.push(d[i][0], y1, d[i][1], e[i][0], y1, e[i][1], d[i + 1][0], y1, d[i + 1][1], e[i + 1][0], y1, e[i + 1][1]);
    capa.idx.push(t, t + 1, t + 2, t + 1, t + 3, t + 2);
  }
}

function geometriaDeCapa(capa) {
  if (!capa.pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(capa.pos, 3));
  const n = new Float32Array(capa.pos.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setIndex(capa.idx);
  g.computeBoundingSphere();
  return g;
}

function mallaDeCapa(scene, capa, color, { sombra = true, luz = true, doble = false } = {}) {
  const g = geometriaDeCapa(capa);
  if (!g) return null;
  if (doble) g.computeVertexNormals();
  const mat = materialPlano(color);
  if (doble) mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = sombra;
  m.castShadow = false;
  m.matrixAutoUpdate = false;
  if (!luz) m.material = new THREE.MeshBasicMaterial({ color });
  scene.add(m);
  return m;
}

// Línea discontinua central a lo largo de una polilínea.
function agregarGuiones(capa, puntos, y, anchoLinea = 0.15, paso = 8.5, largo = 3.1) {
  let acumulado = 0;
  for (let i = 0; i < puntos.length - 1; i++) {
    const ax = puntos[i][0], az = puntos[i][1], bx = puntos[i + 1][0], bz = puntos[i + 1][1];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 0.05) continue;
    const ux = dx / l, uz = dz / l;
    let s = 0;
    while (s < l) {
      const pos = acumulado + s;
      const ciclo = pos % paso;
      if (ciclo < largo) {
        const s2 = Math.min(l, s + (largo - ciclo));
        const a2 = [ax + ux * s, az + uz * s], b2 = [ax + ux * s2, az + uz * s2];
        agregarCinta(capa, [a2, b2], anchoLinea, y, false);
        s = s2 + 0.01;
      } else {
        s += Math.min(l - s, paso - ciclo) + 0.01;
      }
    }
    acumulado += l;
  }
}

// ---------------------------------------------------------------------------
// Vías
// ---------------------------------------------------------------------------
function crearVias(scene, grafo) {
  const capas = {
    anden: nuevaCapa(), local: nuevaCapa(), via: nuevaCapa(), servicio: nuevaCapa(),
    puente: nuevaCapa(), baranda: nuevaCapa(), linea: nuevaCapa(), cebra: nuevaCapa(),
  };

  for (const r of ROADS) {
    if (r.class === 'track') continue;
    const pts = r.points;
    if (!pts || pts.length < 2) continue;
    const esPuente = !!r.bridge;
    const hw = r.width / 2;
    const yVia = esPuente ? 0.17 : 0.06;
    const yAnden = esPuente ? 0.125 : 0.035;
    const yLinea = esPuente ? 0.181 : 0.073;

    const esViaPrincipal = r.class === 'tertiary' || r.class === 'trunk' || r.class === 'trunk_link';
    const esServicio = r.class === 'service' || r.class === 'pedestrian';

    if (!esServicio) {
      // El andén es una cinta más ancha debajo de la calzada; así las esquinas
      // quedan redondeadas y continuas sin geometría adicional.
      agregarCinta(capas.anden, pts, r.width + (esViaPrincipal ? 3.0 : 2.6), yAnden, true);
    }
    const capaVia = esPuente ? capas.puente : esServicio ? capas.servicio : esViaPrincipal ? capas.via : capas.local;
    agregarCinta(capaVia, pts, r.width, yVia, true);

    if (esViaPrincipal && r.class !== 'trunk_link' && !esServicio) agregarGuiones(capas.linea, pts, yLinea, 0.15, 8.5, 3.1);
    if (r.bridge) {
      for (const lado of [-1, 1]) agregarMuroCinta(capas.baranda, pts, lado * (hw + 0.3), 0.30, 0.12, 0.92);
    }
  }

  // Cruces peatonales en esquinas reales donde una vía principal se encuentra
  // con una calle del barrio.
  const usados = [];
  const nodosCruce = grafo.nodos.filter((n) => {
    if (n.x < -160 || n.x > 1120 || n.z < -650 || n.z > 840) return false;
    const clases = new Set(n.salidas.map((s) => s.arista.clase));
    const nombres = new Set(n.salidas.map((s) => s.arista.nombre).filter(Boolean));
    return n.salidas.length >= 3 && (clases.has('tertiary') || clases.has('trunk_link')) && (clases.has('residential') || clases.has('unclassified')) && nombres.size >= 2;
  });
  for (const n of nodosCruce) {
    if (usados.length >= 18) break;
    if (usados.some((u) => (u.x - n.x) ** 2 + (u.z - n.z) ** 2 < 70 * 70)) continue;
    const salida = n.salidas.find((s) => s.arista.clase === 'tertiary' || s.arista.clase === 'trunk_link');
    if (!salida) continue;
    usados.push(n);
    const ar = salida.arista, ancho = ar.ancho, hw = ancho / 2;
    const dist = hw + 2.6;
    const cx = n.x + salida.dx * dist, cz = n.z + salida.dz * dist;
    const rx = -salida.dz, rz = salida.dx;
    const nBarras = Math.max(3, Math.floor((ancho - 1.2) / 0.95));
    for (let k = 0; k < nBarras; k++) {
      const off = (k - (nBarras - 1) / 2) * 0.95;
      const px = cx + rx * off, pz = cz + rz * off;
      agregarCinta(capas.cebra, [
        [px - salida.dx * 1.45, pz - salida.dz * 1.45],
        [px + salida.dx * 1.45, pz + salida.dz * 1.45],
      ], 0.46, 0.077, false);
    }
  }

  mallaDeCapa(scene, capas.anden, '#b7b09f');
  mallaDeCapa(scene, capas.servicio, '#7d7466');
  mallaDeCapa(scene, capas.local, '#4c4e50');
  mallaDeCapa(scene, capas.via, '#3d4043');
  mallaDeCapa(scene, capas.puente, '#34383c');
  mallaDeCapa(scene, capas.baranda, '#9a9fa2', { doble: true });
  mallaDeCapa(scene, capas.linea, '#efe8d3', { sombra: false });
  mallaDeCapa(scene, capas.cebra, '#f3efe3', { sombra: false });
  return usados.length;
}

// ---------------------------------------------------------------------------
// Zonas verdes, agua, edificios reales
// ---------------------------------------------------------------------------
function crearAreas(scene) {
  const mats = new Map();
  const getMat = (kind) => {
    if (!mats.has(kind)) mats.set(kind, new THREE.MeshStandardMaterial({
      color: COLOR_AREA[kind] || '#a7a08f', roughness: 0.97, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    return mats.get(kind);
  };
  for (const a of AREAS) {
    if (!a.points || a.points.length < 3) continue;
    try {
      const shape = new THREE.Shape(a.points.map((p) => new THREE.Vector2(p[0], -p[1])));
      const g = new THREE.ShapeGeometry(shape);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, getMat(a.kind));
      m.position.y = a.kind === 'water' ? 0.03 : 0.016;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      scene.add(m);
    } catch (e) { console.warn('Área OSM inválida', a.id, e); }
  }
}

function crearAguas(scene) {
  const rio = nuevaCapa(), rioInterior = nuevaCapa(), quebradas = nuevaCapa();
  for (const w of WATERS) {
    if (!w.points || w.points.length < 2) continue;
    if (w.kind === 'river') {
      agregarCinta(rio, w.points, 56, 0.026, true);
      agregarCinta(rioInterior, w.points, 24, 0.03, true);
    } else if (w.kind === 'stream' || w.kind === 'canal') {
      agregarCinta(quebradas, w.points, w.kind === 'canal' ? 3.4 : 4.4, 0.032, true);
    } else if (w.kind === 'ditch') {
      agregarCinta(quebradas, w.points, 2.2, 0.031, true);
    }
  }
  mallaDeCapa(scene, rio, '#3a789c');
  mallaDeCapa(scene, rioInterior, '#4b8eb1', { sombra: false });
  mallaDeCapa(scene, quebradas, '#4a89ad', { sombra: false });
}

function crearEdificiosReales(scene) {
  const muros = new THREE.MeshStandardMaterial({ color: '#ddd5c4', roughness: 0.9 });
  const murosPorTipo = {
    hospital: new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.88 }),
    school: new THREE.MeshStandardMaterial({ color: '#d7c9b1', roughness: 0.9 }),
    hotel: new THREE.MeshStandardMaterial({ color: '#c3b09b', roughness: 0.88 }),
    townhall: new THREE.MeshStandardMaterial({ color: '#d6c4a2', roughness: 0.88 }),
  };
  const techo = new THREE.MeshStandardMaterial({ color: '#8c8580', roughness: 0.92, side: THREE.DoubleSide });
  for (const b of BUILDINGS) {
    if (!b.points || b.points.length < 3) continue;
    try {
      const shape = new THREE.Shape(b.points.map((p) => new THREE.Vector2(p[0], -p[1])));
      const g = new THREE.ExtrudeGeometry(shape, { depth: b.height, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, [techo, murosPorTipo[b.amenity] || muros]);
      m.position.y = 0.05;
      m.castShadow = true; m.receiveShadow = true;
      scene.add(m);
    } catch (e) { console.warn('Edificio OSM inválido', b.id, e); }
  }
}

// ---------------------------------------------------------------------------
// Casas y árboles instanciados
// ---------------------------------------------------------------------------
function texturaCasa() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 256);
  // zócalo y variación suave de pañete
  x.fillStyle = 'rgba(70,60,50,.26)'; x.fillRect(0, 214, 256, 42);
  for (let i = 0; i < 26; i++) {
    x.fillStyle = `rgba(90,80,70,${0.015 + (i % 5) * 0.008})`;
    x.fillRect((i * 53) % 256, (i * 97) % 210, 30 + (i % 4) * 14, 8 + (i % 3) * 6);
  }
  const ventana = (cx, cy, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(cx - w / 2 - 7, cy - h / 2 - 7, w + 14, h + 14);
    x.fillStyle = '#42606f'; x.fillRect(cx - w / 2, cy - h / 2, w, h);
    x.fillStyle = 'rgba(190,220,235,.42)'; x.fillRect(cx - w / 2, cy - h / 2, w * 0.5, h * 0.42);
    x.fillStyle = '#ffffff'; x.fillRect(cx - 2, cy - h / 2, 4, h); x.fillRect(cx - w / 2, cy - 2, w, 4);
    x.fillStyle = '#d3cdc2'; x.fillRect(cx - w / 2 - 10, cy + h / 2 + 7, w + 20, 7);
    x.fillStyle = 'rgba(40,35,30,.22)'; x.fillRect(cx - w / 2 - 10, cy - h / 2 - 11, w + 20, 5);
  };
  ventana(64, 92, 46, 58); ventana(192, 92, 46, 58);
  // puerta
  x.fillStyle = '#ffffff'; x.fillRect(111, 136, 66, 114);
  x.fillStyle = '#7b5a41'; x.fillRect(117, 142, 54, 106);
  x.fillStyle = '#5a4030'; x.fillRect(117, 142, 54, 9);
  x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(124, 156, 16, 84);
  x.fillStyle = '#d9b35c'; x.beginPath(); x.arc(162, 200, 4.2, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function geometriaTecho() {
  const v = [
    -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
    0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0,
    -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 1, 0,
    0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

function crearCasas(scene) {
  const n = HOUSES.length;
  const cuerpoGeo = new THREE.BoxGeometry(1, 1, 1); cuerpoGeo.translate(0, 0.5, 0);
  const cuerpoMat = new THREE.MeshStandardMaterial({ map: texturaCasa(), roughness: 0.92, metalness: 0 });
  const cuerpos = new THREE.InstancedMesh(cuerpoGeo, cuerpoMat, n);
  const techoGeo = geometriaTecho();
  const techoMat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  const techos = new THREE.InstancedMesh(techoGeo, techoMat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const h = HOUSES[i];
    e.set(0, h[2], 0); q.setFromEuler(e);
    p.set(h[0], 0.06, h[1]); s.set(h[3], h[4], h[5]);
    m.compose(p, q, s); cuerpos.setMatrixAt(i, m);
    col.set(HOUSE_COLORS[h[6]]).multiplyScalar(0.9 + ((i * 37) % 13) / 13 * 0.14);
    cuerpos.setColorAt(i, col);
    const rh = 0.8 + (h[7] % 3) * 0.22;
    p.set(h[0], 0.06 + h[4], h[1]); s.set(h[3] + 0.7, rh, h[5] + 0.7);
    m.compose(p, q, s); techos.setMatrixAt(i, m);
    col.set(ROOF_COLORS[h[7]]).multiplyScalar(0.9 + ((i * 53) % 11) / 11 * 0.16);
    techos.setColorAt(i, col);
  }
  for (const im of [cuerpos, techos]) {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    scene.add(im);
  }
  return { cuerpos, techos };
}

function crearArboles(scene) {
  const n = TREES.length;
  const troncoGeo = new THREE.CylinderGeometry(0.13, 0.2, 2.4, 5); troncoGeo.translate(0, 1.2, 0);
  const troncos = new THREE.InstancedMesh(troncoGeo, materialPlano('#63482f'), n);
  const copaGeo = new THREE.IcosahedronGeometry(1, 1);
  const copas = new THREE.InstancedMesh(copaGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const verdes = ['#4c7d3f', '#5b8c46', '#44743c', '#6a9550'];
  for (let i = 0; i < n; i++) {
    const t = TREES[i];
    const esc = t[2];
    e.set(0, (i * 1.7) % 6.28, 0); q.setFromEuler(e);
    p.set(t[0], 0.05, t[1]); s.set(esc * 0.95, esc, esc * 0.95); m.compose(p, q, s); troncos.setMatrixAt(i, m);
    p.set(t[0], 0.05 + 3.05 * esc, t[1]); s.set(esc * (1.55 + (i % 3) * 0.12), esc * 1.65, esc * 1.55); m.compose(p, q, s); copas.setMatrixAt(i, m);
    col.set(verdes[(t[3] + i) % verdes.length]).multiplyScalar(0.88 + ((i * 29) % 9) / 9 * 0.22);
    copas.setColorAt(i, col);
  }
  for (const im of [troncos, copas]) {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = true; im.frustumCulled = false;
    scene.add(im);
  }
  return { troncos, copas };
}

// ---------------------------------------------------------------------------
// Rótulos (barrios, calles, sitios de interés)
// ---------------------------------------------------------------------------
const cacheTexturas = new Map();

function crearEtiqueta(texto, {
  alto = 4, color = '#ffffff', contorno = 'rgba(8,16,22,.92)', fondo = null,
  fuente = '800 96px "Barlow Condensed", "Arial Narrow", Arial, sans-serif',
  relleno = 26, opacidad = 0.95, depthTest = false, orden = 8,
} = {}) {
  const clave = [texto, color, contorno, fondo, fuente, relleno].join('|');
  let tex = cacheTexturas.get(clave);
  if (!tex) {
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    x.font = fuente;
    const anchoTexto = Math.ceil(x.measureText(texto).width);
    c.width = Math.max(8, anchoTexto + relleno * 2);
    c.height = 144;
    x.font = fuente; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (fondo) {
      x.fillStyle = fondo;
      const r = 34, w = c.width - 6, h = c.height - 42, ox = 3, oy = 21;
      x.beginPath();
      x.moveTo(ox + r, oy); x.lineTo(ox + w - r, oy); x.quadraticCurveTo(ox + w, oy, ox + w, oy + r);
      x.lineTo(ox + w, oy + h - r); x.quadraticCurveTo(ox + w, oy + h, ox + w - r, oy + h);
      x.lineTo(ox + r, oy + h); x.quadraticCurveTo(ox, oy + h, ox, oy + h - r);
      x.lineTo(ox, oy + r); x.quadraticCurveTo(ox, oy, ox + r, oy); x.fill();
    }
    x.lineJoin = 'round'; x.lineWidth = contorno ? 12 : 0;
    if (contorno) { x.strokeStyle = contorno; x.strokeText(texto, c.width / 2, c.height / 2 + 4); }
    x.fillStyle = color; x.fillText(texto, c.width / 2, c.height / 2 + 4);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    cacheTexturas.set(clave, tex);
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, depthTest, opacity: opacidad, fog: false,
  }));
  sprite.scale.set(alto * (tex.image.width / tex.image.height), alto, 1);
  sprite.renderOrder = orden;
  return sprite;
}

function crearRotulos(scene) {
  const barrios = [], calles = [], sitios = [];

  // Barrios cercanos al sector jugable (los lejanos quedan fuera del foco).
  for (const h of NEIGHBORHOODS) {
    if (!h.name || h.place === 'town') continue;
    if (h.x < REGION.minX - 40 || h.x > REGION.maxX - 250 || h.z < REGION.minZ + 30 || h.z > REGION.maxZ - 40) continue;
    const s = crearEtiqueta(h.name.toUpperCase(), {
      alto: 10, color: 'rgba(244,250,255,.92)', contorno: 'rgba(10,22,32,.78)',
      relleno: 30, opacidad: 0.8, depthTest: true, orden: 7,
    });
    s.position.set(h.x, 17, h.z);
    scene.add(s);
    barrios.push({ sprite: s, x: h.x, z: h.z, rango: 900, minimo: 38, opacidad: 0.8 });
  }

  // Nombres de calles dentro del casco urbano oriental.
  const candidatas = [];
  for (const r of ROADS) {
    if (!r.name || r.name.length > 32) continue;
    if (!['residential', 'tertiary', 'trunk', 'unclassified'].includes(r.class)) continue;
    if (r.bridge) continue;
    const pts = r.points;
    let largo = 0, dentro = false, mx = 0, mz = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      largo += l;
      if (pts[i][0] > -150 && pts[i][0] < 1080 && pts[i][1] > -650 && pts[i][1] < 850) dentro = true;
      mx += ((pts[i][0] + pts[i + 1][0]) / 2) * l; mz += ((pts[i][1] + pts[i + 1][1]) / 2) * l;
    }
    if (!dentro || largo < (r.class === 'residential' ? 55 : 30)) continue;
    candidatas.push({ r, largo, x: mx / largo, z: mz / largo });
  }
  candidatas.sort((a, b) => b.largo - a.largo);
  const puestas = [];
  for (const c of candidatas) {
    if (puestas.length >= 46) break;
    if (c.x < -150 || c.x > 1080 || c.z < -650 || c.z > 850) continue;
    if (puestas.some((p) => {
      const d2 = (p.x - c.x) ** 2 + (p.z - c.z) ** 2;
      return d2 < 46 * 46 || (p.nombre === c.r.name && d2 < 180 * 180);
    })) continue;
    const s = crearEtiqueta(c.r.name.toUpperCase(), {
      alto: 2.7, color: '#ffffff', contorno: 'rgba(10,18,24,.95)', relleno: 20,
      opacidad: 0.95, depthTest: true, orden: 5,
    });
    s.position.set(c.x, 4.6, c.z);
    scene.add(s);
    puestas.push({ nombre: c.r.name, x: c.x, z: c.z });
    calles.push({ sprite: s, x: c.x, z: c.z, rango: 210, minimo: 24, opacidad: 0.95, fondo: 0 });
  }
  // La vía de entrada, siempre señalizada en el puente y en el corredor.
  for (const [x, z, rango] of [[1330, 370, 420], [860, 286, 340], [610, 222, 320]]) {
    const s = crearEtiqueta('VÍA A PUERTO BOYACÁ', {
      alto: 3.1, color: '#ffe9b0', contorno: 'rgba(10,18,24,.95)', relleno: 22, opacidad: 0.95, depthTest: true, orden: 5,
    });
    s.position.set(x, 6.2, z);
    scene.add(s);
    calles.push({ sprite: s, x, z, rango, minimo: 26, opacidad: 0.95 });
  }

  // Sitios de interés dentro de la zona jugable.
  const COLOR_POI = { hospital: '#e05555', clinic: '#e05555', school: '#8a6fd1', place_of_worship: '#c59a46', hotel: '#4f93c4', guest_house: '#4f93c4', supermarket: '#3fa66b', convenience: '#3fa66b', fuel: '#e08a3c', restaurant: '#e08a3c', fast_food: '#e08a3c' };
  for (const p of POIS) {
    if (p.x < REGION.minX + 40 || p.x > REGION.maxX - 300 || p.z < REGION.minZ + 40 || p.z > REGION.maxZ - 80) continue;
    const color = COLOR_POI[p.kind] || '#e2b04a';
    const s = crearEtiqueta(p.name, {
      alto: 2.5, color: '#17222a', contorno: null, fondo: color, relleno: 22,
      fuente: '700 82px Inter, Arial, sans-serif', opacidad: 0.95, depthTest: false, orden: 9,
    });
    s.position.set(p.x, 9.5, p.z);
    scene.add(s);
    sitios.push({ sprite: s, x: p.x, z: p.z, rango: 460, minimo: 13, opacidad: 0.95 });
  }
  return { barrios, calles, sitios };
}

// ---------------------------------------------------------------------------
// Semáforos visuales en cruces reales (el tráfico aún no los obedece)
// ---------------------------------------------------------------------------
function crearSemaforos(scene, grafo) {
  const candidatos = grafo.nodos.filter((n) => {
    if (n.x < -180 || n.x > 1120 || n.z < -640 || n.z > 830) return false;
    const clases = new Set(n.salidas.map((s) => s.arista.clase));
    const nombres = new Set(n.salidas.map((s) => s.arista.nombre).filter(Boolean));
    return n.salidas.length >= 3 && clases.has('tertiary') && (clases.has('residential') || clases.has('unclassified')) && nombres.size >= 2;
  });
  const elegidos = [];
  for (const n of candidatos) {
    if (elegidos.every((e) => (e.x - n.x) ** 2 + (e.z - n.z) ** 2 > 150 * 150)) elegidos.push(n);
    if (elegidos.length >= 5) break;
  }
  const posteMat = materialPlano('#2f373b');
  const cajaMat = materialPlano('#20282b');
  const luces = [];
  elegidos.forEach((n, i) => {
    const salida = n.salidas.find((s) => s.arista.clase === 'tertiary') || n.salidas[0];
    const rx = -salida.dz, rz = salida.dx;
    const off = salida.arista.ancho / 2 + 1.1;
    const x = n.x + rx * off - salida.dx * 3.2, z = n.z + rz * off - salida.dz * 3.2;
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), posteMat);
    poste.position.set(x, 2.25, z); poste.castShadow = true; scene.add(poste);
    const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.6), posteMat);
    brazo.position.set(x - salida.dx * 0.6, 4.4, z - salida.dz * 0.6);
    brazo.rotation.y = Math.atan2(salida.dx, salida.dz); scene.add(brazo);
    const caja = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.4), cajaMat);
    caja.position.set(x - salida.dx * 1.25, 4.1, z - salida.dz * 1.25); caja.castShadow = true; scene.add(caja);
    const bulbos = [];
    [['#e33b35', 4.5], ['#e8bb36', 4.1], ['#48b96a', 3.7]].forEach(([color, y]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.08 }));
      b.position.set(caja.position.x, y, caja.position.z); scene.add(b); bulbos.push(b);
    });
    luces.push({ bulbos, offset: i * 2.4 });
  });
  return luces;
}

// ---------------------------------------------------------------------------
// Colisiones con casas y edificios reales
// ---------------------------------------------------------------------------
function crearColisionador() {
  const rejilla = new Map();
  const clave = (cx, cz) => cx + '_' + cz;
  for (let i = 0; i < HOUSES.length; i++) {
    const h = HOUSES[i];
    if (h[0] < REGION.minX - 80 || h[0] > REGION.maxX + 80 || h[1] < REGION.minZ - 80 || h[1] > REGION.maxZ + 80) continue;
    const k = clave(Math.floor(h[0] / CELDA_COLISION), Math.floor(h[1] / CELDA_COLISION));
    let lista = rejilla.get(k);
    if (!lista) { lista = []; rejilla.set(k, lista); }
    lista.push(h);
  }
  const edificios = [];
  for (const b of BUILDINGS) {
    if (!b.points || !b.points.length) continue;
    let cx = 0, cz = 0, r = 0;
    for (const p of b.points) { cx += p[0]; cz += p[1]; }
    cx /= b.points.length; cz /= b.points.length;
    for (const p of b.points) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cz));
    if (cx < REGION.minX - 80 || cx > REGION.maxX + 80 || cz < REGION.minZ - 80 || cz > REGION.maxZ + 80) continue;
    edificios.push({ x: cx, z: cz, r: Math.max(2.5, r * 0.74) });
  }

  return function colisionar(pos, radio = 0.5) {
    let choco = false;
    const cx = Math.floor(pos.x / CELDA_COLISION), cz = Math.floor(pos.z / CELDA_COLISION);
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
      const lista = rejilla.get(clave(ix, iz));
      if (!lista) continue;
      for (const h of lista) {
        const wx = pos.x - h[0], wz = pos.z - h[1];
        const cos = Math.cos(h[2]), sin = Math.sin(h[2]);
        let lx = wx * cos - wz * sin, lz = wx * sin + wz * cos;
        const hx = h[3] / 2 + radio, hz = h[5] / 2 + radio;
        if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
          const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
          if (px < pz) lx += (lx >= 0 ? 1 : -1) * px; else lz += (lz >= 0 ? 1 : -1) * pz;
          pos.x = h[0] + lx * cos + lz * sin;
          pos.z = h[1] - lx * sin + lz * cos;
          choco = true;
        }
      }
    }
    for (const b of edificios) {
      const dx = pos.x - b.x, dz = pos.z - b.z, d = Math.hypot(dx, dz), minimo = b.r + radio;
      if (d < minimo && d > 0.0001) {
        pos.x = b.x + (dx / d) * minimo; pos.z = b.z + (dz / d) * minimo; choco = true;
      }
    }
    return choco;
  };
}

// ---------------------------------------------------------------------------
// Mapa base de la brújula (canvas 2D)
// ---------------------------------------------------------------------------
function crearMapaBase() {
  const esc = ESCALA_MAPA, minX = REGION.minX, minZ = REGION.minZ;
  const w = Math.ceil((REGION.maxX - minX) * esc), h = Math.ceil((REGION.maxZ - minZ) * esc);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const X = (px) => (px - minX) * esc, Z = (pz) => (pz - minZ) * esc;
  x.fillStyle = '#223328'; x.fillRect(0, 0, w, h);

  for (const a of AREAS) {
    if (!a.points || a.points.length < 3) continue;
    x.fillStyle = { park: '#3f6a45', pitch: '#466f45', campus: '#5b5c4c', sports: '#3d6a62', cemetery: '#4a5f4d', wood: '#2f5736', recreation: '#406a48', water: '#2c5f82', hotel: '#57584d' }[a.kind] || '#4a5648';
    x.beginPath();
    a.points.forEach((p, i) => { if (i === 0) x.moveTo(X(p[0]), Z(p[1])); else x.lineTo(X(p[0]), Z(p[1])); });
    x.closePath(); x.fill();
  }
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (const wt of WATERS) {
    if (!wt.points || wt.points.length < 2) continue;
    x.strokeStyle = '#2f6d94'; x.lineWidth = (wt.kind === 'river' ? 54 : wt.kind === 'stream' ? 4 : 2.5) * esc;
    x.beginPath();
    wt.points.forEach((p, i) => { if (i === 0) x.moveTo(X(p[0]), Z(p[1])); else x.lineTo(X(p[0]), Z(p[1])); });
    x.stroke();
  }
  const estilos = {
    service: { color: '#808a80', ancho: 0.9 }, pedestrian: { color: '#808a80', ancho: 0.8 },
    residential: { color: '#c8d1c6', ancho: 1.9 }, unclassified: { color: '#b9c2b8', ancho: 1.8 },
    tertiary: { color: '#f0c96a', ancho: 3.8 }, trunk_link: { color: '#f0a64a', ancho: 3.4 }, trunk: { color: '#f0a64a', ancho: 5.2 },
  };
  const orden = ['service', 'pedestrian', 'unclassified', 'residential', 'tertiary', 'trunk_link', 'trunk'];
  for (const clase of orden) {
    const est = estilos[clase];
    for (const r of ROADS) {
      if (r.class !== clase) continue;
      x.strokeStyle = est.color; x.lineWidth = est.ancho * esc * 0.7;
      x.beginPath();
      r.points.forEach((p, i) => { if (i === 0) x.moveTo(X(p[0]), Z(p[1])); else x.lineTo(X(p[0]), Z(p[1])); });
      x.stroke();
    }
  }
  // Texto de barrios
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 15px Inter, Arial, sans-serif';
  for (const nh of NEIGHBORHOODS) {
    if (!nh.name || nh.place === 'town') continue;
    const px = X(nh.x), pz = Z(nh.z);
    if (px < 40 || px > w - 40 || pz < 40 || pz > h - 40) continue;
    x.lineWidth = 4; x.strokeStyle = 'rgba(12,22,24,.8)'; x.strokeText(nh.name.toUpperCase(), px, pz);
    x.fillStyle = 'rgba(240,246,250,.86)'; x.fillText(nh.name.toUpperCase(), px, pz);
  }
  for (const p of POIS) {
    const px = X(p.x), pz = Z(p.z);
    if (px < 0 || px > w || pz < 0 || pz > h) continue;
    x.beginPath(); x.arc(px, pz, 3.2, 0, Math.PI * 2); x.fillStyle = '#e6b04a'; x.fill();
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(15,25,30,.9)'; x.stroke();
  }
  return { canvas: c, esc, minX, minZ };
}

// ---------------------------------------------------------------------------
// Puntos de recogida y destino (andenes de vías reales)
// ---------------------------------------------------------------------------
function crearPuntosMision() {
  const puntos = [];
  const barrios = NEIGHBORHOODS.filter((h) => h.name && h.name !== 'Puerto Boyacá');
  for (const r of ROADS) {
    if (!r.name || !['residential', 'tertiary', 'unclassified'].includes(r.class)) continue;
    const pts = r.points;
    if (!pts || pts.length < 2) continue;
    let dentro = false;
    for (const p of pts) if (p[0] > -160 && p[0] < 1080 && p[1] > -680 && p[1] < 850) { dentro = true; break; }
    if (!dentro) continue;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
      if (l < 16) continue;
      const n = Math.max(1, Math.floor(l / 60));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const x = ax + dx * t, z = az + dz * t;
        if (x < -160 || x > 1080 || z < -680 || z > 850) continue;
        const nx = -dz / l, nz = dx / l;
        const lado = puntos.length % 2 === 0 ? 1 : -1;
        const off = r.width / 2 + 1.5;
        const px = x + nx * off * lado, pz = z + nz * off * lado;
        let barrio = '', mejor = Infinity;
        for (const h of barrios) {
          const d = (h.x - px) ** 2 + (h.z - pz) ** 2;
          if (d < mejor) { mejor = d; barrio = h.name; }
        }
        if (mejor > 900 * 900) continue;
        if (puntos.some((q) => (q.x - px) ** 2 + (q.z - pz) ** 2 < 20 * 20)) continue;
        puntos.push({ x: +px.toFixed(1), z: +pz.toFixed(1), via: r.name, barrio });
      }
    }
  }
  return puntos;
}

// ---------------------------------------------------------------------------
// Cielo: nubes lejanas de baja poligonosa
// ---------------------------------------------------------------------------
function crearNubes(scene) {
  const geo = new THREE.SphereGeometry(1, 9, 6);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, fog: false });
  const nubes = new THREE.InstancedMesh(geo, mat, 16);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.4, r = 430 + (i * 97) % 420;
    p.set(700 + Math.cos(a) * r * 1.35, 170 + (i % 4) * 22, 80 + Math.sin(a) * r);
    s.set(58 + (i * 31) % 50, 12 + (i % 3) * 4, 30 + (i * 17) % 30);
    m.compose(p, q, s); nubes.setMatrixAt(i, m);
  }
  nubes.instanceMatrix.needsUpdate = true; nubes.frustumCulled = false;
  scene.add(nubes);
}

// ---------------------------------------------------------------------------
export function crearEscenario(scene, { grafo }) {
  scene.background = new THREE.Color('#a7c9dd');
  scene.fog = new THREE.Fog('#b6cfdd', 150, 680);

  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), materialPlano('#7d966a'));
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(500, -0.02, -200); suelo.receiveShadow = true; scene.add(suelo);

  crearAreas(scene);
  crearAguas(scene);
  crearVias(scene, grafo);
  crearEdificiosReales(scene);
  crearCasas(scene);
  crearArboles(scene);
  crearNubes(scene);
  const rotulos = crearRotulos(scene);
  const luces = crearSemaforos(scene, grafo);
  const colisionar = crearColisionador();
  const minimapa = crearMapaBase();
  const puntosMision = crearPuntosMision();

  function actualizar(dt, tiempo, posJugador) {
    for (const l of luces) {
      const p = (tiempo + l.offset) % 12;
      const activo = p < 5 ? 2 : p < 6 ? 1 : 0;
      l.bulbos.forEach((b, i) => { b.material.emissiveIntensity = i === activo ? 1.9 : 0.06; });
    }
    if (posJugador) {
      const px = posJugador.x, pz = posJugador.z;
      for (const grupo of [rotulos.barrios, rotulos.calles, rotulos.sitios]) {
        for (const e of grupo) {
          const d2 = (e.x - px) ** 2 + (e.z - pz) ** 2;
          const visible = d2 < e.rango * e.rango && d2 > (e.minimo || 0) ** 2;
          e.sprite.visible = visible;
        }
      }
    }
  }

  return { colisionar, minimapa, puntosMision, luces, actualizar, info: MAP_INFO };
}

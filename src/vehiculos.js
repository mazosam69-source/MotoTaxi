// Vehículos reales de MotoTaxi.
//
// Las mallas de los vehículos (autos, motos, busetas) provienen de Bogotown
// (https://bogo.town, código MIT): formato binario compacto creado por ese
// proyecto a partir de modelos de Sketchfab con licencia CC BY 4.0. Los
// créditos de cada modelo están en CREDITOS.md y en src/assets/bogotown/.
// El decodificador de abajo es una adaptación del usado por Bogotown
// (dist/autosReales.js) para leer las mallas sin depender de su juego.
import * as THREE from 'three';

const BASE = new URL('./assets/bogotown/', import.meta.url).href;
const FIRMA_APR1 = 0x31525041;

let indice = null;
let lejos = null;
let piezasFz = null;
let mats = null;

const lineal = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const C255 = Float32Array.from({ length: 256 }, (_, i) => lineal(i / 255));
const ORDEN_BYTES = new Uint32Array(new BigUint64Array([1n]).buffer)[0] ? [0, 1] : [1, 0];

async function aArrayBuffer(respuesta) {
  if (!respuesta.ok) throw new Error('No se pudo descargar ' + respuesta.url);
  const buf = await respuesta.arrayBuffer();
  const cab = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  if (cab.length === 2 && cab[0] === 0x1f && cab[1] === 0x8b) {
    const flujo = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return await new Response(flujo).arrayBuffer();
  }
  return buf;
}

function normalCara(P, a, b, c, sale) {
  const x = P[a], y = P[a + 1], z = P[a + 2], u = P[b] - x, v = P[b + 1] - y, w = P[b + 2] - z;
  const r = P[c] - x, s = P[c + 1] - y, t = P[c + 2] - z;
  const X = v * t - w * s, Y = w * r - u * t, Z = u * s - v * r, l = Math.sqrt(X * X + Y * Y + Z * Z);
  sale[0] = l ? Math.round(X / l * 127) : 0;
  sale[1] = l ? Math.round(Y / l * 127) : 0;
  sale[2] = l ? Math.round(Z / l * 127) : 0;
}

function vecino(indices, t, x) {
  for (let e = 2; e >= 0; e--) if (indices[t + e] < x) return indices[t + e];
  return x ? x - 1 : 0;
}

function devolverOrden(abierto, desde, nv, indices) {
  const b = new Uint8Array(abierto, desde, nv * 16), claves = new BigUint64Array(nv);
  const k32 = new Uint32Array(claves.buffer), lugar = new Uint16Array(nv);
  const [bajo, alto] = ORDEN_BYTES;
  for (let i = 0, o = 0; i < nv; i++, o += 16) {
    k32[2 * i + bajo] = (b[o + 4] << 24 | b[o + 5] << 16 | i) >>> 0;
    k32[2 * i + alto] = (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
  }
  claves.sort();
  const antes = (i) => k32[2 * i + bajo] & 65535;
  const misma = (i, j) => k32[2 * i + alto] === k32[2 * j + alto] && k32[2 * i + bajo] >>> 16 === k32[2 * j + bajo] >>> 16;
  const menor = (x, y) => {
    for (let q = 6; q < 16; q++) { const d = b[16 * x + q] - b[16 * y + q]; if (d) return d < 0; }
    return false;
  };
  const orden = new Uint16Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = antes(i); let j = i;
    while (j && misma(j - 1, i) && menor(x, orden[j - 1])) { orden[j] = orden[j - 1]; j--; }
    orden[j] = x;
  }
  const copia = new Uint32Array(abierto.slice(desde, desde + nv * 16));
  const v = new Uint32Array(abierto, desde, nv * 4);
  for (let i = 0; i < nv; i++) {
    const o = 4 * orden[i], d = 4 * i;
    lugar[orden[i]] = i;
    v[d] = copia[o]; v[d + 1] = copia[o + 1]; v[d + 2] = copia[o + 2]; v[d + 3] = copia[o + 3];
  }
  for (let i = 0; i < indices.length; i++) indices[i] = lugar[indices[i]];
}

// 16 bytes por vértice: posición int16, normal int8, color sRGB uint8 y dos
// bytes de marca (vidrio/luz y lado de la direccional).
function geometria(datos, base, [desde, nv, ni], escala, marcas) {
  const inicio = base + desde, dv = new DataView(datos, inicio, nv * 16);
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3);
  const uv = marcas ? new Float32Array(nv * 2) : null;
  for (let i = 0, o = 0; i < nv; i++, o += 16) {
    const j = i * 3;
    p[j] = dv.getInt16(o, true) / escala; p[j + 1] = dv.getInt16(o + 2, true) / escala; p[j + 2] = dv.getInt16(o + 4, true) / escala;
    n[j] = dv.getInt8(o + 6) / 127; n[j + 1] = dv.getInt8(o + 7) / 127; n[j + 2] = dv.getInt8(o + 8) / 127;
    c[j] = C255[dv.getUint8(o + 10)]; c[j + 1] = C255[dv.getUint8(o + 11)]; c[j + 2] = C255[dv.getUint8(o + 12)];
    if (uv) { uv[i * 2] = dv.getUint8(o + 13) / 32; uv[i * 2 + 1] = dv.getUint8(o + 14) / 32; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(datos, inicio + nv * 16, ni), 1));
  return g;
}

// Abre una malla "apretada" (firma APR1) y devuelve sus piezas por nombre.
function abrirApretada(datos, meta) {
  const tablas = meta.cerca, escala = meta.escala, nombres = Object.keys(tablas), piezas = {};
  if (datos.byteLength < 8 || new DataView(datos).getUint32(0, true) !== FIRMA_APR1) {
    for (const nombre of nombres) piezas[nombre] = geometria(datos, 0, tablas[nombre], escala, nombre === 'luna' || nombre === 'faro');
    return piezas;
  }
  const largo = new DataView(datos).getUint32(4, true);
  const fuente = new Uint8Array(datos, 8), abierto = new ArrayBuffer(largo), lista = Object.values(tablas);
  let NV = 0, NI = 0, U = 0;
  for (const [, nv, ni] of lista) { NV += nv; NI += ni; }
  const repite = 2 * NI, puntos = repite + 2 * NV;
  for (let i = 0; i < NV; i++) if (!(fuente[repite + i] | fuente[repite + NV + i])) U++;
  const normales = puntos + 6 * U, resto = normales + 3 * NV;
  if (fuente.length !== resto + 7 * NV) throw new Error('Malla cercana incompleta');
  let vi = 0, ii = 0, ui = 0, n = 0;
  const cara = [0, 0, 0];

  function abrirPieza() {
    const nombre = nombres[n];
    const [desde, nv, ni] = lista[n++];
    const v16 = new Int16Array(abierto, desde, nv * 8), v8 = new Int8Array(abierto, desde, nv * 16);
    const indices = new Uint16Array(abierto, desde + nv * 16, ni), P = new Int32Array(nv * 3);
    let hay = 0;
    for (let t = 0; t < ni; t += 3) {
      const primero = hay;
      for (let e = 0; e < 3; e++, ii++) {
        const k = hay - (fuente[ii] | fuente[NI + ii] << 8);
        indices[t + e] = k; if (k === hay) hay++;
      }
      if (hay === primero) continue;
      for (let e = 0; e < 3; e++) {
        const x = indices[t + e];
        if (x < primero || (e && x === indices[t]) || (e === 2 && x === indices[t + 1])) continue;
        const r = vecino(indices, t, x), j = 3 * x, k = 3 * r, m = vi + x;
        const d = fuente[repite + m] | fuente[repite + NV + m] << 8;
        if (d) for (let q = 0; q < 3; q++) P[j + q] = P[3 * (x - d) + q];
        else {
          for (let q = 0; q < 3; q++) {
            const z = fuente[puntos + 2 * q * U + ui] | fuente[puntos + (2 * q + 1) * U + ui] << 8;
            P[j + q] = ((x ? P[k + q] : 0) + (z >>> 1 ^ -(z & 1))) << 16 >> 16;
          }
          ui++;
        }
        for (let q = 0; q < 3; q++) v16[8 * x + q] = P[j + q];
      }
      normalCara(P, 3 * indices[t], 3 * indices[t + 1], 3 * indices[t + 2], cara);
      for (let x = primero; x < hay; x++) {
        const r = vecino(indices, t, x), o = 16 * x, m = vi + x;
        for (let q = 0; q < 3; q++) { const z = fuente[normales + q * NV + m]; v8[o + 6 + q] = cara[q] + (z >>> 1 ^ -(z & 1)); }
        for (let q = 0; q < 7; q++) v8[o + 9 + q] = (x ? v8[16 * r + 9 + q] : 0) + fuente[resto + q * NV + m];
      }
    }
    devolverOrden(abierto, desde, nv, indices);
    vi += nv;
    piezas[nombre] = geometria(abierto, 0, [desde, nv, ni], escala, nombre === 'luna' || nombre === 'faro');
  }
  for (let i = 0; i < lista.length; i++) abrirPieza();
  return piezas;
}

function materiales() {
  if (mats) return mats;
  mats = {
    chapa: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }),
    moldura: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.22, side: THREE.DoubleSide }),
    luna: new THREE.MeshStandardMaterial({ color: 0xa9cbdc, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }),
    faro: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1, emissive: 0xfff0c0, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    rin: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide }),
  };
  return mats;
}

export async function cargarModelos() {
  try {
    const [idx, lejosBuf, fzBuf] = await Promise.all([
      fetch(BASE + 'indice.json').then((r) => { if (!r.ok) throw new Error('indice.json'); return r.json(); }),
      fetch(BASE + 'lejos.bin').then(aArrayBuffer),
      fetch(BASE + 'fz_cerca.bin').then(aArrayBuffer).catch(() => null),
    ]);
    indice = idx;
    lejos = lejosBuf;
    piezasFz = null;
    if (fzBuf && indice.fz?.cerca) {
      try { piezasFz = abrirApretada(fzBuf, indice.fz); }
      catch (e) { console.warn('Moto cercana no disponible; se usará la moto básica.', e); piezasFz = null; }
    }
    return true;
  } catch (e) {
    console.warn('Modelos de Bogotown no disponibles; se usan vehículos básicos.', e);
    indice = null; lejos = null; piezasFz = null;
    return false;
  }
}

export const existeModelo = (clave) => !!indice?.[clave]?.lejos;
export const modelosCargados = () => !!indice;

const plantillas = new Map();

function plantillaLejana(clave) {
  if (plantillas.has(clave)) return plantillas.get(clave);
  const meta = indice?.[clave];
  if (!meta?.lejos) { plantillas.set(clave, null); return null; }
  const grupo = new THREE.Group();
  const m = materiales();
  for (const [pieza, tabla] of Object.entries(meta.lejos)) {
    try {
      const g = geometria(lejos, meta.baseLejos, tabla, meta.escala, false);
      const malla = new THREE.Mesh(g, m[pieza] || m.moldura);
      malla.castShadow = true;
      malla.name = clave + '_' + pieza;
      grupo.add(malla);
    } catch (e) { console.warn('Pieza de vehículo incompleta', clave, pieza, e); }
  }
  if (!grupo.children.length) { plantillas.set(clave, null); return null; }
  grupo.name = 'vehiculo_' + clave;
  plantillas.set(clave, grupo);
  return grupo;
}

// Devuelve una copia del vehículo (comparte geometrías y materiales).
export function crearVehiculo(clave) {
  const p = plantillaLejana(clave);
  if (p) return p.clone(true);
  const color = ['#b93a32', '#2f5d8a', '#d7d7d0', '#3c4046', '#c9962e', '#4d7a58'][Math.floor(Math.random() * 6)];
  return crearVehiculoBasico(color);
}

// ---------- Respaldo y moto del jugador ----------

function material(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function addBox(parent, size, pos, mat, rot) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m;
}
function addCylinder(parent, rt, rb, h, pos, mat, rot = [0, 0, 0], seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m;
}
function addRod(parent, a, b, r, mat, seg = 9) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), mat);
  m.position.copy(p).add(q).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; parent.add(m); return m;
}

function crearVehiculoBasico(color) {
  const g = new THREE.Group(), body = material(color, 0.45, 0.15), glass = material('#7b9ca6', 0.25, 0.15), tire = material('#1c1e21', 0.9);
  addBox(g, [2.05, 0.72, 4.05], [0, 0.75, 0], body);
  addBox(g, [1.7, 0.72, 1.85], [0, 1.38, -0.12], glass);
  for (const wx of [-0.88, 0.88]) for (const wz of [-1.28, 1.28]) addCylinder(g, 0.34, 0.34, 0.18, [wx, 0.42, wz], tire, [0, 0, Math.PI / 2], 12);
  addBox(g, [0.42, 0.14, 0.06], [-0.62, 0.8, -2.05], material('#fff2c4', 0.2));
  addBox(g, [0.42, 0.14, 0.06], [0.62, 0.8, -2.05], material('#fff2c4', 0.2));
  addBox(g, [0.42, 0.12, 0.06], [-0.62, 0.8, 2.05], material('#b3231f', 0.4));
  addBox(g, [0.42, 0.12, 0.06], [0.62, 0.8, 2.05], material('#b3231f', 0.4));
  return g;
}

// Motociclista con casco y chaqueta amarilla de mototaxi.
function crearMotociclista(meta,look={}) {
  const m = meta.montura || {};
  const asiento = m.asiento || [0.81, 0.33];
  const manillar = m.manillar || [1.02, -0.25, 0.23];
  const pies = m.pies || [0.275, 0.28, 0.145];
  const r = new THREE.Group();r.name='motociclista';r.userData.motociclista=true;
  const chaqueta=material(look.shirt||'#e8b13a',0.8),pantalon=material(look.pants||'#2c3646',0.9),piel=material('#9c6b4b',0.85);
  const casco=material(look.helmet||'#ecebe6',0.3,0.1),oscuro=material('#1d2228',0.5,0.2),bota=material(look.shoes||'#191c20',0.8);

  // Cadera y torso inclinados hacia el manillar.
  addCylinder(r, 0.19, 0.21, 0.3, [0, asiento[0] + 0.16, asiento[1]], pantalon, [0, 0, 0], 10);
  const torso = new THREE.Group();
  addCylinder(torso, 0.17, 0.21, 0.56, [0, 0.28, 0], chaqueta, [0, 0, 0], 10);
  addBox(torso, [0.36, 0.2, 0.14], [0, 0.42, 0.14], chaqueta);
  torso.position.set(0, asiento[0] + 0.2, asiento[1] - 0.04);
  torso.rotation.x = -0.34;
  r.add(torso);

  const hombroY = asiento[0] + 0.46, hombroZ = asiento[1] - 0.14;
  const manoY = manillar[0] + 0.03, manoZ = manillar[1];
  const medio = manillar[2] || 0.23;
  for (const s of [-1, 1]) {
    addRod(r, [s * 0.19, hombroY, hombroZ], [s * medio, manoY, manoZ], 0.07, chaqueta);
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), piel);
    mano.position.set(s * medio, manoY, manoZ); r.add(mano);
    // piernas
    const cadera = [s * 0.12, asiento[0] + 0.08, asiento[1]], rodilla = [s * 0.2, asiento[0] - 0.08, asiento[1] - 0.3];
    const pie = [s * (pies[2] + 0.02), pies[0] + 0.03, pies[1] + 0.04];
    addRod(r, cadera, rodilla, 0.095, pantalon);
    addRod(r, rodilla, pie, 0.078, pantalon);
    addBox(r, [0.12, 0.11, 0.28], [pie[0], pie[1] - 0.02, pie[2] - 0.06], bota);
  }
  // Cuello, cabeza y casco.
  const cuello = [0, hombroY + 0.08, hombroZ - 0.04];
  addCylinder(r, 0.07, 0.075, 0.12, cuello, piel, [0, 0, 0], 8);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), piel);
  cabeza.position.set(0, hombroY + 0.22, hombroZ - 0.07); cabeza.castShadow = true; r.add(cabeza);
  const cabezaY=hombroY+0.26,cabezaZ=hombroZ-0.08,tipoCasco=look.helmetType||'integral';
  if(tipoCasco!=='none'){
   const cascoMalla=new THREE.Mesh(new THREE.SphereGeometry(0.185,16,12),casco);cascoMalla.scale.set(1,tipoCasco==='open'?0.72:0.9,1.06);cascoMalla.position.set(0,cabezaY,cabezaZ);cascoMalla.castShadow=true;r.add(cascoMalla);
   if(tipoCasco!=='open')addBox(r,[0.25,0.09,0.06],[0,cabezaY-0.02,cabezaZ-0.16],oscuro);
   if(tipoCasco==='modular')addBox(r,[0.27,0.12,0.16],[0,cabezaY-0.08,cabezaZ-0.17],casco);
  }else if(look.cap&&look.cap!=='none'){
   const colorGorra=look.cap==='black'?'#25272c':look.cap==='red'?'#b73536':look.cap==='blue'?'#2454a4':'#c4b28e',gorra=material(colorGorra,0.85);
   const copa=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8,0,Math.PI*2,0,Math.PI/2),gorra);copa.position.set(0,cabezaY+0.07,cabezaZ);r.add(copa);addBox(r,[0.25,0.035,0.13],[0,cabezaY+0.015,cabezaZ-0.14],gorra);
  }
  if(look.glasses&&look.glasses!=='none'){
   const colorLente=look.glasses==='silver'?'#aeb7bd':look.glasses==='blue'?'#315d91':look.glasses==='clear'?'#b9cbd1':'#25272c',lentes=material(colorLente,0.22,0.25);
   addBox(r,[0.12,0.065,0.035],[-0.075,cabezaY+0.015,cabezaZ-0.145],lentes);addBox(r,[0.12,0.065,0.035],[0.075,cabezaY+0.015,cabezaZ-0.145],lentes);addBox(r,[0.045,0.025,0.035],[0,cabezaY+0.015,cabezaZ-0.15],oscuro);
  }
  if(look.bag&&look.bag!=='none'){
   const colorBolso=look.bag==='sport'?'#a83232':look.bag==='olive'?'#596b4c':look.bag==='crossbody'?'#46515c':'#25272c',bolso=material(colorBolso,0.88);
   addBox(r,look.bag==='crossbody'?[0.3,0.32,0.13]:[0.34,0.42,0.18],[0,asiento[0]+0.38,asiento[1]+0.18],bolso);
   if(look.bag==='crossbody')addRod(r,[-0.2,asiento[0]+0.65,asiento[1]-0.12],[0.2,asiento[0]+0.22,asiento[1]+0.2],0.025,oscuro);
  }
  return r;
}

function separarRuedas(g, radio, zFrente, zAtras) {
  const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color, idx = g.index.array;
  const grupos = [{ z: zFrente, p: [], n: [], c: [] }, { z: zAtras, p: [], n: [], c: [] }];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const zc = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const gg = zc < 0 ? grupos[0] : grupos[1];
    for (const v of [a, b, c]) {
      gg.p.push(pos.getX(v), pos.getY(v) - radio, pos.getZ(v) - gg.z);
      gg.n.push(nor.getX(v), nor.getY(v), nor.getZ(v));
      gg.c.push(col.getX(v), col.getY(v), col.getZ(v));
    }
  }
  return grupos.map((gg) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(gg.p, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(gg.n, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(gg.c, 3));
    return out;
  });
}

export function crearMotoJugador(look={}) {
  const meta = indice?.fz;
  if (!meta || !piezasFz) return crearMotoBasica();
  try {
    const m = materiales(), grupo = new THREE.Group(), ruedas = [];
    for (const [pieza, g] of Object.entries(piezasFz)) {
      if (pieza === 'rin') {
        const [frente, atras] = separarRuedas(g, meta.ejes[1], meta.ejes[2], meta.ejes[3]);
        for (const [geo, z] of [[frente, meta.ejes[2]], [atras, meta.ejes[3]]]) {
          const w = new THREE.Group(); w.position.set(0, meta.ejes[1], z);
          const malla = new THREE.Mesh(geo, m.rin); malla.castShadow = true; w.add(malla);
          grupo.add(w); ruedas.push({ obj: w, radio: meta.ejes[1] });
        }
        continue;
      }
      const malla = new THREE.Mesh(g, m[pieza] || m.chapa);
      malla.castShadow = true; malla.name = 'moto_' + pieza;
      grupo.add(malla);
    }
    grupo.add(crearMotociclista(meta,look));
    grupo.userData = { ruedas, clave: 'fz' };
    grupo.name = 'MotoTaxiJugador';
    return grupo;
  } catch (e) {
    console.warn('No se pudo armar la moto detallada; se usa la moto básica.', e);
    return crearMotoBasica({},look);
  }
}

// Moto de respaldo con geometrías primitivas (si falla la carga de mallas).
export function crearMotoCatalogo(modelo,look={}) {
  const moto=modelo.id==='fz'&&piezasFz?crearMotoJugador(look):crearMotoBasica(modelo,look);
  moto.userData.clave = modelo.id;
  moto.userData.nombre = modelo.name;
  moto.name = 'MotoTaxi_' + modelo.id;
  return moto;
}

export function crearMotoBasica(modelo = {},look={}) {
  const color = modelo.color || '#bd2929';
  const acento = modelo.accent || '#343b40';
  const g = new THREE.Group(), rubber = material('#17191c', 0.9), metal = material('#aeb7bd', 0.32, 0.75);
  const dark = material(acento, 0.4, 0.45), rojo = material(color, 0.38, 0.18), asiento = material('#242326', 0.85);
  const ruedas = [];
  for (const z of [-0.92, 0.92]) {
    const w = new THREE.Group(); w.position.set(0, 0.48, z);
    const llanta = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.105, 10, 24), rubber);
    llanta.rotation.y = Math.PI / 2; llanta.castShadow = true; w.add(llanta);
    addCylinder(w, 0.12, 0.12, 0.18, [0, 0, 0], metal, [0, 0, Math.PI / 2]);
    g.add(w); ruedas.push({ obj: w, radio: 0.39 });
  }
  addRod(g, [0, 0.52, 0.9], [0, 0.88, -0.35], 0.075, dark);
  addRod(g, [0, 0.52, -0.9], [0, 0.88, -0.35], 0.065, metal);
  addRod(g, [0, 0.88, -0.35], [0, 0.72, 0.65], 0.065, dark);
  addRod(g, [0, 0.52, 0.9], [0, 0.73, 0.12], 0.045, metal);
  addBox(g, [0.48, 0.48, 0.55], [0, 0.72, 0.2], dark);
  addBox(g, [0.55, 0.42, 0.72], [0, 1.16, -0.22], rojo);
  addBox(g, [0.48, 0.16, 0.85], [0, 1.22, 0.48], asiento);
  addBox(g, [0.52, 0.08, 0.65], [0, 0.94, 0.95], rojo);
  addBox(g, [0.48, 0.07, 0.72], [0, 0.91, -0.98], rojo);
  addBox(g, [0.2, 0.12, 0.08], [0, 1.05, 1.32], material('#ef4545', 0.4));
  addCylinder(g, 0.17, 0.17, 0.13, [0, 1.16, -1.24], material('#fff0c0', 0.2), [Math.PI / 2, 0, 0]);
  addRod(g, [0, 1.28, -0.8], [0, 1.48, -0.8], 0.045, metal);
  addRod(g, [-0.52, 1.48, -0.8], [0.52, 1.48, -0.8], 0.045, dark);
  const rider=crearMotociclista({},look);rider.name='motociclista';rider.userData.motociclista=true;g.add(rider);
  g.userData = { ruedas, clave: modelo.id || 'basica', nombre: modelo.name || 'Moto básica' };
  g.name = 'MotoTaxiJugador';
  return g;
}

/** Reemplaza el motociclista montado para aplicar cambios de accesorios en tiempo real. */
export function actualizarMotociclista(moto,look={}){
 if(!moto)return;const old=moto.getObjectByName('motociclista'),visible=old?old.visible:(moto.userData.riderVisible!==false);if(old)moto.remove(old);
 const meta=moto.userData.clave==='fz'?(indice?.fz||{}):{};const rider=crearMotociclista(meta,look);rider.name='motociclista';rider.userData.motociclista=true;rider.visible=visible;moto.add(rider);moto.userData.riderVisible=visible;
}
/** Personaje de pie que queda junto a la moto cuando el jugador se baja. */
export function crearPersonajeAPie(look={}){
 const g=new THREE.Group();g.name='jugador-a-pie';
 const shirt=material(look.shirt||'#e8b13a',0.8),pants=material(look.pants||'#2c3646',0.9),skin=material('#9c6b4b',0.85),shoes=material(look.shoes||'#191c20',0.8),dark=material('#1d2228',0.5,0.2),headY=1.78;
 addBox(g,[0.52,0.64,0.28],[0,1.12,0],shirt);addBox(g,[0.48,0.2,0.3],[0,0.78,0],pants);
 for(const side of [-1,1]){addRod(g,[side*0.15,0.8,0],[side*0.17,0.43,0.015],0.105,pants);addBox(g,[0.16,0.11,0.3],[side*0.17,0.12,-0.055],shoes);addRod(g,[side*0.29,1.35,0],[side*0.36,0.98,-0.025],0.075,shirt);addRod(g,[side*0.36,0.98,-0.025],[side*0.36,0.91,-0.04],0.045,skin);}
 addCylinder(g,0.075,0.075,0.13,[0,1.49,0],skin);const head=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),skin);head.position.set(0,headY,0);head.castShadow=true;g.add(head);
 const type=look.helmetType||'integral';
 if(type!=='none'){const helmet=material(look.helmet||'#ecebe6',0.3,0.1),shell=new THREE.Mesh(new THREE.SphereGeometry(0.205,16,12),helmet);shell.scale.set(1,type==='open'?0.72:0.92,1.05);shell.position.set(0,headY+0.035,0);shell.castShadow=true;g.add(shell);if(type!=='open')addBox(g,[0.27,0.075,0.08],[0,headY-0.055,-0.16],dark);if(type==='modular')addBox(g,[0.27,0.12,0.13],[0,headY-0.1,-0.17],helmet);}
 else if(look.cap&&look.cap!=='none'){const colors={black:'#25272c',red:'#b73536',blue:'#2454a4',beige:'#c4b28e'},cap=material(colors[look.cap]||'#25272c',0.8),crown=new THREE.Mesh(new THREE.SphereGeometry(0.17,12,8,0,Math.PI*2,0,Math.PI/2),cap);crown.position.set(0,headY+0.08,0);g.add(crown);addBox(g,[0.25,0.035,0.14],[0,headY+0.025,-0.14],cap);}
 if(look.glasses&&look.glasses!=='none'){const colors={black:'#25272c',silver:'#aeb7bd',blue:'#315d91',clear:'#b9cbd1'},lens=material(colors[look.glasses]||'#25272c',0.22,0.25);addBox(g,[0.12,0.065,0.035],[-0.075,headY-0.015,-0.155],lens);addBox(g,[0.12,0.065,0.035],[0.075,headY-0.015,-0.155],lens);addBox(g,[0.045,0.025,0.035],[0,headY-0.015,-0.16],dark);}
 if(look.bag&&look.bag!=='none'){const colors={sport:'#a83232',olive:'#596b4c',crossbody:'#46515c',backpack:'#25272c'},bag=material(colors[look.bag]||'#25272c',0.88);addBox(g,look.bag==='crossbody'?[0.34,0.34,0.14]:[0.36,0.48,0.2],[0,1.05,0.19],bag);if(look.bag==='crossbody')addRod(g,[-0.2,1.45,-0.08],[0.2,0.85,0.18],0.025,dark);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}

// Tráfico y vehículos estacionados sobre la red vial real de Puerto Boyacá.
// Los vehículos recorren las vías de OpenStreetMap por su carril derecho,
// reducen la velocidad en los giros, frenan si el jugador se les cruza y
// usan las mallas de Bogotown cuando están disponibles.
import { elegirSalida, diferenciaRumbo } from './grafo.js';
import { crearVehiculo, existeModelo } from './vehiculos.js';

const ZONA = { minX: -220, maxX: 1640, minZ: -860, maxZ: 1020 };
const VELOCIDAD = { trunk: 12.2, trunk_link: 8.0, tertiary: 9.0, residential: 6.2, unclassified: 5.6 };
const Y_VIA = 0.065;

const CATALOGOS = {
  auto: ['corsa', 'picanto3', 'logan2', 'swift', 'twingo', 'duster1', 'cx5', 'hb20', 'symbol', 'polo', 'mazda3', 'sportage4', 'corollacross', 'ecosport', 'vitara', 'tucson', 'grandi10'],
  moto: ['boxer', 'crypton', 'xr150', 'pulsar', 'nmax'],
  camioneta: ['frontier', 'hilux8', 'ranger', 'duster1', 'n300'],
  buseta: ['buseta'],
  intermunicipal: ['intermunicipal'],
  van: ['sprinter', 'n300', 'nhr'],
};

function disponibles(categoria) {
  return (CATALOGOS[categoria] || []).filter((k) => existeModelo(k));
}
function alAzar(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
function enZona(x, z) { return x > ZONA.minX && x < ZONA.maxX && z > ZONA.minZ && z < ZONA.maxZ; }

function salidasCandidatas(grafo, tipo) {
  return grafo.salidas.filter((s) => {
    const ar = s.arista;
    const mx = ar.a.x + s.dx * ar.largo * 0.5, mz = ar.a.z + s.dz * ar.largo * 0.5;
    if (!enZona(mx, mz)) return false;
    if (tipo === 'intermunicipal') {
      return ar.clase === 'trunk' || ar.clase === 'trunk_link' || (ar.clase === 'tertiary' && ar.nombre === 'Vía a Puerto Boyacá');
    }
    if (tipo === 'buseta') {
      return ar.clase === 'tertiary' || ar.clase === 'residential' || ar.clase === 'unclassified' || ar.clase === 'trunk_link';
    }
    return ar.clase === 'tertiary' || ar.clase === 'residential' || ar.clase === 'unclassified' || ar.clase === 'trunk' || ar.clase === 'trunk_link';
  });
}

export function crearTrafico(escena, grafo, { maxVehiculos = 30 } = {}) {
  const flota = [];
  for (let i = 0; i < 16; i++) flota.push({ categoria: 'auto', factor: 1 });
  for (let i = 0; i < 7; i++) flota.push({ categoria: 'moto', factor: 1.06 });
  for (let i = 0; i < 2; i++) flota.push({ categoria: 'camioneta', factor: 0.95 });
  flota.push({ categoria: 'buseta', factor: 0.74 });
  flota.push({ categoria: 'intermunicipal', factor: 0.86 });
  flota.push({ categoria: 'van', factor: 0.88 });
  flota.push({ categoria: 'auto', factor: 1 });
  flota.length = Math.min(flota.length, maxVehiculos);

  const candidatos = {};
  for (const tipo of ['auto', 'moto', 'camioneta', 'buseta', 'intermunicipal', 'van']) candidatos[tipo] = salidasCandidatas(grafo, tipo);

  const vehiculos = [];
  const puestos = [];
  for (const f of flota) {
    const modelos = disponibles(f.categoria);
    const salidas = candidatos[f.categoria];
    if (!modelos.length || !salidas.length) continue;
    let elegida = null;
    for (let intento = 0; intento < 12 && !elegida; intento++) {
      const s = alAzar(salidas);
      const t = 0.08 + Math.random() * 0.78;
      const x = s.arista.a.x + s.dx * s.arista.largo * t, z = s.arista.a.z + s.dz * s.arista.largo * t;
      if (puestos.every((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 > 16 * 16)) elegida = { s, t, x, z };
    }
    if (!elegida) continue;
    const clave = alAzar(modelos);
    const grupo = crearVehiculo(clave);
    const ar = elegida.s.arista;
    const esMoto = f.categoria === 'moto';
    const esGrande = f.categoria === 'buseta' || f.categoria === 'intermunicipal';
    const desplazamiento = Math.max(1.05, ar.ancho * 0.21) * (esMoto ? 0.8 : esGrande ? 1.18 : 1);
    const v = {
      grupo, clave, tipo: f.categoria, factor: f.factor, velocidad: 0,
      rumbo: Math.atan2(elegida.s.dx, -elegida.s.dz),
      salida: elegida.s, recorrido: ar.largo * elegida.t,
      desplazamiento, siguiente: null, siguientePara: null,
    };
    grupo.position.set(elegida.x, Y_VIA, elegida.z);
    grupo.rotation.y = -v.rumbo;
    escena.add(grupo);
    puestos.push([elegida.x, elegida.z]);
    vehiculos.push(v);
  }

  const actualizar = (dt, posJugador) => {
    for (const v of vehiculos) {
      const salActual = v.salida, arActual = salActual.arista;
      const restante = arActual.largo - v.recorrido;
      let vDeseada = (VELOCIDAD[arActual.clase] ?? 6) * v.factor;

      // Reducir en giros próximos y frenar si el jugador está justo delante.
      if (restante < 16) {
        if (v.siguientePara !== salActual) { v.siguiente = elegirSalida(salActual); v.siguientePara = salActual; }
        if (v.siguiente) {
          const dot = Math.max(-1, Math.min(1, salActual.dx * v.siguiente.dx + salActual.dz * v.siguiente.dz));
          const giro = Math.acos(dot);
          if (giro > 0.45) vDeseada *= Math.max(0.42, 1 - (giro - 0.45) * 0.7);
        }
      } else { v.siguiente = null; v.siguientePara = null; }
      if (posJugador) {
        const dx = posJugador.x - v.grupo.position.x, dz = posJugador.z - v.grupo.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 9 && dist > 0.01) {
          const adelante = (dx * salActual.dx + dz * salActual.dz) / dist;
          if (adelante > 0.72) vDeseada = Math.min(vDeseada, Math.max(0, (dist - 4.6) * 1.3));
        }
      }
      const dif = vDeseada - v.velocidad;
      v.velocidad += Math.max(-8 * dt, Math.min(3.1 * dt, dif));
      if (v.velocidad < 0) v.velocidad = 0;

      let mover = v.velocidad * dt;
      for (let pasos = 0; pasos < 4 && mover > 0.0001; pasos++) {
        const sal = v.salida, ar = sal.arista;
        const resta = ar.largo - v.recorrido;
        if (mover < resta) { v.recorrido += mover; mover = 0; break; }
        mover -= resta;
        const sig = v.siguientePara === sal && v.siguiente ? v.siguiente : elegirSalida(sal);
        if (!sig) { v.recorrido = ar.largo; v.velocidad = 0; mover = 0; break; }
        v.salida = sig; v.recorrido = 0; v.siguiente = null; v.siguientePara = null;
        v.velocidad = Math.min(v.velocidad, (VELOCIDAD[sig.arista.clase] ?? 6) * v.factor);
      }

      const sal = v.salida, ar = sal.arista;
      const px = ar.a.x + sal.dx * v.recorrido, pz = ar.a.z + sal.dz * v.recorrido;
      const borde = Math.min(v.recorrido, Math.max(0, ar.largo - v.recorrido));
      let mezcla = Math.min(1, borde / 5.5); mezcla = mezcla * mezcla * (3 - 2 * mezcla);
      const off = v.desplazamiento * mezcla;
      v.grupo.position.set(px - sal.dz * off, Y_VIA, pz + sal.dx * off);
      const rumboObjetivo = Math.atan2(sal.dx, -sal.dz);
      v.rumbo += diferenciaRumbo(v.rumbo, rumboObjetivo) * (1 - Math.exp(-8.5 * dt));
      v.grupo.rotation.y = -v.rumbo;
    }
  };

  return { vehiculos, actualizar };
}

// Vehículos parqueados junto a los bordillos de las calles del casco urbano.
export function crearParqueados(escena, grafo, cantidad = 16) {
  const salidas = grafo.salidas.filter((s) => {
    const ar = s.arista;
    if (!['residential', 'tertiary', 'unclassified'].includes(ar.clase) || ar.largo < 30) return false;
    const mx = ar.a.x + s.dx * ar.largo * 0.5, mz = ar.a.z + s.dz * ar.largo * 0.5;
    return mx > -140 && mx < 1090 && mz > -650 && mz < 840;
  });
  if (!salidas.length) return 0;
  const autos = disponibles('auto'), camionetas = disponibles('camioneta'), motos = disponibles('moto');
  const puestos = [];
  let intentos = 0;
  while (puestos.length < cantidad && intentos++ < 500) {
    const s = alAzar(salidas), ar = s.arista;
    const t = 0.22 + Math.random() * 0.56;
    const esMoto = puestos.length % 5 === 4 && motos.length;
    const esCamioneta = !esMoto && puestos.length % 4 === 2 && camionetas.length;
    const lista = esMoto ? motos : esCamioneta ? camionetas : autos;
    if (!lista.length) continue;
    const clave = alAzar(lista);
    const grupo = crearVehiculo(clave);
    const largo = grupo.userData?.largo || 4.2;
    // Estacionados junto al bordillo, ligeramente sobre el andén para no
    // invadir el carril por donde pasa el tráfico.
    const sep = ar.ancho / 2 + 0.15;
    const x = ar.a.x + s.dx * ar.largo * t - s.dz * sep;
    const z = ar.a.z + s.dz * ar.largo * t + s.dx * sep;
    if (puestos.some((p) => Math.abs(p[0] - x) < 7.5 && Math.abs(p[1] - z) < 7.5)) continue;
    if (puestos.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < (largo + 5) ** 2)) continue;
    grupo.position.set(x, Y_VIA, z);
    grupo.rotation.y = -Math.atan2(s.dx, -s.dz);
    escena.add(grupo);
    puestos.push([x, z]);
  }
  return puestos.length;
}

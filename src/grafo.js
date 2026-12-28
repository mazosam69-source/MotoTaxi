// Grafo vial de Puerto Boyacá construido a partir de las vías de OpenStreetMap.
// Cada tramo entre dos nodos consecutivos es una arista con sentido(s) de
// circulación. Lo usan el tráfico, los semáforos y los puntos de misión.
import { ROADS } from './data/puerto-boyaca.js';

const CLASES = new Set(['trunk', 'trunk_link', 'tertiary', 'residential', 'unclassified']);

export function construirGrafo() {
  const nodos = [];
  const porClave = new Map();
  const aristas = [];
  const salidas = [];

  const nodoDe = (p) => {
    const k = Math.round(p[0] * 10) + '_' + Math.round(p[1] * 10);
    let n = porClave.get(k);
    if (!n) {
      n = { id: nodos.length, x: p[0], z: p[1], salidas: [] };
      porClave.set(k, n);
      nodos.push(n);
    }
    return n;
  };

  const agregarSalida = (arista, desde, hacia, dir, dx, dz) => {
    const s = { arista, desde, hacia, dir, dx, dz };
    desde.salidas.push(s);
    arista.salidas.push(s);
    salidas.push(s);
    return s;
  };

  for (const r of ROADS) {
    if (!CLASES.has(r.class)) continue;
    let previo = null;
    for (const p of r.points) {
      const n = nodoDe(p);
      if (previo && previo !== n) {
        const dx = n.x - previo.x;
        const dz = n.z - previo.z;
        const largo = Math.hypot(dx, dz);
        if (largo > 0.25) {
          const arista = {
            id: aristas.length, a: previo, b: n, largo,
            dx: dx / largo, dz: dz / largo,
            ancho: r.width, clase: r.class, nombre: r.name || '',
            oneway: r.oneway || '', puente: r.bridge || '',
            salidas: [],
          };
          aristas.push(arista);
          const soloIda = arista.oneway === 'yes';
          const soloVuelta = arista.oneway === '-1';
          if (!soloVuelta) agregarSalida(arista, previo, n, 1, arista.dx, arista.dz);
          if (!soloIda) agregarSalida(arista, n, previo, -1, -arista.dx, -arista.dz);
        }
      }
      previo = n;
    }
  }

  return { nodos, aristas, salidas };
}

// Elige la siguiente salida en un nodo evitando devolverse, salvo que sea un
// callejón sin salida. Favorece seguir por la misma vía y por vías principales.
export function elegirSalida(salidaActual, aleatorio = Math.random) {
  const nodo = salidaActual.hacia;
  const idActual = salidaActual.arista.id;
  let opciones = nodo.salidas.filter((s) => s.arista.id !== idActual);
  if (!opciones.length) {
    const reversa = nodo.salidas.find((s) => s.arista.id === idActual);
    return reversa || null;
  }
  const pesos = opciones.map((s) => {
    const base = { trunk: 2.6, trunk_link: 1.5, tertiary: 2.3, residential: 1.5, unclassified: 1.1 }[s.arista.clase] || 1;
    const mismaVia = s.arista.nombre && s.arista.nombre === salidaActual.arista.nombre ? 2.1 : 1;
    const dot = salidaActual.dx * s.dx + salidaActual.dz * s.dz;
    const suavidad = 0.72 + 0.55 * (dot * 0.5 + 0.5);
    return base * mismaVia * suavidad;
  });
  const total = pesos.reduce((a, b) => a + b, 0);
  let r = aleatorio() * total;
  for (let i = 0; i < opciones.length; i++) {
    r -= pesos[i];
    if (r <= 0) return opciones[i];
  }
  return opciones[opciones.length - 1];
}

export function diferenciaRumbo(actual, objetivo) {
  let d = (objetivo - actual) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Punto de la línea central de una vía a una distancia dada de su inicio.
export function puntoEnPolilinea(puntos, distancia) {
  let resto = Math.max(0, distancia);
  for (let i = 0; i < puntos.length - 1; i++) {
    const ax = puntos[i][0], az = puntos[i][1];
    const dx = puntos[i + 1][0] - ax, dz = puntos[i + 1][1] - az;
    const l = Math.hypot(dx, dz);
    if (l < 0.001) continue;
    if (resto <= l) return { x: ax + (dx / l) * resto, z: az + (dz / l) * resto, dx: dx / l, dz: dz / l };
    resto -= l;
  }
  const n = puntos.length;
  const ax = puntos[n - 2][0], az = puntos[n - 2][1];
  const dx = puntos[n - 1][0] - ax, dz = puntos[n - 1][1] - az;
  const l = Math.hypot(dx, dz) || 1;
  return { x: puntos[n - 1][0], z: puntos[n - 1][1], dx: dx / l, dz: dz / l };
}

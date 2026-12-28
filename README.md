# MotoTaxi Puerto Boyacá 🏍️

Videojuego web 3D de mototaxi ambientado en **Puerto Boyacá, Boyacá**. Esta versión reemplaza el barrio aproximado anterior por un mapa real construido con datos de **OpenStreetMap**: el recorrido arranca en el puente de la **Vía a Puerto Boyacá** y entra a los barrios **La Paz, Los Pinos, Villa Magdala, Doce de Octubre, Galán**, El Instituto y Guayacanes, entre otros.

## Memoria técnica y continuidad

Para conocer la visión del proyecto, la trazabilidad de las etapas, el estado real de las funcionalidades, los problemas conocidos y las reglas para futuras contribuciones, consultá [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md). Ese documento debe actualizarse cada vez que se realicen cambios relevantes. Los créditos y licencias de datos, código y modelos 3D están en [`CREDITOS.md`](./CREDITOS.md).

## Mapa real de Puerto Boyacá

- **Fuente:** OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0), extraído con la API pública en el cuadro `-74.595,5.955,-74.555,5.990`.
- **Datos convertidos a metros:** `x` hacia el este, `z` hacia el sur (el norte queda en `z` negativo), con el puente del Magdalena y la Vía a Puerto Boyacá como acceso principal.
- **Vías reales** con andenes, líneas centrales, cruces peatonales, puente con barandas y semáforos visuales en cruces reales.
- **Espacios reales:** río Magdalena, quebradas y caños, parques (Parque de los Enamorados, parque de La Paz), campus del Hospital José Cayetano Vásquez, SENA, UPTC, colegio José Antonio Galán y edificios OSM extruidos.
- **Ambientación:** casas y árboles generados junto a las vías reales, rótulos flotantes de barrios, calles y sitios de interés, y nubes lejanas.
- **Generador:** `python tools/build_map.py` descarga el extracto de OSM y escribe `src/data/puerto-boyaca.js`. Admite `--input archivo.osm` para trabajar sin conexión y `--seed` para reproducibilidad.

## Vehículos reales

- La **moto del jugador** es una Yamaha FZ 150 con malla de Bogotown (Sketchfab, CC BY 4.0), con ruedas separadas que giran y un motociclista con casco y chaqueta amarilla.
- El **tráfico** usa autos, camionetas, motos, busetas, bus intermunicipal y van con mallas reales de Bogotown, circulando por las vías de OpenStreetMap en su carril derecho, frenando en giros y ante el jugador.
- Hay vehículos **estacionados** junto a los bordillos del casco urbano.
- Si las mallas no cargan, el juego usa vehículos y moto procedurales de respaldo.

## Conducción, misiones y HUD

- Física arcade con aceleración y frenado progresivos (`PHYSICS` en `src/main.js`), cámara que sigue a la moto y se acerca si hay una casa detrás, y colisiones con casas y edificios reales.
- **Misiones:** botón **MOTO, MOTO** para pedir una carrera; los puntos de recogida y destino se muestran en el HUD con calle, barrio y distancia. Tarifas de $3.000, $4.000 o $5.000 COP.
- **Cobros:** pago completo (55 %), regateo de $1.000 menos (27 %) o fuga del pasajero (18 %), al que hay que alcanzar para cobrar.
- **Brújula-mapa** circular que gira con el rumbo de la moto, con el mapa base de Puerto Boyacá, marcadores de la carrera y el norte.
- Barrio actual en la cabecera, avisos emergentes y controles táctiles para celular y tablet.
- El dinero es solo de la sesión: no hay guardado persistente todavía.

## Ejecutar localmente

1. Cloná el repositorio.
2. Abrí la carpeta en Visual Studio Code (o una terminal).
3. Iniciá un servidor HTTP en la raíz, por ejemplo `python -m http.server 8080` o Live Server desde `index.html`.
4. Abrí `http://localhost:8080` en el navegador.

No abras `index.html` directamente con `file://`: los módulos y las mallas de los vehículos necesitan un servidor HTTP. Three.js se carga desde jsDelivr mediante un import map, por lo que se necesita conexión a internet.

## Controles

| Acción | Computador | Celular / tablet |
|---|---|---|
| Acelerar | Flecha arriba / W | ACELERAR |
| Frenar | Flecha abajo / S | FRENAR |
| Girar izquierda | Flecha izquierda / A | ◀ |
| Girar derecha | Flecha derecha / D | ▶ |
| Solicitar carrera | Botón MOTO, MOTO | Botón MOTO, MOTO |

## Estructura

```text
MotoTaxi/
├── index.html
├── README.md
├── PROJECT_CONTEXT.md
├── CREDITOS.md
├── tools/
│   └── build_map.py
└── src/
    ├── main.js          juego, física, misiones, cámara, HUD y brújula
    ├── mundo.js         escenario 3D, rótulos, semáforos, colisiones y mapa base
    ├── trafico.js       tráfico y vehículos estacionados sobre el grafo vial
    ├── vehiculos.js     lector de mallas de Bogotown, vehículos y moto
    ├── grafo.js         grafo vial a partir de las vías OSM
    ├── styles.css       HUD, brújula y controles adaptativos
    ├── data/
    │   └── puerto-boyaca.js   (generado)
    └── assets/
        └── bogotown/    mallas, índice, licencia MIT y créditos
```

## Ajustes

En `src/main.js`, el objeto `PHYSICS` permite ajustar velocidad máxima, aceleración, frenado y dirección. El arranque (`INICIO`), los límites del área jugable (`LIMITES` en `src/mundo.js`) y los catálogos de vehículos (`src/trafico.js`) también son parametrizables.

## Créditos

- Datos del mapa: © colaboradores de OpenStreetMap, ODbL 1.0.
- Código y mallas de vehículos: Bogotown (MIT) y autores de Sketchfab bajo CC BY 4.0.
- Detalle completo en [`CREDITOS.md`](./CREDITOS.md).

## Tecnologías

- HTML5 y CSS3
- JavaScript ES Modules (sin paso de compilación)
- Three.js 0.170.0
- Python 3 (solo para regenerar el mapa)

## Limitaciones y próximas mejoras

1. Los semáforos son visuales: el tráfico y el jugador todavía no obedecen sus señales.
2. No hay colisiones físicas con el tráfico ni embotellamientos; el tráfico frena ante el jugador, pero no entre vehículos.
3. Mapa y casas aproximados: los edificios reales de OSM son pocos en la zona; el resto son casas procedurales.
4. Guardado de dinero y progreso entre sesiones.
5. Pruebas de rendimiento en celulares y computadores reales.

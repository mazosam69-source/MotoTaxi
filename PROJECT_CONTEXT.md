# MEMORIA TÉCNICA Y TRAZABILIDAD — MOTOTAXI PUERTO BOYACÁ

> Documento vivo de continuidad del proyecto. Su propósito es conservar el contexto funcional, técnico y las decisiones de desarrollo para que cualquier persona o IA pueda continuar el trabajo sin depender de conversaciones anteriores.
>
> **Regla principal:** actualizar este documento en el mismo cambio de GitHub en el que se modifique de forma relevante el proyecto. No borrar el historial: agregar entradas nuevas y corregir el estado actual cuando corresponda.

---

## 1. Identidad del proyecto

- **Nombre:** MotoTaxi Puerto Boyacá.
- **Repositorio:** https://github.com/mazosam69-source/MotoTaxi
- **Rama principal:** `main`.
- **Tipo:** videojuego web 3D.
- **Idioma de la experiencia:** español colombiano.
- **Ambientación inicial:** Puerto Boyacá, Boyacá, Colombia.
- **Primer sector representado:** barrio Guayacanes.
- **Sector representado actualmente (desde los commits `a76bc38` y `1b0d748`):** mapa real de Puerto Boyacá construido desde OpenStreetMap; el recorrido arranca en el puente de la Vía a Puerto Boyacá y abarca La Paz, Los Pinos, Villa Magdala, Doce de Octubre, Galán, Guayacanes, El Instituto, Asofamilias y sectores cercanos. Ver el registro de actualizaciones al final.
- **Estado general:** prototipo jugable en desarrollo; no debe considerarse una versión terminada ni validada integralmente.

### 1.1 Idea central

El proyecto busca construir un videojuego web en el que el jugador asume el papel de un mototaxista de Puerto Boyacá. La experiencia debe permitir conducir una moto por calles reconocibles del municipio, interactuar con pasajeros, recibir solicitudes de carreras, llevar personas a sus destinos y cobrar las tarifas.

La identidad local es una parte central del proyecto: no se busca crear simplemente un juego genérico de motos con un nombre colombiano. Se quiere que Puerto Boyacá vaya tomando forma mediante sus barrios, calles, parques, construcciones, vehículos, señalización y situaciones cotidianas.

La idea contempla una experiencia accesible desde computador, celular y tablet. Los controles deben adaptarse al dispositivo y a la orientación de pantalla. A futuro se quiere estudiar la posibilidad de instalar o guardar el juego en el dispositivo, pero no se debe asumir que esa capacidad ya está implementada.

### 1.2 Visión de largo plazo (orientativa, no alcance cerrado)

La dirección general es llegar a un mundo urbano cada vez más amplio y reconocible de Puerto Boyacá, con conducción, vida en las calles, pasajeros, misiones, tarifas, economía del jugador y situaciones propias del trabajo de mototaxista.

Esta visión es una referencia para tomar decisiones coherentes, no una lista cerrada de requisitos. El propietario puede agregar, quitar, cambiar o priorizar funcionalidades en cualquier momento. No convertir esta sección en un compromiso de alcance ni desarrollar funcionalidades futuras sin autorización o priorización.

---

## 2. Principios para continuar el desarrollo

1. **Primero estabilidad, después funcionalidades.** No acumular sistemas nuevos sobre controles, cámara o misiones que todavía presenten fallos.
2. **Probar lo que se modifica.** La sintaxis correcta no demuestra que el juego funcione visual o interactivamente.
3. **No afirmar pruebas que no se realizaron.** Diferenciar siempre revisión de código, prueba local, prueba en navegador y prueba en dispositivo físico.
4. **Conservar la identidad local.** Las calles y espacios deben inspirarse en referencias reales aportadas por el propietario.
5. **Diseñar para varias pantallas.** Revisar computador, móvil vertical, móvil horizontal y tablet cuando corresponda.
6. **Mantener el proyecto entendible.** Evitar complejidad innecesaria, duplicación de funciones y parches improvisados.
7. **Versionar el trabajo.** Cada cambio significativo debe quedar en Git con un mensaje claro.
8. **Actualizar esta memoria.** Registrar qué cambió, por qué, dónde, cómo se probó y qué falta.
9. **No inventar contexto.** Si una decisión no está documentada o el código no la confirma, marcarla como desconocida y consultar.
10. **No romper lo que ya funciona.** Antes de modificar, revisar el estado actual del repositorio y conservar las capacidades existentes salvo que el propietario pida cambiarlas.

---

## 3. Tecnologías y arquitectura actual

La implementación actual es deliberadamente sencilla:

| Elemento | Uso / estado |
|---|---|
| HTML5 | Estructura de la interfaz. |
| CSS3 | HUD, controles, adaptación de pantalla y estilos. |
| JavaScript ES Modules | Lógica del juego. |
| Three.js 0.170.0 | Escena, cámara, geometrías, materiales y renderizado 3D. |
| CDN jsDelivr | Carga de Three.js mediante import map en `index.html`. |
| GitHub | Repositorio y versionamiento del código. |
| GitHub Pages / servidor web | Forma de publicar o ejecutar el sitio, según configuración vigente. |

### 3.1 Estructura conocida del repositorio

La estructura confirmada en el estado documentado es:

```text
MotoTaxi/
├── index.html
├── README.md
└── src/
    ├── main.js
    └── styles.css
```

No se encontró un `package.json` en la raíz al revisar este estado. La aplicación carga Three.js desde un import map CDN; no asumir que existe Vite, React, npm scripts, TypeScript ni un proceso de compilación.

Antes de agregar dependencias o cambiar la arquitectura, revisar de nuevo el repositorio completo y explicar por qué el cambio es necesario.

### 3.2 Archivos principales

- **`index.html`:** contiene el contenedor del escenario 3D, HUD de velocidad y ganancias, estado de misión, controles táctiles, botón MOTO, MOTO, mensajes y carga de los recursos CSS y JavaScript.
- **`src/styles.css`:** estilos del HUD, controles, botón de solicitud, mensajes y media queries para pantallas pequeñas y orientación horizontal.
- **`src/main.js`:** inicialización de Three.js, creación del escenario, moto, casas, calles, parques, vehículos, semáforos, pasajeros, misiones, cobros, controles, física básica y cámara.
- **`README.md`:** presentación breve, características, controles y forma de ejecución. Esta memoria amplía el contexto técnico y la trazabilidad.

### 3.3 Ejecución local conocida

1. Clonar el repositorio.
2. Abrir la carpeta en Visual Studio Code.
3. Iniciar un servidor HTTP local, por ejemplo mediante Live Server desde `index.html`.
4. Abrir la dirección local en el navegador.

No abrir el HTML directamente mediante `file://`, porque se utilizan módulos JavaScript.

---

## 4. Evolución y trazabilidad funcional

La evolución se describe por etapas de trabajo. Las etapas representan el orden en que se plantearon las capacidades, no necesariamente versiones publicadas ni pruebas de aceptación.

### Etapa 1 — Prototipo de conducción

**Objetivo original:** tener una moto, una calle, una cámara y controles para comprobar que el jugador pudiera conducir.

Se trabajó en:
- Escenario 3D inicial.
- Representación de una moto y conductor.
- Cámara que sigue al vehículo.
- Controles básicos de aceleración, frenado y giro.
- Controles mediante teclado y adaptación posterior a pantallas táctiles.

**Aprendizajes y problemas reportados:**
- La conducción llegó a sentirse extraña al acelerar y girar.
- La cámara no seguía correctamente al jugador en las curvas.
- Se pidió inicialmente conducción sin límite de velocidad, pero luego se observó que esto hacía que el vehículo se descontrolara.
- Se decidió que la conducción debía tener aceleración progresiva, frenado y velocidad máxima controlada.

**Estado actual:** el código actual contiene un modelo de conducción arcade con velocidad máxima y cámara de seguimiento. La versión inicial no debe considerarse preservada como una implementación independiente: el código principal fue reconstruido en una actualización posterior.

### Etapa 2 — Mundo de Puerto Boyacá: barrio Guayacanes

**Objetivo:** empezar a construir un mundo abierto local, iniciando por un solo barrio para poder validar y ampliar el mapa progresivamente.

El propietario aportó referencias visuales de Google Maps del sector Guayacanes y solicitó:
- Recrear las mismas calles de manera aproximada.
- Dar prioridad a la apariencia más moderna de las referencias, especialmente las imágenes de 2024 frente a imágenes antiguas de 2013 y 2014.
- No exigir coincidencia exacta de cada detalle, pero sí conservar la distribución y reconocimiento de las calles.
- Hacer que el entorno empiece a sentirse como Puerto Boyacá y no como una pista genérica.

**Referencias y nombres de vías mencionados:**
- Carrera 2.
- Carrera 2A.
- Carrera 3.
- Carrera 3A.
- Carrera 4.
- Carrera 4A.
- Carrera 5.
- Calle 31.
- Calle 32.
- Calle 33.
- Parque Guayacanes.
- Parque de los Enamorados.

**Estado actual en el código:**
- Se genera un terreno base.
- Se crean vías, andenes, manzanas y edificios mediante geometrías básicas.
- Se representan los dos parques nombrados.
- Se agregan árboles, ventanas, puertas y rótulos de calles.
- La distribución se construye con coordenadas aproximadas en el código.

**Limitación importante:** es una aproximación geométrica del barrio, no un mapa georreferenciado ni una reconstrucción cartográfica exacta. La precisión debe mejorarse contrastando el trazado con las referencias visuales originales y nuevas referencias que aporte el propietario.

### Etapa 3 — Pasajeros y misiones

**Objetivo solicitado:** incorporar personas que solicitan carreras, puntos de recogida, destinos y tarifas.

**Implementación presente en el código actual:**
- Botón visible **MOTO, MOTO**.
- Al pulsarlo se genera una solicitud de carrera.
- Se crea un pasajero con representación visual y marcador.
- Se genera un destino con marcador amarillo.
- Se asigna una tarifa aleatoria entre $3.000, $4.000 y $5.000 COP.
- Se permite una misión activa a la vez.
- La misión cambia de recogida a entrega cuando la moto se acerca al pasajero.

### Etapa 4 — Sistema de cobros

**Objetivo solicitado:** que el pasajero pueda pagar, regatear, negarse a pagar o salir corriendo, y que el jugador tenga que perseguirlo para recuperar el dinero.

**Implementación presente en el código actual:**
- Al llegar al destino se elige aleatoriamente un resultado de pago.
- Pago completo: se suma el valor de la tarifa.
- Regateo: se suma una cantidad $1.000 inferior a la tarifa.
- Negativa: el pasajero huye y el jugador debe alcanzarlo.
- Si el jugador alcanza al pasajero, se suma la tarifa completa.
- El HUD muestra el dinero acumulado durante la sesión.

**Limitación:** las probabilidades y los resultados son aleatorios para el prototipo. No existe persistencia de dinero entre sesiones ni un sistema económico completo.

### Elementos urbanos incorporados junto a las etapas 2, 3 y 4

- Vehículos estacionados.
- Vehículos que recorren rutas predefinidas.
- Estructuras de semáforos con luces que cambian de estado visual.
- Señalización visual básica.
- HUD con velocidad, ganancias y estado de misión.

**No confundir:** que existan semáforos visuales no significa que el tráfico obedezca sus señales. Tampoco hay colisiones físicas completas con los vehículos ni reglas de circulación implementadas.

---

## 5. Estado técnico del prototipo en el último corte documentado

> **Nota de actualización (29 de diciembre de 2026):** esta sección describe el corte anterior a los commits `a76bc38` (Actualizacion 5.0) y `1b0d748` (Actualizacion 6.0) y se conserva como historial. El estado vigente —mapa real OSM, vehículos de Bogotown, tráfico sobre grafo vial, brújula-mapa y misiones en barrios reales— está detallado en la entrada del registro de actualizaciones al final del documento y en el código de `src/`.

**Fecha de corte:** 27 de diciembre de 2026.  
**Rama:** `main`.  
**Último commit conocido:** `897116ff32ac10faf77a69c937ffa487f1d12b69`.  
**Mensaje:** `fix: position parked cars alongside neighborhood curbs`.

### 5.1 Conducción y cámara

En `src/main.js` existe el objeto:

```js
const PHYSICS = {
  maxSpeed: 14,
  acceleration: 3.2,
  braking: 7.5,
  drag: 1.15,
  wheelbase: 2.15,
  maxSteer: 0.30,
  steerResponse: 5.5,
  lean: 0.19
};
```

Los valores se usan como parámetros de una física arcade. La velocidad máxima de 14 metros por segundo equivale aproximadamente a 50,4 km/h.

- El teclado usa flechas y WASD.
- Los controles táctiles usan botones de mantener pulsado.
- La cámara interpola su posición y punto de mira para seguir la moto.
- La relación de aspecto se actualiza al cambiar el tamaño de pantalla.
- El campo de visión se ajusta al formato vertical u horizontal.

**Pendiente de validación:** comprobar la sensación real de conducción, estabilidad en curvas, seguimiento de cámara y distribución de controles en dispositivos físicos. El propietario ya había reportado problemas de movimiento y cámara en versiones anteriores. No declarar esos problemas resueltos sin probar la versión vigente.

### 5.2 Mundo y entidades

- La moto y el conductor se construyen con geometrías primitivas de Three.js.
- Las casas se construyen con cajas y materiales de colores.
- Los árboles usan cilindros y esferas.
- Las vías y andenes son geometrías planas y cajas.
- Los carros se construyen con geometrías básicas.
- Los pasajeros son figuras geométricas simples.
- Los marcadores de recogida y destino son elementos 3D sencillos.

No se han confirmado modelos 3D externos de alta fidelidad, texturas fotogramétricas, mapas satelitales dentro del juego ni modelos de edificios reales.

### 5.3 Tráfico y semáforos

- Hay cuatro vehículos estacionados en posiciones definidas.
- Hay cuatro vehículos móviles que recorren rutas rectas predefinidas y reaparecen al superar los límites del área.
- Hay tres estructuras visuales de semáforo.
- Las luces cambian con un ciclo visual.

Pendiente:
- Colisiones y distancias de seguridad.
- Evitar que los vehículos atraviesen al jugador o edificios.
- Intersecciones y giros.
- Que los vehículos reaccionen a semáforos.
- Comportamiento más natural y menos repetitivo.

### 5.4 Misiones y dinero

- Una solicitud activa a la vez.
- Puntos de recogida y destino seleccionados de una lista pequeña de coordenadas.
- Tarifa aleatoria.
- Resultado de cobro aleatorio.
- Dinero acumulado en memoria durante la sesión.

Pendiente:
- Probar todos los recorridos posibles.
- Verificar que los marcadores y pasajeros se limpien correctamente.
- Verificar que no se pueda iniciar una misión duplicada.
- Mejorar la lógica y experiencia de persecución.
- Guardar dinero y progreso entre sesiones, si el propietario lo prioriza.
- Evitar situaciones en que un destino o pasajero aparezca en un lugar inaccesible.

### 5.5 Interfaz y dispositivos

La interfaz incluye:
- Indicador de velocidad.
- Indicador de ganancias.
- Estado de misión.
- Controles de dirección, aceleración y freno.
- Botón MOTO, MOTO.
- Mensajes temporales.

El CSS incluye reglas para pantallas pequeñas y orientación horizontal.

Pendiente:
- Probar orientación vertical y horizontal en móvil real.
- Probar tablets y diferentes resoluciones de escritorio.
- Revisar solapamientos, zonas seguras, interacción táctil y rendimiento.
- Comprobar accesibilidad y legibilidad.

**Aclaración sobre el botón MOTO, MOTO:** actualmente es un botón de interfaz que solicita una misión. No se ha confirmado una función de micrófono, voz sintetizada ni reproducción de un grito de audio.

---

## 6. Matriz de estado: implementado no significa validado

Usar estos estados en todas las futuras actualizaciones:

- **Implementado:** existe una primera versión en el código.
- **Validado:** se ejecutó una prueba reproducible y se observó el resultado esperado.
- **Parcial:** existe una parte, pero falta completar el comportamiento.
- **Pendiente:** no está implementado.
- **Bloqueado:** no se puede avanzar por una dependencia o problema conocido.

| Área | Estado al corte | Observación |
|---|---|---|
| Escena 3D | Implementado | Escenario generado con Three.js. |
| Moto y conductor | Implementado | Geometrías primitivas; falta fidelidad visual. |
| Aceleración y frenado | Implementado | Física arcade parametrizada; validar sensación. |
| Giro y dirección | Implementado | Modelo simplificado; validar curvas. |
| Cámara de seguimiento | Implementado | Ajuste de aspecto; falta prueba completa en dispositivos. |
| Adaptación vertical/horizontal | Parcial | Hay reglas CSS y ajuste de cámara; no hay validación física documentada. |
| Barrio Guayacanes | Parcial | Mapa aproximado; no es réplica exacta. |
| Parques y calles nombradas | Implementado | Representación geométrica aproximada. |
| Vehículos estacionados | Implementado | Cuatro vehículos. |
| Tráfico móvil | Implementado | Cuatro rutas simples; sin comportamiento inteligente. |
| Semáforos | Parcial | Cambio visual de luces, sin control real del tráfico. |
| Solicitud de pasajeros | Implementado | Botón MOTO, MOTO. |
| Recogida y destino | Implementado | Marcadores y proximidad. |
| Tarifas | Implementado | Valores aleatorios de $3.000 a $5.000. |
| Pago y regateo | Implementado | Resultados aleatorios. |
| Persecución por falta de pago | Implementado | Lógica básica de huida y alcance. |
| Ganancias acumuladas | Implementado | Solo durante la sesión. |
| Guardado persistente | Pendiente | No se conserva progreso al cerrar. |
| Audio / grito de mototaxista | Pendiente | El botón actual no reproduce voz. |
| Colisiones físicas | Pendiente | No hay sistema completo. |
| Instalación tipo PWA | Pendiente | No se ha confirmado manifest ni service worker. |
| Prueba integral en navegador | No documentada | Requiere ejecución real. |
| Prueba en móvil/tablet físico | No documentada | Requiere dispositivos reales. |

No convertir automáticamente los estados "Implementado" en "Validado". Para cambiar un elemento a "Validado", agregar fecha, entorno, pasos de prueba y resultado.

---

## 7. Problemas conocidos y riesgos que deben revisarse

1. **Sensación de conducción:** se reportaron movimientos extraños al acelerar y girar en versiones anteriores. Comprobar la versión actual antes de ampliar la física.
2. **Cámara en curvas:** anteriormente no seguía bien a la moto. Probar giros prolongados, cambios de dirección y velocidades distintas.
3. **Orientación horizontal:** el propietario reportó que el juego se comportaba raro al girar el celular. Revisar cámara, HUD, controles y relación de aspecto en horizontal.
4. **Escenario todavía básico:** el mundo tiene forma de maqueta geométrica; falta detalle, identidad arquitectónica y precisión espacial.
5. **Tráfico sin inteligencia:** los carros siguen rutas fijas y los semáforos no gobiernan su movimiento.
6. **Ausencia de colisiones completas:** no asumir que el jugador puede chocar, bloquear o interactuar físicamente con todos los objetos.
7. **Misiones aleatorias y simples:** los destinos proceden de una lista pequeña y no hay navegación por calles real.
8. **Sin persistencia:** ganancias y misión no se guardan entre sesiones.
9. **Rendimiento:** Three.js usa antialiasing y sombras; revisar consumo en celulares de gama baja y limitar calidad cuando sea necesario.
10. **Dependencia del CDN:** Three.js se carga desde jsDelivr. Si no hay conexión o el CDN falla, la aplicación puede no iniciar.
11. **Pruebas incompletas:** las revisiones de sintaxis o de presencia de funciones no sustituyen la ejecución y prueba interactiva.

---

## 8. Protocolo obligatorio para la próxima IA o desarrollador

Antes de tocar el código:

1. Leer este documento completo.
2. Abrir el repositorio y comprobar la rama activa.
3. Revisar el último commit y el estado actual de los archivos; este documento puede haber quedado desactualizado.
4. Leer `README.md`, `index.html`, `src/main.js` y `src/styles.css`.
5. Confirmar qué funcionalidades existen realmente y cuáles solo están descritas aquí.
6. Identificar el problema concreto o la funcionalidad priorizada por el propietario.
7. Proponer cambios pequeños y explicar qué archivos se modificarán.
8. No rehacer toda la aplicación ni cambiar de tecnología sin justificarlo y contar con aprobación cuando el cambio sea importante.

Después de modificar:

1. Revisar errores de sintaxis.
2. Ejecutar el juego mediante servidor HTTP.
3. Probar el flujo afectado en navegador.
4. Si el cambio afecta controles o interfaz, probar tamaños vertical y horizontal.
5. Probar en dispositivo físico cuando sea posible.
6. Registrar los resultados reales, incluidos los fallos.
7. Crear commits con mensajes descriptivos.
8. Actualizar esta memoria en el mismo ciclo de trabajo.
9. Dejar un resumen de archivos, commit, pruebas, limitaciones y siguiente paso.

### 8.1 Formato recomendado para los commits

Usar mensajes breves y descriptivos, por ejemplo:

- `feat: add passenger request system`
- `fix: stabilize motorcycle steering`
- `style: improve landscape mobile controls`
- `refactor: separate mission logic`
- `docs: update project continuity record`

No inventar números de versión. Si se decide etiquetar versiones, explicar qué representa cada etiqueta y mantener el historial.

---

## 9. Cómo mantener viva esta memoria

Cada IA que trabaje en MotoTaxi debe actualizar este mismo archivo, preferiblemente en una sección nueva al final llamada **Registro de actualizaciones**.

No borrar entradas históricas. Si una característica cambia, actualizar su estado en las secciones actuales y explicar el cambio en el registro.

### Plantilla para cada nueva entrada

```md
### [AAAA-MM-DD] — [Título breve del cambio]

- **Objetivo solicitado:**
- **Motivo / problema que resuelve:**
- **Archivos modificados:**
- **Qué se implementó:**
- **Decisiones técnicas:**
- **Pruebas realizadas:**
- **Resultado observado:**
- **Problemas que continúan:**
- **Commit de GitHub:**
- **Estado de la funcionalidad:** Implementado / Validado / Parcial / Pendiente / Bloqueado.
- **Siguiente paso recomendado:**
```

Si no se pudo ejecutar una prueba, escribir literalmente "No probado" y explicar por qué. No rellenar resultados por suposición.

---

## 10. Registro de actualizaciones

### 2026-12-27 — Corte de continuidad y documentación de versión 0.4

- **Objetivo:** dejar contexto técnico y funcional para que otra IA pueda continuar el proyecto.
- **Base de código revisada:** rama `main` del repositorio `mazosam69-source/MotoTaxi`.
- **Archivos revisados:** `README.md`, `index.html`, `src/main.js`, `src/styles.css`.
- **Último commit conocido al elaborar este documento:** `897116ff32ac10faf77a69c937ffa487f1d12b69`.
- **Cambios funcionales presentes:** conducción arcade, escenario aproximado de Guayacanes, parques, edificios, vehículos estacionados y móviles, semáforos visuales, pasajeros, misiones, tarifas, cobros y persecución.
- **Comprobación realizada:** revisión de contenido del repositorio y comprobación sintáctica de JavaScript en el entorno de trabajo de la IA que preparó este corte.
- **No realizado:** no se documenta una prueba interactiva integral en navegador ni en un celular/tablet físico para este corte.
- **Limitaciones:** el mapa es aproximado; tráfico y semáforos son básicos; no hay persistencia, colisiones completas, audio del grito ni instalación PWA confirmada.
- **Siguiente paso:** que el propietario y la siguiente IA ejecuten el juego y prioricen una prueba/estabilización integral de conducción, cámara y orientación de pantalla antes de sumar más funcionalidades.

### 2026-12-27 / 2026-12-29 — Mapa real de Puerto Boyacá, vehículos de Bogotown y mundo vivo (Actualizacion 5.0 y 6.0)

- **Objetivo solicitado:** «darle vida al mapa» de MotoTaxi; aplicar lo útil de la fuente de Bogotown (https://bogo.town/ y https://github.com/juliannunezbarrero/bogotown) en gráficos, modelos de vehículos y motos, transporte y tráfico; y rehacer el mapa de Puerto Boyacá con el trazado urbano real (a 2026) desde la entrada del puente, haciendo énfasis en los barrios La Paz, Los Pinos, Villa Magdala, Doce de Octubre y Galán, con fidelidad de mapa y barrios más que en detalle fino. Mantener funcionalidad, controles, español colombiano y accesibilidad móvil/tablet/escritorio; hacer commits y ampliar esta memoria sin borrar historial.
- **Motivo / problema que resuelve:** el escenario anterior era una maqueta geométrica aproximada de Guayacanes con cuatro carros en rutas rectas, moto y edificios de primitivas, sin relación con el mapa real ni con el resto de la ciudad; el tráfico no seguía calles ni giros y no había referencia visual de ubicación.
- **Archivos modificados / agregados:**
  - `tools/build_map.py` (nuevo, solo Python estándar): descarga el extracto de OSM por API (o lee `--input`), proyecta a metros, exporta vías, áreas, aguas, edificios, barrios, POI, y genera casas, árboles de zonas verdes, árboles de borde en vías principales y árboles dispersos.
  - `src/data/puerto-boyaca.js` (nuevo, generado, ~388 KB): `MAP_INFO`, `HOUSE_COLORS`, `ROOF_COLORS`, `ROADS` (334), `AREAS` (48), `WATERS`, `BUILDINGS` (20), `NEIGHBORHOODS` (23), `POIS` (22), `HOUSES` (4302), `TREES` (4543).
  - `src/assets/bogotown/` (nuevo): `lejos.bin` (mallas lejanas comprimidas en gzip), `indice.json`, `fz_cerca.bin` (moto FZ cercana, gzip + APR1), `LICENSE.bogotown.txt`.
  - `src/vehiculos.js` (nuevo): lector de mallas (descomprime gzip con `DecompressionStream`, porta el decodificador `geometria`, `abrirApretada`/APR1 y `devolverOrden` de Bogotown MIT), materiales compartidos, plantillas clonables de vehículos, moto del jugador `fz` con ruedas separadas que giran, motociclista procedural con casco y chaqueta amarilla, y respaldos procedurales (auto y moto básicos).
  - `src/grafo.js` (nuevo): grafo vial dirigido desde `ROADS` (trunk, trunk_link, tertiary, residential, unclassified; respeta `oneway`), elección de salida con pesos por clase, misma vía y suavidad, reversa en callejones sin salida; utilidades `diferenciaRumbo` y `puntoEnPolilinea`.
  - `src/mundo.js` (nuevo): cielo y nubes, suelo, áreas, río Magdalena y quebradas, vías con andenes y líneas, puente con barandas verticales, cruces peatonales, edificios OSM extruidos, casas y árboles instanciados (`InstancedMesh`), rótulos flotantes de barrios, calles (con nombres reales y «Vía a Puerto Boyacá») y POI, semáforos visuales en cruces reales, colisionador de casas/edificios, mapa base 2D de la brújula y puntos de misión sobre andenes reales (262).
  - `src/trafico.js` (nuevo): 30 vehículos móviles (autos, motos, camionetas, buseta, bus intermunicipal, van) circulando por el grafo en carril derecho, con frenado en giros y ante el jugador, y 16 vehículos estacionados junto a bordillos.
  - `src/main.js` (reescrito): carga asíncrona con pantallas de carga/error, física arcade ajustada, inicio en el puente, colisiones, cámara con acercamiento si hay construcción detrás, misiones sobre puntos reales con calle/barrio/distancia/tarifa, cobros (55 % completo, 27 % regateo, 18 % fuga y persecución), HUD con barrio actual, brújula-mapa circular giratoria con marcadores y norte, y gancho `window.__mototaxi` para pruebas.
  - `index.html` y `src/styles.css`: título/descripción del mapa real, `#barrio-actual`, `canvas#minimap` con `.minimap-wrap`, enlace a Créditos, favicon embebido, corrección de texto mojibake, estilos de brújula y ajustes responsivos (móvil vertical y horizontal).
  - `README.md` y `CREDITOS.md` (nuevo): documentación del mapa real, vehículos, misiones, estructura, créditos y licencias (OSM ODbL, Bogotown MIT y cada modelo de Sketchfab CC BY 4.0).
- **Qué se implementó:**
  - Mapa real de Puerto Boyacá desde OpenStreetMap (© colaboradores de OSM, ODbL 1.0), cuadro `-74.595,5.955,-74.555,5.990`, con proyección local: `x` este, `z` sur (norte en `z` negativo), escala ~1 u = 1 m.
  - Inicio sobre el puente de la Vía a Puerto Boyacá en `(1290, 358)` con rumbo `-1.365` hacia el casco urbano; límites jugables `x∈[-290,1690]`, `z∈[-860,1020]`.
  - Vías reales con andenes, señalización, cruces peatonales, barandas de puente y semáforos en cruces reales; parques (Los Enamorados, La Paz), río Magdalena, quebradas, campus del hospital, SENA, UPTC y colegio.
  - 4302 casas y 4543 árboles en lotes/antejardines y bordes de vías, con colores variados; edificios OSM extruidos; rótulos de barrios, calles y sitios con distancia mínima/máxima de visibilidad para evitar textos gigantes u ocultarlos de lejos.
  - Tráfico real por grafo vial: ~30 vehículos móviles y 16 estacionados con modelos reales de Bogotown; la moto del jugador es la Yamaha FZ 150 con modelo 3D real y ruedas animadas.
  - Brújula-mapa circular (mapa base pre-renderizado a 1,25 px/m, zoom ~480 m de diámetro) que gira con el rumbo, con pin de recogida, rombo de destino, línea punteada y marcador de norte.
  - Misiones con puntos sobre andenes de calles reales; texto con vía, barrio, distancia y tarifa; tarifas $3.000/$4.000/$5.000; se conservan las probabilidades de pago 55/27/18 y el cobro en memoria de la sesión.
- **Decisiones técnicas:**
  - No se ejecutó la herramienta de ingeniería inversa de `https://github.com/morluto/rea.git`: el clon local de REA no se pudo correr con el Node v24.20.0 del equipo (su `engines` exige `^22.23.4 || ^24.22.1 || >=26.12.1`) y no era necesario. Se usó directamente el código y los recursos publicados de Bogotown (MIT) y se acredita a los autores de cada modelo.
  - Los binarios de Bogotown se consumen tal como se publican en el repositorio: `lejos.bin` viene comprimido en gzip y el navegador lo descomprime con `DecompressionStream('gzip')`; `fz_cerca.bin` es gzip + formato APR1 y se decodifica con la adaptación del decodificador de Bogotown (`src/vehiculos.js`).
  - Convención de orientación compatible con la moto existente: frente local en `z` negativo; `x += sin(rumbo)*d`, `z -= cos(rumbo)*d`; `rotation.y = -rumbo`.
  - Si fallan las mallas (red, archivo o decodificación), el juego no se rompe: usa moto y vehículos procedurales de respaldo.
  - Semáforos y señales siguen siendo visuales: ni el tráfico ni el jugador obedecen luces; el tráfico solo reduce velocidad en giros y frena si el jugador está delante (no hay colisión entre vehículos).
  - `PHYSICS` se ajustó a `{maxSpeed: 15.5, acceleration: 3.6, braking: 8, drag: 1.2, wheelbase: 2.15, maxSteer: 0.30, steerResponse: 5.5, lean: 0.19}` para recorrer el casco urbano real, más extenso que el barrio anterior.
  - La cámara reduce su distancia si el punto de cámara cae dentro de una casa o edificio (sonda con el colisionador 2D); las etiquetas de barrio, calle y POI se ocultan si el jugador está demasiado cerca para evitar rótulos gigantes.
  - Para el mapa base de la brújula se usó un canvas 2D pre-renderizado y se dibuja en el canvas `#minimap` cada cuadro; no se añadió dependencia nueva.
  - El dinero sigue siendo solo de la sesión (sin persistencia).
- **Pruebas realizadas:** (ejecutadas sobre el código de `a76bc38` y `1b0d748`, antes de los commits posteriores que llegaron a `origin/main`)
  - `python tools/build_map.py --input <extracto local OSM>`: correcto; `src/data/puerto-boyaca.js` con 334 vías, 20 edificios, 4302 casas, 48 áreas, 23 barrios, 4543 árboles. El generador se corrigió para no dejar caché temporal dentro del repositorio (se eliminó `tools/.osm-cache.xml`).
  - `node --check` sobre `src/main.js`, `src/mundo.js`, `src/trafico.js`, `src/vehiculos.js`, `src/grafo.js` y `src/data/puerto-boyaca.js`: sin errores de sintaxis.
  - Servidor local `python -m http.server 8765 --bind 127.0.0.1` y Chrome headless (`C:\Program Files\Google\Chrome\Application\chrome.exe`) controlado por CDP con scripts temporales de prueba (no versionados), render por software SwiftShader.
  - **Escritorio 1440×900:** carga completa en ~3,7 s; `modeloMoto: "fz"`; 29 vehículos de tráfico; 262 puntos de misión; 57 llamadas de dibujo, ~596 000 triángulos, 18–23 texturas; se recorrió el ciclo de misión (solicitud con texto «vía, barrio · a X m · tarifa», recogida, entrega y resultados de pago completos, regateo y fuga/persecución con alcance); capturas de puente, corredor, misión, La Paz/Los Pinos y calle urbana revisadas visualmente. Sin errores de consola; solo advertencias de rendimiento de SwiftShader (`GPU stall due to ReadPixels`). FPS de software ~0,7–1,4 (no representativo de GPU real).
  - **Móvil vertical 390×844 (Dpr 2, puntero grueso):** carga correcta; controles táctiles visibles; botón ACELERAR responde a `pointerdown` mantenido y aumenta la velocidad; botón MOTO, MOTO pulsado con `Input.dispatchTouchEvent` real crea la misión; sin desbordamiento horizontal/vertical; misión (borde derecho 242 px) y brújula (izquierda 260 px) no se solapan; subtítulo de marca recortado con puntos suspensivos sin tapar las tarjetas.
  - **Tablet horizontal 844×390 (Dpr 2, puntero grueso):** carga correcta; controles, misión, brújula y botón MOTO, MOTO bien ubicados; sin desbordamiento; el enlace Créditos se oculta en poca altura; solicitud de misión por toque real correcta.
  - **Fallo encontrado y corregido durante las pruebas:** `setPointerCapture` lanzaba `NotFoundError` con eventos sintéticos sin puntero activo y bloqueaba el botón; se envolvió en `try/catch`. Se repitió la prueba táctil en móvil vertical y el botón respondió.
  - **Limitación observada en una repetición móvil:** bajo SwiftShader el contexto WebGL se perdió (`CONTEXT_LOST_WEBGL`) en una ejecución y la vista 3D quedó en blanco; la ejecución anterior y las de escritorio/tablet renderizaron bien. No se reprodujo en hardware real ni se añadió recuperación propia ante pérdida de contexto.
- **Resultado observado:** el juego carga el mapa real de Puerto Boyacá, muestra la moto FZ con motociclista, tráfico y vehículos estacionados con mallas reales, brújula-mapa giratoria, barrio actual, misiones con calles y barrios reales, y cobros; la interfaz se adapta a escritorio, móvil vertical y tablet horizontal en las pruebas de humo.
- **Problemas que continúan:**
  - Semáforos solo visuales; el tráfico no obedece luces ni se detiene ante otros vehículos; no hay colisiones físicas entre vehículos ni con el jugador más allá de la frenada preventiva.
  - Sin persistencia de dinero, misión ni posición; sin audio del grito ni PWA.
  - Casas y árboles son procedurales (solo 20 edificios reales de OSM en la zona); las casas no son catastralmente exactas.
  - Posible solapamiento de rótulos de calles en cruces muy densos (se mitigó separando etiquetas cercanas, pero no se revisó visualmente cada cruce).
  - Sin recuperación explícita ante pérdida de contexto WebGL; rendimiento en GPU reales y dispositivos físicos sin medir; dependencia de CDN de Three.js y de cargar los binarios de Bogotown desde el propio sitio.
  - Las pruebas se hicieron con render por software y viewport emulado; no sustituyen pruebas en computador, celular y tablet físicos.
- **Nota de integración (29 de diciembre de 2026):** al publicar este registro, `origin/main` ya tenía commits posteriores a `1b0d748` (`20944aa`…`d5454c3`): reversa al mantener el freno, menú de bienvenida, garaje con diez motocicletas, cámara orbital, personalización de ropa y accesorios del jugador, y acciones para bajar de la moto. Este registro se rebasó sobre `d5454c3` sin conflictos; esas funcionalidades no fueron revisadas ni probadas en este ciclo y merecen su propia entrada en el registro.
- **Commit de GitHub:** `a76bc38` («Actualizacion 5.0»: README, index.html, src/main.js, src/styles.css) y `1b0d748` («Actualizacion 6.0»: CREDITOS.md, assets de Bogotown, datos del mapa, grafo, mundo, tráfico, vehículos y generador), ambos ya en `origin/main`; este registro y los ajustes de documentación quedan en el commit de documentación que sigue a `d5454c3`.
- **Estado de la funcionalidad:** Implementado (mapa real, vehículos, tráfico, brújula y misiones sobre mapa real); Parcial en fidelidad de detalle urbano y en comportamiento de tráfico/semáforos; Validado solo con pruebas de humo en Chrome headless con render por software; Pendiente la validación en dispositivos físicos y de rendimiento real.
- **Siguiente paso recomendado:** probar el juego en un computador con GPU real y en un celular/tablet físico (vertical y horizontal), medir rendimiento y sensación de conducción/cámara, y luego priorizar: (1) semáforos y colisiones básicas de tráfico, (2) recuperación ante pérdida de contexto WebGL, (3) más mobiliario/edificios reales y rótulos sin solapamiento, (4) guardado de progreso si el propietario lo autoriza.

---

## 11. Instrucción de inicio para una nueva IA

Al recibir este repositorio, utiliza este documento como contexto inicial, pero no lo trates como una verdad inmutable ni como sustituto del código actual.

Primero confirma el estado real de GitHub. Después informa al propietario, de forma breve y clara:

1. Qué versión/commit estás revisando.
2. Qué partes del proyecto confirmaste en el código.
3. Qué problemas o diferencias encontraste entre el documento y el repositorio.
4. Qué pruebas pudiste ejecutar y cuáles no.
5. Qué propones hacer a continuación, respetando la prioridad que indique el propietario.

**No empieces a programar nuevas funcionalidades hasta entender el estado actual y confirmar qué quiere priorizar el propietario.**

---

*Fin del documento de continuidad. La siguiente actualización debe agregarse al Registro de actualizaciones, sin eliminar el historial previo.*

---

## Registro de actualización — 2026-12-28

### Reversa de la moto

- **Solicitud:** al mantener presionado el control de freno, la moto debe frenar si avanza y, una vez detenida, comenzar a retroceder.
- **Archivo modificado:** `src/main.js`.
- **Commit de implementación:** `20944aaa695b13dbc4ef701246f64c3acc381a59` — `Agregar reversa al mantener presionado el freno`.
- **Comportamiento implementado:**
  - La velocidad ahora admite valores negativos para representar desplazamiento hacia atrás.
  - Mientras la moto avanza, mantener FRENAR reduce la velocidad hasta cero.
  - Si se sigue manteniendo FRENAR con la moto detenida, comienza a retroceder.
  - La velocidad máxima de reversa queda limitada a 3.2 m/s (aproximadamente 11.5 km/h), independiente del límite de avance.
  - Al presionar ACELERAR mientras retrocede, primero se reduce la reversa y luego la moto avanza.
  - Al soltar ambos controles, la fricción reduce gradualmente la velocidad en cualquiera de los dos sentidos.
  - La dirección de movimiento, la rotación de las ruedas y la inclinación visual consideran el signo de la velocidad.
  - El indicador del HUD muestra la magnitud de la velocidad en km/h, sin mostrar valores negativos.
- **Controles:** se conserva el control táctil FRENAR y las teclas ↓ / S. No se agregaron botones ni teclas nuevas.
- **Pruebas:** se revisó el flujo de actualización de física y se aplicó el cambio en el repositorio. No se realizó una prueba interactiva en navegador ni en dispositivo físico; queda pendiente verificar la respuesta táctil, la reversa, las colisiones y la cámara en vertical y horizontal.
- **Estado:** implementado en código; validación de juego pendiente.

### Nota para futuras modificaciones

La variable `speed` ahora puede ser positiva, cero o negativa. No asumir que siempre es mayor o igual a cero. Cualquier sistema futuro que dependa de la velocidad (cámara, animaciones, tráfico, sonido, partículas o interfaz) debe decidir explícitamente si necesita velocidad con signo o magnitud mediante `Math.abs(speed)`.

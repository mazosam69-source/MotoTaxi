# MotoTaxi Puerto Boyacá 🏍️

Prototipo de videojuego web 3D de conducción ambientado en Puerto Boyacá.

## Versión 0.3 — Guayacanes y conducción revisada

### Conducción
- Velocidad máxima configurable en `PHYSICS.maxSpeed` (18 m/s = 64,8 km/h).
- Aceleración, frenado y resistencia progresivos.
- Giro calculado con un modelo de bicicleta: la moto cambia su rumbo según velocidad, distancia entre ejes y ángulo de dirección.
- Inclinación visual de la moto en las curvas.
- Giro visual de las ruedas.
- Cámara calculada desde el rumbo del vehículo, con seguimiento amortiguado y punto de mirada adelantado.
- Controles de teclado y táctiles.

### Barrio Guayacanes
- Malla vial orientada según las referencias: carreras en sentido horizontal y calles en sentido vertical.
- Tramos identificados en el video: Carrera 5, Carrera 4, Carrera 2A, Calle 32 y Calle 31.
- Calle 32 y Carrera 2A representadas pavimentadas tomando como referencia las vistas de marzo de 2024.
- Vías secundarias representadas con acabado afirmado/tierra cuando el video muestra registros antiguos.
- Manzanas residenciales, fachadas, árboles y dos zonas verdes: Parque Guayacanes y Parque de los Enamorados.

## Análisis del video de referencia

El video compartido dura aproximadamente 2 minutos y 34 segundos. Se revisaron fotogramas a lo largo del recorrido.

- El inicio muestra la Carrera 5 y el acceso hacia Calle 32.
- El recorrido incluye tramos de Calle 32 y Carrera 4.
- Las vistas con fecha de marzo de 2024 muestran una vía pavimentada, andenes, arborización y viviendas de dos niveles en Carrera 2A.
- También se observa el parque con juegos infantiles, mobiliario, senderos y árboles.
- Al final aparecen vistas históricas de octubre de 2013 y febrero de 2014 en Calle 31 y Carrera 4. Se conservan como referencia histórica, pero no se toman como el estado visual prioritario del mapa.

La reconstrucción actual es una interpretación jugable de esa trama, no una restitución catastral exacta. Las distancias y posiciones de manzanas son aproximadas y deberán calibrarse con capturas satelitales y vistas adicionales.

## Referencias cartográficas y municipales

- Barrio Guayacanes en OpenStreetMap/Mapcarta: https://mapcarta.com/es/N14388047764
- Carrera 2A y calles conectadas (Calle 31 y Calle 32): https://callejero-colombia.openalfa.com/calles/carrera-2a-puerto-boyaca-boyaca
- Plan de Desarrollo Municipal: tabla de vías sin pavimentar, con tramos de Carrera 1, Carrera 2, Carrera 2A, Calle 31 y Calle 32 asociados a Guayacanes: https://www.puertoboyaca-boyaca.gov.co/Ciudadanos/Proyectosnormatividad/ProyectoPDMPTOBOYPRIM2020-2023.pdf
- El PBOT/diagnóstico histórico describe el sector y su infraestructura vial: https://www.puertoboyaca-boyaca.gov.co/Ciudadanos/Proyectosnormatividad/PBOT%202.%20DIAGNOSTICO.pdf

## Cómo ejecutar

El proyecto usa módulos JavaScript y un import map para cargar Three.js desde jsDelivr. Debe servirse mediante HTTP; no abras `index.html` directamente como archivo.

1. Abrí el repositorio en Visual Studio Code.
2. Iniciá Live Server desde `index.html`.
3. Abrí la dirección local que muestra la extensión.

## Controles

| Acción | Computador | Celular / tablet |
|---|---|---|
| Acelerar | Flecha arriba / W | Botón ACELERAR |
| Frenar | Flecha abajo / S | Botón FRENAR |
| Girar izquierda | Flecha izquierda / A | Botón ◀ |
| Girar derecha | Flecha derecha / D | Botón ▶ |

## Ajustar velocidad

En `src/main.js`, dentro de `PHYSICS`:
- `maxSpeed`: velocidad máxima en metros por segundo.
- `acceleration`: fuerza de aceleración.
- `braking`: fuerza de frenado.
- `maxSteerAngle`: ángulo máximo de dirección.

## Estructura

```text
MotoTaxi/
├── index.html
├── README.md
└── src/
    ├── main.js
    └── styles.css
```

## Tecnologías

- HTML5, CSS3 y JavaScript ES Modules
- Three.js 0.170.0

## Pendiente para la siguiente iteración

1. Prueba real en navegador de escritorio y celular para ajustar sensibilidad y cámara.
2. Colisiones con andenes, casas y límites del barrio.
3. Calibración de distancias y posición de manzanas con capturas de mapa más amplias.
4. Tráfico, pasajeros, recogidas y tarifas.

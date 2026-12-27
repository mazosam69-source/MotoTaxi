# MotoTaxi Puerto Boyacá 🏍️

Prototipo de videojuego web 3D de conducción ambientado en Puerto Boyacá.

## Versión 0.2 — Barrio Guayacanes

- Mundo urbano 3D en cuadrícula con calles que se cruzan.
- Manzanas residenciales con fachadas, ventanas, puertas y cubiertas variadas.
- Recreación inicial de los parques Guayacanes y de los Enamorados.
- Rótulos de calles y parques como orientación visual.
- Cámara en tercera persona que sigue la orientación de la moto.
- Dirección mediante giro de la moto, aceleración progresiva sin límite artificial de velocidad y frenado.
- Controles de teclado y táctiles.

**Importante sobre la fidelidad geográfica:** esta versión es una primera interpretación 3D basada en la captura aportada por el usuario y referencias cartográficas/documentos públicos. No es todavía una copia predio por predio ni un levantamiento topográfico. La posición y forma exacta de cada manzana, fachada y parque se deben ajustar con más referencias visuales.

## Referencias de la primera reconstrucción

- Barrio Guayacanes, Puerto Boyacá: https://mapcarta.com/es/N14388047764
- Parque Guayacanes y Parque de los Enamorados: referencias de la captura del usuario.
- El documento de planeación municipal registra tramos de Carrera 1, Carrera 2, Carrera 2A, Calle 31 y Calle 32 asociados al barrio Guayacanes.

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

La velocidad no tiene un tope artificial. La moto sigue acelerando mientras se mantenga presionado el control.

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

## Próximas mejoras

1. Ajustar las manzanas y las intersecciones con capturas adicionales de Google Maps.
2. Incorporar colisiones, tráfico y límites físicos del escenario.
3. Mejorar el modelo de la moto, suspensión, ruedas y animación del conductor.
4. Añadir pasajeros, recogidas y sistema de tarifas.

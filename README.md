# MotoTaxi Puerto Boyacá 🏍️

Videojuego web 3D de mototaxi ambientado en el barrio Guayacanes de Puerto Boyacá.

## Memoria técnica y continuidad

Para conocer la visión del proyecto, la trazabilidad de las etapas, el estado real de las funcionalidades, los problemas conocidos y las reglas para futuras contribuciones, consultá [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md). Este documento debe actualizarse cada vez que se realicen cambios relevantes.

## Versión 0.4 — Misiones, pasajeros, cobros y tráfico

### Conducción y pantalla
- Física arcade con aceleración y frenado progresivos.
- Velocidad máxima configurable en `PHYSICS.maxSpeed` (14 m/s = 50,4 km/h).
- Dirección basada en el rumbo y la distancia entre ejes de la moto.
- Cámara de seguimiento que ajusta el campo de visión al formato vertical u horizontal.
- Controles táctiles y teclado.

### Etapa 2 — Mundo y tráfico
- Calles y manzanas aproximadas del barrio Guayacanes.
- Parques Guayacanes y de los Enamorados.
- Vehículos estacionados en los bordes de las vías.
- Cuatro vehículos con movimiento continuo por calles del barrio.
- Semáforos visuales con ciclo rojo, amarillo y verde.

### Etapa 3 — Pasajeros y misiones
- Botón **MOTO, MOTO** para recibir una solicitud.
- Pasajero visible con marcador de recogida.
- Destino marcado después de recogerlo.
- Tarifas aleatorias de $3.000, $4.000 o $5.000 COP.
- Una carrera activa a la vez.

### Etapa 4 — Cobros
- El pasajero puede pagar la tarifa completa.
- Puede regatear y pagar $1.000 menos.
- Puede negarse a pagar y salir corriendo.
- Si el conductor lo alcanza, recupera el valor de la carrera.
- El HUD lleva el acumulado de ganancias de la sesión.

> Los resultados de pago son aleatorios para la prueba del prototipo. Todavía no hay persistencia entre sesiones, colisiones físicas con tráfico ni reglas reales de semáforos para los vehículos.

## Referencia del barrio

El trazado actual es una aproximación jugable basada en las capturas y el video aportados, con Carrera 2, Carrera 2A, Carrera 3, Carrera 3A, Carrera 4, Carrera 4A, Carrera 5, Calle 31, Calle 32 y Calle 33. No es una restitución catastral exacta.

## Ejecutar localmente

1. Cloná el repositorio.
2. Abrí la carpeta en Visual Studio Code.
3. Iniciá Live Server desde `index.html`.
4. Abrí la URL local en el navegador.

No abras el archivo directamente con `file://`; los módulos necesitan un servidor HTTP.

## Controles

| Acción | Computador | Celular / tablet |
|---|---|---|
| Acelerar | Flecha arriba / W | ACELERAR |
| Frenar | Flecha abajo / S | FRENAR |
| Girar izquierda | Flecha izquierda / A | ◀ |
| Girar derecha | Flecha derecha / D | ▶ |
| Solicitar carrera | Botón MOTO, MOTO | Botón MOTO, MOTO |

## Ajustes

En `src/main.js`, el objeto `PHYSICS` permite ajustar velocidad máxima, aceleración, frenado y dirección.

## Tecnologías

- HTML5 y CSS3
- JavaScript ES Modules
- Three.js 0.170.0

## Próximas mejoras

1. Colisiones y comportamiento de tráfico ante semáforos.
2. Mejoras visuales de edificios, andenes, mobiliario y moto.
3. Mapa de ruta y distancia al pasajero/destino.
4. Guardado de dinero y progreso entre sesiones.
5. Pruebas de rendimiento en diferentes celulares y computadores.

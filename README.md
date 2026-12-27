# MotoTaxi Puerto Boyacá 🏍️

Primer prototipo jugable de un videojuego web 3D ambientado en Puerto Boyacá.

## Estado actual — Prototipo 01

- Escena 3D renderizada con Three.js.
- Motocicleta y conductor construidos mediante geometría dentro del código.
- Carretera, andenes, fachadas, ventanas y árboles.
- Cámara en tercera persona que sigue la moto suavemente.
- Aceleración, frenado y dirección.
- Controles de teclado y controles táctiles para celulares y tablets.
- HUD con velocidad.

> Esta primera entrega valida la cámara, el escenario y la conducción básica. Todavía no incluye pasajeros, misiones, cobros, tráfico ni mapa real del municipio.

## Cómo ejecutar

El proyecto usa módulos JavaScript y un import map para cargar Three.js desde jsDelivr. Debe servirse mediante un servidor HTTP local; no abras `index.html` directamente como archivo.

Con Visual Studio Code:

1. Abrí la carpeta del repositorio.
2. Instalá la extensión **Live Server** si todavía no la tenés.
3. Iniciá Live Server desde `index.html`.
4. Abrí la dirección local que muestra la extensión.

También sirve cualquier servidor estático local.

## Controles

| Acción | Computador | Celular / tablet |
|---|---|---|
| Acelerar | Flecha arriba / W | Botón ACELERAR |
| Frenar | Flecha abajo / S | Botón FRENAR |
| Girar izquierda | Flecha izquierda / A | Botón ◀ |
| Girar derecha | Flecha derecha / D | Botón ▶ |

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

- HTML5
- CSS3
- JavaScript ES Modules
- Three.js 0.170.0

## Próximos pasos

1. Probar conducción y cámara en computador y celular.
2. Mejorar el modelo de la moto y la sensación de dirección.
3. Incorporar colisiones y límites de circulación.
4. Sustituir progresivamente el escenario provisional por sectores reconocibles de Puerto Boyacá.
5. Añadir pasajeros, recogidas y sistema de tarifas.

## Versionamiento

Los cambios se registran en GitHub con commits pequeños y mensajes descriptivos.
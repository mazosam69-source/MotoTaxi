# Créditos y licencias — MotoTaxi Puerto Boyacá

Este proyecto usa datos abiertos, código y modelos 3D de terceros. Se conservan sus licencias y se reconoce a sus autores.

## Mapa y datos geográficos

- **Datos geográficos:** © colaboradores de **OpenStreetMap**, disponibles bajo la licencia **Open Database License (ODbL) 1.0** — https://www.openstreetmap.org/copyright
- Extraídos con la API pública de OpenStreetMap (https://api.openstreetmap.org) en la zona urbana de Puerto Boyacá, Boyacá, Colombia (cuadro `-74.595,5.955,-74.555,5.990`).
- El archivo `src/data/puerto-boyaca.js` es una obra derivada (proyección a metros, simplificación de atributos, generación de casas y árboles en torno a las vías reales) y se distribuye bajo la misma licencia ODbL. El generador es `tools/build_map.py`.
- El trazado corresponde a la estructura real de vías, parques, río Magdalena, quebradas, edificios y barrios de Puerto Boyacá según OpenStreetMap; las casas y árboles son una ambientación procedural, no construcciones catastrales exactas.

## Código base de Bogotown

- **Bogotown** — https://github.com/juliannunezbarrero/bogotown y https://bogo.town — código bajo licencia **MIT** (texto conservado en `src/assets/bogotown/LICENSE.bogotown.txt`).
- Se adaptó su formato binario de mallas de vehículos y su decodificador (`dist/autosReales.js`) para leer las mallas en `src/vehiculos.js`. La adaptación es una obra derivada bajo licencia MIT.
- Los archivos `src/assets/bogotown/lejos.bin`, `indice.json` y `fz_cerca.bin` provienen de Bogotown; las mallas incluidas pertenecen a los autores de Sketchfab listados abajo.

## Modelos 3D de vehículos

Los modelos se usaron desde el empaquetado de Bogotown, con licencia **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Se decodificaron y se muestran en el juego sin cambios en su geometría; en el caso de la moto del jugador (`fz`) las ruedas se separaron en piezas giratorias para animarlas. Las mallas se atribuyen a:

### Moto del jugador

| Uso en el juego | Obra | Autor | Licencia | Enlace |
|---|---|---|---|---|
| Moto del jugador (Yamaha FZ 150) | Yamaha FZ 150 (malla: Yamaha FZ16) | Javier.Herrera | CC BY 4.0 | https://sketchfab.com/3d-models/c522b1bae9c2425db12d435ecb5e8783 |

### Autos y camionetas

| Uso en el juego | Obra | Autor | Licencia | Enlace |
|---|---|---|---|---|
| Auto compacto | Chevrolet Corsa sedán | FidwixGamer | CC BY 4.0 | https://sketchfab.com/3d-models/f1b5b562ca874643b98dc81645091ceb |
| Auto compacto | Kia Picanto GT-Line | niev (Nieve5677) | CC BY 4.0 | https://sketchfab.com/3d-models/b4fd928f3e814ef29900c706bccc344d |
| Auto | Renault Logan II | solid3ddd | CC BY 4.0 | https://sketchfab.com/3d-models/aedc2d2f43fb40639d17b77f3f5c8d47 |
| Auto | Suzuki Swift | CasacadeOperations | CC BY 4.0 | https://sketchfab.com/3d-models/218c3c0c6afd4d0eb343bd50d8868fd0 |
| Auto | Renault Twingo I | GraveDiggerMonsterTruck | CC BY 4.0 | https://sketchfab.com/3d-models/a96fb412e30f450c864f74e2124ac2de |
| Camioneta | Renault Duster | razor24 | CC BY 4.0 | https://sketchfab.com/3d-models/30bc2e09de66426bb67be72c95fa2476 |
| Camioneta | Mazda CX-5 | Thinhnehihi | CC BY 4.0 | https://sketchfab.com/3d-models/ed4f058d05924649b2f92700b17cf7a0 |
| Auto | Hyundai HB20 | Nieve5677 | CC BY 4.0 | https://sketchfab.com/3d-models/30ae986eac7b4e7d8d4980d41c189735 |
| Auto | Renault Symbol II | Merc_TV (szymonpasterczyk734) | CC BY 4.0 | https://sketchfab.com/3d-models/86833c3086da4481bf2231a95a14907b |
| Auto | Volkswagen Polo 5 hatchback | BHP3D | CC BY 4.0 | https://sketchfab.com/3d-models/bab77902c638427bb85e68b6762a481f |
| Auto | Mazda 3 sedán | David_Holiday | CC BY 4.0 | https://sketchfab.com/3d-models/0811f0d3785243a5ad05bd1b84457273 |
| Camioneta | Kia Sportage | farhad.Guli | CC BY 4.0 | https://sketchfab.com/3d-models/f15205a444fb42f7a2ebf6765a36026a |
| Auto | Toyota Corolla Cross Hybrid | Nieve5677 | CC BY 4.0 | https://sketchfab.com/3d-models/toyota-corolla-cross-cc503d26ea694dce85e7d0f1491b0e30 |
| Camioneta | Ford EcoSport | BHP3D | CC BY 4.0 | https://sketchfab.com/3d-models/3f06f5bc72274089b06e4bc838ea4223 |
| Camioneta | Suzuki Vitara | TuMankito77 | CC BY 4.0 | https://sketchfab.com/3d-models/6c2f647e8874401abfee51dbe6a0bee9 |
| Camioneta | Hyundai Tucson | razor24 | CC BY 4.0 | https://sketchfab.com/3d-models/7674a3bd168a451daf73fc0a33d39589 |
| Auto | Hyundai Grand i10 Nios | ShreyanshChaurasia_13 | CC BY 4.0 | https://sketchfab.com/3d-models/d6edc956ab774c30a9418bb994136cfa |
| Camioneta | Nissan Frontier NP300 doble cabina | David_Holiday | CC BY 4.0 | https://sketchfab.com/3d-models/44e16c3ad2c14349b1596f3b1c6e4b37 |
| Camioneta | Toyota Hilux doble cabina | David_Holiday | CC BY 4.0 | https://sketchfab.com/3d-models/62355d6e59954b18b2670719bf09f9bf |
| Camioneta | Ford Ranger doble cabina | Asadawut.Kaewma | CC BY 4.0 | https://sketchfab.com/3d-models/e93ac097ee9a46a4a9decca9aceed03c |
| Van / camioneta | Chevrolet Damas II | own.guest | CC BY 4.0 | https://sketchfab.com/3d-models/70f8556e4b3840e7b975f0e000b54757 |

### Motos del tráfico

| Uso en el juego | Obra | Autor | Licencia | Enlace |
|---|---|---|---|---|
| Moto de trabajo | Moto 100-125 cc (malla Yamaha YBR 125) | drydoctoregg | CC BY 4.0 | https://sketchfab.com/3d-models/c8c2a4c00c464c99969b1fc7503b14d2 |
| Moto underbone | Moto 110-125 cc (malla Honda Super Cub C125) | harish58 | CC BY 4.0 | https://sketchfab.com/3d-models/e7e3055585874a0bb87b45870df2801f |
| Moto de doble propósito | Honda XR150L (malla Honda XR 125) | stevelamuerte | CC BY 4.0 | https://sketchfab.com/3d-models/952d69c41f4f4c01aee134766b12d4bd |
| Moto deportiva | Bajaj Pulsar 135 LS | EmanuelRestrepoVelez | CC BY 4.0 | https://sketchfab.com/3d-models/36d04d99171e4d59b540c25d8650dbd5 |
| Scooter | Honda PCX 160 | DevanirGrau | CC BY 4.0 | https://sketchfab.com/3d-models/cb4b2c153e204b88bd3848af1157eb47 |

### Buses y van

| Uso en el juego | Obra | Autor | Licencia | Enlace |
|---|---|---|---|---|
| Buseta urbana | Buseta SITP zonal de 40 pasajeros (Busscar Micruss) | nokillnando | CC BY 4.0 | https://sketchfab.com/3d-models/60c006be9a849895438f15d4927c0 |
| Bus intermunicipal | Bus intermunicipal de 12,8 m (modelo de Bogotown sin crédito individual en `indice.json`) | Bogotown | MIT | https://github.com/juliannunezbarrero/bogotown |
| Van de pasajeros | Mercedes-Benz Sprinter W906 | nekkantisrikar2007 | CC BY 4.0 | https://sketchfab.com/3d-models/ae025c380da7453a8912bec06d3557bb |
| Camión liviano | Chevrolet NPR con furgón | mekanismo | CC BY 4.0 | https://sketchfab.com/3d-models/29931659dfe84909a226a625cf5a8f75 |

## Otros recursos

- **Three.js 0.170.0** (MIT) — https://threejs.org
- **Tipografías:** Barlow Condensed e Inter vía Google Fonts (SIL Open Font License).
- **Código y diseño del juego:** equipo de MotoTaxi Puerto Boyacá.
- Los nombres de vehículos y marcas mencionados pertenecen a sus respectivos fabricantes; se usan solo como referencia descriptiva de los modelos.

Si un autor desea corregir su atribución o solicitar un ajuste, se puede hacer mediante los issues del repositorio del proyecto.

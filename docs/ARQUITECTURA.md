# Arquitectura y mantenimiento de jelly.

[Volver al README](../README.md)

Esta guía describe la implementación actual. El código y el lockfile son la
referencia para parámetros y versiones exactas; actualiza la guía cuando cambien.

## Mapa del proyecto

```text
app/
  page.tsx                  Interfaz, estado y órdenes del usuario
  layout.tsx                Documento, fuentes y metadatos
  globals.css               Tema, layout responsive y movimiento reducido
components/
  dice/
    dice-scene.tsx          Canvas, estudio, cámara y coordinación física
    rigid-die.tsx           Cuerpo, collider, eventos y registro de cada dado
    jelly-die-visual.tsx    Malla, puntos y deformación visual
    dice-styles.ts         Presets tipados de materiales
    material-texture.ts    Shaders procedurales de mármol y hielo
    dice-simulation.ts     Lanzamiento, reset y detección de reposo
    dice-math.ts           Lectura de la cara superior desde un quaternion
    scene-config.ts        Parámetros y posiciones compartidos
    tray.tsx               Bandeja visible y colisiones estáticas
    feedback.ts            Síntesis de audio y silencio
  ui/                      Componentes genéricos de la plantilla
scripts/
  test-physics.mjs          Pruebas sin navegador usando Rapier
  build-vercel.mjs          Exportación estática y validación de recursos
public/                    Favicon e imagen social existentes
.openai/hosting.json        Asociación con el sitio y bindings
vite.config.ts             vinext, CSS, Sites y Cloudflare
next.config.ts             Exportación estática solo para Vercel
vercel.json                Comando de build y directorio público de Vercel
```

La carpeta `components/ui/` contiene más componentes que los utilizados por el
experimento. No es una lista de funcionalidades de la aplicación.

## Separación de responsabilidades

```mermaid
flowchart TD
  UI["Home: controles y estado"] -->|"DiceCommand"| SCENE["DiceScene / Simulation"]
  SCENE -->|"crear, lanzar, reiniciar"| BODY["RigidDie / Rapier"]
  BODY -->|"transformación física"| VISUAL["JellyDieVisual"]
  BODY -->|"colisión o clic"| VISUAL
  BODY -->|"impacto o toque"| AUDIO["feedback.ts"]
  SCENE -->|"después de cada paso"| TRACKER["RollTracker"]
  TRACKER -->|"quaternions finales"| MATH["upwardFaceValue"]
  MATH -->|"valores asentados"| UI
  PRESETS["dice-styles.ts"] --> BODY
  PRESETS --> VISUAL
```

- **React** guarda lo que necesita la interfaz: cantidad, material, orden actual,
  resultado, estado de tirada, carga y silencio.
- **Rapier** es la autoridad sobre posiciones, rotaciones y colisiones.
- **Three.js** representa esos cuerpos. La deformación modifica los grupos
  visuales, nunca el collider ni el quaternion utilizado para puntuar.
- **Las refs** almacenan cuerpos y estados de alta frecuencia sin provocar una
  actualización de React en cada frame.

La escena se carga mediante `React.lazy` y se monta en cliente. La preferencia
de movimiento reducido y el estado de montaje se leen con
`useSyncExternalStore`, con snapshots seguros para el renderizado inicial.

## Órdenes y estados

La comunicación hacia la simulación utiliza:

```ts
type DiceCommand = {
  id: number;
  kind: 'roll' | 'reset';
};
```

El identificador aumenta con cada acción. `Simulation` recuerda el último que
procesó. Roll y Reset comparten esta orden para que la última acción prevalezca
también cuando React agrupa pulsaciones rápidas.

| Situación          | Interfaz                                            | Simulación                                                                 |
| ------------------ | --------------------------------------------------- | -------------------------------------------------------------------------- |
| Cargando           | Controles de tirada desactivados                    | Se prepara la escena y Rapier.                                             |
| Inicial / Reset    | Resultado nulo, mostrado con guiones                | Dados recolocados; pueden terminar de asentarse sin producir un resultado. |
| Tirada activa      | Sin valores parciales; cantidad/material bloqueados | Se aplican impulsos y se comprueba el reposo del conjunto.                 |
| Tirada terminada   | Valores individuales y total                        | El seguimiento se desactiva tras publicar el resultado.                    |
| Cambio de cantidad | Limpia el resultado                                 | Monta/desmonta los cuerpos y ejecuta Reset.                                |
| Cambio de material | Mantiene cantidad y resultado existente             | Actualiza presets; no lanza los dados.                                     |

La ref `rolling` de Home evita aceptar un doble Roll antes de que React actualice
el botón. El valor `active` de Simulation limita los sonidos de colisión y la
lectura de resultados a una tirada activa.

## Física

### Mundo y geometría

Los parámetros están en [scene-config.ts](../components/dice/scene-config.ts):

- Paso fijo de **1/60 s**, con interpolación visual.
- Gravedad **−12.5** en el eje Y; son unidades del experimento, no una calibración
  de tamaños y pesos reales.
- Dado de **1.8 unidades** por lado. El collider es un cubo redondeado fijo con
  radio **0.12**; el radio de la malla puede cambiar por material.
- Bandeja de radio **5.15**, base cilíndrica y **48** segmentos de pared.
- Cuerpos con reposo automático y CCD, para reducir el riesgo de atravesar
  superficies durante un movimiento rápido.

La bandeja combina la fricción usando `Min` y la restitución usando `Max`.
Con su fricción de 1 y restitución de 0, permite que la fricción baja del hielo y
el rebote alto de la goma tengan efecto. Las colisiones entre dados conservan
las reglas predeterminadas de sus colliders.

### Lanzamiento

`createLaunch` genera posición inicial, quaternion normalizado y dos impulsos.
Las posiciones se distribuyen dentro de la bandeja y la altura varía por índice.
La orientación inicial y los impulsos usan `Math.random`.

`launchBody` recoloca el cuerpo, pone a cero sus velocidades anteriores y aplica
un impulso lineal y otro angular. No calcula previamente el valor deseado.
La masa no se cancela al calcular el impulso: un material pesado responde menos
al mismo impulso.

Los presets son artísticos. No se garantiza una distribución uniforme de caras,
ni reproducibilidad exacta entre plataformas o versiones del motor.

### Reposo y resultado

`useAfterPhysicsStep` llama a `RollTracker.step` con los cuerpos ordenados por
índice. Todos deben permanecer dormidos durante **18 pasos consecutivos**
(0.3 segundos de simulación). Si alguno despierta, la ventana vuelve a cero.

Antes de aceptar el resultado, el tracker recupera casos anómalos:

- Coordenadas no finitas.
- Altura menor que −1 o mayor que 12.
- Distancia horizontal mayor que el radio de bandeja + 0.7.
- Dado dormido con alineación de la cara superior inferior a 0.94.

La recuperación **vuelve a lanzar solo el dado afectado**. No lo coloca en una
cara ganadora ni fuerza una orientación para terminar antes. No hay un timeout
de finalización en producción; el límite de 60 segundos pertenece a las pruebas.

`upwardFaceValue` transforma las normales locales por el quaternion y selecciona
la que tenga mayor producto escalar con el vector vertical del mundo.

| Normal local | Valor |
| ------------ | ----- |
| +Y           | 1     |
| −Y           | 6     |
| +Z           | 2     |
| −Z           | 5     |
| +X           | 3     |
| −X           | 4     |

Los puntos de `JellyDieVisual` deben mantener exactamente esa correspondencia.
Las caras opuestas suman siete. El orden del informe es el índice del dado,
no su posición de izquierda a derecha en pantalla.

### Dos precauciones importantes

**Registro de cuerpos.** Cada RigidDie se registra en una `Map` y se elimina
explícitamente durante la limpieza de su efecto. En esta integración, confiar
solo en que el callback ref reciba null dejó referencias a cuerpos destruidos
al pasar de seis a tres dados, con errores de WebAssembly al reiniciarlos.

**Reset y renderizado.** Después de recolocar un cuerpo y limpiar velocidades,
`resetBody` lo mantiene despierto. Dormirlo inmediatamente hace que R3F pueda
omitir la sincronización y dejar la malla congelada en su pose anterior.
Rapier lo duerme de forma natural después.

## Materiales y deformación

[DiceStyle](../components/dice/dice-styles.ts) agrupa:

- Identidad: `id`, `name`, `tagline` y `swatch`.
- `physicsConfig`: masa, fricción, restitución y amortiguaciones.
- `visualConfig`: color, transmisión, rugosidad, metalness, espesor, IOR,
  clearcoat, textura y parámetros de oscilación.
- `deformationMode` y `pipStyle`: intención de interacción y tratamiento de puntos.

| Material  | Masa | Fricción | Restitución | Interpretación                                 |
| --------- | ---: | -------: | ----------: | ---------------------------------------------- |
| Jelly     | 1.00 |     0.68 |        0.32 | Rosa translúcido, deformación suave marcada.   |
| Glass     | 1.45 |     0.34 |        0.18 | Vidrio claro y rígido.                         |
| Chrome    | 2.80 |     0.48 |        0.09 | Plateado pesado, metalness 0.70.               |
| Marble    | 2.50 |     0.70 |        0.07 | Piedra clara con vetas procedurales.           |
| Ice       | 1.15 |     0.12 |        0.16 | Hielo azulado, nublado y deslizante.           |
| Rubber    | 0.80 |     0.92 |        0.58 | Goma roja mate con rebote y deformación breve. |
| Porcelain | 1.80 |     0.55 |        0.13 | Cerámica cálida, rígida y esmaltada.           |

El método visual `impact(direction, strength)` recibe una dirección local.
Una oscilación amortiguada modifica la escala y añade una pequeña rotación
residual; una corrección del producto de escalas conserva el volumen aparente.
El delta visual se limita para evitar saltos tras interrupciones.

Las colisiones usan la velocidad registrada antes del paso físico. El clic solo
calcula la dirección del contacto y llama al efecto visual y al audio: no debe
añadirse `applyImpulse` ni `applyTorqueImpulse` a ese manejador.

El mármol y el hielo modifican el shader con coordenadas de objeto, sin texturas
remotas. El relieve de los puntos es una aproximación visual, no un tallado real.
Glass e Ice sustituyen la antigua opción Water.

## Cámara, iluminación y rendimiento

La cámara conserva posición y objetivo durante cada tirada. Solo se recalcula
su distancia al cambiar el tamaño del lienzo, para mantener el encuadre.
No hay OrbitControls, arrastre de cámara ni parallax.

El entorno de reflejos se genera con RoomEnvironment y PMREM, y se libera al
desmontarse. Es importante para que Chrome refleje algo distinto de un fondo
oscuro. Se usa iluminación ambiental, hemisférica y direccional con sombras PCF.

Medidas actuales:

- DPR entre 1 y 1.5.
- Sombras direccionales de 1024 × 1024.
- Geometría compartida para puntos y burbujas.
- Escena cargada de forma diferida.
- Sin pase adicional de ContactShadows ni descargas de HDR.
- El estado de React no se actualiza en cada paso de física.

No existe un benchmark de FPS en teléfonos físicos de gama baja. Un build
correcto o una simulación sin navegador no demuestra rendimiento gráfico.

## Audio, accesibilidad y datos

`feedback.ts` crea un AudioContext después de una interacción y sintetiza
sonidos con osciladores y envolventes de ganancia. Cada material tiene un timbre.
Se limita la frecuencia de reproducción a un sonido cada 65 ms y se desconectan
los nodos al terminar. El silencio afecta a todo el feedback sonoro.

Los controles tienen nombres accesibles y estados de selección. El resultado se
anuncia mediante `output` con `aria-live`. El movimiento reducido elimina la
respiración decorativa y reduce la intensidad del wobble; no altera la física.
El clic decorativo sobre el lienzo no tiene una interacción equivalente de
teclado, pero lanzar, reiniciar y seleccionar opciones sí usan botones HTML.

No se guardan tiradas, preferencias ni datos de usuario en almacenamiento
persistente. La simulación y el audio se ejecutan en el navegador. El servidor
sirve la aplicación; los permisos de acceso del sitio publicado corresponden al
hosting, no a un sistema de cuentas implementado en este código.

## Validacion y regresiones

La suite [test-physics.mjs](../scripts/test-physics.mjs) carga los módulos
TypeScript mediante Vite sin usar la configuración del sitio. Usa una caché
separada para no interferir con el servidor de desarrollo.

Ejecuta **7 materiales × 3 cantidades (1, 3 y 6) × 8 semillas = 168 tiradas**.
Comparte presets, parámetros, lanzamientos, reset, lectura de caras y tracker
con la aplicación. El montaje del mundo y colliders se reproduce en el test:
si cambias la geometría de la bandeja o de RigidDie, actualiza también ese montaje.

Comprueba reposo, valores desde quaternions, límites de posición, recuperación
de dados escapados/inclinados, invalidación de la ventana al despertar y Reset.
Las semillas solo existen en los tests.

Lista manual antes de aceptar cambios de interacción:

1. Abrir en frío y comprobar que aparecen los dados, no solo la interfaz.
2. Cambiar 1 → 6 → 3 → 1 y repetir; comprobar también 2, 4 y 5.
3. Probar los siete materiales y una tirada con 1, 3 y 6 dados.
4. Pulsar Roll y Reset inmediatamente, varias veces. Las mallas deben volver
   a la bandeja y los resultados quedar vacíos, sin lanzamientos pendientes.
5. Dejar terminar una tirada, revisar caras/total y lanzar de nuevo.
6. Hacer clic repetidamente en Jelly: cambia su aspecto, no su posición física.
7. Silenciar y reactivar audio; comprobar que la física funciona sin sonido.
8. Revisar foco con teclado, anuncio del resultado y movimiento reducido.
9. Revisar anchuras de 320, 390, 768 y escritorio; permitir scroll vertical
   cuando haga falta, sin desbordamiento horizontal.
10. Revisar consola tras una carga limpia. HMR puede conservar estado de una
    versión anterior; no confundir ese estado con el de una recarga completa.

No hay pruebas E2E automatizadas ni integración continua configuradas actualmente.

## Desarrollo y publicación

Hay dos destinos de compilación en [vite.config.ts](../vite.config.ts):

| Comando                | Destino          | Salida publicada                                 |
| ---------------------- | ---------------- | ------------------------------------------------ |
| `npm run build`        | Sites/Cloudflare | Worker `dist/server/index.js` y recursos cliente |
| `npm run build:vercel` | Vercel           | Web estática en `dist/client/`, con `index.html` |

El build predeterminado conserva vinext, Vite y los plugins de Sites/Cloudflare.
`npm start` usa la configuración generada de Wrangler para previsualizarlo
localmente. Ambos builds escriben en `dist/`; no ejecutarlos simultáneamente y
repetir `npm run build` antes de usar Wrangler si el último build fue para Vercel.

El script [build-vercel.mjs](../scripts/build-vercel.mjs) ejecuta vinext con
`JELLY_DEPLOY_TARGET=vercel`. Esa condición desactiva los plugins de hosting de
Sites/Cloudflare y activa `output: 'export'` en `next.config.ts`. No modifica
la aplicación, el identificador de Sites ni sus bindings. Al terminar comprueba
el HTML de entrada y los recursos locales referenciados en él: si falta alguno,
falla el build en lugar de publicar una salida incompleta.

[vercel.json](../vercel.json) selecciona el framework Other, `npm ci`, el script
de exportación y `dist/client` como directorio público. La Root Directory en el
panel debe ser la raíz del repositorio. Con la integración Git y `main` como
rama de producción, Vercel despliega los pushes a esa rama.

La exportación es adecuada porque la simulación y los controles son de cliente;
no hay APIs de servidor ni persistencia. Si se incorporan rutas dinámicas o APIs
que necesiten servidor, habrá que adoptar un adaptador compatible con Vercel.

La compilación y el push no publican en Sites. Para una publicación, validar la
revisión, reutilizar el sitio de `.openai/hosting.json`, preparar su salida y
desplegar esa misma revisión mediante el flujo autorizado de Sites.
Las herramientas específicas de empaquetado de Sites dependen del entorno del
mantenedor; no son un requisito para editar o ejecutar el experimento localmente.

No versionar secretos ni carpetas generadas. El identificador de proyecto de
hosting no es una clave secreta. No cambiar los bindings D1/R2, ahora nulos, para
trabajo que no necesite persistencia.

## Cómo ampliar el proyecto

- **Nuevo acabado:** añadir el ID y preset, un timbre en `feedback.ts` y revisar
  la tabla de materiales. El selector se genera desde `DICE_STYLES`.
- **Ajuste físico:** cambiar presets o configuración compartida, actualizar el
  montaje del test si cambia la geometría, y repetir simulaciones y prueba visual.
- **Más cantidad:** revisar límite de interfaz, separación inicial, encuadre y
  presupuesto de renderizado. No basta con añadir un botón.
- **Nuevo wobble:** modificar el componente visual, manteniendo intactos el
  collider, la lectura del quaternion y el comportamiento del clic.
- **Nueva interacción:** conservar la cámara estable y la ausencia de empujes o
  arrastre físico salvo una decisión explícita de producto.

Prioridades pendientes: revisión de seguridad de dependencias, benchmarks en
móvil real y automatización de regresiones de interfaz. Mixed Mode y Material
Lab no forman parte de la implementación actual.

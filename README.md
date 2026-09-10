# jelly.

**Chance has texture.** Un experimento interactivo sobre materiales, física y azar.

Elige entre uno y seis dados, cambia su material y lánzalos sobre una bandeja.
El resultado sale de su orientación al detenerse: no se elige un número de antemano.
La gelatina es una deformación visual sobre cuerpos rígidos reales, no una simulación de cuerpos blandos.

Este repositorio contiene el código fuente y la documentación mantenida del proyecto.
La interfaz está en inglés; la documentación está en español.

## Qué incluye

- Siete materiales: Jelly, Glass, Chrome, Marble, Ice, Rubber y Porcelain.
- Masa, fricción, rebote y amortiguación propios de cada material.
- Lanzamientos con impulsos lineales y angulares aleatorios.
- Resultados individuales y total, visibles solo cuando todos los dados están quietos.
- Cámara abierta que no cambia al pulsar Roll.
- Clic visual de gelatina en Jelly y Rubber, sin arrastrar ni empujar los dados.
- Sonidos sintetizados, botón de silencio y adaptación a movimiento reducido.
- Diseño responsive y controles utilizables con teclado.

No hay cuentas de usuario propias, historial persistente, multijugador ni API de resultados.
El estado de la experiencia vive en la memoria del navegador y se reinicia al recargar.
No es un generador de azar certificado ni está pensado para apuestas.

## Arranque rápido

Requisitos: Node.js **22.13 o superior**, npm y un navegador con WebGL y aceleración gráfica.
Las versiones reproducibles de las dependencias están en [package-lock.json](package-lock.json).

```sh
git clone https://github.com/SergiCD/jelly-dice.git
cd jelly-dice
npm ci
npm run dev
```

Abre [localhost:3000](http://localhost:3000), o la dirección que indique el servidor.

Si el navegador no conecta por una diferencia entre IPv4 e IPv6, detén primero
el servidor anterior y ejecuta:

```sh
npm run dev -- --hostname 127.0.0.1
```

La experiencia actual no necesita claves de API ni una base de datos.
La primera instalación sí necesita acceso al registro de npm.

## Cómo se usa

| Control                | Comportamiento                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| **How many?**          | Selecciona 1–6 dados y reinicia la bandeja.                                                            |
| **Material**           | Cambia el acabado y las propiedades físicas del conjunto.                                              |
| **Roll 'em**           | Inicia una tirada nueva.                                                                               |
| **Reset**              | Cancela la tirada, recoloca los dados y limpia el resultado.                                           |
| **Clic sobre un dado** | Produce feedback visual/sonoro; nunca aplica un impulso físico. Los materiales rígidos no se deforman. |
| **Sonido**             | Activa o silencia los sonidos de la sesión.                                                            |

Durante una tirada, cantidad y material quedan bloqueados; Reset sigue disponible.
El audio se inicia tras una interacción del usuario y puede depender de las
restricciones del navegador.

El informe pasa de **Luck report** a **Chaos in motion** y finalmente a
**Luck served**. Los guiones iniciales significan que todavía no hay una tirada
válida, aunque los dados estén colocados con el uno hacia arriba.

## Tecnología y arquitectura

| Capa                     | Tecnología                          | Responsabilidad                                          |
| ------------------------ | ----------------------------------- | -------------------------------------------------------- |
| Interfaz                 | React 19 + TypeScript               | Controles, estado y resultados accesibles.               |
| Escena                   | React Three Fiber + Three.js + Drei | Cámara, geometría, materiales, luces y sombras.          |
| Física                   | Rapier + React Three Rapier         | Colisiones, impulsos, reposo y orientación.              |
| Estilos                  | Tailwind CSS 4 + CSS + Base UI      | Diseño responsive y componentes de interfaz.             |
| Desarrollo y compilación | vinext + Vite                       | Estructura de rutas compatible con App Router y bundles. |
| Hosting preparado        | Sites + Cloudflare Workers          | Empaquetado y ejecución del sitio publicado.             |

Aunque hay archivos como `next.config.ts` e imports `next/*`, los scripts ejecutan
**vinext**, no el servidor de Next.js.

La regla principal es separar **estado de interfaz**, **simulación física** y
**apariencia visual**. La explicación completa está en
[Arquitectura y mantenimiento](docs/ARQUITECTURA.md).

## Comandos

| Comando                                            | Para qué sirve                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev`                                      | Servidor de desarrollo con recarga de cambios.                                             |
| `npm run build`                                    | Compila el proyecto y genera la salida en `dist/`.                                         |
| `npm start`                                        | Ejecuta la salida compilada localmente con Wrangler; requiere un build previo. No publica. |
| `npm run test:physics`                             | Ejecuta 168 simulaciones con semillas y comprobaciones de física.                          |
| `npm run lint`                                     | Analiza todo el repositorio con Oxlint.                                                    |
| `npm run format -- README.md docs/ARQUITECTURA.md` | Formatea esos archivos con Oxfmt.                                                          |
| `npx tsc --noEmit --incremental false`             | Comprueba los tipos sin generar archivos.                                                  |

Antes de enviar cambios:

```sh
npm run test:physics
npx tsc --noEmit --incremental false
npx oxlint app/page.tsx app/layout.tsx components/dice scripts/test-physics.mjs
npm run build
git diff --check
```

El análisis acotado no sustituye a un lint global: permite distinguir los cambios
del experimento de los avisos existentes en componentes genéricos de la plantilla.
Las pruebas de física tampoco sustituyen a probar la interfaz en un navegador.
Consulta la [lista de regresión](docs/ARQUITECTURA.md#validacion-y-regresiones).

## GitHub y publicación

El repositorio de referencia es [SergiCD/jelly-dice](https://github.com/SergiCD/jelly-dice).
Un **push guarda el código en GitHub**. Publicar una versión del sitio en **Sites**
es un paso independiente; no se debe dar por publicada una revisión solo porque
su código esté en GitHub.

La configuración del sitio existente está en
[.openai/hosting.json](.openai/hosting.json). Sus bindings D1 y R2 están desactivados.
No crees otro sitio ni sustituyas su identificador para actualizar este proyecto.
No se incluye un workflow de despliegue automático en este repositorio.

No se deben subir `node_modules/`, `dist/`, archivos `.env*`, credenciales
ni estado local de Wrangler. Están cubiertos por [.gitignore](.gitignore).

## Estado y límites conocidos

- La revisión de septiembre de 2026 pasó las 168 simulaciones y comprobaciones
  manuales de materiales, cambios de cantidad, cancelación y tamaños de móvil,
  tablet y escritorio. No es una garantía de rendimiento en todos los dispositivos.
- Hay avisos de seguridad pendientes en dependencias de la base del proyecto,
  detectados con `npm audit` el 10 de septiembre de 2026. Revisarlos antes de
  publicar una nueva versión. No ejecutar `npm audit fix --force` sin evaluar
  los cambios y repetir las pruebas.
- Persisten advertencias de deprecación de Clock e inicialización de Rapier.
  No implican por sí solas que falten los dados.
- Los materiales son interpretaciones estilizadas. Los puntos están tratados
  visualmente en la superficie, no excavados mediante geometría booleana.
- Mixed Mode y Material Lab son ideas pendientes, no funcionalidades disponibles.
- No hay una licencia de uso definida en el repositorio. El acceso al código no
  sustituye la elección de una licencia por parte de su propietario.

Para contribuir, describe el cambio y cómo lo has probado; conserva las decisiones
de interacción y actualiza esta documentación si cambias el comportamiento.

# Sitio público — Generación de Honra

Este repositorio contiene **únicamente la salida compilada** de la web pública:

<https://edycano.github.io/generacion-de-honra/>

La fuente legible, el panel, el servidor local, la documentación y el PDF viven en el
repositorio privado `edycano/generacion-de-honra`.

## Estructura

```text
generacion-de-honra/
├── index.html
├── sw.js
├── manifest.webmanifest
├── .nojekyll
├── assets/app.[hash].js
├── assets/[name].[hash].css
├── data/*.json
└── img/*
```

No agregar aquí:

- código fuente sin minificar;
- `admin.html`;
- `servidor.py`;
- PDFs;
- credenciales, tokens ni *stream keys*.

## Actualización

No editar a mano. El workflow del repo privado ejecuta `npm run build` y reemplaza
`generacion-de-honra/` con el contenido de `dist/`.

Los audiolibros no están en este repo: se sirven desde
`edycano/generacion-de-honra-audio`, release `audiolibros-ntv-v1`.

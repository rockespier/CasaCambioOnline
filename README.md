# CasaCambioOnline

Prototipo navegable de una casa de cambio en línea (USD/PEN). Usa datos ficticios y no tiene servidor.

- Demo: https://rockespier.github.io/CasaCambioOnline/
- Guía de recorrido: https://rockespier.github.io/CasaCambioOnline/guia.html

```bash
python -m http.server -d docs 8000   # http://localhost:8000
npm test                             # requiere Node 22
```

- Marca: `docs/assets/js/brand.js`, `docs/manifest.webmanifest`, `docs/assets/img/icon-*.png`, `docs/assets/icon.svg` y los tokens `--brand-*` de `docs/assets/css/styles.css`.
- Es una web app instalable (PWA). Al agregar o quitar archivos, actualiza la lista y `CACHE` en `docs/sw.js`.
- Bancos, logos, registro, años, opiniones y certificación ISO son datos de muestra.
- Foto de portada: Unsplash (`photo-1486406146926-c627a92ad1ab`), licencia Unsplash.
- Reglas y supuestos: `docs/assets/js/domain/`.
- GitHub Pages publica `docs/` desde `main`.

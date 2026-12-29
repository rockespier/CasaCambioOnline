# CasaCambioOnline

Prototipo navegable de una casa de cambio en línea (USD/PEN). Usa datos ficticios y no tiene servidor.

- Demo: https://rockespier.github.io/CasaCambioOnline/
- Guía de recorrido: https://rockespier.github.io/CasaCambioOnline/guia.html

```bash
python -m http.server -d docs 8000   # http://localhost:8000
npm test                             # requiere Node 22
```

- Marca: `docs/assets/js/brand.js`, `docs/assets/icon.svg` y los tokens `--brand-*` de `docs/assets/css/styles.css`.
- Reglas y supuestos: `docs/assets/js/domain/`.
- GitHub Pages publica `docs/` desde `main`.

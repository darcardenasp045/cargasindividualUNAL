# cargasindividualUNAL

Tablero de análisis de cargas laborales de la Universidad Nacional de Colombia.

## Estructura

- `index.html`: marcado de la página.
- `src/config.js`: URL de los datos, colores y nombres de columnas de la hoja.
- `src/datos.js`: descarga del JSON y conversión a objetos.
- `src/calculos.js`: herencia de datos, instrumentos, filtros y KPIs (funciones puras).
- `src/graficas.js`: gráficas (Chart.js).
- `src/tablas.js`: tablas de funciones, actividades y servidores.
- `src/main.js`: arranque, filtros, pestañas y eventos.
- `tests/`: pruebas de los cálculos.

## Desarrollo

```powershell
npm install
npm run dev
npm test
npm run build
```

La URL de los datos está en `src/config.js`. Para probar con un archivo local, define `VITE_URL_DATOS` antes de ejecutar `npm run build` o `npm run dev`.

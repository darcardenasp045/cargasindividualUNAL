import { URL_DATOS } from "./config.js";
import { normalizarEncabezado } from "./utilidades.js";
import { reconstruirDatos, prepararFilas } from "./calculos.js";

/* Descarga el JSON del Apps Script. Devuelve la matriz (encabezados + filas) y la fecha
   de la última actualización de la hoja, si el Apps Script la envía. */
export async function descargarDatos() {
  const respuesta = await fetch(URL_DATOS);
  if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);

  const json = await respuesta.json();
  if (json.error || !Array.isArray(json.filas) || !Array.isArray(json.columnas)) {
    throw new Error(json.error || "Respuesta sin datos");
  }

  return {
    matriz: [json.columnas, ...json.filas],
    actualizado: typeof json.actualizado === "string" ? json.actualizado : ""
  };
}

/* Convierte la matriz en objetos por fila, con los encabezados normalizados */
export function procesarMatriz(matriz) {
  const encabezados = matriz[0].map(normalizarEncabezado);
  const filas = [];

  for (let i = 1; i < matriz.length; i++) {
    const filaExcel = matriz[i];
    const fila = {};

    encabezados.forEach((encabezado, indice) => {
      const nombre = encabezado || `COLUMNA_${indice + 1}`;
      fila[nombre] = filaExcel[indice] ?? "";
    });

    fila.__FILA = i + 1;
    filas.push(fila);
  }

  return prepararFilas(reconstruirDatos(filas));
}

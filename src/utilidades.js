import { CAMPOS, NO_DISPONIBLE } from "./config.js";

export const $ = id => document.getElementById(id);

/* Cache: los mismos encabezados se normalizan miles de veces con 17.000 filas */
const cacheEncabezados = new Map();

export function normalizarEncabezado(texto) {
  const clave = String(texto ?? "");
  if (!cacheEncabezados.has(clave)) {
    cacheEncabezados.set(clave, normalizarEncabezadoSinCache(clave));
  }
  return cacheEncabezados.get(clave);
}

export function normalizarEncabezadoSinCache(texto) {
  return String(texto ?? "")
    .replace(/\n/g, " ")
    .replace(/\r/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/* Formas en plural que se unifican con su singular en el nivel jerárquico */
const NIVEL_PLURAL = {
  "ASESORES": "ASESOR",
  "ASISTENCIALES": "ASISTENCIAL",
  "DIRECTIVOS": "DIRECTIVO",
  "EJECUTIVOS": "EJECUTIVO",
  "PROFESIONALES": "PROFESIONAL",
  "TECNICOS": "TECNICO"
};

/* Unifica el nivel jerárquico: sin tildes, en mayúsculas y con el singular.
   "Técnico", "TÉCNICO" y "TECNICOS" quedan como "TECNICO". */
export function normalizarNivel(valor) {
  const texto = normalizarEncabezadoSinCache(limpiarTexto(valor));
  return NIVEL_PLURAL[texto] || texto;
}

/* Niveles que cuenta una fila. "ASESORES Y PROFESIONALES" cuenta como ASESOR y como PROFESIONAL. */
export function nivelesDeValor(valor) {
  const texto = normalizarNivel(valor);
  if (!texto) return [];
  return texto.split(" Y ").map(parte => NIVEL_PLURAL[parte] || parte);
}

export function limpiarTexto(valor) {
  if (valor === null || valor === undefined) return "";
  return String(valor).replace(/\s+/g, " ").trim();
}

export function numero(valor) {
  if (valor === "" || valor === null || valor === undefined) return 0;
  if (typeof valor === "number") return valor;

  let texto = String(valor).trim().replace(/\s/g, "");
  if (texto.includes(",") && !texto.includes(".")) {
    texto = texto.replace(",", ".");
  } else if (texto.includes(",") && texto.includes(".")) {
    texto = texto.replace(/\./g, "").replace(",", ".");
  }

  const resultado = Number(texto);
  return Number.isFinite(resultado) ? resultado : 0;
}

export function formatoNumero(valor, decimales = 2) {
  return Number(valor || 0).toLocaleString("es-CO", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  });
}

export function valorCampo(fila, campo) {
  const candidatos = Array.isArray(campo) ? campo : [campo];
  for (const candidato of candidatos) {
    const clave = normalizarEncabezado(candidato);
    if (fila[clave] !== undefined && limpiarTexto(fila[clave]) !== "") {
      return fila[clave];
    }
  }
  return "";
}

/* Indica si la hoja trae alguna de las columnas indicadas */
export function columnaDisponible(datos, campo) {
  const candidatos = Array.isArray(campo) ? campo : [campo];
  if (!datos.length) return false;
  return candidatos.some(candidato => normalizarEncabezado(candidato) in datos[0]);
}

export function esSI(valor) {
  const texto = limpiarTexto(valor).toUpperCase();
  return texto === "SI" || texto === "SÍ";
}

/* Valor de la fila para REALIZA: "si" | "no" | "otro" */
export function valorRealiza(fila) {
  const texto = limpiarTexto(valorCampo(fila, CAMPOS.realiza)).toUpperCase();
  if (texto === "SI" || texto === "SÍ") return "si";
  if (texto === "NO") return "no";
  return "otro";
}

/* Clasificación de la función: "Esencial" | "Adicional" | "No disponible" */
export function clasificarFuncion(fila) {
  if (esSI(valorCampo(fila, CAMPOS.esencial))) return "Esencial";
  if (esSI(valorCampo(fila, CAMPOS.adicional))) return "Adicional";
  return NO_DISPONIBLE;
}

/* Filas de datos que tienen una función descrita */
export function filasConFuncion(lista) {
  return lista.filter(fila => limpiarTexto(valorCampo(fila, CAMPOS.funcion)));
}

export function valoresUnicos(array) {
  return [...new Set(array.filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b), "es")
  );
}

export function cortarTexto(texto, limite) {
  texto = String(texto || "");
  return (texto.length > limite) ? texto.substring(0, limite) + "…" : texto;
}

export function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

/* Celda de tabla: muestra "No disponible" en gris cuando el valor está vacío */
export function celda(texto) {
  const valor = limpiarTexto(texto);
  return valor
    ? escapar(valor)
    : `<span class="text-gray-400 italic">${NO_DISPONIBLE}</span>`;
}

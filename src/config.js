/* URL del Apps Script que entrega los datos en JSON.
   Se puede sobrescribir en desarrollo con VITE_URL_DATOS (por ejemplo, un archivo local). */
export const URL_DATOS =
  import.meta.env.VITE_URL_DATOS ||
  "https://script.google.com/macros/s/AKfycbzB3u9S3yTEjoS9mtQTu831Anq4ldLtYhaLfml5hJhaSjzclWXHvBedoUCbN7TuV6uu/exec";

export const COLORES = {
  marca: "#006633",
  si: "#006633",
  no: "#b91c1c",
  sinInfo: "#9ca3af",
  texto: "#111827",
  secundario: "#6b7280"
};

/* Texto para datos que no vienen diligenciados en la hoja */
export const NO_DISPONIBLE = "No disponible";

/* Nombres de columna de la hoja (se comparan sin acentos ni mayúsculas) */
export const CAMPOS = {
  archivo: "ARCHIVO",
  ficha: "FICHA",
  sede: "SEDE",
  dependencia: ["DEPENDENCIA", "DEPENDECIA"],
  grupo: "GRUPO OCUPACIONAL",
  nivel: ["NIVEL JERARGUICO", "NIVEL JERÁRQUICO"],
  naturaleza: "NATURALEZA DEL EMPLEO",
  denominacion: ["DENOMINACION", "DENOMINACIÓN"],
  codigo: ["CODIGO", "CÓDIGO"],
  grado: "GRADO",
  dedicacion: ["DEDICACION", "DEDICACIÓN"],
  funcion: ["DESCRIPCION DE FUNCIONES ESENCIALES", "DESCRIPCIÓN DE FUNCIONES ESENCIALES", "DESCRIPCION DE FUNCIONES", "DESCRIPCIÓN DE FUNCIONES"],
  esencial: ["ES ESENCIAL?", "ES ESENCIAL"],
  adicional: ["ES ADICIONAL?", "ES ADICIONAL"],
  realiza: ["REALIZAS ESTA FUNCION SI/NO", "REALIZAS ESTA FUNCIÓN SI/NO"],
  motivo: ["MOTIVO POR LA NO REALIZACION", "MOTIVO POR LA NO REALIZACIÓN"],
  procedimiento: "PROCEDIMIENTO",
  actividad: "ACTIVIDAD",
  flujo: ["FLUJO DE LA ACTIVIDAD", "FLUJO DE ACTIVIDAD"],
  tipoCarga: "TIPOS DE CARGA",
  herramientas: "HERRAMIENTAS",
  frecuencia: ["CANTIDAD PROMEDIO MES", "CANTIDAD PROMEDIO DE VECES QUE SE REALIZA ESTA ACTIVIDAD AL MES"],
  tiempoEstandar: ["TIEMPO POR CADA ACTIVIDAD EN HORAS (TIEMPO ESTANDAR)", "TIEMPO POR CADA ACTIVIDAD EN HORAS (TIEMPO ESTÁNDAR)"],
  impacto: "NIVEL DE IMPACTO",
  interface: "INTERFACE",
  producto: "PRODUCTO",
  horas: "TOTAL PROMEDIO MES - HORAS HOMBRE POR ACTIVIDAD",
  carga: "TOTAL CARGA",
  carpeta: "ENLACE_CARPETA"
};

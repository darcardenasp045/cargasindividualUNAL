import "./estilo.css";
import { CAMPOS } from "./config.js";
import { $, formatoNumero, columnaDisponible } from "./utilidades.js";
import { descargarDatos, procesarMatriz } from "./datos.js";
import { calcularOpciones, calcularKPIs, filtrarDatos, obtenerInstrumentos } from "./calculos.js";
import { actualizarGraficos, redimensionarGraficos } from "./graficas.js";
import { renderFunciones, renderActividades, renderServidores } from "./tablas.js";
import { crearCombobox } from "./combobox.js";

let datos = [];
let datosFiltrados = [];

const CLAVE_FILTRO = {
  filtroSede: "sede",
  filtroDependencia: "dependencia",
  filtroNivel: "nivel",
  filtroInstrumento: "instrumento"
};

/* Selectores con buscador, uno por filtro */
const COMBOS = {};
Object.keys(CLAVE_FILTRO).forEach(id => {
  COMBOS[id] = crearCombobox($(id), {
    etiquetaTodas: $(id).dataset.etiqueta,
    alCambiar: () => aplicarFiltros(id)
  });
});

/* ============================================================
   CARGA DE DATOS
============================================================ */
async function cargar() {
  const mensaje = $("mensajeCarga");
  const loader = $("loaderSpinner");
  const btnSinc = $("btnSincronizar");

  mensaje.textContent = "Conectando con la fuente de datos...";
  loader.classList.remove("hidden");
  btnSinc.disabled = true;

  try {
    const { matriz, actualizado } = await descargarDatos();
    $("ultimaActualizacion").textContent = actualizado
      ? `Última actualización de la información: ${actualizado}`
      : "Última actualización de la información: no disponible";

    if (matriz.length < 2) {
      mensaje.textContent = "La hoja de cálculo no contiene suficientes datos.";
      return;
    }

    datos = procesarMatriz(matriz);
    datosFiltrados = [...datos];
    mostrarDashboard();
  } catch (err) {
    console.error("Error al cargar datos:", err);
    mensaje.textContent = "No se pudo sincronizar automáticamente. Compruebe su conexión a internet.";
  } finally {
    loader.classList.add("hidden");
    btnSinc.disabled = false;
  }
}

function mostrarDashboard() {
  $("pantallaInicial").classList.add("hidden");
  $("dashboard").classList.remove("hidden");

  $("nombreArchivo").textContent = "Google Sheets (Sincronizado)";
  $("estadoArchivo").textContent = `${obtenerInstrumentos(datos).length} instrumentos detectados`;

  const faltanColumnas = !(columnaDisponible(datos, CAMPOS.esencial) && columnaDisponible(datos, CAMPOS.adicional));
  $("avisoColumnas").classList.toggle("hidden", !faltanColumnas);

  actualizarOpcionesFiltros();
  actualizarDashboard();
}

/* ============================================================
   FILTROS
============================================================ */
function filtrosActuales() {
  return {
    sede: COMBOS.filtroSede.valor,
    dependencia: COMBOS.filtroDependencia.valor,
    nivel: COMBOS.filtroNivel.valor,
    instrumento: COMBOS.filtroInstrumento.valor
  };
}

function actualizarOpcionesFiltros(cambiado) {
  const valores = filtrosActuales();
  const opciones = calcularOpciones(datos, valores, cambiado);

  Object.entries(opciones).forEach(([id, lista]) => {
    llenarSelectPreservando(id, lista, valores[CLAVE_FILTRO[id]]);
  });
}

/* Repuebla las opciones de un filtro y conserva el valor si sigue siendo válido */
function llenarSelectPreservando(id, valores, valorSeleccionado) {
  COMBOS[id].setOpciones(valores, valorSeleccionado);
}

function aplicarFiltros(cambiado = null) {
  actualizarOpcionesFiltros(cambiado);
  datosFiltrados = filtrarDatos(datos, filtrosActuales());
  actualizarDashboard();
}

/* Aviso sobre los KPIs cuando hay un instrumento seleccionado */
function actualizarBannerInstrumento() {
  const instrumento = filtrosActuales().instrumento;
  $("bannerInstrumento").classList.toggle("hidden", !instrumento);
  $("bannerInstrumentoTexto").textContent = instrumento;
}

/* Quita solo el filtro de instrumento y deja los demás */
function quitarInstrumento() {
  COMBOS.filtroInstrumento.setValor("");
  aplicarFiltros();
}

function limpiarFiltros() {
  Object.values(COMBOS).forEach(combo => combo.setValor(""));
  actualizarOpcionesFiltros();
  datosFiltrados = [...datos];
  actualizarDashboard();
}

/* ============================================================
   DASHBOARD
============================================================ */
function actualizarDashboard() {
  pintarKPIs(datosFiltrados);
  actualizarBannerInstrumento();
  actualizarGraficos(datosFiltrados, archivo => {
    COMBOS.filtroInstrumento.setValor(archivo);
    aplicarFiltros("filtroInstrumento");
  });
  renderFunciones(datosFiltrados);
  renderActividades(datosFiltrados);
  renderServidores(datosFiltrados, archivo => {
    COMBOS.filtroInstrumento.setValor(archivo);
    aplicarFiltros("filtroInstrumento");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function pintarKPIs(filas) {
  const k = calcularKPIs(filas);

  $("kpiInstrumentos").textContent = k.instrumentos;
  $("kpiCarga").textContent = k.promedioCarga !== null ? formatoNumero(k.promedioCarga, 4) : "—";
  $("kpiFunciones").textContent = k.funciones;

  if (k.esenciales.total) {
    const porcentaje = k.esenciales.realizadas / k.esenciales.total * 100;
    $("kpiEsenciales").textContent = formatoNumero(porcentaje, 1) + " %";
    $("kpiEsencialesSub").textContent =
      `${k.esenciales.realizadas} de ${k.esenciales.total} esenciales · ${k.esenciales.adicionalesRealizadas} adicionales realizadas`;
  } else {
    $("kpiEsenciales").textContent = "—";
    $("kpiEsencialesSub").textContent = "Sin funciones clasificadas como esenciales";
  }

  $("kpiActividades").textContent = k.actividades;
  $("kpiHoras").textContent = formatoNumero(k.horas, 2);
}

/* ============================================================
   PESTAÑAS
============================================================ */
function mostrarTab(nombre, boton) {
  document.querySelectorAll(".tab-content").forEach(elemento => elemento.classList.add("hidden"));
  $(`tab-${nombre}`).classList.remove("hidden");

  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  boton.classList.add("active");

  // Los gráficos creados en pestañas ocultas se redimensionan al mostrarse
  redimensionarGraficos();
}

/* ============================================================
   EVENTOS
============================================================ */
document.querySelectorAll('[data-action="sincronizar"]').forEach(btn =>
  btn.addEventListener("click", cargar)
);

document.querySelectorAll('[data-action="imprimir"]').forEach(btn =>
  btn.addEventListener("click", () => window.print())
);

$("btnVolverTotal").addEventListener("click", quitarInstrumento);

document.querySelectorAll('[data-action="limpiar-filtros"]').forEach(btn =>
  btn.addEventListener("click", limpiarFiltros)
);

document.querySelectorAll(".tab-btn[data-tab]").forEach(btn =>
  btn.addEventListener("click", () => mostrarTab(btn.dataset.tab, btn))
);

cargar();

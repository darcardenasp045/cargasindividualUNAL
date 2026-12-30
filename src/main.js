import "./estilo.css";
import { CAMPOS } from "./config.js";
import { $, formatoNumero, columnaDisponible } from "./utilidades.js";
import { descargarMatriz, procesarMatriz } from "./datos.js";
import { calcularOpciones, calcularKPIs, filtrarDatos, obtenerInstrumentos } from "./calculos.js";
import { actualizarGraficos, redimensionarGraficos } from "./graficas.js";
import { renderFunciones, renderActividades, renderServidores } from "./tablas.js";

let datos = [];
let datosFiltrados = [];

const SELECTS_FILTRO = ["filtroSede", "filtroDependencia", "filtroNivel", "filtroInstrumento"];
const CLAVE_FILTRO = {
  filtroSede: "sede",
  filtroDependencia: "dependencia",
  filtroNivel: "nivel",
  filtroInstrumento: "instrumento"
};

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
    const matriz = await descargarMatriz();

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
    sede: $("filtroSede").value,
    dependencia: $("filtroDependencia").value,
    nivel: $("filtroNivel").value,
    instrumento: $("filtroInstrumento").value
  };
}

function actualizarOpcionesFiltros(cambiado) {
  const valores = filtrosActuales();
  const opciones = calcularOpciones(datos, valores, cambiado);

  Object.entries(opciones).forEach(([id, lista]) => {
    llenarSelectPreservando(id, lista, valores[CLAVE_FILTRO[id]]);
  });
}

/* Repuebla un select y conserva el valor seleccionado si sigue siendo válido */
function llenarSelectPreservando(id, valores, valorSeleccionado) {
  const select = $(id);
  const textoInicial = select.options[0] ? select.options[0].textContent : "Todas";
  select.innerHTML = "";

  const inicial = document.createElement("option");
  inicial.value = "";
  inicial.textContent = textoInicial;
  select.appendChild(inicial);

  valores.forEach(valor => {
    if (!valor) return;
    const option = document.createElement("option");
    option.value = valor;
    option.textContent = valor;
    select.appendChild(option);
  });

  select.value = valores.includes(valorSeleccionado) ? valorSeleccionado : "";
}

function aplicarFiltros(cambiado = null) {
  actualizarOpcionesFiltros(cambiado);
  datosFiltrados = filtrarDatos(datos, filtrosActuales());
  actualizarDashboard();
}

function limpiarFiltros() {
  SELECTS_FILTRO.forEach(id => { $(id).value = ""; });
  actualizarOpcionesFiltros();
  datosFiltrados = [...datos];
  actualizarDashboard();
}

/* ============================================================
   DASHBOARD
============================================================ */
function actualizarDashboard() {
  pintarKPIs(datosFiltrados);
  actualizarGraficos(datosFiltrados);
  renderFunciones(datosFiltrados);
  renderActividades(datosFiltrados);
  renderServidores(datosFiltrados, archivo => {
    $("filtroInstrumento").value = archivo;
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

document.querySelectorAll('[data-action="limpiar-filtros"]').forEach(btn =>
  btn.addEventListener("click", limpiarFiltros)
);

document.querySelectorAll(".tab-btn[data-tab]").forEach(btn =>
  btn.addEventListener("click", () => mostrarTab(btn.dataset.tab, btn))
);

SELECTS_FILTRO.forEach(id =>
  $(id).addEventListener("change", e => aplicarFiltros(e.target.id))
);

cargar();

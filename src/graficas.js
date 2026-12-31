import { Chart, registerables } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { COLORES } from "./config.js";
import {
  $,
  limpiarTexto,
  numero,
  formatoNumero,
  valorCampo,
  valorRealiza,
  clasificarFuncion,
  cortarTexto
} from "./utilidades.js";
import { obtenerInstrumentos } from "./calculos.js";
import { CAMPOS, NO_DISPONIBLE } from "./config.js";

Chart.register(...registerables, ChartDataLabels);
Chart.defaults.font.family = "'Segoe UI', system-ui, Arial, sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.color = "#4b5563";
Chart.defaults.borderColor = "#e5e7eb";
Chart.defaults.plugins.tooltip.backgroundColor = "#111827";
Chart.defaults.plugins.tooltip.titleColor = "#ffffff";
Chart.defaults.plugins.tooltip.bodyColor = "#e5e7eb";
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 6;
Chart.defaults.plugins.tooltip.boxPadding = 4;
Chart.defaults.plugins.legend.labels.boxWidth = 10;
Chart.defaults.plugins.legend.labels.boxHeight = 10;

const graficos = {};
let ultimosDatos = [];

function destruirGrafico(nombre) {
  if (graficos[nombre]) {
    graficos[nombre].destroy();
    delete graficos[nombre];
  }
}

/* Ajusta la altura del contenedor según la cantidad de barras, para que no se compriman */
function ajustarAltura(idContenedor, cantidad, porFila = 28, minimo = 300) {
  const contenedor = $(idContenedor);
  if (!contenedor) return;
  contenedor.style.height = Math.max(minimo, cantidad * porFila + 40) + "px";
}

/* Muestra un mensaje en lugar de un gráfico vacío. Devuelve true si hay datos para graficar. */
function marcarVacio(idCanvas, hayDatos) {
  const canvas = $(idCanvas);
  const contenedor = canvas.parentElement;
  let mensaje = contenedor.querySelector(".mensaje-vacio");

  if (hayDatos) {
    if (mensaje) mensaje.remove();
    canvas.style.visibility = "";
    return true;
  }

  if (!mensaje) {
    mensaje = document.createElement("div");
    mensaje.className = "mensaje-vacio absolute inset-0 flex flex-col items-center justify-center text-center text-gray-400 p-6";
    mensaje.innerHTML = `<span class="text-base font-semibold text-gray-500">${NO_DISPONIBLE}</span><span class="text-xs mt-1">Sin datos para la selección actual</span>`;
    contenedor.appendChild(mensaje);
  }
  canvas.style.visibility = "hidden";
  return false;
}

/* Redibuja los gráficos (se llama al mostrar una pestaña que estaba oculta) */
export function redimensionarGraficos() {
  Object.values(graficos).forEach(grafico => grafico.resize());
}

/* Se llama con el archivo del instrumento cuando el usuario hace clic en una barra */
let alClicBarra = null;

export function actualizarGraficos(datos, alSeleccionarInstrumento = null) {
  ultimosDatos = datos;
  if (alSeleccionarInstrumento) alClicBarra = alSeleccionarInstrumento;
  graficoCarga(datos);
  graficoFunciones(datos);
  graficoFuncionesTipo(datos);
  graficoTipoCarga(datos);
  graficoImpacto(datos);
  graficoFlujoHoras(datos);
  graficoTopActividades(datos);
}

/* Cambiar el Top N redibuja solo la gráfica de carga */
$("selectTopCarga").addEventListener("change", () => graficoCarga(ultimosDatos));

function graficoCarga(datos) {
  destruirGrafico("carga");
  const todos = obtenerInstrumentos(datos)
    .filter(x => x.carga !== null)
    .sort((a, b) => b.carga - a.carga);

  const topN = parseInt($("selectTopCarga").value, 10) || 0;
  const instrumentos = topN ? todos.slice(0, topN) : todos;

  $("subCarga").textContent = topN && todos.length > topN
    ? `Mostrando los ${topN} de ${todos.length} instrumentos con mayor carga. Pase el cursor para ver la denominación; haga clic para ver solo ese instrumento.`
    : `Mostrando ${instrumentos.length} instrumentos. Pase el cursor para ver la denominación; haga clic para ver solo ese instrumento.`;

  ajustarAltura("wrapCarga", instrumentos.length, 28, 300);

  if (!marcarVacio("chartCarga", instrumentos.length > 0)) return;

  graficos.carga = new Chart($("chartCarga"), {
    type: "bar",
    data: {
      labels: instrumentos.map(x => x.archivo.replace(/\.xlsx?$/i, "")),
      datasets: [{
        label: "Índice de carga",
        data: instrumentos.map(x => x.carga),
        backgroundColor: COLORES.marca,
        borderRadius: 3,
        barThickness: 16
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      onHover(evento, elementos) {
        if (evento.native?.target) evento.native.target.style.cursor = elementos.length ? "pointer" : "default";
      },
      onClick(evento, elementos) {
        if (!elementos.length || !alClicBarra) return;
        // Se aplaza para no destruir el gráfico mientras Chart.js aún procesa el clic
        const archivo = instrumentos[elementos[0].index].archivo;
        setTimeout(() => alClicBarra(archivo), 0);
      },
      layout: { padding: { right: 60 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          display: true,
          anchor: "end",
          align: "right",
          offset: 4,
          clip: false,
          color: COLORES.texto,
          font: { weight: "600", size: 11 },
          formatter(valor) { return formatoNumero(valor, 4); }
        },
        tooltip: {
          callbacks: {
            title(items) {
              const instrumento = instrumentos[items[0].dataIndex];
              return instrumento.denominacion
                ? `${instrumento.archivo} · ${instrumento.denominacion}`
                : instrumento.archivo;
            },
            label(context) { return "Índice: " + formatoNumero(context.raw, 4); }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          grace: "12%",
          title: { display: true, text: "Índice TOTAL CARGA" },
          grid: { color: "#f1f5f9" }
        },
        y: {
          ticks: { autoSkip: false, font: { size: 11 } },
          grid: { display: false }
        }
      }
    }
  });
}

function graficoFunciones(datos) {
  destruirGrafico("funciones");
  let si = 0, no = 0, otros = 0;

  datos.filter(fila => fila.__TIENE_FUNCION).forEach(fila => {
    const realiza = valorRealiza(fila);
    if (realiza === "si") si++;
    else if (realiza === "no") no++;
    else otros++;
  });

  const labels = ["Sí realiza", "No realiza"];
  const valores = [si, no];
  const colores = [COLORES.si, COLORES.no];

  if (otros > 0) {
    labels.push(NO_DISPONIBLE);
    valores.push(otros);
    colores.push(COLORES.sinInfo);
  }

  if (!marcarVacio("chartFunciones", valores.some(v => v > 0))) return;

  graficos.funciones = new Chart($("chartFunciones"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: valores,
        backgroundColor: colores,
        borderColor: "#ffffff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "55%",
      plugins: {
        legend: { position: "bottom", labels: { padding: 18, usePointStyle: true } },
        datalabels: {
          color: "#ffffff",
          font: { weight: "bold", size: 12 },
          textAlign: "center",
          formatter(valor, contexto) {
            if (valor === 0) return "";
            const data = contexto.chart.data.datasets[0].data;
            const total = data.reduce((a, b) => a + b, 0);
            const porcentaje = total > 0 ? (valor / total * 100).toFixed(1) : 0;
            return valor + "\n" + porcentaje.replace(".", ",") + "%";
          }
        }
      }
    }
  });
}

/* Barras apiladas: tipo de función (esencial / adicional / no disponible) × realiza */
function graficoFuncionesTipo(datos) {
  destruirGrafico("funcionesTipo");

  const tipos = ["Esencial", "Adicional", NO_DISPONIBLE];
  const conteo = {};
  tipos.forEach(t => conteo[t] = { si: 0, no: 0, otro: 0 });

  datos.filter(fila => fila.__TIENE_FUNCION).forEach(fila => {
    conteo[clasificarFuncion(fila)][valorRealiza(fila)]++;
  });

  const totalFunciones = tipos.reduce((a, t) => a + conteo[t].si + conteo[t].no + conteo[t].otro, 0);
  if (!marcarVacio("chartFuncionesTipo", totalFunciones > 0)) return;

  graficos.funcionesTipo = new Chart($("chartFuncionesTipo"), {
    type: "bar",
    data: {
      labels: tipos,
      datasets: [
        { label: "Sí realiza", data: tipos.map(t => conteo[t].si), backgroundColor: COLORES.si, borderRadius: 3 },
        { label: "No realiza", data: tipos.map(t => conteo[t].no), backgroundColor: COLORES.no, borderRadius: 3 },
        { label: NO_DISPONIBLE, data: tipos.map(t => conteo[t].otro), backgroundColor: COLORES.sinInfo, borderRadius: 3 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: {
        legend: { position: "bottom", labels: { padding: 16, usePointStyle: true } },
        datalabels: {
          anchor: "center",
          align: "center",
          color: "#ffffff",
          font: { weight: "bold", size: 12 },
          formatter(valor) { return valor > 0 ? valor : ""; }
        }
      },
      scales: {
        x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#f1f5f9" } },
        y: { stacked: true, grid: { display: false } }
      }
    }
  });
}

function graficoTipoCarga(datos) {
  destruirGrafico("tipoCarga");
  const conteo = {};

  datos.forEach(fila => {
    const actividad = limpiarTexto(valorCampo(fila, CAMPOS.producto));
    if (!actividad) return;

    const tipo = limpiarTexto(valorCampo(fila, CAMPOS.interface)) || NO_DISPONIBLE;
    conteo[tipo] = (conteo[tipo] || 0) + 1;
  });

  // Top 5 tipos de interfaz; el resto se agrupa en "Otros"
  const ordenados = Object.entries(conteo).sort((a, b) => b[1] - a[1]);
  const agrupado = {};
  ordenados.slice(0, 5).forEach(([tipo, valor]) => agrupado[tipo] = valor);
  const restoTotal = ordenados.slice(5).reduce((total, [, valor]) => total + valor, 0);
  if (restoTotal > 0) agrupado["Otros"] = restoTotal;

  // Paleta monocromática del color de marca; los tonos claros usan texto oscuro
  const paleta = ["#006633", "#2f7d52", "#5a9a76", "#8fbfa5", "#374151", "#6b7280", "#9ca3af", "#d1d5db"];
  const etiquetas = Object.keys(agrupado);
  const colores = etiquetas.map((_, i) => paleta[i % paleta.length]);
  const colorTexto = etiquetas.map((_, i) => (i % paleta.length) >= 3 ? COLORES.texto : "#ffffff");

  if (!marcarVacio("chartTipoCarga", etiquetas.length > 0)) return;

  graficos.tipoCarga = new Chart($("chartTipoCarga"), {
    type: "doughnut",
    data: {
      labels: etiquetas,
      datasets: [{
        data: Object.values(agrupado),
        backgroundColor: colores,
        borderColor: "#ffffff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "55%",
      plugins: {
        legend: { position: "bottom", labels: { padding: 15, usePointStyle: true } },
        datalabels: {
          color(contexto) { return colorTexto[contexto.dataIndex]; },
          font: { weight: "bold", size: 11 },
          textAlign: "center",
          formatter(valor, contexto) {
            const data = contexto.chart.data.datasets[0].data;
            const total = data.reduce((a, b) => a + b, 0);
            const porcentaje = total > 0 ? valor / total * 100 : 0;
            if (porcentaje < 5) return "";
            return valor + "\n" + porcentaje.toFixed(1).replace(".", ",") + "%";
          }
        }
      }
    }
  });
}

function graficoImpacto(datos) {
  destruirGrafico("impacto");
  const conteo = {};

  datos.forEach(fila => {
    const actividad = limpiarTexto(valorCampo(fila, CAMPOS.producto));
    if (!actividad) return;

    const impacto = limpiarTexto(valorCampo(fila, CAMPOS.impacto)) || NO_DISPONIBLE;
    conteo[impacto] = (conteo[impacto] || 0) + 1;
  });

  if (!marcarVacio("chartImpacto", Object.keys(conteo).length > 0)) return;

  graficos.impacto = new Chart($("chartImpacto"), {
    type: "bar",
    data: {
      labels: Object.keys(conteo),
      datasets: [{
        label: "Actividades",
        data: Object.values(conteo),
        backgroundColor: COLORES.marca,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 25 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "top",
          color: COLORES.texto,
          font: { weight: "bold", size: 12 },
          formatter(valor) { return valor; }
        }
      },
      scales: {
        y: { beginAtZero: true, grace: "15%", ticks: { precision: 0 }, grid: { color: "#f1f5f9" } },
        x: { grid: { display: false } }
      }
    }
  });
}

function graficoFlujoHoras(datos) {
  destruirGrafico("flujoHoras");
  const agrupado = {};

  datos.forEach(fila => {
    const actividad = limpiarTexto(valorCampo(fila, CAMPOS.producto));
    if (!actividad) return;

    const flujo = limpiarTexto(valorCampo(fila, CAMPOS.flujo)) || NO_DISPONIBLE;
    const horas = numero(valorCampo(fila, CAMPOS.horas));
    agrupado[flujo] = (agrupado[flujo] || 0) + horas;
  });

  const ordenado = Object.entries(agrupado)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  if (!marcarVacio("chartFlujoHoras", ordenado.length > 0)) return;

  graficos.flujoHoras = new Chart($("chartFlujoHoras"), {
    type: "bar",
    data: {
      labels: ordenado.map(x => cortarTexto(x[0], 50)),
      datasets: [{
        label: "Horas / mes",
        data: ordenado.map(x => x[1]),
        backgroundColor: COLORES.marca,
        borderRadius: 3,
        barThickness: 16
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      layout: { padding: { right: 65 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "right",
          offset: 4,
          clip: false,
          color: COLORES.texto,
          font: { weight: "600", size: 11 },
          formatter(valor) { return formatoNumero(valor, 2) + " h"; }
        }
      },
      scales: {
        x: { beginAtZero: true, grace: "20%", grid: { color: "#f1f5f9" } },
        y: { ticks: { autoSkip: false, font: { size: 11 } }, grid: { display: false } }
      }
    }
  });
}

function graficoTopActividades(datos) {
  destruirGrafico("topActividades");

  const actividades = datos.map(fila => ({
    actividad: limpiarTexto(valorCampo(fila, CAMPOS.producto)),
    horas: numero(valorCampo(fila, CAMPOS.horas))
  }))
  .filter(x => x.actividad && x.horas > 0)
  .sort((a, b) => b.horas - a.horas)
  .slice(0, 10);

  if (!marcarVacio("chartTopActividades", actividades.length > 0)) return;

  graficos.topActividades = new Chart($("chartTopActividades"), {
    type: "bar",
    data: {
      labels: actividades.map(x => cortarTexto(x.actividad, 45)),
      datasets: [{
        label: "HH / mes",
        data: actividades.map(x => x.horas),
        backgroundColor: COLORES.marca,
        borderRadius: 3,
        barThickness: 16
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      layout: { padding: { right: 65 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "right",
          offset: 4,
          clip: false,
          color: COLORES.texto,
          font: { weight: "600", size: 11 },
          formatter(valor) { return formatoNumero(valor, 2) + " h"; }
        }
      },
      scales: {
        x: { beginAtZero: true, grace: "20%", grid: { color: "#f1f5f9" } },
        y: { ticks: { autoSkip: false, font: { size: 11 } }, grid: { display: false } }
      }
    }
  });
}

import { CAMPOS, NO_DISPONIBLE } from "./config.js";
import {
  $,
  escapar,
  celda,
  numero,
  formatoNumero,
  valorCampo,
  limpiarTexto,
  valorRealiza,
  clasificarFuncion
} from "./utilidades.js";
import { obtenerInstrumentos } from "./calculos.js";

const ESTILO_TIPO = {
  "Esencial": "bg-emerald-50 text-emerald-800 border border-emerald-200",
  "Adicional": "bg-blue-50 text-blue-800 border border-blue-200",
  [NO_DISPONIBLE]: "bg-gray-100 text-gray-600 border border-gray-200"
};

const FILAS_POR_PASO = 200;

/* Muestra las filas por bloques para que la tabla no tarde en dibujarse con miles de registros.
   Al final aparece un botón para cargar más. */
function pintarPorBloques(idTbody, items, crearFila, numeroColumnas) {
  const tbody = $(idTbody);
  tbody.innerHTML = "";

  let mostradas = 0;
  const pie = document.createElement("tr");
  pie.className = "no-print";
  tbody.appendChild(pie);

  function pintarSiguientes() {
    const hasta = Math.min(items.length, mostradas + FILAS_POR_PASO);
    const fragmento = document.createDocumentFragment();
    for (let i = mostradas; i < hasta; i++) {
      fragmento.appendChild(crearFila(items[i]));
    }
    tbody.insertBefore(fragmento, pie);
    mostradas = hasta;
    actualizarPie();
  }

  function actualizarPie() {
    if (mostradas >= items.length) {
      pie.innerHTML = `<td colspan="${numeroColumnas}" class="p-3 text-center text-xs text-gray-500">Mostrando ${formatoNumero(mostradas, 0)} de ${formatoNumero(items.length, 0)}</td>`;
      return;
    }
    pie.innerHTML = `<td colspan="${numeroColumnas}" class="p-3 text-center text-xs text-gray-500">
        Mostrando ${formatoNumero(mostradas, 0)} de ${formatoNumero(items.length, 0)} ·
        <button type="button" class="ml-1 text-[#006633] font-semibold hover:underline">Mostrar ${FILAS_POR_PASO} más</button>
      </td>`;
    pie.querySelector("button").addEventListener("click", pintarSiguientes);
  }

  pintarSiguientes();
}

/* Tabla de funciones: una fila por función descrita */
export function renderFunciones(datos) {
  const funciones = datos.filter(fila => fila.__TIENE_FUNCION);

  pintarPorBloques("tablaFunciones", funciones, fila => {
    const funcion = limpiarTexto(valorCampo(fila, CAMPOS.funcion));
    const motivo = limpiarTexto(valorCampo(fila, CAMPOS.motivo));
    const cargo = limpiarTexto(valorCampo(fila, CAMPOS.denominacion));
    const tipo = clasificarFuncion(fila);
    const realiza = valorRealiza(fila);

    let badgeRealiza = celda("");
    if (realiza === "si") {
      badgeRealiza = `<span class="bg-green-100 text-green-800 px-2 py-1 rounded font-bold">SÍ</span>`;
    } else if (realiza === "no") {
      badgeRealiza = `<span class="bg-red-100 text-red-800 px-2 py-1 rounded font-bold">NO</span>`;
    }

    const tr = document.createElement("tr");
    tr.className = "border-b hover:bg-gray-50";
    tr.innerHTML = `
        <td class="p-3 font-semibold whitespace-nowrap">${escapar(fila.__ARCHIVO)}</td>
        <td class="p-3">${celda(cargo)}</td>
        <td class="p-3 min-w-[360px]">${escapar(funcion)}</td>
        <td class="p-3 text-center whitespace-nowrap"><span class="${ESTILO_TIPO[tipo]} px-2 py-1 rounded text-xs font-semibold">${escapar(tipo)}</span></td>
        <td class="p-3 text-center">${badgeRealiza}</td>
        <td class="p-3">${celda(motivo)}</td>
    `;
    return tr;
  }, 6);
}

/* Tabla de actividades: una fila por producto */
export function renderActividades(datos) {
  const filas = datos.filter(fila => fila.__PRODUCTO);

  pintarPorBloques("tablaActividades", filas, fila => {
    const flujo = limpiarTexto(valorCampo(fila, CAMPOS.flujo));
    const actividad = limpiarTexto(valorCampo(fila, CAMPOS.producto));
    const tipo = limpiarTexto(valorCampo(fila, CAMPOS.interface));
    const frecuencia = numero(valorCampo(fila, CAMPOS.frecuencia));
    const estandar = numero(valorCampo(fila, CAMPOS.tiempoEstandar));
    const horas = numero(valorCampo(fila, CAMPOS.horas));
    const impacto = limpiarTexto(valorCampo(fila, CAMPOS.impacto));

    const tr = document.createElement("tr");
    tr.className = "border-b hover:bg-gray-50";
    tr.innerHTML = `
        <td class="p-3 font-semibold">${escapar(fila.__ARCHIVO)}</td>
        <td class="p-3">${celda(flujo)}</td>
        <td class="p-3 min-w-[350px]">${escapar(actividad)}</td>
        <td class="p-3">${celda(tipo)}</td>
        <td class="p-3 text-center">${formatoNumero(frecuencia, 0)}</td>
        <td class="p-3 text-right">${formatoNumero(estandar, 2)}</td>
        <td class="p-3 text-right font-bold text-[#006633]">${formatoNumero(horas, 2)}</td>
        <td class="p-3 text-center">${celda(impacto)}</td>
    `;
    return tr;
  }, 8);
}

/* Tabla de servidores: un instrumento por fila. Al hacer clic se filtra por ese instrumento. */
export function renderServidores(datos, alSeleccionar) {
  const instrumentos = obtenerInstrumentos(datos)
    .sort((a, b) => (b.carga || 0) - (a.carga || 0));

  pintarPorBloques("tablaServidores", instrumentos, item => {
    const tr = document.createElement("tr");
    tr.className = "instrumento-row border-b";
    tr.addEventListener("click", () => alSeleccionar(item.archivo));

    const carpetaValida = /^https:\/\//.test(item.carpeta);
    const celdaCarpeta = carpetaValida
      ? `<a href="${escapar(item.carpeta)}" target="_blank" rel="noopener noreferrer" class="inline-block bg-[#006633] text-white text-xs font-semibold px-2.5 py-1 rounded-md hover:bg-[#004d26]">Abrir carpeta</a>`
      : `<span class="text-gray-400 text-xs">No disponible</span>`;

    const esencialesTexto = item.esencialesTotal
      ? `${item.esencialesRealizadas} de ${item.esencialesTotal}`
      : "—";

    tr.innerHTML = `
        <td class="px-2 py-2 font-bold text-[#006633]">${escapar(item.archivo)}</td>
        <td class="px-2 py-2 max-w-[120px] whitespace-normal">${escapar(item.sede || "—")}</td>
        <td class="px-2 py-2 max-w-[200px] whitespace-normal">${escapar(item.dependencia || "—")}</td>
        <td class="px-2 py-2 max-w-[170px] whitespace-normal">${escapar(item.denominacion || "—")}</td>
        <td class="px-2 py-2 text-center">${escapar(item.codigo || "—")}</td>
        <td class="px-2 py-2 text-center">${escapar(item.grado || "—")}</td>
        <td class="px-2 py-2 text-center">${item.funciones.size}</td>
        <td class="px-2 py-2 text-center whitespace-nowrap">${esencialesTexto}</td>
        <td class="px-2 py-2 text-center">${item.actividades}</td>
        <td class="px-2 py-2 text-right">${formatoNumero(item.horas, 2)}</td>
        <td class="px-2 py-2 text-right text-lg font-bold">
            ${item.carga !== null ? formatoNumero(item.carga, 4) : "—"}
        </td>
        <td class="px-2 py-2 text-center">${celdaCarpeta}</td>
    `;
    tr.querySelector("a")?.addEventListener("click", e => e.stopPropagation());
    return tr;
  }, 12);
}

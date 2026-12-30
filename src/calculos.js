import { CAMPOS } from "./config.js";
import {
  valorCampo,
  limpiarTexto,
  numero,
  normalizarEncabezado,
  clasificarFuncion,
  valorRealiza,
  filasConFuncion,
  valoresUnicos
} from "./utilidades.js";

/* Hereda los campos de instrumento a las filas siguientes y marca la función vigente */
export function reconstruirDatos(filas) {
  let archivoActual = "";
  let memoriaInstrumento = {};
  let funcionActual = "";
  const resultado = [];

  const heredables = [
    CAMPOS.sede,
    CAMPOS.dependencia,
    CAMPOS.grupo,
    CAMPOS.nivel,
    CAMPOS.naturaleza,
    CAMPOS.denominacion,
    CAMPOS.codigo,
    CAMPOS.grado,
    CAMPOS.dedicacion
  ];

  for (const fila of filas) {
    let archivo = limpiarTexto(valorCampo(fila, CAMPOS.archivo));

    if (archivo) {
      if (archivo !== archivoActual) {
        archivoActual = archivo;
        memoriaInstrumento = {};
        funcionActual = "";
      }
    } else {
      archivo = archivoActual;
    }

    if (!archivo) continue;

    fila.__ARCHIVO = archivo;

    for (const campo of heredables) {
      const candidatos = Array.isArray(campo) ? campo : [campo];
      let encontrado = "";

      for (const candidato of candidatos) {
        const clave = normalizarEncabezado(candidato);
        if (limpiarTexto(fila[clave])) {
          encontrado = fila[clave];
          memoriaInstrumento[clave] = fila[clave];
          break;
        }
      }

      if (!encontrado) {
        for (const candidato of candidatos) {
          const clave = normalizarEncabezado(candidato);
          if (memoriaInstrumento[clave]) {
            fila[clave] = memoriaInstrumento[clave];
          }
        }
      }
    }

    const funcion = limpiarTexto(valorCampo(fila, CAMPOS.funcion));
    if (funcion) {
      funcionActual = funcion;
    }

    fila.__FUNCION = funcionActual;
    resultado.push(fila);
  }

  return resultado;
}

/* Agrupa las filas por instrumento (archivo) y calcula sus totales */
export function obtenerInstrumentos(lista) {
  const grupos = new Map();

  lista.forEach(fila => {
    const archivo = limpiarTexto(fila.__ARCHIVO);
    if (!archivo) return;

    if (!grupos.has(archivo)) {
      grupos.set(archivo, []);
    }
    grupos.get(archivo).push(fila);
  });

  const instrumentos = [];

  grupos.forEach((filasInstrumento, archivo) => {
    const primeraFila = filasInstrumento[0];
    const funciones = new Set();
    let carga = null;
    let horas = 0;
    let actividades = 0;
    let esencialesTotal = 0;
    let esencialesRealizadas = 0;

    filasInstrumento.forEach(fila => {
      const funcion = limpiarTexto(fila.__FUNCION || valorCampo(fila, CAMPOS.funcion));
      if (funcion) funciones.add(funcion);

      if (limpiarTexto(valorCampo(fila, CAMPOS.funcion))) {
        if (clasificarFuncion(fila) === "Esencial") {
          esencialesTotal++;
          if (valorRealiza(fila) === "si") esencialesRealizadas++;
        }
      }

      const cargaFila = numero(valorCampo(fila, CAMPOS.carga));
      if (cargaFila !== 0) carga = cargaFila;

      horas += numero(valorCampo(fila, CAMPOS.horas));

      const producto = limpiarTexto(valorCampo(fila, CAMPOS.producto));
      if (producto) actividades++;
    });

    instrumentos.push({
      archivo,
      sede: limpiarTexto(valorCampo(primeraFila, CAMPOS.sede)),
      dependencia: limpiarTexto(valorCampo(primeraFila, CAMPOS.dependencia)),
      nivel: limpiarTexto(valorCampo(primeraFila, CAMPOS.nivel)),
      denominacion: limpiarTexto(valorCampo(primeraFila, CAMPOS.denominacion)),
      codigo: limpiarTexto(valorCampo(primeraFila, CAMPOS.codigo)),
      grado: limpiarTexto(valorCampo(primeraFila, CAMPOS.grado)),
      carga,
      horas,
      funciones,
      actividades,
      esencialesTotal,
      esencialesRealizadas
    });
  });

  return instrumentos;
}

/* Aplica los cuatro filtros a las filas */
export function filtrarDatos(datos, { sede, dependencia, nivel, instrumento }) {
  return datos.filter(fila => {
    const cumpleSede = !sede || limpiarTexto(valorCampo(fila, CAMPOS.sede)) === sede;
    const cumpleDependencia = !dependencia || limpiarTexto(valorCampo(fila, CAMPOS.dependencia)) === dependencia;
    const cumpleNivel = !nivel || limpiarTexto(valorCampo(fila, CAMPOS.nivel)) === nivel;
    const cumpleInstrumento = !instrumento || fila.__ARCHIVO === instrumento;

    return cumpleSede && cumpleDependencia && cumpleNivel && cumpleInstrumento;
  });
}

/* Opciones válidas para cada filtro, ignorando el filtro que el usuario acaba de cambiar.
   Devuelve { idDelSelect: [valores] } solo para los selects que deben repoblarse. */
export function calcularOpciones(datos, filtros, cambiado) {
  function subconjunto(ignorar) {
    return datos.filter(fila => {
      const okSede = ignorar === "sede" || !filtros.sede || limpiarTexto(valorCampo(fila, CAMPOS.sede)) === filtros.sede;
      const okDep = ignorar === "dependencia" || !filtros.dependencia || limpiarTexto(valorCampo(fila, CAMPOS.dependencia)) === filtros.dependencia;
      const okNivel = ignorar === "nivel" || !filtros.nivel || limpiarTexto(valorCampo(fila, CAMPOS.nivel)) === filtros.nivel;
      const okInst = ignorar === "instrumento" || !filtros.instrumento || fila.__ARCHIVO === filtros.instrumento;
      return okSede && okDep && okNivel && okInst;
    });
  }

  const opciones = {};

  if (cambiado !== "filtroSede") {
    opciones.filtroSede = valoresUnicos(subconjunto("sede").map(x => limpiarTexto(valorCampo(x, CAMPOS.sede))));
  }
  if (cambiado !== "filtroDependencia") {
    opciones.filtroDependencia = valoresUnicos(subconjunto("dependencia").map(x => limpiarTexto(valorCampo(x, CAMPOS.dependencia))));
  }
  if (cambiado !== "filtroNivel") {
    opciones.filtroNivel = valoresUnicos(subconjunto("nivel").map(x => limpiarTexto(valorCampo(x, CAMPOS.nivel))));
  }
  if (cambiado !== "filtroInstrumento") {
    opciones.filtroInstrumento = obtenerInstrumentos(subconjunto("instrumento")).map(x => x.archivo);
  }

  return opciones;
}

/* Indicadores de la parte superior del tablero */
export function calcularKPIs(datosFiltrados) {
  const instrumentos = obtenerInstrumentos(datosFiltrados);

  const cargas = instrumentos.map(x => x.carga).filter(x => x !== null && Number.isFinite(x));
  const promedioCarga = cargas.length ? cargas.reduce((a, b) => a + b, 0) / cargas.length : null;

  const funciones = instrumentos.reduce((total, x) => total + x.funciones.size, 0);

  const conFuncion = filasConFuncion(datosFiltrados);
  const esenciales = conFuncion.filter(fila => clasificarFuncion(fila) === "Esencial");
  const esencialesRealizadas = esenciales.filter(fila => valorRealiza(fila) === "si").length;
  const adicionalesRealizadas = conFuncion.filter(fila =>
    clasificarFuncion(fila) === "Adicional" && valorRealiza(fila) === "si"
  ).length;

  const actividades = datosFiltrados.filter(fila => limpiarTexto(valorCampo(fila, CAMPOS.producto))).length;

  const horas = datosFiltrados.reduce((total, fila) => {
    const valorHoras = numero(valorCampo(fila, CAMPOS.horas));
    return total + (valorHoras > 0 ? valorHoras : 0);
  }, 0);

  return {
    instrumentos: instrumentos.length,
    promedioCarga,
    funciones,
    esenciales: {
      total: esenciales.length,
      realizadas: esencialesRealizadas,
      adicionalesRealizadas
    },
    actividades,
    horas
  };
}

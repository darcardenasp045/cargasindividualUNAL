import { CAMPOS } from "./config.js";
import {
  valorCampo,
  limpiarTexto,
  numero,
  normalizarEncabezado,
  clasificarFuncion,
  valorRealiza,
  valoresUnicos,
  normalizarNivel,
  nivelesDeValor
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

/* Calcula una vez los valores que usan los filtros, los KPIs y las tablas.
   Así no se vuelven a limpiar los textos en cada cambio de filtro. */
export function prepararFilas(filas) {
  for (const fila of filas) {
    fila.__SEDE = limpiarTexto(valorCampo(fila, CAMPOS.sede));
    fila.__DEP = limpiarTexto(valorCampo(fila, CAMPOS.dependencia));
    fila.__NIVEL = normalizarNivel(valorCampo(fila, CAMPOS.nivel));
    fila.__NIVELES = nivelesDeValor(valorCampo(fila, CAMPOS.nivel));
    fila.__TIENE_FUNCION = limpiarTexto(valorCampo(fila, CAMPOS.funcion)) !== "";
    fila.__TIPO = clasificarFuncion(fila);
    fila.__REALIZA = valorRealiza(fila);
    fila.__PRODUCTO = limpiarTexto(valorCampo(fila, CAMPOS.producto)) !== "";
    fila.__HORAS = numero(valorCampo(fila, CAMPOS.horas));
    fila.__CARGA = numero(valorCampo(fila, CAMPOS.carga));
    fila.__CARPETA = limpiarTexto(valorCampo(fila, CAMPOS.carpeta));
  }
  return filas;
}

/* Agrupa las filas por instrumento (archivo) y calcula sus totales */
export function obtenerInstrumentos(lista) {
  const grupos = new Map();

  for (const fila of lista) {
    const archivo = fila.__ARCHIVO;
    if (!archivo) continue;

    let grupo = grupos.get(archivo);
    if (!grupo) {
      grupo = [];
      grupos.set(archivo, grupo);
    }
    grupo.push(fila);
  }

  const instrumentos = [];

  grupos.forEach((filasInstrumento, archivo) => {
    const primeraFila = filasInstrumento[0];
    const funciones = new Set();
    let carga = null;
    let horas = 0;
    let actividades = 0;
    let esencialesTotal = 0;
    let esencialesRealizadas = 0;
    let carpeta = "";

    for (const fila of filasInstrumento) {
      if (!carpeta && fila.__CARPETA) carpeta = fila.__CARPETA;
      if (fila.__FUNCION) funciones.add(fila.__FUNCION);

      if (fila.__TIENE_FUNCION && fila.__TIPO === "Esencial") {
        esencialesTotal++;
        if (fila.__REALIZA === "si") esencialesRealizadas++;
      }

      if (fila.__CARGA !== 0) carga = fila.__CARGA;
      horas += fila.__HORAS;
      if (fila.__PRODUCTO) actividades++;
    }

    instrumentos.push({
      archivo,
      sede: primeraFila.__SEDE,
      dependencia: primeraFila.__DEP,
      nivel: primeraFila.__NIVEL,
      denominacion: limpiarTexto(valorCampo(primeraFila, CAMPOS.denominacion)),
      codigo: limpiarTexto(valorCampo(primeraFila, CAMPOS.codigo)),
      grado: limpiarTexto(valorCampo(primeraFila, CAMPOS.grado)),
      carga,
      horas,
      funciones,
      actividades,
      esencialesTotal,
      esencialesRealizadas,
      carpeta
    });
  });

  return instrumentos;
}

/* Aplica los cuatro filtros a las filas */
export function filtrarDatos(datos, { sede, dependencia, nivel, instrumento }) {
  return datos.filter(fila =>
    (!sede || fila.__SEDE === sede) &&
    (!dependencia || fila.__DEP === dependencia) &&
    (!nivel || fila.__NIVELES.includes(nivel)) &&
    (!instrumento || fila.__ARCHIVO === instrumento)
  );
}

/* Opciones válidas para cada filtro, ignorando el filtro que el usuario acaba de cambiar.
   Devuelve { idDelSelect: [valores] } solo para los selects que deben repoblarse. */
export function calcularOpciones(datos, filtros, cambiado) {
  function subconjunto(ignorar) {
    return datos.filter(fila =>
      (ignorar === "sede" || !filtros.sede || fila.__SEDE === filtros.sede) &&
      (ignorar === "dependencia" || !filtros.dependencia || fila.__DEP === filtros.dependencia) &&
      (ignorar === "nivel" || !filtros.nivel || fila.__NIVELES.includes(filtros.nivel)) &&
      (ignorar === "instrumento" || !filtros.instrumento || fila.__ARCHIVO === filtros.instrumento)
    );
  }

  const opciones = {};

  if (cambiado !== "filtroSede") {
    opciones.filtroSede = valoresUnicos(subconjunto("sede").map(f => f.__SEDE));
  }
  if (cambiado !== "filtroDependencia") {
    opciones.filtroDependencia = valoresUnicos(subconjunto("dependencia").map(f => f.__DEP));
  }
  if (cambiado !== "filtroNivel") {
    opciones.filtroNivel = valoresUnicos(subconjunto("nivel").flatMap(f => f.__NIVELES));
  }
  if (cambiado !== "filtroInstrumento") {
    const archivos = new Set();
    for (const fila of subconjunto("instrumento")) {
      if (fila.__ARCHIVO) archivos.add(fila.__ARCHIVO);
    }
    opciones.filtroInstrumento = [...archivos];
  }

  return opciones;
}

/* Indicadores de la parte superior del tablero */
export function calcularKPIs(datosFiltrados) {
  const instrumentos = obtenerInstrumentos(datosFiltrados);

  const cargas = instrumentos.map(x => x.carga).filter(x => x !== null && Number.isFinite(x));
  const promedioCarga = cargas.length ? cargas.reduce((a, b) => a + b, 0) / cargas.length : null;

  const funciones = instrumentos.reduce((total, x) => total + x.funciones.size, 0);

  let totalEsenciales = 0;
  let esencialesRealizadas = 0;
  let adicionalesRealizadas = 0;
  let actividades = 0;
  let horas = 0;

  for (const fila of datosFiltrados) {
    if (fila.__TIENE_FUNCION) {
      if (fila.__TIPO === "Esencial") {
        totalEsenciales++;
        if (fila.__REALIZA === "si") esencialesRealizadas++;
      } else if (fila.__TIPO === "Adicional" && fila.__REALIZA === "si") {
        adicionalesRealizadas++;
      }
    }
    if (fila.__PRODUCTO) actividades++;
    if (fila.__HORAS > 0) horas += fila.__HORAS;
  }

  return {
    instrumentos: instrumentos.length,
    promedioCarga,
    funciones,
    esenciales: {
      total: totalEsenciales,
      realizadas: esencialesRealizadas,
      adicionalesRealizadas
    },
    actividades,
    horas
  };
}

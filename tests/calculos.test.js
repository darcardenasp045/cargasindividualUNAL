import { describe, it, expect } from "vitest";
import { procesarMatriz } from "../src/datos.js";
import { calcularKPIs, calcularOpciones, filtrarDatos, obtenerInstrumentos } from "../src/calculos.js";
import { clasificarFuncion, valorRealiza, numero, normalizarEncabezado, normalizarNivel, nivelesDeValor } from "../src/utilidades.js";
import { NO_DISPONIBLE } from "../src/config.js";

const columnas = [
  "ARCHIVO", "SEDE", "DEPENDENCIA", "DENOMINACION", "CODIGO", "GRADO",
  "DESCRIPCION DE FUNCIONES", "ES ESENCIAL?", "ES ADICIONAL?",
  "REALIZAS ESTA FUNCION SI/NO", "PRODUCTO", "INTERFACE",
  "NIVEL DE IMPACTO", "TOTAL PROMEDIO MES - HORAS HOMBRE POR ACTIVIDAD", "TOTAL CARGA"
];

// Dos instrumentos. El segundo hereda sede/dependencia del primero en sus filas siguientes.
const filas = [
  ["INST-1", "MANIZALES", "PUBLICACIONES", "TECNICO", "408", "1", "Funcion A", "SI", "", "SI", "Producto 1", "ERP", "ALTO", "10,5", "0,8"],
  ["", "", "", "", "", "", "", "", "", "", "Producto 2", "ERP", "BAJO", "2", ""],
  ["", "", "", "", "", "", "Funcion B", "", "SI", "NO", "", "", "", "", ""],
  ["INST-2", "BOGOTA", "SALUD", "ASESOR", "102", "4", "Funcion C", "SI", "", "", "Producto 3", "WEB", "ALTO", "4", "0,3"],
  ["", "", "", "", "", "", "Funcion D", "NO", "", "SI", "", "", "", "", ""]
];

const datos = procesarMatriz([columnas, ...filas]);

describe("normalizarEncabezado y utilidades", () => {
  it("quita acentos y mayúsculas", () => {
    expect(normalizarEncabezado("DESCRIPCIÓN DE FUNCIONES")).toBe("DESCRIPCION DE FUNCIONES");
  });

  it("convierte números con coma decimal", () => {
    expect(numero("0,762375")).toBeCloseTo(0.762375);
    expect(numero("1.234,5")).toBeCloseTo(1234.5);
    expect(numero("")).toBe(0);
  });
});

describe("clasificación de funciones", () => {
  it("marca esencial, adicional o no disponible", () => {
    const esencial = datos.find(f => f.__FUNCION === "Funcion A");
    const adicional = datos.find(f => f.__FUNCION === "Funcion B");
    const sinInfo = datos.find(f => f.__FUNCION === "Funcion D");
    expect(clasificarFuncion(esencial)).toBe("Esencial");
    expect(clasificarFuncion(adicional)).toBe("Adicional");
    expect(clasificarFuncion(sinInfo)).toBe(NO_DISPONIBLE);
  });

  it("valorRealiza devuelve si, no u otro", () => {
    const si = datos.find(f => f.__FUNCION === "Funcion A");
    const no = datos.find(f => f.__FUNCION === "Funcion B");
    const vacio = datos.find(f => f.__FUNCION === "Funcion C" && f.__ARCHIVO === "INST-2");
    expect(valorRealiza(si)).toBe("si");
    expect(valorRealiza(no)).toBe("no");
    expect(valorRealiza({ "REALIZAS ESTA FUNCION SI/NO": "" })).toBe("otro");
    expect(vacio).toBeDefined();
  });
});

describe("herencia de datos", () => {
  it("hereda sede y dependencia en las filas siguientes del mismo instrumento", () => {
    const filaHeredada = datos.find(f => f.__FUNCION === "Funcion B");
    expect(filaHeredada.__ARCHIVO).toBe("INST-1");
    expect(filaHeredada["SEDE"]).toBe("MANIZALES");
  });

  it("separa instrumentos distintos", () => {
    const instrumentos = obtenerInstrumentos(datos);
    expect(instrumentos.map(i => i.archivo).sort()).toEqual(["INST-1", "INST-2"]);
  });
});

describe("KPIs", () => {
  it("calcula esenciales realizadas, funciones, actividades y horas", () => {
    const k = calcularKPIs(datos);
    expect(k.instrumentos).toBe(2);
    // INST-1: Funcion A es esencial y se realiza (SI). INST-2: Funcion C es esencial pero no tiene REALIZA.
    expect(k.esenciales).toEqual({ total: 2, realizadas: 1, adicionalesRealizadas: 0 });
    expect(k.actividades).toBe(3);
    expect(k.horas).toBeCloseTo(16.5);
    expect(k.promedioCarga).toBeCloseTo((0.8 + 0.3) / 2);
  });

  it("devuelve promedio nulo y cero cuando no hay datos", () => {
    const k = calcularKPIs([]);
    expect(k.instrumentos).toBe(0);
    expect(k.promedioCarga).toBeNull();
    expect(k.esenciales.total).toBe(0);
  });
});

describe("filtros", () => {
  it("filtra por instrumento", () => {
    const resultado = filtrarDatos(datos, { sede: "", dependencia: "", nivel: "", instrumento: "INST-2" });
    expect(resultado.every(f => f.__ARCHIVO === "INST-2")).toBe(true);
  });

  it("calcula las opciones válidas sin el filtro que cambió", () => {
    const opciones = calcularOpciones(datos, { sede: "BOGOTA", dependencia: "", nivel: "", instrumento: "" }, "filtroSede");
    expect(opciones.filtroSede).toBeUndefined();
    expect(opciones.filtroDependencia).toEqual(["SALUD"]);
  });
});

describe("nivel jerárquico", () => {
  it("unifica mayúsculas, tildes y plurales", () => {
    expect(normalizarNivel("Técnico")).toBe("TECNICO");
    expect(normalizarNivel("TÉCNICOS")).toBe("TECNICO");
    expect(normalizarNivel("tecnico")).toBe("TECNICO");
    expect(normalizarNivel("ASESORES")).toBe("ASESOR");
    expect(normalizarNivel("Asistencial")).toBe("ASISTENCIAL");
    expect(normalizarNivel("ASISTENCIALES")).toBe("ASISTENCIAL");
  });

  it("mantiene separadas las categorías distintas", () => {
    expect(normalizarNivel("ASESORES Y PROFESIONALES")).toBe("ASESORES Y PROFESIONALES");
    expect(normalizarNivel("OPERATIVO")).toBe("OPERATIVO");
    expect(normalizarNivel("OPERARIO")).toBe("OPERARIO");
    expect(normalizarNivel("TRABAJADOR OFICIAL")).toBe("TRABAJADOR OFICIAL");
  });

  it("ASESORES Y PROFESIONALES cuenta como ASESOR y PROFESIONAL", () => {
    expect(nivelesDeValor("ASESORES Y PROFESIONALES")).toEqual(["ASESOR", "PROFESIONAL"]);
    expect(nivelesDeValor("Técnico")).toEqual(["TECNICO"]);
    expect(nivelesDeValor("")).toEqual([]);
  });

  it("vacío sigue vacío", () => {
    expect(normalizarNivel("")).toBe("");
    expect(normalizarNivel(null)).toBe("");
  });
});

/* Selector con buscador. Reemplaza a <select> para poder buscar dentro de listas largas.
   Los códigos numéricos al inicio de cada opción (por ejemplo "01.02.01 ...") se muestran
   en verde y con fuente monoespaciada, para distinguirlos del texto. */

const LIMITE_RESULTADOS = 300;

function normalizarBusqueda(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/* Separa el código inicial del resto del texto: "01.02 RECTORÍA" -> ["01.02", "RECTORÍA"] */
function separarCodigo(texto) {
  const coincidencia = /^([\d][\d.]*)\s+(.*)$/.exec(texto);
  return coincidencia ? [coincidencia[1], coincidencia[2]] : [null, texto];
}

export function crearCombobox(contenedor, { etiquetaTodas, alCambiar }) {
  let opciones = [];
  let valor = "";
  let resultados = [];
  let totalResultados = 0;
  let activo = -1;

  contenedor.classList.add("relative");
  contenedor.innerHTML = `
    <button type="button" class="combo-boton w-full border border-gray-300 rounded-lg p-2.5 mt-1 bg-white text-left flex items-center justify-between gap-2" aria-haspopup="listbox" aria-expanded="false">
      <span class="combo-texto truncate"></span>
      <span class="text-gray-400 text-xs shrink-0">▼</span>
    </button>
    <div class="combo-panel hidden absolute z-30 left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
      <div class="p-2 border-b border-gray-200">
        <input type="search" class="combo-buscar w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:border-[#006633]" placeholder="Buscar...">
      </div>
      <ul class="combo-lista max-h-72 overflow-y-auto py-1 text-sm" role="listbox"></ul>
      <p class="combo-nota px-3 py-2 text-xs text-gray-400 border-t border-gray-100 hidden"></p>
    </div>
  `;

  const boton = contenedor.querySelector(".combo-boton");
  const texto = contenedor.querySelector(".combo-texto");
  const panel = contenedor.querySelector(".combo-panel");
  const buscar = contenedor.querySelector(".combo-buscar");
  const lista = contenedor.querySelector(".combo-lista");
  const nota = contenedor.querySelector(".combo-nota");

  function pintarBoton() {
    texto.textContent = valor || etiquetaTodas;
  }

  function abrir() {
    panel.classList.remove("hidden");
    boton.setAttribute("aria-expanded", "true");
    buscar.value = "";
    filtrar();
    buscar.focus();
  }

  function cerrar() {
    panel.classList.add("hidden");
    boton.setAttribute("aria-expanded", "false");
  }

  function elegir(nuevo, emitir = true) {
    const cambio = nuevo !== valor;
    valor = nuevo;
    pintarBoton();
    cerrar();
    if (emitir && cambio && alCambiar) alCambiar(valor);
  }

  function pintarLista() {
    lista.innerHTML = "";
    activo = -1;

    const items = [{ valor: "", texto: etiquetaTodas }, ...resultados.map(v => ({ valor: v, texto: v }))];

    items.forEach((item, indice) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.dataset.indice = indice;
      li.dataset.valor = item.valor;
      li.className = "px-3 py-1.5 cursor-pointer flex gap-2 hover:bg-green-50";
      if (item.valor === valor) li.classList.add("bg-green-100", "font-semibold");

      if (item.valor === "") {
        li.textContent = item.texto;
      } else {
        const [codigo, resto] = separarCodigo(item.texto);
        if (codigo) {
          const span = document.createElement("span");
          span.className = "font-mono font-semibold text-[#006633] shrink-0";
          span.textContent = codigo;
          li.appendChild(span);
        }
        const nombre = document.createElement("span");
        nombre.className = "text-gray-800";
        nombre.textContent = resto;
        li.appendChild(nombre);
      }

      lista.appendChild(li);
    });

    if (totalResultados > LIMITE_RESULTADOS) {
      nota.textContent = `Mostrando ${LIMITE_RESULTADOS} de ${totalResultados} resultados. Escriba más texto para afinar la búsqueda.`;
      nota.classList.remove("hidden");
    } else {
      nota.classList.add("hidden");
    }
  }

  function filtrar() {
    const consulta = normalizarBusqueda(buscar.value.trim());
    const coincidencias = consulta
      ? opciones.filter(o => normalizarBusqueda(o).includes(consulta))
      : opciones;
    totalResultados = coincidencias.length;
    resultados = coincidencias.slice(0, LIMITE_RESULTADOS);
    pintarLista();
  }

  function marcar(indice) {
    const items = lista.querySelectorAll("li");
    if (!items.length) return;
    activo = (indice + items.length) % items.length;
    items.forEach((li, i) => li.classList.toggle("ring-2", i === activo));
    items[activo].scrollIntoView({ block: "nearest" });
  }

  boton.addEventListener("click", () => {
    if (panel.classList.contains("hidden")) abrir();
    else cerrar();
  });

  buscar.addEventListener("input", () => {
    filtrar();
    marcar(0);
  });

  buscar.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); marcar(activo + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); marcar(activo - 1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const li = lista.querySelectorAll("li")[activo];
      if (li) elegir(li.dataset.valor);
    } else if (e.key === "Escape") {
      cerrar();
      boton.focus();
    }
  });

  lista.addEventListener("click", e => {
    const li = e.target.closest("li");
    if (li) elegir(li.dataset.valor);
  });

  document.addEventListener("click", e => {
    if (!contenedor.contains(e.target)) cerrar();
  });

  pintarBoton();

  return {
    get valor() { return valor; },

    /* Reemplaza las opciones. Conserva el valor si sigue existiendo, si no lo borra. */
    setOpciones(nuevas, valorDeseado) {
      opciones = nuevas.filter(Boolean);
      valor = opciones.includes(valorDeseado) ? valorDeseado : "";
      pintarBoton();
    },

    /* Cambia el valor sin emitir el evento de cambio */
    setValor(nuevo) {
      valor = nuevo;
      pintarBoton();
    }
  };
}

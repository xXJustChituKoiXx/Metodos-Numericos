import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable,
    createChartCanvas
} from "../factories.js";
import { mostrarError, formatearNumero, renderizarGrafica } from "../auxiliares.js";
import { conectApi } from "../conection.js";

export function derivacion_2puntos_igualespaciada_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-d2pe", "main-section-d2pe");
    const inputDiv = createDiv("input-section-d2pe", "inputs-div");

    const titulo = document.createElement("h2");
    titulo.textContent = "Derivacion numerica: 2 puntos igualmente espaciados.";

    const labelModo = createLabel("label-modo-d2pe", "label-input", "select-modo-d2pe", "Modo de entrada:");
    const selectModo = document.createElement("select");
    selectModo.id = "select-modo-d2pe";
    selectModo.className = "input-text";

    [["puntos", "Tabla de puntos"], ["funcion", "Funcion f(x) y paso h"]].forEach(([valor, texto]) => {
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = texto;
        selectModo.appendChild(opcion);
    });

    // Modo puntos
    const divModoPuntos = createDiv("modo-puntos-d2pe", "modo-container");
    const labelPuntos = createLabel("label-puntos-d2pe", "label-input", "", "Ingrese los puntos equidistantes (x, y):");
    const contenedorPuntos = createDiv("contenedor-puntos-d2pe", "contenedor-filas");

    function actualizarBotonesEliminar() {
        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        filas.forEach((fila, index) => {
            const btnEliminar = fila.querySelector(".btn-eliminar-fila");
            btnEliminar.style.display = filas.length > 2 && index >= 2 ? "inline-block" : "none";
        });
    }

    function agregarFilaPuntos() {
        const filaDiv = createDiv("", "fila-punto");

        const inputX = createInput("", "input-text", "number", "Valor X");
        inputX.step = "any";
        const inputY = createInput("", "input-text", "number", "Valor Y");
        inputY.step = "any";

        const btnEliminar = createButton("btn-eliminar-fila btn-azul-eliminar", "X");
        btnEliminar.type = "button";
        btnEliminar.addEventListener("click", () => {
            filaDiv.remove();
            actualizarBotonesEliminar();
        });

        filaDiv.appendChild(inputX);
        filaDiv.appendChild(inputY);
        filaDiv.appendChild(btnEliminar);
        contenedorPuntos.appendChild(filaDiv);
        actualizarBotonesEliminar();
    }

    agregarFilaPuntos();
    agregarFilaPuntos();
    agregarFilaPuntos();

    const btnAgregar = createButton("send-button btn-azul", "+ Agregar Punto");
    btnAgregar.type = "button";
    btnAgregar.addEventListener("click", agregarFilaPuntos);

    const labelXNodo = createLabel("label-xnodo-d2pe", "label-input", "input-xnodo-d2pe", "Nodo donde derivar (opcional, por defecto el de en medio):");
    const inputXNodo = createInput("input-xnodo-d2pe", "input-number", "number", "Ej: 3");
    inputXNodo.step = "any";

    divModoPuntos.appendChild(labelPuntos);
    divModoPuntos.appendChild(contenedorPuntos);
    divModoPuntos.appendChild(btnAgregar);
    divModoPuntos.appendChild(labelXNodo);
    divModoPuntos.appendChild(inputXNodo);

    // Modo funcion
    const divModoFuncion = createDiv("modo-funcion-d2pe", "modo-container");
    const labelF = createLabel("label-f-d2pe", "label-input", "input-f-d2pe", "Funcion f(x):");
    const inputF = createInput("input-f-d2pe", "input-text", "text", "Ej: exp(x) o sin(x)");
    const labelX = createLabel("label-x-d2pe", "label-input", "input-x-d2pe", "Punto x:");
    const inputX = createInput("input-x-d2pe", "input-number", "number", "Ej: 1.0");
    inputX.step = "any";
    const labelH = createLabel("label-h-d2pe", "label-input", "input-h-d2pe", "Paso h:");
    const inputH = createInput("input-h-d2pe", "input-number", "number", "Ej: 0.01");
    inputH.step = "any";
    inputH.value = "0.01";

    [labelF, inputF, labelX, inputX, labelH, inputH].forEach((el) => divModoFuncion.appendChild(el));

    const errorMensaje = createSpan("error-d2pe", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    function actualizarVisibilidadModo() {
        errorMensaje.style.display = "none";
        divModoPuntos.style.display = selectModo.value === "puntos" ? "block" : "none";
        divModoFuncion.style.display = selectModo.value === "funcion" ? "block" : "none";
    }

    selectModo.addEventListener("change", actualizarVisibilidadModo);
    actualizarVisibilidadModo();

    [titulo, labelModo, selectModo, divModoPuntos, divModoFuncion, errorMensaje, buttonSend]
        .forEach((el) => inputDiv.appendChild(el));

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";
        let payload;

        if (selectModo.value === "puntos") {
            const puntos = [];

            for (const fila of contenedorPuntos.querySelectorAll(".fila-punto")) {
                const [campoX, campoY] = fila.querySelectorAll("input");
                const rawX = campoX.value.trim();
                const rawY = campoY.value.trim();

                if (rawX === "" || rawY === "") {
                    mostrarError(errorMensaje, "Complete todos los campos de x e y.");
                    return;
                }
                if (!isFinite(Number(rawX)) || !isFinite(Number(rawY))) {
                    mostrarError(errorMensaje, "Los valores deben ser numeros validos.");
                    return;
                }
                puntos.push([Number(rawX), Number(rawY)]);
            }

            const rawNodo = inputXNodo.value.trim();
            payload = { puntos: puntos, x: rawNodo === "" ? null : Number(rawNodo) };
        } else {
            const f = inputF.value.trim();
            const rawX = inputX.value.trim();
            const rawH = inputH.value.trim();

            if (f === "" || rawX === "" || rawH === "") {
                mostrarError(errorMensaje, "Complete funcion, punto x y paso h.");
                return;
            }
            if (Number(rawH) === 0) {
                mostrarError(errorMensaje, "El paso h debe ser distinto de 0.");
                return;
            }
            payload = { function: f, x: Number(rawX), h: Number(rawH) };
        }

        const respuesta = await conectApi(JSON.stringify(payload), "derivacion_2puntos_igualespaciada");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        derivacion_2puntos_igualespaciada_result(respuesta);
    });
}

function formatearCelda(valor) {
    if (valor === null || valor === undefined) return "—";
    return formatearNumero(valor);
}

function graficarTangente(data) {
    const nodos = [...data.puntos].sort((a, b) => a[0] - b[0]).map(([x, y]) => ({ x, y }));
    const x0 = data.x_evaluar;
    const y0 = nodos.find((p) => Math.abs(p.x - x0) < 1e-7).y;
    const tangente = [nodos[0].x, nodos[nodos.length - 1].x]
        .map((x) => ({ x, y: y0 + data.resultado * (x - x0) }));

    renderizarGrafica("derivacion2PuntosEspChart", [
        { label: "Nodos", data: nodos, type: "line", borderColor: "#3b82f6", backgroundColor: "#f57eb6", borderWidth: 2, fill: false, pointRadius: 6 },
        { label: `Tangente aproximada en x = ${formatearNumero(x0)}`, data: tangente, type: "line", borderColor: "#4ade80", borderWidth: 2, fill: false, pointRadius: 0 }
    ]);
}

function derivacion_2puntos_igualespaciada_result(data) {
    const article = document.querySelector("article");

    document.getElementById("result-section-d2pe")?.remove();
    document.getElementById("grafica-section-d2pe")?.remove();

    const section = createSection("result-section-d2pe", "main-section-d2pe section-resultados");
    const div = createDiv("result-div-d2pe", "inputs-div container-res");

    const titulo = document.createElement("h2");
    titulo.textContent = "Resultados";
    div.appendChild(titulo);

    if (!data.tabla || data.tabla.length === 0) {
        div.appendChild(createSpan("aviso-d2pe", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardInfo = createDiv("", "resultado-card");
    cardInfo.appendChild(createSpan(
        "res-d2pe",
        "resultado-texto",
        `f'(${formatearNumero(data.x_evaluar)}) ≈ ${formatearNumero(data.resultado)}   (h = ${formatearNumero(data.h)})`
    ));
    cardInfo.appendChild(createSpan("mensaje-d2pe", "resultado-texto", data.mensaje));
    div.appendChild(cardInfo);

    div.appendChild(createGenericTable(
        "tabla-d2pe",
        "tabla-iteraciones",
        ["#", "Formula", "f(a)", "f(b)", "f'(x)", "Error"],
        data.tabla,
        (valor, col) => (col === 0 || col === 1 || col === 5 ? valor : formatearCelda(valor))
    ));

    div.appendChild(createGenericTable(
        "tabla-nodos-d2pe",
        "tabla-iteraciones",
        ["i", "x(i)", "y(i)", "Progresiva", "Regresiva", "Central"],
        data.derivadas,
        (valor, col) => (col === 0 ? valor : formatearCelda(valor))
    ));

    const cardTaylor = createDiv("", "resultado-card");
    data.taylor.forEach((linea) => cardTaylor.appendChild(createSpan("", "resultado-texto", linea)));
    div.appendChild(cardTaylor);

    section.appendChild(div);
    article.appendChild(section);

    article.appendChild(createChartCanvas(
        "grafica-section-d2pe",
        "derivacion2PuntosEspChart",
        "Gráfica de nodos y tangente"
    ));
    graficarTangente(data);
}

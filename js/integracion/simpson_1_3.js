import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable,
    createChartCanvas,
    createSubscript
} from "../factories.js";
import {
    mostrarError,
    formatearNumero,
    renderizarGrafica
} from "../auxiliares.js";
import { conectApi, mensajeErrorApi } from "../conection.js";

const MIN_PUNTOS_S13 = 3;
const PASO_PUNTOS_S13 = 2;

function evaluarExpresionJS(expr, x) {
    const { sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, PI: pi, E: e } = Math;
    const f = new Function(
        "x", "sin", "cos", "tan", "asin", "acos", "atan", "exp", "log", "log10", "sqrt", "abs", "pi", "e", "sen", "ln",
        `return (${expr.replace(/\bmath\./g, "").replace(/\^/g, "**").replace(/(?<![A-Za-z\d.])(\d+(?:\.\d+)?)\s*(?=[A-Za-z(])/g, "$1*")});`
    );
    return Number(f(x, sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, pi, e, sin, log));
}

function graficarSimpson13(data, expr = "") {
    const nodos = Array.isArray(data.puntos)
        ? data.puntos.map(([x, y]) => ({ x: Number(x), y: Number(y) }))
        : [];

    const a = Number(data.a);
    const b = Number(data.b);
    if (!isFinite(a) || !isFinite(b) || a === b) return;

    const minX = Math.min(a, b);
    const maxX = Math.max(a, b);
    const datasets = [];

    if (expr) {
        const curva = [];
        for (let i = 0; i <= 120; i++) {
            const x = minX + (i * (maxX - minX)) / 120;
            const y = evaluarExpresionJS(expr, x);
            if (isFinite(y)) curva.push({ x, y });
        }
        datasets.push({
            label: `f(x) = ${expr}`,
            data: curva,
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        });
    } else if (nodos.length > 0) {
        datasets.push({
            label: "Tramo tabular",
            data: nodos,
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        });
    }

    if (nodos.length > 0) {
        datasets.push({
            label: "Nodos Simpson 1/3",
            data: nodos,
            type: "scatter",
            backgroundColor: "#f57eb6",
            pointRadius: 6
        });
    }

    const sectionGrafica = createChartCanvas(
        "grafica-section-s13",
        "simpson13Chart",
        "Gráfica y Nodos en [a, b]"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("simpson13Chart", datasets);
}

export function simpson_1_3_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-s13", "main-section-s13");
    const inputDiv = createDiv("input-section-s13", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Integración numérica: Simpson 1/3 (Simple y Compuesta)";

    const labelModo = createLabel("label-modo-s13", "label-input", "select-modo-s13", "Modo de entrada:");
    const selectModo = document.createElement("select");
    selectModo.id = "select-modo-s13";
    selectModo.className = "input-text";

    const optFuncion = document.createElement("option");
    optFuncion.value = "funcion";
    optFuncion.textContent = "Función f(x) en [a, b]";

    const optPuntos = document.createElement("option");
    optPuntos.value = "puntos";
    optPuntos.textContent = "Puntos (mínimo 3, de 2 en 2)";

    selectModo.appendChild(optFuncion);
    selectModo.appendChild(optPuntos);

    // Modo función
    const divModoFuncion = createDiv("modo-funcion-s13", "modo-container");
    const lF = createLabel("label-f-s13", "label-input", "input-f-s13", "Función f(x):");
    const iF = createInput("input-f-s13", "input-text", "text", "Ej: exp(x) o sin(x)");

    const lA = createLabel("label-a-s13", "label-input", "input-a-s13", "Límite inferior a:");
    const iA = createInput("input-a-s13", "input-number", "number", "Ej: 0");
    iA.step = "any";

    const lB = createLabel("label-b-s13", "label-input", "input-b-s13", "Límite superior b:");
    const iB = createInput("input-b-s13", "input-number", "number", "Ej: 2");
    iB.step = "any";

    const lN = createLabel("label-n-s13", "label-input", "input-n-s13", "Subintervalos n (par; 2 = simple):");
    const iN = createInput("input-n-s13", "input-number", "number", "Ej: 2 o 4");
    iN.step = "2";
    iN.min = "2";
    iN.value = "2";

    divModoFuncion.appendChild(lF);
    divModoFuncion.appendChild(iF);
    divModoFuncion.appendChild(lA);
    divModoFuncion.appendChild(iA);
    divModoFuncion.appendChild(lB);
    divModoFuncion.appendChild(iB);
    divModoFuncion.appendChild(lN);
    divModoFuncion.appendChild(iN);

    // Modo puntos (mínimo 3 puntos, agregando y quitando de 2 en 2)
    const divModoPuntos = createDiv("modo-puntos-s13", "modo-container");
    const labelPuntos = createLabel(
        "label-puntos-s13",
        "label-input",
        "",
        `Ingrese los puntos (x, y) — mínimo ${MIN_PUNTOS_S13}, de ${PASO_PUNTOS_S13} en ${PASO_PUNTOS_S13}:`
    );
    const contenedorPuntos = createDiv("contenedor-puntos-s13", "contenedor-filas");

    const btnAgregarBloque = createButton("btn-agregar-punto", "+ Agregar 2 Puntos");
    btnAgregarBloque.className = "send-button btn-azul";
    btnAgregarBloque.type = "button";

    function actualizarBotonesEliminar() {
        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        filas.forEach((fila, index) => {
            const btnEliminar = fila.querySelector(".btn-eliminar-fila");
            if (btnEliminar) {
                btnEliminar.style.visibility =
                    filas.length > MIN_PUNTOS_S13 && index >= MIN_PUNTOS_S13
                        ? "visible"
                        : "hidden";
            }
        });
    }

    function eliminarBloquePuntos(filaClickeada) {
        const filas = Array.from(contenedorPuntos.querySelectorAll(".fila-punto"));
        if (filas.length - PASO_PUNTOS_S13 < MIN_PUNTOS_S13) return;

        const idx = filas.indexOf(filaClickeada);
        if (idx === -1) return;

        // Eliminamos un bloque de 2 filas procurando mantenernos >= MIN_PUNTOS_S13
        const inicio = Math.max(
            MIN_PUNTOS_S13,
            Math.min(idx, filas.length - PASO_PUNTOS_S13)
        );
        for (let k = 0; k < PASO_PUNTOS_S13; k++) {
            if (filas[inicio + k]) {
                filas[inicio + k].remove();
            }
        }
        actualizarBotonesEliminar();
    }

    function agregarFilaPunto(valX = "", valY = "") {
        const filaDiv = createDiv("", "fila-punto");
        filaDiv.className = "fila-punto";

        const inputX = createInput("", "input-text", "number", "Valor X");
        inputX.value = valX;
        inputX.step = "any";

        const inputY = createInput("", "input-text", "number", "Valor Y");
        inputY.value = valY;
        inputY.step = "any";

        const btnEliminar = createButton("btn-eliminar-fila", "X");
        btnEliminar.className = "btn-eliminar-fila btn-azul-eliminar";
        btnEliminar.type = "button";

        btnEliminar.addEventListener("click", () => {
            eliminarBloquePuntos(filaDiv);
        });

        filaDiv.appendChild(inputX);
        filaDiv.appendChild(inputY);
        filaDiv.appendChild(btnEliminar);
        contenedorPuntos.appendChild(filaDiv);
        actualizarBotonesEliminar();
    }

    function agregarPuntos(cantidad) {
        for (let i = 0; i < cantidad; i++) {
            agregarFilaPunto();
        }
    }

    agregarPuntos(MIN_PUNTOS_S13);

    btnAgregarBloque.addEventListener("click", () => {
        agregarPuntos(PASO_PUNTOS_S13);
    });

    divModoPuntos.appendChild(labelPuntos);
    divModoPuntos.appendChild(contenedorPuntos);
    divModoPuntos.appendChild(btnAgregarBloque);

    const errorMensaje = createSpan("error-s13", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    function actualizarVisibilidadModo() {
        errorMensaje.style.display = "none";
        if (selectModo.value === "funcion") {
            divModoFuncion.style.display = "block";
            divModoPuntos.style.display = "none";
            contenedorPuntos.querySelectorAll("input").forEach((inp) => {
                inp.value = "";
            });
        } else {
            divModoFuncion.style.display = "none";
            divModoPuntos.style.display = "block";
            iF.value = "";
            iA.value = "";
            iB.value = "";
        }
    }

    selectModo.addEventListener("change", actualizarVisibilidadModo);
    actualizarVisibilidadModo();

    inputDiv.appendChild(h2);
    inputDiv.appendChild(labelModo);
    inputDiv.appendChild(selectModo);
    inputDiv.appendChild(divModoFuncion);
    inputDiv.appendChild(divModoPuntos);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";
        let payload = null;
        let exprFunc = "";

        if (selectModo.value === "funcion") {
            const f = iF.value.trim();
            const rawA = iA.value.trim();
            const rawB = iB.value.trim();
            const rawN = iN.value.trim();

            if (!f || rawA === "" || rawB === "" || rawN === "") {
                mostrarError(errorMensaje, "Complete función, límites a y b, y número de subintervalos n.");
                return;
            }

            const a = Number(rawA);
            const b = Number(rawB);
            const n = Number(rawN);

            if (!isFinite(a) || !isFinite(b) || !Number.isInteger(n)) {
                mostrarError(errorMensaje, "Ingrese valores numéricos válidos (n debe ser entero).");
                return;
            }
            if (a === b) {
                mostrarError(errorMensaje, "Los límites a y b no pueden ser iguales.");
                return;
            }
            if (n <= 0 || n % 2 !== 0) {
                mostrarError(errorMensaje, "El número de subintervalos n debe ser par y positivo.");
                return;
            }

            payload = { function: f, a, b, n };
            exprFunc = f;
        } else {
            const filas = contenedorPuntos.querySelectorAll(".fila-punto");
            const puntos = [];
            const vistasX = [];

            for (const fila of filas) {
                const inputs = fila.querySelectorAll("input");
                const rawX = inputs[0].value.trim();
                const rawY = inputs[1].value.trim();

                if (rawX === "" || rawY === "") {
                    mostrarError(errorMensaje, "Complete todos los pares (x, y) de los puntos.");
                    return;
                }

                const x = Number(rawX);
                const y = Number(rawY);

                if (!isFinite(x) || !isFinite(y)) {
                    mostrarError(errorMensaje, "Todos los valores de los puntos deben ser números válidos.");
                    return;
                }
                if (vistasX.includes(x)) {
                    mostrarError(errorMensaje, `El valor x = ${x} está repetido.`);
                    return;
                }

                vistasX.push(x);
                puntos.push([x, y]);
            }

            if (puntos.length < MIN_PUNTOS_S13 || (puntos.length - 1) % 2 !== 0) {
                mostrarError(
                    errorMensaje,
                    `Ingrese al menos ${MIN_PUNTOS_S13} puntos y en bloques de 2 (3, 5, 7...).`
                );
                return;
            }

            const ordenados = [...puntos].sort((p1, p2) => p1[0] - p2[0]);
            const nSub = ordenados.length - 1;
            const hs = [];
            for (let i = 0; i < nSub; i++) {
                hs.push(ordenados[i + 1][0] - ordenados[i][0]);
            }
            const hProm = hs.reduce((acc, v) => acc + v, 0) / hs.length;
            if (Math.abs(hProm) < 1e-12 || hs.some((h) => Math.abs(h - hProm) > 1e-7)) {
                mostrarError(errorMensaje, "Los nodos deben estar igualmente espaciados.");
                return;
            }

            payload = { puntos };
        }

        const respuesta = await conectApi(JSON.stringify(payload), "simpson_1_3");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        simpson_1_3_result(respuesta, exprFunc);
    });
}

function simpson_1_3_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-s13");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-s13");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-s13", "main-section-s13 section-resultados");
    const div = createDiv("result-div-s13", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-s13", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    const etiquetaTipo = data.tipo === "simple" ? "Simple" : "Compuesta";
    cardRes.appendChild(createLabel("", "", "", `Simpson 1/3 (${etiquetaTipo}, n = ${data.n}):`));
    cardRes.appendChild(createSpan(
        "res-s13",
        "resultado-texto",
        `∫[${formatearNumero(data.a)}, ${formatearNumero(data.b)}] f(x) dx ≈ ${formatearNumero(data.resultado)}   (h = ${formatearNumero(data.h)})`
    ));
    div.appendChild(cardRes);

    const hX0 = createSpan("", "", "x");
    hX0.appendChild(createSubscript("0"));

    const hX2 = createSpan("", "", "x");
    hX2.appendChild(createSubscript("2"));

    const headers = ["#", "Intervalo", hX0, hX2, "Integral", "Error"];
    const tabla = createGenericTable(
        "tabla-s13",
        "tabla-iteraciones",
        headers,
        data.tabla,
        (valor, indiceCol) => {
            if (indiceCol === 0 || indiceCol === 1 || indiceCol === 5) return valor;
            return formatearNumero(valor);
        }
    );
    div.appendChild(tabla);

    section.appendChild(div);
    article.appendChild(section);

    graficarSimpson13(data, exprFunc);
}
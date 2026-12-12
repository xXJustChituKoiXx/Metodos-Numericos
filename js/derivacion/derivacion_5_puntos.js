import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable,
    createPolynomial,
    createChartCanvas,
    renderizarGraficaMultiplesPolinomios
} from "../factories.js";
import {
    mostrarError,
    formatearNumero,
    renderizarGrafica
} from "../auxiliares.js";
import { conectApi, mensajeErrorApi } from "../conection.js";

function graficarFuncion5Puntos(data, expr) {
    const x2 = Number(data.x_evaluar);
    const h = Math.abs(Number(data.h)) || 0.01;
    if (!expr || !isFinite(x2)) return;

    const { sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, PI: pi, E: e } = Math;
    const f = new Function(
        "x", "sin", "cos", "tan", "asin", "acos", "atan", "exp", "log", "log10", "sqrt", "abs", "pi", "e", "sen", "ln",
        `return (${expr.replace(/\bmath\./g, "").replace(/\^/g, "**").replace(/(?<![A-Za-z\d.])(\d+(?:\.\d+)?)\s*(?=[A-Za-z(])/g, "$1*")});`
    );

    const radio = Math.max(h * 3.0, 0.5);
    const curva = [];
    for (let i = 0; i <= 120; i++) {
        const x = (x2 - radio) + (i * (2 * radio)) / 120;
        const y = Number(f(x, sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, pi, e, sin, log));
        if (isFinite(y)) curva.push({ x, y });
    }

    const nodos = Array.isArray(data.puntos)
        ? data.puntos.map(([x, y]) => ({ x, y }))
        : [];

    const sectionGrafica = createChartCanvas(
        "grafica-section-d5p",
        "derivacion5PuntosChart",
        "Gráfica de f(x) y Nodos (x-2h, x-h, x, x+h, x+2h)"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("derivacion5PuntosChart", [
        { label: `f(x) = ${expr}`, data: curva, type: "line", borderColor: "#3b82f6", borderWidth: 2, fill: false, pointRadius: 0 },
        { label: "Nodos (5 puntos)", data: nodos, type: "scatter", backgroundColor: "#f57eb6", pointRadius: 6 }
    ]);
}

export function derivacion_5puntos_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-d5p", "main-section-d5p");
    const inputDiv = createDiv("input-section-d5p", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Derivacion numerica: 5 puntos igualmente espaciados.";

    const labelModo = createLabel("label-modo-d5p", "label-input", "select-modo-d5p", "Modo de entrada:");
    const selectModo = document.createElement("select");
    selectModo.id = "select-modo-d5p";
    selectModo.className = "input-text";

    const optPuntos = document.createElement("option");
    optPuntos.value = "puntos";
    optPuntos.textContent = "5 Puntos (Lagrange)";

    const optFuncion = document.createElement("option");
    optFuncion.value = "funcion";
    optFuncion.textContent = "Funcion f(x) y paso h";

    selectModo.appendChild(optPuntos);
    selectModo.appendChild(optFuncion);

    const divModoPuntos = createDiv("modo-puntos-d5p", "modo-container");
    const labelPuntos = createLabel("label-puntos-d5p", "label-input", "", "Ingrese 5 puntos equidistantes (x0, x1, x2, x3, x4):");
    const contenedorPuntos = createDiv("contenedor-puntos-d5p", "contenedor-filas");

    for (let i = 0; i < 5; i++) {
        const filaDiv = createDiv("", "fila-punto");
        const inputX = createInput("", "input-text", "number", `x${i}`);
        inputX.step = "any";
        const inputY = createInput("", "input-text", "number", `y${i}`);
        inputY.step = "any";
        filaDiv.appendChild(inputX);
        filaDiv.appendChild(inputY);
        contenedorPuntos.appendChild(filaDiv);
    }

    const labelXEvals = createLabel("label-xeval-d5p", "label-input", "input-xeval-d5p", "Evaluar derivada en x (opcional, por defecto x2):");
    const inputXEvals = createInput("input-xeval-d5p", "input-number", "number", "Ej: 2.0");
    inputXEvals.step = "any";

    divModoPuntos.appendChild(labelPuntos);
    divModoPuntos.appendChild(contenedorPuntos);
    divModoPuntos.appendChild(labelXEvals);
    divModoPuntos.appendChild(inputXEvals);

    const divModoFuncion = createDiv("modo-funcion-d5p", "modo-container");
    const lF = createLabel("label-f-d5p", "label-input", "input-f-d5p", "Funcion f(x):");
    const iF = createInput("input-f-d5p", "input-text", "text", "Ej: exp(x) o sin(x)");

    const lX = createLabel("label-x-d5p", "label-input", "input-x-d5p", "Punto central x2:");
    const iX = createInput("input-x-d5p", "input-number", "number", "Ej: 1.0");
    iX.step = "any";

    const lH = createLabel("label-h-d5p", "label-input", "input-h-d5p", "Paso h:");
    const iH = createInput("input-h-d5p", "input-number", "number", "Ej: 0.01");
    iH.step = "any";
    iH.value = "0.01";

    divModoFuncion.appendChild(lF);
    divModoFuncion.appendChild(iF);
    divModoFuncion.appendChild(lX);
    divModoFuncion.appendChild(iX);
    divModoFuncion.appendChild(lH);
    divModoFuncion.appendChild(iH);

    const errorMensaje = createSpan("error-d5p", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    function actualizarVisibilidadModo() {
        errorMensaje.style.display = "none";
        if (selectModo.value === "puntos") {
            divModoPuntos.style.display = "block";
            divModoFuncion.style.display = "none";
            iF.value = "";
            iX.value = "";
        } else {
            divModoPuntos.style.display = "none";
            divModoFuncion.style.display = "block";
            inputXEvals.value = "";
            contenedorPuntos.querySelectorAll("input").forEach((inp) => {
                inp.value = "";
            });
        }
    }

    selectModo.addEventListener("change", actualizarVisibilidadModo);
    actualizarVisibilidadModo();

    inputDiv.appendChild(h2);
    inputDiv.appendChild(labelModo);
    inputDiv.appendChild(selectModo);
    inputDiv.appendChild(divModoPuntos);
    inputDiv.appendChild(divModoFuncion);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";
        const modoActual = selectModo.value;
        let payload = null;
        let exprFunc = "";

        if (modoActual === "puntos") {
            if (iF.value.trim() !== "") {
                mostrarError(errorMensaje, "Estas en modo Puntos: no debes ingresar funcion.");
                return;
            }

            const filas = contenedorPuntos.querySelectorAll(".fila-punto");
            const puntos = [];
            const vistasX = [];

            for (const fila of filas) {
                const inputs = fila.querySelectorAll("input");
                const rawX = inputs[0].value.trim();
                const rawY = inputs[1].value.trim();

                if (rawX === "" || rawY === "") {
                    mostrarError(errorMensaje, "Complete los valores (x, y) de los 5 puntos.");
                    return;
                }

                const valX = Number(rawX);
                const valY = Number(rawY);

                if (!isFinite(valX) || !isFinite(valY)) {
                    mostrarError(errorMensaje, "Los valores de los puntos deben ser numeros validos.");
                    return;
                }

                if (vistasX.includes(valX)) {
                    mostrarError(errorMensaje, `El valor x = ${valX} esta repetido.`);
                    return;
                }

                vistasX.push(valX);
                puntos.push([valX, valY]);
            }

            const ordenados = [...puntos].sort((a, b) => a[0] - b[0]);
            const hBase = ordenados[1][0] - ordenados[0][0];
            if (Math.abs(hBase) < 1e-12) {
                mostrarError(errorMensaje, "El paso h debe ser distinto de 0.");
                return;
            }
            for (let k = 1; k < 4; k++) {
                const hk = ordenados[k + 1][0] - ordenados[k][0];
                if (Math.abs(hk - hBase) > 1e-7) {
                    mostrarError(errorMensaje, "Los 5 puntos deben estar igualmente espaciados (h != 0).");
                    return;
                }
            }

            let xEvalNum = null;
            if (inputXEvals.value.trim() !== "") {
                xEvalNum = Number(inputXEvals.value);
                if (!isFinite(xEvalNum)) {
                    mostrarError(errorMensaje, "El valor de x a evaluar debe ser un numero valido.");
                    return;
                }
            }

            payload = { puntos: puntos, x: xEvalNum };
        } else if (modoActual === "funcion") {
            const f = iF.value.trim();
            const rawX = iX.value.trim();
            const rawH = iH.value.trim();

            if (f === "" || rawX === "" || rawH === "") {
                mostrarError(errorMensaje, "Complete funcion, punto x2 y paso h.");
                return;
            }

            const x = Number(rawX);
            const h = Number(rawH);

            if (!isFinite(x) || !isFinite(h)) {
                mostrarError(errorMensaje, "x y h deben ser numeros validos.");
                return;
            }

            if (h === 0) {
                mostrarError(errorMensaje, "El paso h debe ser distinto de 0.");
                return;
            }

            payload = { function: f, x: x, h: h };
            exprFunc = f;
        } else {
            mostrarError(errorMensaje, "Seleccione un modo valido (Puntos o Funcion).");
            return;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "derivacion_5_puntos");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        derivacion_5puntos_result(respuesta, exprFunc);
    });
}

function derivacion_5puntos_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-d5p");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-d5p");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-d5p", "main-section-d5p section-resultados");
    const div = createDiv("result-div-d5p", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-d5p", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    if (data.modo === "puntos") {
        const cardPoly = createDiv("", "resultado-card");
        cardPoly.appendChild(createLabel("", "", "", "Polinomio interpolante P4(x):"));
        cardPoly.appendChild(createPolynomial("polinomio-d5p", "resultado-polinomio", data.coeficientes || []));
        div.appendChild(cardPoly);

        const cardDeriv = createDiv("", "resultado-card");
        cardDeriv.appendChild(createLabel("", "", "", "Derivada P4'(x):"));
        cardDeriv.appendChild(createPolynomial("derivada-d5p", "resultado-polinomio", data.coeficientes_derivada || []));
        div.appendChild(cardDeriv);

        const cardEval = createDiv("", "resultado-card");
        cardEval.appendChild(createSpan(
            "res-puntos-d5p",
            "resultado-texto",
            `P4'(${formatearNumero(data.x_evaluar)}) = ${formatearNumero(data.resultado)}   (h = ${formatearNumero(data.h)})`
        ));
        div.appendChild(cardEval);
    } else {
        const cardDeriv = createDiv("", "resultado-card");
        cardDeriv.appendChild(createLabel("", "", "", "Derivada en nodo central f'(x2):"));
        cardDeriv.appendChild(createSpan(
            "central-d5p",
            "resultado-texto",
            `f'(${formatearNumero(data.x_evaluar)}) ≈ ${formatearNumero(data.resultado)}   (h = ${formatearNumero(data.h)})`
        ));
        div.appendChild(cardDeriv);
    }

    const headers = ["#", "Formula / Nodo", "x", "y", "f'(x)", "Error"];
    const tabla = createGenericTable(
        "tabla-d5p",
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

    if (data.modo === "puntos" && Array.isArray(data.coeficientes) && Array.isArray(data.puntos)) {
        const sectionGrafica = createChartCanvas(
            "grafica-section-d5p",
            "derivacion5PuntosChart",
            "Gráfica del Polinomio P4(x)"
        );
        article.appendChild(sectionGrafica);

        renderizarGraficaMultiplesPolinomios(
            "derivacion5PuntosChart",
            [data.coeficientes],
            [data.puntos]
        );
    } else {
        graficarFuncion5Puntos(data, exprFunc);
    }
}
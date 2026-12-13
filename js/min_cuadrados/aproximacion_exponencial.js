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

function graficarAproxExponencial(data) {
    const puntosOriginales = data.tabla.map(([i, x, y]) => ({ x: Number(x), y: Number(y) }));
    const curvaAjustada = data.curva.map(([x, y]) => ({ x: Number(x), y: Number(y) }));

    const sectionGrafica = createChartCanvas(
        "grafica-section-aprox-exp",
        "aproxExpChart",
        "Aproximación Exponencial — Curva ajustada"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("aproxExpChart", [
        {
            label: `Curva: ${data.funcion}`,
            data: curvaAjustada,
            type: "line",
            borderColor: "#10b981",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Puntos originales",
            data: puntosOriginales,
            type: "scatter",
            backgroundColor: "#f57eb6",
            pointRadius: 5
        }
    ]);
}

export function aproximacion_exponencial_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-aprox-exp", "main-section-aprox-exp");
    const inputDiv = createDiv("input-section-aprox-exp", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Regresión Exponencial (Mínimos Cuadrados)";

    const labelPuntos = createLabel("label-puntos-exp", "label-input", "", "Puntos (x, y) — y > 0:");
    const contenedorPuntos = createDiv("contenedor-puntos-exp", "contenedor-filas");
    contenedorPuntos.className = "contenedor-filas";

    const btnAgregar = createButton("btn-agregar-punto-exp", "+ Agregar Punto");
    btnAgregar.className = "send-button btn-azul";
    btnAgregar.type = "button";

    function agregarFilaPunto(x = "", y = "") {
        const fila = createDiv("", "fila-punto");
        fila.className = "fila-punto";

        const inputX = createInput("", "input-text", "number", "X");
        inputX.value = x;
        inputX.step = "any";

        const inputY = createInput("", "input-text", "number", "Y");
        inputY.value = y;
        inputY.step = "any";

        const btnEliminar = createButton("btn-eliminar-punto", "X");
        btnEliminar.type = "button";
        btnEliminar.className = "btn-azul-eliminar";
        btnEliminar.addEventListener("click", () => {
            if (contenedorPuntos.children.length > 2) fila.remove();
        });

        fila.appendChild(inputX);
        fila.appendChild(inputY);
        fila.appendChild(btnEliminar);
        contenedorPuntos.appendChild(fila);
    }

    agregarFilaPunto();
    agregarFilaPunto();
    agregarFilaPunto();

    btnAgregar.addEventListener("click", () => agregarFilaPunto());

    const labelEval = createLabel("label-eval-exp", "label-input", "input-eval-exp", "Evaluar en x (opcional):");
    const inputEval = createInput("input-eval-exp", "input-number", "number", "Ej: 2.5");
    inputEval.step = "any";

    const errorMensaje = createSpan("error-aprox-exp", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(h2);
    inputDiv.appendChild(labelPuntos);
    inputDiv.appendChild(contenedorPuntos);
    inputDiv.appendChild(btnAgregar);
    inputDiv.appendChild(labelEval);
    inputDiv.appendChild(inputEval);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        const puntos = [];
        let hayError = false;

        filas.forEach((fila) => {
            const inputs = fila.querySelectorAll("input");
            const rawX = inputs[0].value.trim();
            const rawY = inputs[1].value.trim();
            const x = Number(rawX);
            const y = Number(rawY);
            if (rawX === "" || rawY === "" || !isFinite(x) || !isFinite(y)) {
                mostrarError(errorMensaje, "Todos los puntos deben tener valores numéricos.");
                hayError = true;
                return;
            }
            if (y <= 0) {
                mostrarError(errorMensaje, "Para la regresión exponencial, todos los valores de y deben ser positivos.");
                hayError = true;
                return;
            }
            puntos.push([x, y]);
        });

        if (hayError) return;
        if (puntos.length < 2) {
            mostrarError(errorMensaje, "Se requieren al menos 2 puntos.");
            return;
        }

        const xEvalRaw = inputEval.value.trim();
        const payload = {
            puntos,
            x_evaluar: xEvalRaw === "" ? null : Number(xEvalRaw)
        };

        const respuesta = await conectApi(JSON.stringify(payload), "min_cuadrados/aproximacion_exponencial");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        aproximacion_exponencial_result(respuesta);
    });
}

export function aproximacion_exponencial_result(data) {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-aprox-exp");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-aprox-exp");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-aprox-exp", "main-section-aprox-exp section-resultados");
    const div = createDiv("result-div-aprox-exp", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados — Aproximación Exponencial";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0) {
        div.appendChild(createSpan("aviso-aprox-exp", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Función ajustada:"));
    cardRes.appendChild(createSpan(
        "res-aprox-exp",
        "resultado-texto",
        `y = ${data.funcion}`
    ));
    div.appendChild(cardRes);

    const cardCoef = createDiv("", "resultado-card");
    cardCoef.appendChild(createLabel("", "", "", "a:"));
    cardCoef.appendChild(createSpan("", "", formatearNumero(data.coeficientes.a)));
    cardCoef.appendChild(document.createElement("br"));
    cardCoef.appendChild(createLabel("", "", "", "b:"));
    cardCoef.appendChild(createSpan("", "", formatearNumero(data.coeficientes.b)));
    div.appendChild(cardCoef);

    const cardError = createDiv("", "resultado-card");
    cardError.appendChild(createLabel("", "", "", "SCE:"));
    cardError.appendChild(createSpan("", "", formatearNumero(data.error_cuadratico_total)));
    cardError.appendChild(document.createElement("br"));
    cardError.appendChild(createLabel("", "", "", "ECM:"));
    cardError.appendChild(createSpan("", "", formatearNumero(data.ecm)));
    div.appendChild(cardError);

    if (data.y_evaluar !== null && data.y_evaluar !== undefined) {
        const cardEval = createDiv("", "resultado-card");
        cardEval.appendChild(createLabel("", "", "", `y(${data.x_evaluar}) ≈`));
        cardEval.appendChild(createSpan("", "", formatearNumero(data.y_evaluar)));
        div.appendChild(cardEval);
    }

    const hXi = createSpan("", "", "x");
    hXi.appendChild(createSubscript("i"));
    const hYi = createSpan("", "", "y");
    hYi.appendChild(createSubscript("i"));

    const headers = ["i", hXi, hYi, "ŷ", "y - ŷ", "(y - ŷ)²"];
    const tabla = createGenericTable(
        "tabla-aprox-exp",
        "tabla-iteraciones",
        headers,
        data.tabla,
        (valor, indiceCol) => {
            if (indiceCol === 0) return valor;
            if (valor === null || valor === undefined) return "-";
            return formatearNumero(valor);
        }
    );
    div.appendChild(tabla);

    section.appendChild(div);
    article.appendChild(section);

    graficarAproxExponencial(data);
}
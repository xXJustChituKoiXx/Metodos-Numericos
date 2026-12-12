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
import {
    mostrarError,
    formatearNumero,
    renderizarGrafica
} from "../auxiliares.js";
import { conectApi, mensajeErrorApi } from "../conection.js";

function evaluarExpresionJS(expr, x) {
    const { sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, PI: pi, E: e } = Math;
    const f = new Function(
        "x", "sin", "cos", "tan", "asin", "acos", "atan", "exp", "log", "log10", "sqrt", "abs", "pi", "e", "sen", "ln",
        `return (${expr.replace(/\bmath\./g, "").replace(/\^/g, "**").replace(/(?<![A-Za-z\d.])(\d+(?:\.\d+)?)\s*(?=[A-Za-z(])/g, "$1*")});`
    );
    return Number(f(x, sin, cos, tan, asin, acos, atan, exp, log, log10, sqrt, abs, pi, e, sin, log));
}

function graficarCuadraturaAdaptativa(data, expr) {
    const a = Number(data.a);
    const b = Number(data.b);
    if (!expr || !isFinite(a) || !isFinite(b) || a === b) return;

    const minX = Math.min(a, b);
    const maxX = Math.max(a, b);
    const curva = [];

    for (let i = 0; i <= 160; i++) {
        const x = minX + (i * (maxX - minX)) / 160;
        const y = evaluarExpresionJS(expr, x);
        if (isFinite(y)) curva.push({ x, y });
    }

    const puntosSubintervalos = [];
    if (Array.isArray(data.tabla)) {
        data.tabla.forEach((fila) => {
            const xIni = Number(fila[2]);
            const xFin = Number(fila[3]);
            if (isFinite(xIni)) {
                const yIni = evaluarExpresionJS(expr, xIni);
                if (isFinite(yIni)) puntosSubintervalos.push({ x: xIni, y: yIni });
            }
            if (isFinite(xFin)) {
                const yFin = evaluarExpresionJS(expr, xFin);
                if (isFinite(yFin)) puntosSubintervalos.push({ x: xFin, y: yFin });
            }
        });
    }

    const sectionGrafica = createChartCanvas(
        "grafica-section-adapt",
        "cuadraturaAdaptativaChart",
        "Curva f(x) y Subintervalos Adaptativos"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("cuadraturaAdaptativaChart", [
        {
            label: `f(x) = ${expr}`,
            data: curva,
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Fronteras de subintervalos",
            data: puntosSubintervalos,
            type: "scatter",
            backgroundColor: "#10b981",
            pointRadius: 5
        }
    ]);
}

export function cuadratura_adaptativa_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-adapt", "main-section-adapt");
    const inputDiv = createDiv("input-section-adapt", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Integración numérica: Cuadratura Adaptativa";

    const lF = createLabel("label-f-adapt", "label-input", "input-f-adapt", "Función f(x):");
    const iF = createInput("input-f-adapt", "input-text", "text", "Ej: sin(1/x) o exp(-x^2)");

    const lA = createLabel("label-a-adapt", "label-input", "input-a-adapt", "Límite inferior a:");
    const iA = createInput("input-a-adapt", "input-number", "number", "Ej: 0.1");
    iA.step = "any";

    const lB = createLabel("label-b-adapt", "label-input", "input-b-adapt", "Límite superior b:");
    const iB = createInput("input-b-adapt", "input-number", "number", "Ej: 1");
    iB.step = "any";

    const lErr = createLabel("label-err-adapt", "label-input", "input-err-adapt", "Tolerancia (error_max):");
    const iErr = createInput("input-err-adapt", "input-number", "number", "Ej: 0.000001");
    iErr.step = "any";
    iErr.value = "0.000001";

    const lProf = createLabel("label-prof-adapt", "label-input", "input-prof-adapt", "Profundidad máxima:");
    const iProf = createInput("input-prof-adapt", "input-number", "number", "Ej: 20");
    iProf.step = "1";
    iProf.min = "1";
    iProf.value = "20";

    const errorMensaje = createSpan("error-adapt", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(h2);
    inputDiv.appendChild(lF);
    inputDiv.appendChild(iF);
    inputDiv.appendChild(lA);
    inputDiv.appendChild(iA);
    inputDiv.appendChild(lB);
    inputDiv.appendChild(iB);
    inputDiv.appendChild(lErr);
    inputDiv.appendChild(iErr);
    inputDiv.appendChild(lProf);
    inputDiv.appendChild(iProf);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const f = iF.value.trim();
        const rawA = iA.value.trim();
        const rawB = iB.value.trim();
        const rawErr = iErr.value.trim();
        const rawProf = iProf.value.trim();

        if (!f || rawA === "" || rawB === "" || rawErr === "" || rawProf === "") {
            mostrarError(errorMensaje, "Complete todos los campos requeridos.");
            return;
        }

        const a = Number(rawA);
        const b = Number(rawB);
        const errorMax = Number(rawErr);
        const maxProfundidad = Number(rawProf);

        if (!isFinite(a) || !isFinite(b) || !isFinite(errorMax) || !Number.isInteger(maxProfundidad)) {
            mostrarError(errorMensaje, "Verifique que los valores numéricos sean válidos.");
            return;
        }
        if (a === b) {
            mostrarError(errorMensaje, "Los límites a y b no pueden ser iguales.");
            return;
        }
        if (errorMax <= 0) {
            mostrarError(errorMensaje, "La tolerancia error_max debe ser mayor que 0.");
            return;
        }
        if (maxProfundidad < 1) {
            mostrarError(errorMensaje, "La profundidad máxima debe ser al menos 1.");
            return;
        }

        const payload = {
            function: f,
            a,
            b,
            error_max: errorMax,
            max_profundidad: maxProfundidad
        };

        const respuesta = await conectApi(JSON.stringify(payload), "cuadratura_adaptativa");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        cuadratura_adaptativa_result(respuesta, f);
    });
}

function cuadratura_adaptativa_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-adapt");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-adapt");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-adapt", "main-section-adapt section-resultados");
    const div = createDiv("result-div-adapt", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-adapt", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Integral aproximada:"));
    cardRes.appendChild(createSpan(
        "res-adapt",
        "resultado-texto",
        `∫[${formatearNumero(data.a)}, ${formatearNumero(data.b)}] f(x) dx ≈ ${formatearNumero(data.resultado)}`
    ));
    div.appendChild(cardRes);

    const cardStats = createDiv("", "resultado-card");
    cardStats.appendChild(createSpan(
        "stats-adapt",
        "resultado-texto",
        `Subintervalos aceptados: ${data.subintervalos_aceptados}  |  Error est.: ${formatearNumero(data.error_estimado)}  |  Prof. máx.: ${data.profundidad_maxima}`
    ));
    div.appendChild(cardStats);

    const headers = ["#", "Prof.", "a", "b", "Aprox.", "Error est.", "Estado"];
    const tabla = createGenericTable(
        "tabla-adapt",
        "tabla-iteraciones",
        headers,
        data.tabla,
        (valor, indiceCol) => {
            if (indiceCol === 0 || indiceCol === 1 || indiceCol === 6) return valor;
            return formatearNumero(valor);
        }
    );
    div.appendChild(tabla);

    section.appendChild(div);
    article.appendChild(section);

    graficarCuadraturaAdaptativa(data, exprFunc);
}
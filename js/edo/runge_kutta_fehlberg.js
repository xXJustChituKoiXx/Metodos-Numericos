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
import { conectApi } from "../conection.js";

function graficarTrayectoriaRkf45(data, exprFunc) {
    const puntos = Array.isArray(data.t)
        ? data.t.map((t, i) => ({ x: Number(t), y: Number(data.y[i]) }))
        : [];

    if (puntos.length === 0) return;

    const sectionGrafica = createChartCanvas(
        "grafica-section-rkf45",
        "rkf45Chart",
        "Trayectoria Adaptativa — Runge-Kutta-Fehlberg (RKF45)"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("rkf45Chart", [
        {
            label: exprFunc ? `RKF45: ${exprFunc}` : "RKF45",
            data: puntos,
            type: "line",
            borderColor: "#14b8a6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Nodos calculados",
            data: puntos,
            type: "scatter",
            backgroundColor: "#f57eb6",
            pointRadius: 5
        }
    ]);
}

export function runge_kutta_fehlberg_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-rkf45", "main-section-rkf45");
    const inputDiv = createDiv("input-section-rkf45", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Ecuaciones Diferenciales: Runge-Kutta-Fehlberg (RKF45)";

    const lF = createLabel("label-f-rkf45", "label-input", "input-f-rkf45", "EDO dy/dx = f(x, y):");
    const iF = createInput("input-f-rkf45", "input-text", "text", "Ej: x + y");

    const lX0 = createLabel("label-x0-rkf45", "label-input", "input-x0-rkf45", "Valor inicial x0:");
    const iX0 = createInput("input-x0-rkf45", "input-number", "number", "Ej: 0");
    iX0.step = "any";

    const lY0 = createLabel("label-y0-rkf45", "label-input", "input-y0-rkf45", "Valor inicial y0:");
    const iY0 = createInput("input-y0-rkf45", "input-number", "number", "Ej: 1");
    iY0.step = "any";

    const lXf = createLabel("label-xf-rkf45", "label-input", "input-xf-rkf45", "Valor final xf:");
    const iXf = createInput("input-xf-rkf45", "input-number", "number", "Ej: 2");
    iXf.step = "any";

    const lHInicial = createLabel("label-h-inicial-rkf45", "label-input", "input-h-inicial-rkf45", "h inicial (opcional):");
    const iHInicial = createInput("input-h-inicial-rkf45", "input-number", "number", "Ej: 0.1");
    iHInicial.step = "any";

    const lTol = createLabel("label-tol-rkf45", "label-input", "input-tol-rkf45", "Tolerancia:");
    const iTol = createInput("input-tol-rkf45", "input-number", "number", "Ej: 1e-6");
    iTol.step = "any";
    iTol.value = "0.000001";

    const errorMensaje = createSpan("error-rkf45", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(h2);
    inputDiv.appendChild(lF);
    inputDiv.appendChild(iF);
    inputDiv.appendChild(lX0);
    inputDiv.appendChild(iX0);
    inputDiv.appendChild(lY0);
    inputDiv.appendChild(iY0);
    inputDiv.appendChild(lXf);
    inputDiv.appendChild(iXf);
    inputDiv.appendChild(lHInicial);
    inputDiv.appendChild(iHInicial);
    inputDiv.appendChild(lTol);
    inputDiv.appendChild(iTol);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const expr = iF.value.trim();
        const rawX0 = iX0.value.trim();
        const rawY0 = iY0.value.trim();
        const rawXf = iXf.value.trim();
        const rawHInicial = iHInicial.value.trim();
        const rawTol = iTol.value.trim();

        if (!expr || rawX0 === "" || rawY0 === "" || rawXf === "" || rawTol === "") {
            mostrarError(errorMensaje, "Complete los campos obligatorios (f, x0, y0, xf, tolerancia).");
            return;
        }

        const x0 = Number(rawX0);
        const y0 = Number(rawY0);
        const xf = Number(rawXf);
        const tol = Number(rawTol);

        if (!isFinite(x0) || !isFinite(y0) || !isFinite(xf) || !isFinite(tol) || tol <= 0) {
            mostrarError(errorMensaje, "Ingrese valores numéricos válidos y una tolerancia > 0.");
            return;
        }

        if (x0 === xf) {
            mostrarError(errorMensaje, "x0 y xf deben ser distintos.");
            return;
        }

        const payload = { function: expr, x0, y0, xf, tol };

        if (rawHInicial !== "") {
            const hInicial = Number(rawHInicial);
            if (!isFinite(hInicial) || hInicial === 0) {
                mostrarError(errorMensaje, "El h inicial debe ser un número distinto de 0.");
                return;
            }
            payload.h_inicial = hInicial;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "ecuaciones_diferenciales/runge_kutta_fehlberg");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        runge_kutta_fehlberg_result(respuesta, expr);
    });
}

export function runge_kutta_fehlberg_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-rkf45");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-rkf45");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-rkf45", "main-section-rkf45 section-resultados");
    const div = createDiv("result-div-rkf45", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados — Runge-Kutta-Fehlberg (RKF45)";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-rkf45", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Aproximación final:"));
    cardRes.appendChild(createSpan(
        "res-rkf45",
        "resultado-texto",
        `y(${formatearNumero(data.xf)}) ≈ ${formatearNumero(data.resultado)}   (Tol = ${formatearNumero(data.tol)}, pasos aceptados = ${data.t.length - 1})`
    ));
    div.appendChild(cardRes);

    const hXi = createSpan("", "", "x");
    hXi.appendChild(createSubscript("i"));
    const hYi = createSpan("", "", "y");
    hYi.appendChild(createSubscript("i"));

    // La tabla devuelve [#, t, y, h, error, y_new]
    const headers = ["#", hXi, hYi, "h", "Error", "y nuevo"];
    const tabla = createGenericTable(
        "tabla-rkf45",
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

    graficarTrayectoriaRkf45(data, exprFunc);
}
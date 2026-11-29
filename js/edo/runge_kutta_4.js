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

function graficarTrayectoriaRk4(data, exprFunc) {
    const puntos = Array.isArray(data.puntos)
        ? data.puntos.map(([x, y]) => ({ x: Number(x), y: Number(y) }))
        : [];

    if (puntos.length === 0) return;

    const sectionGrafica = createChartCanvas(
        "grafica-section-rk4",
        "rk4Chart",
        "Trayectoria Aproximada — Runge-Kutta 4"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("rk4Chart", [
        {
            label: exprFunc ? `RK4: ${exprFunc}` : "RK4",
            data: puntos,
            type: "line",
            borderColor: "#3b82f6",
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

export function runge_kutta_4_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-rk4", "main-section-rk4");
    const inputDiv = createDiv("input-section-rk4", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Ecuaciones Diferenciales: Runge-Kutta de 4to Orden (RK4)";

    const lF = createLabel("label-f-rk4", "label-input", "input-f-rk4", "EDO dy/dx = f(x, y):");
    const iF = createInput("input-f-rk4", "input-text", "text", "Ej: x + y o -2*x*y");

    const lX0 = createLabel("label-x0-rk4", "label-input", "input-x0-rk4", "Valor inicial x0:");
    const iX0 = createInput("input-x0-rk4", "input-number", "number", "Ej: 0");
    iX0.step = "any";

    const lY0 = createLabel("label-y0-rk4", "label-input", "input-y0-rk4", "Valor inicial y0:");
    const iY0 = createInput("input-y0-rk4", "input-number", "number", "Ej: 1");
    iY0.step = "any";

    const lXf = createLabel("label-xf-rk4", "label-input", "input-xf-rk4", "Valor final xf:");
    const iXf = createInput("input-xf-rk4", "input-number", "number", "Ej: 2");
    iXf.step = "any";

    const lModoPaso = createLabel("label-paso-modo-rk4", "label-input", "select-paso-modo-rk4", "Definir paso por:");
    const selectPasoModo = document.createElement("select");
    selectPasoModo.id = "select-paso-modo-rk4";
    selectPasoModo.className = "input-text";

    const optH = document.createElement("option");
    optH.value = "h";
    optH.textContent = "Tamaño de paso (h)";

    const optN = document.createElement("option");
    optN.value = "n";
    optN.textContent = "Número de pasos (n)";

    selectPasoModo.appendChild(optH);
    selectPasoModo.appendChild(optN);

    const lPaso = createLabel("label-paso-rk4", "label-input", "input-paso-rk4", "Paso h:");
    const iPaso = createInput("input-paso-rk4", "input-number", "number", "Ej: 0.1");
    iPaso.step = "any";
    iPaso.value = "0.1";

    selectPasoModo.addEventListener("change", () => {
        if (selectPasoModo.value === "h") {
            lPaso.textContent = "Paso h:";
            iPaso.placeholder = "Ej: 0.1";
            iPaso.step = "any";
            iPaso.value = "0.1";
        } else {
            lPaso.textContent = "Número de pasos n:";
            iPaso.placeholder = "Ej: 10";
            iPaso.step = "1";
            iPaso.value = "10";
        }
    });

    const errorMensaje = createSpan("error-rk4", "error-message", "");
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
    inputDiv.appendChild(lModoPaso);
    inputDiv.appendChild(selectPasoModo);
    inputDiv.appendChild(lPaso);
    inputDiv.appendChild(iPaso);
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
        const rawPaso = iPaso.value.trim();

        if (!expr || rawX0 === "" || rawY0 === "" || rawXf === "" || rawPaso === "") {
            mostrarError(errorMensaje, "Complete todos los campos de la EDO.");
            return;
        }

        const x0 = Number(rawX0);
        const y0 = Number(rawY0);
        const xf = Number(rawXf);
        const pasoVal = Number(rawPaso);

        if (!isFinite(x0) || !isFinite(y0) || !isFinite(xf) || !isFinite(pasoVal)) {
            mostrarError(errorMensaje, "Ingrese valores numéricos válidos.");
            return;
        }

        if (x0 === xf) {
            mostrarError(errorMensaje, "x0 y xf deben ser distintos.");
            return;
        }

        const payload = { function: expr, x0, y0, xf };

        if (selectPasoModo.value === "h") {
            if (pasoVal === 0) {
                mostrarError(errorMensaje, "El paso h debe ser distinto de 0.");
                return;
            }
            if ((xf - x0) * pasoVal < 0) {
                mostrarError(errorMensaje, "El signo de h no coincide con la dirección de x0 a xf.");
                return;
            }
            payload.h = pasoVal;
        } else {
            if (!Number.isInteger(pasoVal) || pasoVal < 1) {
                mostrarError(errorMensaje, "El número de pasos n debe ser un entero mayor o igual a 1.");
                return;
            }
            payload.n = pasoVal;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "runge_kutta_4");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        runge_kutta_4_result(respuesta, expr);
    });
}

export function runge_kutta_4_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-rk4");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-rk4");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-rk4", "main-section-rk4 section-resultados");
    const div = createDiv("result-div-rk4", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-rk4", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Aproximación final:"));
    cardRes.appendChild(createSpan(
        "res-rk4",
        "resultado-texto",
        `y(${formatearNumero(data.xf)}) ≈ ${formatearNumero(data.resultado)}   (n = ${data.n}, h = ${formatearNumero(data.h)})`
    ));
    div.appendChild(cardRes);

    const hXi = createSpan("", "", "x");
    hXi.appendChild(createSubscript("i"));

    const hYi = createSpan("", "", "y");
    hYi.appendChild(createSubscript("i"));

    const headers = ["Paso", hXi, hYi, "k1", "k2", "k3", "k4", "h"];
    const tabla = createGenericTable(
        "tabla-rk4",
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

    graficarTrayectoriaRk4(data, exprFunc);
}
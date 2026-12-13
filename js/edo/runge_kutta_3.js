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

function graficarTrayectoriaRk3(data, exprFunc) {
    const puntos = Array.isArray(data.puntos)
        ? data.puntos.map(([x, y]) => ({ x: Number(x), y: Number(y) }))
        : [];

    if (puntos.length === 0) return;

    const sectionGrafica = createChartCanvas(
        "grafica-section-rk3",
        "rk3Chart",
        "Trayectoria Aproximada — Runge-Kutta 3"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("rk3Chart", [
        {
            label: exprFunc ? `RK3: ${exprFunc}` : "RK3",
            data: puntos,
            type: "line",
            borderColor: "#f59e0b",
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

export function runge_kutta_3_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-rk3", "main-section-rk3");
    const inputDiv = createDiv("input-section-rk3", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Ecuaciones Diferenciales: Runge-Kutta de 3er Orden (RK3)";

    const lF = createLabel("label-f-rk3", "label-input", "input-f-rk3", "EDO dy/dx = f(x, y):");
    const iF = createInput("input-f-rk3", "input-text", "text", "Ej: x + y");

    const lX0 = createLabel("label-x0-rk3", "label-input", "input-x0-rk3", "Valor inicial x0:");
    const iX0 = createInput("input-x0-rk3", "input-number", "number", "Ej: 0");
    iX0.step = "any";

    const lY0 = createLabel("label-y0-rk3", "label-input", "input-y0-rk3", "Valor inicial y0:");
    const iY0 = createInput("input-y0-rk3", "input-number", "number", "Ej: 1");
    iY0.step = "any";

    const lXf = createLabel("label-xf-rk3", "label-input", "input-xf-rk3", "Valor final xf:");
    const iXf = createInput("input-xf-rk3", "input-number", "number", "Ej: 2");
    iXf.step = "any";

    const lModoPaso = createLabel("label-paso-modo-rk3", "label-input", "select-paso-modo-rk3", "Definir paso por:");
    const selectPasoModo = document.createElement("select");
    selectPasoModo.id = "select-paso-modo-rk3";
    selectPasoModo.className = "input-text";

    const optH = document.createElement("option");
    optH.value = "h";
    optH.textContent = "Tamaño de paso (h)";
    const optN = document.createElement("option");
    optN.value = "n";
    optN.textContent = "Número de pasos (n)";

    selectPasoModo.appendChild(optH);
    selectPasoModo.appendChild(optN);

    const lPaso = createLabel("label-paso-rk3", "label-input", "input-paso-rk3", "Paso h:");
    const iPaso = createInput("input-paso-rk3", "input-number", "number", "Ej: 0.1");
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

    const errorMensaje = createSpan("error-rk3", "error-message", "");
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
                mostrarError(errorMensaje, "El número de pasos n debe ser un entero ≥ 1.");
                return;
            }
            payload.n = pasoVal;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "ecuaciones_diferenciales/runge_kutta_3");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        runge_kutta_3_result(respuesta, expr);
    });
}

export function runge_kutta_3_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-rk3");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-rk3");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-rk3", "main-section-rk3 section-resultados");
    const div = createDiv("result-div-rk3", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados — Runge-Kutta 3";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-rk3", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Aproximación final:"));
    cardRes.appendChild(createSpan(
        "res-rk3",
        "resultado-texto",
        `y(${formatearNumero(data.xf)}) ≈ ${formatearNumero(data.resultado)}   (n = ${data.n}, h = ${formatearNumero(data.h)})`
    ));
    div.appendChild(cardRes);

    const hXi = createSpan("", "", "x");
    hXi.appendChild(createSubscript("i"));
    const hYi = createSpan("", "", "y");
    hYi.appendChild(createSubscript("i"));

    const headers = ["Paso", hXi, hYi, "k1", "k2", "k3", "h", "y nuevo"];
    const tabla = createGenericTable(
        "tabla-rk3",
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

    graficarTrayectoriaRk3(data, exprFunc);
}
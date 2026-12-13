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

function graficarTrayectoriaTaylor(data, exprFunc) {
    const puntos = Array.isArray(data.t)
        ? data.t.map((t, i) => ({ x: Number(t), y: Number(data.y[i]) }))
        : [];

    if (puntos.length === 0) return;

    const sectionGrafica = createChartCanvas(
        "grafica-section-taylor",
        "taylorChart",
        "Trayectoria Aproximada — Taylor de Orden n"
    );
    document.querySelector("article").appendChild(sectionGrafica);

    renderizarGrafica("taylorChart", [
        {
            label: exprFunc ? `Taylor: ${exprFunc}` : "Taylor",
            data: puntos,
            type: "line",
            borderColor: "#8b5cf6",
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

export function taylor_orden_n_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-taylor", "main-section-taylor");
    const inputDiv = createDiv("input-section-taylor", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Ecuaciones Diferenciales: Taylor de Orden n";

    const lF = createLabel("label-f-taylor", "label-input", "input-f-taylor", "EDO dy/dx = f(x, y):");
    const iF = createInput("input-f-taylor", "input-text", "text", "Ej: x + y");

    const lX0 = createLabel("label-x0-taylor", "label-input", "input-x0-taylor", "Valor inicial x0:");
    const iX0 = createInput("input-x0-taylor", "input-number", "number", "Ej: 0");
    iX0.step = "any";

    const lY0 = createLabel("label-y0-taylor", "label-input", "input-y0-taylor", "Valor inicial y0:");
    const iY0 = createInput("input-y0-taylor", "input-number", "number", "Ej: 1");
    iY0.step = "any";

    const lXf = createLabel("label-xf-taylor", "label-input", "input-xf-taylor", "Valor final xf:");
    const iXf = createInput("input-xf-taylor", "input-number", "number", "Ej: 2");
    iXf.step = "any";

    // Modo de paso (h o n)
    const lModoPaso = createLabel("label-paso-modo-taylor", "label-input", "select-paso-modo-taylor", "Definir paso por:");
    const selectPasoModo = document.createElement("select");
    selectPasoModo.id = "select-paso-modo-taylor";
    selectPasoModo.className = "input-text";

    const optH = document.createElement("option");
    optH.value = "h";
    optH.textContent = "Tamaño de paso (h)";
    const optN = document.createElement("option");
    optN.value = "n";
    optN.textContent = "Número de pasos (n)";

    selectPasoModo.appendChild(optH);
    selectPasoModo.appendChild(optN);

    const lPaso = createLabel("label-paso-taylor", "label-input", "input-paso-taylor", "Paso h:");
    const iPaso = createInput("input-paso-taylor", "input-number", "number", "Ej: 0.1");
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

    // Orden de Taylor
    const lOrden = createLabel("label-orden-taylor", "label-input", "input-orden-taylor", "Orden de Taylor (n):");
    const iOrden = createInput("input-orden-taylor", "input-number", "number", "Ej: 2");
    iOrden.min = "1";
    iOrden.step = "1";
    iOrden.value = "2";

    const errorMensaje = createSpan("error-taylor", "error-message", "");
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
    inputDiv.appendChild(lOrden);
    inputDiv.appendChild(iOrden);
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
        const rawOrden = iOrden.value.trim();

        if (!expr || rawX0 === "" || rawY0 === "" || rawXf === "" || rawPaso === "" || rawOrden === "") {
            mostrarError(errorMensaje, "Complete todos los campos.");
            return;
        }

        const x0 = Number(rawX0);
        const y0 = Number(rawY0);
        const xf = Number(rawXf);
        const pasoVal = Number(rawPaso);
        const orden = parseInt(rawOrden, 10);

        if (!isFinite(x0) || !isFinite(y0) || !isFinite(xf) || !isFinite(pasoVal) || !Number.isInteger(orden) || orden < 1) {
            mostrarError(errorMensaje, "Ingrese valores numéricos válidos y un orden entero ≥ 1.");
            return;
        }

        if (x0 === xf) {
            mostrarError(errorMensaje, "x0 y xf deben ser distintos.");
            return;
        }

        const payload = { function: expr, x0, y0, xf, orden };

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

        const respuesta = await conectApi(JSON.stringify(payload), "ecuaciones_diferenciales/taylor_orden_n");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        taylor_orden_n_result(respuesta, expr);
    });
}

export function taylor_orden_n_result(data, exprFunc = "") {
    const article = document.querySelector("article");

    const anteriorRes = document.getElementById("result-section-taylor");
    if (anteriorRes) anteriorRes.remove();

    const anteriorGraf = document.getElementById("grafica-section-taylor");
    if (anteriorGraf) anteriorGraf.remove();

    const section = createSection("result-section-taylor", "main-section-taylor section-resultados");
    const div = createDiv("result-div-taylor", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados — Taylor de Orden n";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || data.resultado === null || data.resultado === undefined) {
        div.appendChild(createSpan("aviso-taylor", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", "Aproximación final:"));
    cardRes.appendChild(createSpan(
        "res-taylor",
        "resultado-texto",
        `y(${formatearNumero(data.xf)}) ≈ ${formatearNumero(data.resultado)}   (Orden = ${data.orden})`
    ));
    div.appendChild(cardRes);

    const hXi = createSpan("", "", "x");
    hXi.appendChild(createSubscript("i"));
    const hYi = createSpan("", "", "y");
    hYi.appendChild(createSubscript("i"));

    // La tabla devuelve [i, t, y, y_nuevo]
    const headers = ["Paso", hXi, hYi, "y nuevo"];
    const tabla = createGenericTable(
        "tabla-taylor",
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

    graficarTrayectoriaTaylor(data, exprFunc);
}
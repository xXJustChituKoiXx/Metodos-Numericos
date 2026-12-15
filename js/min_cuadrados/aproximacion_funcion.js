import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable,
    createPolynomial,
    createChartCanvas
} from "../factories.js";
import { mostrarError, formatearNumero, renderizarGrafica } from "../auxiliares.js";
import { conectApi, mensajeErrorApi } from "../conection.js";

// Aproximacion polinomial de una FUNCION f(x) en [a, b] por minimos cuadrados
// (version continua: se minimiza la integral de (f - P)^2, no una suma de puntos).

function crearCampo(contenedor, id, texto, tipo, placeholder, valor = "") {
    const input = createInput(id, tipo === "number" ? "input-number" : "input-text", tipo, placeholder);
    if (tipo === "number") input.step = "any";
    input.value = valor;
    contenedor.appendChild(createLabel(`label-${id}`, "label-input", id, texto));
    contenedor.appendChild(input);
    return input;
}

export function aproximacion_funcion_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-af", "main-section-mc");
    const inputDiv = createDiv("input-section-af", "inputs-div");

    const titulo = document.createElement("h2");
    titulo.textContent = "Aproximación Polinómica de una Función (mínimos cuadrados continuos)";
    inputDiv.appendChild(titulo);
    inputDiv.appendChild(createSpan("", "resultado-texto", "Minimiza E = ∫[a, b] (f(x) − P(x))² dx"));

    const inputF = crearCampo(inputDiv, "input-f-af", "Función f(x):", "text", "Ej: exp(x/3 - 1)/(1 + 0.5*sin(3*x))");
    const inputA = crearCampo(inputDiv, "input-a-af", "Límite a:", "number", "Ej: -1");
    const inputB = crearCampo(inputDiv, "input-b-af", "Límite b:", "number", "Ej: 3");
    const inputGrado = crearCampo(inputDiv, "input-grado-af", "Grado del polinomio (0 a 8):", "number", "Ej: 4", "2");
    inputGrado.step = "1";
    const inputEvaluar = crearCampo(inputDiv, "input-evaluar-af", "Evaluar en x (opcional):", "number", "Ej: 1");

    const errorMensaje = createSpan("error-af", "error-message", "");
    errorMensaje.style.display = "none";
    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);
    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const funcion = inputF.value.trim();
        if (funcion === "" || inputA.value.trim() === "" || inputB.value.trim() === "" || inputGrado.value.trim() === "") {
            mostrarError(errorMensaje, "Complete la función, a, b y el grado.");
            return;
        }

        const a = Number(inputA.value);
        const b = Number(inputB.value);
        const grado = Number(inputGrado.value);

        if (!isFinite(a) || !isFinite(b) || a >= b) {
            mostrarError(errorMensaje, "a y b deben ser números con a < b.");
            return;
        }
        if (!Number.isInteger(grado) || grado < 0 || grado > 8) {
            mostrarError(errorMensaje, "El grado debe ser un entero entre 0 y 8.");
            return;
        }

        let xEvaluar = null;
        if (inputEvaluar.value.trim() !== "") {
            xEvaluar = Number(inputEvaluar.value);
            if (!isFinite(xEvaluar)) {
                mostrarError(errorMensaje, "El valor de x a evaluar debe ser un número válido.");
                return;
            }
        }

        const body = JSON.stringify({ function: funcion, a, b, grado, x_evaluar: xEvaluar });
        const respuesta = await conectApi(body, "min_cuadrados/aproximacion_funcion");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        aproximacion_funcion_result(respuesta);
    });
}

function aproximacion_funcion_result(data) {
    const article = document.querySelector("article");
    document.getElementById("result-section-af")?.remove();
    document.getElementById("grafica-section-af")?.remove();

    const section = createSection("result-section-af", "main-section-mc section-resultados");
    const div = createDiv("result-div-af", "inputs-div container-res");

    const titulo = document.createElement("h2");
    titulo.textContent = "Resultados";
    div.appendChild(titulo);
    section.appendChild(div);
    article.appendChild(section);

    if (!Array.isArray(data.coeficientes) || data.coeficientes.length === 0) {
        div.appendChild(createSpan("aviso-af", "error-message", data.mensaje || "No se pudo calcular."));
        return;
    }

    const cardPoly = createDiv("", "resultado-card");
    cardPoly.appendChild(createLabel("", "", "", `Polinomio de grado ${data.grado} en [${formatearNumero(data.a)}, ${formatearNumero(data.b)}]:`));
    cardPoly.appendChild(createPolynomial("polinomio-af", "resultado-polinomio", data.coeficientes));
    if (data.x_evaluar !== null && data.x_evaluar !== undefined) {
        const fTexto = data.f_evaluar === null || data.f_evaluar === undefined ? "" : `  ·  f(${formatearNumero(data.x_evaluar)}) = ${formatearNumero(data.f_evaluar)}`;
        cardPoly.appendChild(createSpan("eval-af", "resultado-texto", `P(${formatearNumero(data.x_evaluar)}) = ${formatearNumero(data.y_evaluar)}${fTexto}`));
    }
    div.appendChild(cardPoly);

    const cardError = createDiv("", "resultado-card");
    cardError.appendChild(createSpan("", "resultado-texto", `Error cuadrático E = ∫(f − P)² dx ≈ ${formatearNumero(data.error_cuadratico)}`));
    cardError.appendChild(createSpan("", "resultado-texto", `Error máximo |f − P| en el intervalo ≈ ${formatearNumero(data.error_maximo)}`));
    cardError.appendChild(createSpan("", "resultado-texto", data.mensaje));
    div.appendChild(cardError);

    // Sistema normal: matriz de integrales de potencias y vector de integrales con f
    const h3a = document.createElement("h3");
    h3a.textContent = "Sistema normal: Σ aⱼ ∫xⁱ⁺ʲ dx = ∫xⁱ f(x) dx";
    div.appendChild(h3a);

    const n = data.matriz.length;
    const headersMatriz = ["i", ...Array.from({ length: n }, (_, j) => `j = ${j}`), "∫xⁱ f(x) dx"];
    const filasMatriz = data.matriz.map((fila, i) => [i, ...fila, data.vector_t[i]]);
    div.appendChild(createGenericTable(
        "tabla-matriz-af", "tabla-iteraciones", headersMatriz, filasMatriz,
        (valor, col) => (col === 0 ? valor : formatearNumero(valor))
    ));

    const h3b = document.createElement("h3");
    h3b.textContent = "Coeficientes (a₀ es el término independiente)";
    div.appendChild(h3b);
    div.appendChild(createGenericTable(
        "tabla-coef-af", "tabla-iteraciones", ["i", "Integral", "Valor", "aᵢ"], data.tabla,
        (valor, col) => (col <= 1 ? valor : formatearNumero(valor))
    ));

    const sectionGrafica = createChartCanvas("grafica-section-af", "aproxFuncionChart", "f(x) y su aproximación P(x)");
    article.appendChild(sectionGrafica);

    renderizarGrafica("aproxFuncionChart", [
        {
            label: "f(x)",
            data: (data.curva_funcion || []).map(([x, y]) => ({ x, y })),
            type: "line",
            borderColor: "#f57eb6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: `P${data.grado}(x)`,
            data: data.curva.map(([x, y]) => ({ x, y })),
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            borderDash: [6, 4],
            fill: false,
            pointRadius: 0
        }
    ]);
}

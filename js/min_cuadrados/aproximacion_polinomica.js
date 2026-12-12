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
import { conectApi } from "../conection.js";

export function aproximacion_polinomica_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-ap", "main-section-ap");
    const inputDiv = createDiv("input-section-ap", "inputs-div");

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Aproximación Polinómica (ecuaciones normales)";

    const labelPuntos = createLabel(
        "label-puntos-ap",
        "label-input",
        "",
        "Ingrese los puntos (x, y):"
    );

    const contenedorPuntos = createDiv("contenedor-filas-ap", "contenedor-filas");
    contenedorPuntos.className = "contenedor-filas";

    const btnAgregar = createButton("btn-agregar-punto-ap", "+ Agregar Punto");
    btnAgregar.className = "send-button btn-azul";
    btnAgregar.type = "button";

    function actualizarBotonesEliminar() {
        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        filas.forEach((fila, index) => {
            const btnEliminar = fila.querySelector(".btn-eliminar-fila");
            if (btnEliminar) {
                btnEliminar.style.display = filas.length > 2 && index >= 2 ? "inline-block" : "none";
            }
        });
    }

    function agregarFilaPuntos(valX = "", valY = "") {
        const filaDiv = createDiv("", "fila-punto");
        filaDiv.className = "fila-punto";

        const inputX = createInput("", "input-text", "number", "Valor X");
        inputX.value = valX;
        inputX.step = "any";

        const inputY = createInput("", "input-text", "number", "Valor Y");
        inputY.value = valY;
        inputY.step = "any";

        const btnEliminar = createButton("btn-eliminar-fila btn-azul-eliminar", "X");
        btnEliminar.type = "button";

        btnEliminar.addEventListener("click", () => {
            if (contenedorPuntos.children.length > 2) {
                filaDiv.remove();
                actualizarBotonesEliminar();
            }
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
    agregarFilaPuntos();

    btnAgregar.addEventListener("click", () => {
        agregarFilaPuntos();
    });

    const labelGrado = createLabel(
        "label-grado-ap",
        "label-input",
        "input-grado-ap",
        "Grado del polinomio:"
    );

    const inputGrado = createInput(
        "input-grado-ap",
        "input-number",
        "number",
        "Ej: 3"
    );
    inputGrado.min = "1";
    inputGrado.step = "1";
    inputGrado.value = "3";

    const labelEvaluar = createLabel(
        "label-evaluar-ap",
        "label-input",
        "input-evaluar-ap",
        "Evaluar en x (opcional):"
    );

    const inputEvaluar = createInput(
        "input-evaluar-ap",
        "input-number",
        "number",
        "Ej: 2.5"
    );
    inputEvaluar.step = "any";

    const errorMensaje = createSpan(
        "error-ap",
        "error-message",
        ""
    );
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(titleH2);
    inputDiv.appendChild(labelPuntos);
    inputDiv.appendChild(contenedorPuntos);
    inputDiv.appendChild(btnAgregar);
    inputDiv.appendChild(labelGrado);
    inputDiv.appendChild(inputGrado);
    inputDiv.appendChild(labelEvaluar);
    inputDiv.appendChild(inputEvaluar);
    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        const puntos = [];

        for (const fila of filas) {
            const inputs = fila.querySelectorAll("input");
            const valX = inputs[0].value.trim();
            const valY = inputs[1].value.trim();

            if (valX === "" || valY === "") {
                mostrarError(errorMensaje, "Complete todos los campos de x e y.");
                return;
            }

            const x = Number(valX);
            const y = Number(valY);

            if (!isFinite(x) || !isFinite(y)) {
                mostrarError(errorMensaje, "Los valores deben ser números válidos.");
                return;
            }

            puntos.push([x, y]);
        }

        if (puntos.length < 2) {
            mostrarError(errorMensaje, "Debe ingresar al menos dos puntos.");
            return;
        }

        const gradoRaw = inputGrado.value.trim();
        const grado = Number(gradoRaw);
        if (gradoRaw === "" || !Number.isInteger(grado) || grado < 1 || grado > 8) {
            mostrarError(errorMensaje, "Ingrese un grado entero entre 1 y 8.");
            return;
        }

        if (grado >= puntos.length) {
            mostrarError(errorMensaje, `El grado (${grado}) debe ser menor que el número de puntos (${puntos.length}).`);
            return;
        }

        let xEvaluar = null;
        const xEvalStr = inputEvaluar.value.trim();
        if (xEvalStr !== "") {
            if (!isFinite(Number(xEvalStr))) {
                mostrarError(errorMensaje, "El valor de x a evaluar debe ser un número válido.");
                return;
            }
            xEvaluar = Number(xEvalStr);
        }

        const body = JSON.stringify({
            puntos: puntos,
            grado: grado,
            x_evaluar: xEvaluar
        });

        const respuesta = await conectApi(body, "aproximacion_polinomica");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        aproximacion_polinomica_result(respuesta);
    });
}

function renderizarGraficaAproxPolinomica(idCanvas, data) {
    const datasets = [];

    if (Array.isArray(data.curva) && data.curva.length > 0) {
        datasets.push({
            label: `P${data.grado}(x)`,
            data: data.curva.map(([x, y]) => ({ x, y })),
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        });
    }

    if (Array.isArray(data.puntos) && data.puntos.length > 0) {
        datasets.push({
            label: "Puntos Originales",
            data: data.puntos.map(([x, y]) => ({ x, y })),
            type: "scatter",
            backgroundColor: "#f57eb6",
            pointRadius: 6,
            pointHoverRadius: 8
        });
    }

    if (
        data.x_evaluar !== null &&
        data.x_evaluar !== undefined &&
        data.y_evaluar !== null &&
        data.y_evaluar !== undefined &&
        isFinite(Number(data.x_evaluar)) &&
        isFinite(Number(data.y_evaluar))
    ) {
        datasets.push({
            label: `Evaluado (${formatearNumero(data.x_evaluar)}, ${formatearNumero(data.y_evaluar)})`,
            data: [{ x: Number(data.x_evaluar), y: Number(data.y_evaluar) }],
            type: "scatter",
            backgroundColor: "#4ade80",
            borderColor: "#ffffff",
            borderWidth: 1.5,
            pointRadius: 8,
            pointHoverRadius: 10
        });
    }

    renderizarGrafica(idCanvas, datasets);
}

function envolverConScroll(elemento) {
    const contenedor = createDiv("", "");
    contenedor.style.overflowX = "auto";
    contenedor.appendChild(elemento);
    return contenedor;
}

function subtitulo(texto) {
    const h3 = document.createElement("h3");
    h3.textContent = texto;
    return h3;
}

function crearProcedimiento(data) {
    const bloque = createDiv("", "");
    const k = data.a.length;

    // 1. Sumatorias
    bloque.appendChild(subtitulo("Paso 1: tabla de sumatorias"));
    const filasSumas = [
        ...data.sumas_tabla,
        ["Σ", ...data.sumatoria]
    ];
    bloque.appendChild(envolverConScroll(createGenericTable(
        "tabla-sumas-ap", "tabla-iteraciones",
        data.sumas_encabezados, filasSumas,
        (valor, col, fila) => (col === 0 ? valor : formatearNumero(valor))
    )));

    // 2. Matriz aumentada
    bloque.appendChild(subtitulo("Paso 2: matriz de ecuaciones normales [A | b]"));
    bloque.appendChild(envolverConScroll(createGenericTable(
        "tabla-matriz-ap", "tabla-iteraciones",
        [...Array.from({ length: k }, (_, j) => `a${j}`), "b"],
        data.matriz,
        (valor) => formatearNumero(valor)
    )));

    // 3. Inversa
    bloque.appendChild(subtitulo("Paso 3: matriz inversa A⁻¹"));
    bloque.appendChild(envolverConScroll(createGenericTable(
        "tabla-inversa-ap", "tabla-iteraciones",
        Array.from({ length: k }, (_, j) => `col ${j + 1}`),
        data.inversa,
        (valor) => formatearNumero(valor)
    )));

    // 4. Solucion a = A⁻¹ · b
    bloque.appendChild(subtitulo("Paso 4: solución a = A⁻¹ · b"));
    bloque.appendChild(createGenericTable(
        "tabla-solucion-ap", "tabla-iteraciones",
        ["Coeficiente", "Valor"],
        data.a.map((valor, j) => [`a${j}`, valor]),
        (valor, col) => (col === 0 ? valor : formatearNumero(valor))
    ));

    return bloque;
}

export function aproximacion_polinomica_result(data) {
    const article = document.querySelector("article");

    document.getElementById("result-section-ap")?.remove();
    document.getElementById("grafica-section-ap")?.remove();

    const sectionResult = createSection("result-section-ap", "main-section-ap section-resultados");
    const resultDiv = createDiv("result-div-ap", "inputs-div container-res");

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Resultados de la Aproximación Polinómica";
    resultDiv.appendChild(titleH2);

    if (!Array.isArray(data.coeficientes) || data.coeficientes.length === 0) {
        resultDiv.appendChild(
            createSpan(
                "aviso-ap",
                "error-message",
                data.mensaje || "No se pudo calcular el polinomio."
            )
        );
        sectionResult.appendChild(resultDiv);
        article.appendChild(sectionResult);
        return;
    }

    const cardPoly = createDiv("", "resultado-card");
    cardPoly.appendChild(createLabel("", "", "", `Polinomio aproximado (Grado ${data.grado}):`));
    cardPoly.appendChild(createPolynomial("polinomio-ap", "resultado-polinomio", data.coeficientes));

    if (
        data.x_evaluar !== null &&
        data.x_evaluar !== undefined &&
        data.y_evaluar !== null &&
        data.y_evaluar !== undefined
    ) {
        cardPoly.appendChild(
            createSpan(
                "evaluacion-ap",
                "resultado-texto",
                `P(${formatearNumero(data.x_evaluar)}) = ${formatearNumero(data.y_evaluar)}`
            )
        );
    }
    resultDiv.appendChild(cardPoly);

    resultDiv.appendChild(crearProcedimiento(data));

    const cardMetricas = createDiv("", "resultado-card");
    cardMetricas.appendChild(
        createSpan("sse-ap", "resultado-texto", `Error cuadrático total (SSE): ${formatearNumero(data.error_cuadratico_total)}`)
    );
    cardMetricas.appendChild(
        createSpan("ecm-ap", "resultado-texto", `ECM (MSE): ${formatearNumero(data.ecm)}`)
    );
    resultDiv.appendChild(cardMetricas);

    if (Array.isArray(data.tabla) && data.tabla.length > 0) {
        const encabezados = ["#", "x", "y", "y_aprox", "Error (y - y_aprox)", "Error²"];
        const tabla = createGenericTable(
            "tabla-ap",
            "tabla-iteraciones",
            encabezados,
            data.tabla,
            (valor, indiceCol) => {
                if (indiceCol === 0) return valor;
                return formatearNumero(valor);
            }
        );
        resultDiv.appendChild(tabla);
    }

    sectionResult.appendChild(resultDiv);
    article.appendChild(sectionResult);

    const sectionGrafica = createChartCanvas(
        "grafica-section-ap",
        "aproxPolinomicaChart",
        "Gráfica de la Aproximación Polinómica"
    );
    article.appendChild(sectionGrafica);

    renderizarGraficaAproxPolinomica("aproxPolinomicaChart", data);
}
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
import { mostrarError, formatearNumero, renderizarGrafica } from "../auxiliares.js";
import { conectApi } from "../conection.js";

export function aproximacion_combinacion_lineal_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-acl", "main-section-acl");
    const inputDiv = createDiv("input-section-acl", "inputs-div");

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Aproximación por Mínimos Cuadrados: Combinación Lineal";

    const formula = createSpan("", "resultado-texto", "f(x) = a₀·z₀(x) + a₁·z₁(x) + ... + aₙ·zₙ(x)");

    // Funciones z_k(x)
    const labelFunciones = createLabel("label-funciones-acl", "label-input", "", "Funciones z_k(x) (linealmente independientes):");
    const contenedorFunciones = createDiv("contenedor-funciones-acl", "contenedor-filas");

    function actualizarFunciones() {
        const filas = contenedorFunciones.querySelectorAll(".fila-punto");
        filas.forEach((fila, index) => {
            fila.querySelector("input").placeholder = `z${index}(x)   Ej: ${["x", "e^(x/2)", "sin(x)", "x^3*cos(x/3)"][index % 4]}`;
            fila.querySelector(".btn-eliminar-fila").style.display = filas.length > 1 ? "inline-block" : "none";
        });
    }

    function agregarFuncion(valor = "") {
        const filaDiv = createDiv("", "fila-punto");
        const input = createInput("", "input-text", "text", "");
        input.value = valor;

        const btnEliminar = createButton("btn-eliminar-fila btn-azul-eliminar", "X");
        btnEliminar.type = "button";
        btnEliminar.addEventListener("click", () => {
            filaDiv.remove();
            actualizarFunciones();
        });

        filaDiv.appendChild(input);
        filaDiv.appendChild(btnEliminar);
        contenedorFunciones.appendChild(filaDiv);
        actualizarFunciones();
    }

    agregarFuncion();
    agregarFuncion();

    const btnAgregarFuncion = createButton("send-button btn-azul", "+ Agregar Función");
    btnAgregarFuncion.type = "button";
    btnAgregarFuncion.addEventListener("click", () => {
        if (contenedorFunciones.children.length < 8) agregarFuncion();
    });

    // Puntos (x, y)
    const labelPuntos = createLabel("label-puntos-acl", "label-input", "", "Ingrese los puntos (x, y):");
    const contenedorPuntos = createDiv("contenedor-filas-acl", "contenedor-filas");

    function actualizarBotonesEliminar() {
        const filas = contenedorPuntos.querySelectorAll(".fila-punto");
        filas.forEach((fila, index) => {
            fila.querySelector(".btn-eliminar-fila").style.display = filas.length > 2 && index >= 2 ? "inline-block" : "none";
        });
    }

    function agregarFilaPuntos() {
        const filaDiv = createDiv("", "fila-punto");

        const inputX = createInput("", "input-text", "number", "Valor X");
        inputX.step = "any";
        const inputY = createInput("", "input-text", "number", "Valor Y");
        inputY.step = "any";

        const btnEliminar = createButton("btn-eliminar-fila btn-azul-eliminar", "X");
        btnEliminar.type = "button";
        btnEliminar.addEventListener("click", () => {
            filaDiv.remove();
            actualizarBotonesEliminar();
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

    const btnAgregar = createButton("send-button btn-azul", "+ Agregar Punto");
    btnAgregar.type = "button";
    btnAgregar.addEventListener("click", agregarFilaPuntos);

    const labelEvaluar = createLabel("label-evaluar-acl", "label-input", "input-evaluar-acl", "Evaluar en x (opcional):");
    const inputEvaluar = createInput("input-evaluar-acl", "input-number", "number", "Ej: 1.5");
    inputEvaluar.step = "any";

    const errorMensaje = createSpan("error-acl", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    [titleH2, formula, labelFunciones, contenedorFunciones, btnAgregarFuncion, labelPuntos, contenedorPuntos,
        btnAgregar, labelEvaluar, inputEvaluar, errorMensaje, buttonSend].forEach((el) => inputDiv.appendChild(el));

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";

        const funciones = [];
        for (const input of contenedorFunciones.querySelectorAll("input")) {
            const valor = input.value.trim();
            if (valor === "") {
                mostrarError(errorMensaje, "Complete todas las funciones z_k(x) o elimine las vacías.");
                return;
            }
            funciones.push(valor);
        }

        const puntos = [];
        for (const fila of contenedorPuntos.querySelectorAll(".fila-punto")) {
            const [campoX, campoY] = fila.querySelectorAll("input");
            const valX = campoX.value.trim();
            const valY = campoY.value.trim();

            if (valX === "" || valY === "") {
                mostrarError(errorMensaje, "Complete todos los campos de x e y.");
                return;
            }
            if (!isFinite(Number(valX)) || !isFinite(Number(valY))) {
                mostrarError(errorMensaje, "Los valores deben ser números válidos.");
                return;
            }
            puntos.push([Number(valX), Number(valY)]);
        }

        if (puntos.length <= funciones.length) {
            mostrarError(errorMensaje, `Se necesitan más puntos (${puntos.length}) que funciones (${funciones.length}).`);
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

        const respuesta = await conectApi(
            JSON.stringify({ puntos, funciones, x_evaluar: xEvaluar }),
            "aproximacion_combinacion_lineal"
        );
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        aproximacion_combinacion_lineal_result(respuesta);
    });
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

function tablaMatriz(id, encabezados, filas) {
    return envolverConScroll(createGenericTable(
        id, "tabla-iteraciones", encabezados, filas,
        (valor) => (typeof valor === "number" ? formatearNumero(valor) : valor)
    ));
}

function crearProcedimiento(data) {
    const bloque = createDiv("", "");
    const zs = data.a.map((_, j) => `z${j}`);

    bloque.appendChild(subtitulo("Paso 1: evaluar las funciones en cada punto (renglones de Z)"));
    bloque.appendChild(tablaMatriz(
        "tabla-z-acl",
        ["i", "xᵢ", "yᵢ", ...zs.map((z) => `${z}(xᵢ)`)],
        data.tabla_z
    ));

    bloque.appendChild(subtitulo("Paso 2: Z transpuesta"));
    bloque.appendChild(tablaMatriz(
        "tabla-zt-acl",
        ["", ...data.puntos.map((_, i) => `${i + 1}`)],
        data.zt.map((fila, j) => [zs[j], ...fila])
    ));

    bloque.appendChild(subtitulo("Paso 3: Zᵀ·Z  y  Zᵀ·Y"));
    bloque.appendChild(tablaMatriz(
        "tabla-ztz-acl",
        ["", ...zs, "Zᵀ·Y"],
        data.ztz.map((fila, j) => [zs[j], ...fila, data.zty[j]])
    ));

    bloque.appendChild(subtitulo("Paso 4: inversa (Zᵀ·Z)⁻¹"));
    bloque.appendChild(tablaMatriz(
        "tabla-inversa-acl",
        ["", ...zs],
        data.inversa.map((fila, j) => [zs[j], ...fila])
    ));

    bloque.appendChild(subtitulo("Paso 5: solución A = (Zᵀ·Z)⁻¹ · (Zᵀ·Y)"));
    bloque.appendChild(tablaMatriz(
        "tabla-solucion-acl",
        ["Coeficiente", "Función", "Valor"],
        data.a.map((valor, j) => [`a${j}`, data.funciones[j], valor])
    ));

    return bloque;
}

function textoAproximacion(data) {
    const terminos = data.a.map((aj, j) => {
        const signo = j === 0 ? (aj < 0 ? "-" : "") : (aj < 0 ? " - " : " + ");
        return `${signo}${formatearNumero(Math.abs(aj))}·(${data.funciones[j]})`;
    });
    return `f(x) = ${terminos.join("")}`;
}

function renderizarGraficaCombinacion(idCanvas, data) {
    const datasets = [
        {
            label: "f(x) aproximada",
            data: data.curva.map(([x, y]) => ({ x, y })),
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Puntos Originales",
            data: data.puntos.map(([x, y]) => ({ x, y })),
            type: "scatter",
            backgroundColor: "#f57eb6",
            pointRadius: 6,
            pointHoverRadius: 8
        }
    ];

    if (data.y_evaluar !== null && data.y_evaluar !== undefined) {
        datasets.push({
            label: `Evaluado (${formatearNumero(data.x_evaluar)}, ${formatearNumero(data.y_evaluar)})`,
            data: [{ x: data.x_evaluar, y: data.y_evaluar }],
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

export function aproximacion_combinacion_lineal_result(data) {
    const article = document.querySelector("article");

    document.getElementById("result-section-acl")?.remove();
    document.getElementById("grafica-section-acl")?.remove();

    const sectionResult = createSection("result-section-acl", "main-section-acl section-resultados");
    const resultDiv = createDiv("result-div-acl", "inputs-div container-res");
    sectionResult.style.minWidth = "0";
    resultDiv.style.minWidth = "0";

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Resultados de la Combinación Lineal";
    resultDiv.appendChild(titleH2);
    sectionResult.appendChild(resultDiv);
    article.appendChild(sectionResult);

    if (!Array.isArray(data.a) || data.a.length === 0) {
        resultDiv.appendChild(createSpan("aviso-acl", "error-message", data.mensaje || "No se pudo calcular la aproximación."));
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createSpan("funcion-acl", "resultado-texto", textoAproximacion(data)));
    if (data.y_evaluar !== null && data.y_evaluar !== undefined) {
        cardRes.appendChild(createSpan(
            "evaluacion-acl", "resultado-texto",
            `f(${formatearNumero(data.x_evaluar)}) = ${formatearNumero(data.y_evaluar)}`
        ));
    }
    cardRes.appendChild(createSpan("mensaje-acl", "resultado-texto", data.mensaje));
    resultDiv.appendChild(cardRes);

    resultDiv.appendChild(crearProcedimiento(data));

    const cardMetricas = createDiv("", "resultado-card");
    cardMetricas.appendChild(createSpan("sse-acl", "resultado-texto", `Error cuadrático total (SSE): ${formatearNumero(data.error_cuadratico_total)}`));
    cardMetricas.appendChild(createSpan("ecm-acl", "resultado-texto", `ECM (MSE): ${formatearNumero(data.ecm)}`));
    resultDiv.appendChild(cardMetricas);

    resultDiv.appendChild(createGenericTable(
        "tabla-acl", "tabla-iteraciones",
        ["#", "x", "y", "f(x) aprox", "Error (y - f(x))", "Error²"],
        data.tabla,
        (valor, col) => (col === 0 ? valor : formatearNumero(valor))
    ));

    article.appendChild(createChartCanvas(
        "grafica-section-acl",
        "combinacionLinealChart",
        "Gráfica de la Combinación Lineal"
    ));
    renderizarGraficaCombinacion("combinacionLinealChart", data);
}

import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable
} from "../factories.js";
import { mostrarError, formatearNumero } from "../auxiliares.js";
import { conectApi } from "../conection.js";

function crearCampo(contenedor, id, texto, tipo, placeholder, valor = "") {
    const input = createInput(id, tipo === "number" ? "input-number" : "input-text", tipo, placeholder);
    if (tipo === "number") input.step = "any";
    input.value = valor;
    contenedor.appendChild(createLabel(`label-${id}`, "label-input", id, texto));
    contenedor.appendChild(input);
    return input;
}

export function richardson_romberg_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-rr", "main-section-rr");
    const inputDiv = createDiv("input-section-rr", "inputs-div");

    const titulo = document.createElement("h2");
    titulo.textContent = "Extrapolación de Richardson y Romberg";

    const selectMetodo = document.createElement("select");
    selectMetodo.id = "select-metodo-rr";
    selectMetodo.className = "input-text";
    [["romberg", "Romberg (integral)"], ["richardson", "Richardson (derivada)"]].forEach(([valor, texto]) => {
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = texto;
        selectMetodo.appendChild(opcion);
    });

    inputDiv.appendChild(titulo);
    inputDiv.appendChild(createLabel("label-metodo-rr", "label-input", "select-metodo-rr", "Método:"));
    inputDiv.appendChild(selectMetodo);

    const inputF = crearCampo(inputDiv, "input-f-rr", "Función f(x):", "text", "Ej: exp(3*x)*sin(x+2)**2");

    const divRomberg = createDiv("modo-romberg-rr", "modo-container");
    const inputA = crearCampo(divRomberg, "input-a-rr", "Límite inferior a:", "number", "Ej: 2");
    const inputB = crearCampo(divRomberg, "input-b-rr", "Límite superior b:", "number", "Ej: 7");

    const divRichardson = createDiv("modo-richardson-rr", "modo-container");
    const inputX = crearCampo(divRichardson, "input-x-rr", "Punto x donde derivar:", "number", "Ej: 0.5");
    const inputH = crearCampo(divRichardson, "input-h-rr", "Paso inicial h:", "number", "Ej: 0.1", "0.1");

    inputDiv.appendChild(divRomberg);
    inputDiv.appendChild(divRichardson);

    const inputTol = crearCampo(inputDiv, "input-tol-rr", "Error máximo:", "number", "Ej: 0.00001", "0.00001");
    const inputNiveles = crearCampo(inputDiv, "input-niveles-rr", "Máximo de niveles (2 a 15):", "number", "Ej: 10", "10");

    const errorMensaje = createSpan("error-rr", "error-message", "");
    errorMensaje.style.display = "none";
    const buttonSend = createButton("send-button", "Calcular");

    function actualizarVisibilidad() {
        errorMensaje.style.display = "none";
        divRomberg.style.display = selectMetodo.value === "romberg" ? "block" : "none";
        divRichardson.style.display = selectMetodo.value === "richardson" ? "block" : "none";
        document.getElementById("result-section-rr")?.remove();
    }

    selectMetodo.addEventListener("change", actualizarVisibilidad);

    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);
    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);
    actualizarVisibilidad();

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";
        const metodo = selectMetodo.value;
        const campos = metodo === "romberg"
            ? { a: inputA, b: inputB }
            : { x: inputX, h: inputH };
        Object.assign(campos, { error_max: inputTol, max_niveles: inputNiveles });

        const payload = { metodo: metodo, function: inputF.value.trim() };
        if (payload.function === "") {
            mostrarError(errorMensaje, "Ingrese la función.");
            return;
        }

        for (const [nombre, input] of Object.entries(campos)) {
            const crudo = input.value.trim();
            if (crudo === "" || !isFinite(Number(crudo))) {
                mostrarError(errorMensaje, "Complete todos los campos con números válidos.");
                return;
            }
            payload[nombre] = Number(crudo);
        }

        if (!Number.isInteger(payload.max_niveles)) {
            mostrarError(errorMensaje, "El máximo de niveles debe ser entero.");
            return;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "richardson_romberg");
        if (!respuesta) {
            mostrarError(errorMensaje, "No se pudo conectar con el servidor.");
            return;
        }

        richardson_romberg_result(respuesta);
    });
}

function superindice(numero) {
    return String(numero).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("");
}

// Sustitucion de la formula con la que sale la celda (i, j)
function desarrollo(data, i, j) {
    const base = data.metodo === "romberg" ? 4 : 2;
    const actual = formatearNumero(data.tabla[i][j - 1]);
    const anterior = formatearNumero(data.tabla[i - 1][j - 1]);
    const divisor = base ** j - 1;
    return `R(${i},${j}) = ${actual} + (${actual} - ${anterior}) / ${divisor} = ${formatearNumero(data.tabla[i][j])}`;
}

// Tabla en escalera: extrapolaciones y, a la derecha de la diagonal, el abs(-)
function crearTablaEscalera(data) {
    const esRomberg = data.metodo === "romberg";
    const columnas = Array.from({ length: data.niveles }, (_, k) => k + 1);

    const headers = esRomberg
        ? ["n", "Integral", ...columnas.map(String)]
        : ["h", "xᵢ", "f'(xᵢ)  O(h)", ...columnas.map((j) => (j < data.niveles ? `O(h${superindice(j + 1)})` : "Error"))];

    const filas = data.tabla.map((fila, i) => {
        const inicio = esRomberg ? [data.pasos[i]] : [data.pasos[i], data.x];
        const extrapolaciones = columnas.map((j) => {
            if (j <= i) {
                const celda = createSpan("", "", formatearNumero(fila[j]));
                celda.title = desarrollo(data, i, j);
                if (i === data.niveles - 1 && j === i) {
                    celda.style.color = "#4ade80";
                    celda.style.fontWeight = "bold";
                }
                return celda;
            }
            if (j === i + 1 && data.errores[i] !== null) {
                const celda = createSpan("", "", `abs = ${formatearNumero(data.errores[i])}`);
                celda.style.color = "#f59e0b";
                celda.title = `|R(${i},${i}) - R(${i - 1},${i - 1})|`;
                return celda;
            }
            return "";
        });
        return [...inicio, fila[0], ...extrapolaciones];
    });

    const tabla = createGenericTable(
        "tabla-rr",
        "tabla-iteraciones",
        headers,
        filas,
        (valor, col) => {
            if (valor instanceof HTMLElement || valor === "") return valor;
            // h y n se muestran completos para que no se redondeen
            return col === 0 ? String(valor) : formatearNumero(valor);
        }
    );

    const contenedor = createDiv("", "");
    contenedor.style.overflowX = "auto";
    contenedor.appendChild(tabla);
    return contenedor;
}

function richardson_romberg_result(data) {
    const article = document.querySelector("article");
    document.getElementById("result-section-rr")?.remove();

    const section = createSection("result-section-rr", "main-section-rr section-resultados");
    const div = createDiv("result-div-rr", "inputs-div container-res");
    // Permite que la tabla ancha haga scroll en lugar de salirse
    section.style.minWidth = "0";
    div.style.minWidth = "0";

    const titulo = document.createElement("h2");
    titulo.textContent = "Resultados";
    div.appendChild(titulo);
    section.appendChild(div);
    article.appendChild(section);

    if (!data.tabla || data.tabla.length === 0) {
        div.appendChild(createSpan("aviso-rr", "error-message", data.mensaje || "No se pudo calcular."));
        return;
    }

    const esRomberg = data.metodo === "romberg";
    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createSpan(
        "res-rr",
        "resultado-texto",
        esRomberg
            ? `∫[${formatearNumero(data.a)}, ${formatearNumero(data.b)}] f(x) dx ≈ ${formatearNumero(data.resultado)}`
            : `f'(${formatearNumero(data.x)}) ≈ ${formatearNumero(data.resultado)}`
    ));
    cardRes.appendChild(createSpan("error-final-rr", "resultado-texto", `Error: ${formatearNumero(data.error)}`));
    cardRes.appendChild(createSpan("mensaje-rr", "resultado-texto", data.mensaje));
    div.appendChild(cardRes);

    const cardFormula = createDiv("", "resultado-card");
    cardFormula.appendChild(createSpan(
        "", "resultado-texto",
        esRomberg
            ? "Columna Integral: trapecio compuesto con n = 1, 2, 4, 8, ..."
            : "Columna O(h): f'(x) ≈ [f(x+h) - f(x)] / h, partiendo h a la mitad"
    ));
    cardFormula.appendChild(createSpan(
        "", "resultado-texto",
        `R(i,j) = R(i,j-1) + [R(i,j-1) - R(i-1,j-1)] / (${esRomberg ? 4 : 2}^j - 1)`
    ));
    cardFormula.appendChild(createSpan("", "resultado-texto", "abs = |R(i,i) - R(i-1,i-1)|"));
    div.appendChild(cardFormula);

    div.appendChild(crearTablaEscalera(data));

    const detalles = document.createElement("details");
    detalles.className = "resultado-card";
    const resumen = document.createElement("summary");
    resumen.textContent = "Ver desarrollo paso a paso";
    detalles.appendChild(resumen);
    for (let i = 1; i < data.niveles; i++) {
        for (let j = 1; j <= i; j++) {
            const linea = createDiv("", "");
            linea.textContent = desarrollo(data, i, j);
            detalles.appendChild(linea);
        }
    }
    div.appendChild(detalles);
}

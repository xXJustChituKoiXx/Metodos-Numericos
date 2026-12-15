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
import { conectApi, mensajeErrorApi } from "../conection.js";

function crearCampo(contenedor, id, texto, tipo, placeholder, valor = "") {
    const input = createInput(id, tipo === "number" ? "input-number" : "input-text", tipo, placeholder);
    if (tipo === "number") input.step = "any";
    input.value = valor;
    contenedor.appendChild(createLabel(`label-${id}`, "label-input", id, texto));
    contenedor.appendChild(input);
    return input;
}

export function integracion_multiple_init() {
    const article = document.querySelector("article");
    article.innerHTML = "";

    const sectionInput = createSection("main-section-im", "main-section-im");
    const inputDiv = createDiv("input-section-im", "inputs-div");

    const titulo = document.createElement("h2");
    titulo.textContent = "Integración múltiple: integral doble (Trapecio o Simpson 1/3)";
    inputDiv.appendChild(titulo);
    inputDiv.appendChild(createSpan("", "resultado-texto", "∫[a, b] ∫[c(x), d(x)] f(x, y) dy dx"));

    // Metodo: trapecio (pesos 1,2,...,2,1 y h/2) o Simpson 1/3 (pesos 1,4,2,...,4,1 y h/3)
    inputDiv.appendChild(createLabel("label-metodo-im", "label-input", "select-metodo-im", "Método:"));
    const selectMetodo = document.createElement("select");
    selectMetodo.id = "select-metodo-im";
    selectMetodo.className = "input-text";
    [["trapecio", "Trapecio compuesto"], ["simpson", "Simpson 1/3 compuesto (n y m pares)"]].forEach(([valor, texto]) => {
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = texto;
        selectMetodo.appendChild(opcion);
    });
    inputDiv.appendChild(selectMetodo);

    const inputs = {
        function: crearCampo(inputDiv, "input-f-im", "Función f(x, y):", "text", "Ej: x*y^2"),
        a: crearCampo(inputDiv, "input-a-im", "Límite exterior a (x):", "number", "Ej: 0"),
        b: crearCampo(inputDiv, "input-b-im", "Límite exterior b (x):", "number", "Ej: 2"),
        c: crearCampo(inputDiv, "input-c-im", "Límite interior c (número o función de x):", "text", "Ej: 0"),
        d: crearCampo(inputDiv, "input-d-im", "Límite interior d (número o función de x):", "text", "Ej: 1 o x^2"),
        n: crearCampo(inputDiv, "input-n-im", "Subintervalos en x (n, de 1 a 50):", "number", "Ej: 4", "4"),
        m: crearCampo(inputDiv, "input-m-im", "Subintervalos en y (m, de 1 a 50):", "number", "Ej: 4", "4")
    };

    const errorMensaje = createSpan("error-im", "error-message", "");
    errorMensaje.style.display = "none";
    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(errorMensaje);
    inputDiv.appendChild(buttonSend);
    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    buttonSend.addEventListener("click", async () => {
        errorMensaje.style.display = "none";
        const payload = {};

        for (const [nombre, input] of Object.entries(inputs)) {
            const crudo = input.value.trim();
            if (crudo === "") {
                mostrarError(errorMensaje, "Complete todos los campos.");
                return;
            }
            payload[nombre] = ["a", "b", "n", "m"].includes(nombre) ? Number(crudo) : crudo;
        }

        if (!isFinite(payload.a) || !isFinite(payload.b)) {
            mostrarError(errorMensaje, "a y b deben ser números válidos.");
            return;
        }
        if (![payload.n, payload.m].every((v) => Number.isInteger(v) && v >= 1 && v <= 50)) {
            mostrarError(errorMensaje, "n y m deben ser enteros entre 1 y 50.");
            return;
        }

        payload.metodo = selectMetodo.value;
        if (payload.metodo === "simpson" && (payload.n % 2 !== 0 || payload.m % 2 !== 0)) {
            mostrarError(errorMensaje, "Para Simpson 1/3, n y m deben ser pares.");
            return;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "integracion_multiple");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        integracion_multiple_result(respuesta);
    });
}

function envolverConScroll(tabla) {
    const contenedor = createDiv("", "");
    contenedor.style.overflowX = "auto";
    contenedor.appendChild(tabla);
    return contenedor;
}

function subtitulo(texto) {
    const h3 = document.createElement("h3");
    h3.textContent = texto;
    return h3;
}

function integracion_multiple_result(data) {
    const article = document.querySelector("article");
    document.getElementById("result-section-im")?.remove();

    const section = createSection("result-section-im", "main-section-im section-resultados");
    const div = createDiv("result-div-im", "inputs-div container-res");
    section.style.minWidth = "0";
    div.style.minWidth = "0";

    const titulo = document.createElement("h2");
    titulo.textContent = "Resultados";
    div.appendChild(titulo);
    section.appendChild(div);
    article.appendChild(section);

    if (!data.tabla || data.tabla.length === 0) {
        div.appendChild(createSpan("aviso-im", "error-message", data.mensaje || "No se pudo calcular."));
        return;
    }

    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createSpan("res-im", "resultado-texto", `Integral doble ≈ ${formatearNumero(data.resultado)}`));
    cardRes.appendChild(createSpan("mensaje-im", "resultado-texto", data.mensaje));
    div.appendChild(cardRes);

    // Paso 1: valores f(x_i, y_j)
    div.appendChild(subtitulo("Paso 1: evaluar f(xᵢ, yⱼ)"));
    const headersMalla = ["i", "xᵢ", ...data.pesos_y.map((w, j) => `j = ${j} (peso ${w})`)];
    const malla = data.tabla.map((fila, i) => [
        i,
        fila[1],
        ...data.valores[i].map((valor, j) => {
            const celda = createSpan("", "", formatearNumero(valor));
            celda.title = `f(${formatearNumero(fila[1])}, ${formatearNumero(data.nodos_y[i][j])})`;
            return celda;
        })
    ]);
    div.appendChild(envolverConScroll(createGenericTable(
        "tabla-malla-im", "tabla-iteraciones", headersMalla, malla,
        (valor, col) => (col === 1 ? formatearNumero(valor) : valor)
    )));

    // Pasos 2 y 3: integral interna por renglon y su peso en x
    // divisor = 2 en Trapecio (h/2) y 3 en Simpson 1/3 (h/3)
    const divisor = data.divisor || 2;
    div.appendChild(subtitulo(`Paso 2: integral en y, G(xᵢ) = (kᵢ/${divisor})·Σ peso·f   |   Paso 3: aplicar pesos en x`));
    div.appendChild(envolverConScroll(createGenericTable(
        "tabla-im", "tabla-iteraciones",
        ["i", "xᵢ", "c(xᵢ)", "d(xᵢ)", "kᵢ", "G(xᵢ)", "peso", "peso·G(xᵢ)"],
        data.tabla,
        (valor, col) => (col === 0 || col === 6 ? valor : formatearNumero(valor))
    )));

    const cardFinal = createDiv("", "resultado-card");
    cardFinal.appendChild(createSpan(
        "", "resultado-texto",
        `I ≈ (h/${divisor})·Σ peso·G = (${formatearNumero(data.h)} / ${divisor}) · ${formatearNumero(data.suma)} = ${formatearNumero(data.resultado)}`
    ));
    div.appendChild(cardFinal);
}

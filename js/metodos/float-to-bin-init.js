import {
    createSection,
    createLabel,
    createInput,
    createButton,
    createDiv,
    createSpan,
    createGenericTable
} from "../factories.js";
import {mostrarError} from "../auxiliares.js";
import { conectApi, mensajeErrorApi } from "../conection.js";


const article = document.querySelector("article");

// Textos de cada sentido de la conversion.
// "float": decimal -> binario (ruta /float_number)
// "bin":   binario -> decimal (ruta /bin_to_float)
const MODOS = {
    float: {
        titulo: "Convertir Flotante a Binario",
        etiqueta: "Ingrese Float a convertir:",
        placeholder: "Ej: -3.14159",
        tipo: "number",
        boton: "⇄ Cambiar a Binario → Flotante"
    },
    bin: {
        titulo: "Convertir Binario a Flotante",
        etiqueta: "Ingrese el binario IEEE 754 (16, 32 o 64 bits, puede llevar espacios):",
        placeholder: "Ej: 0 10000001 01110000000000000000000",
        tipo: "text",
        boton: "⇄ Cambiar a Flotante → Binario"
    }
};

export function float_to_bin_init(){
    const article = document.querySelector("article");
    const sectionInput = createSection("main-section","main-section-float-to-bin");
    const inputDiv = createDiv("input-section-float-to-bin","container-div");
    const titleH2 = document.createElement("h2");

    let modo = "float";

    const buttonModo = createButton("send-button btn-azul", MODOS.float.boton);
    buttonModo.type = "button";

    const label1 = createLabel(
        "label-float-to-bin",
        "label-input",
        "input-float",
        "Ingrese Float a convertir:"
    );

    const inputNumber = createInput(
        "input-float",
        "input-number",
        "number",
        "Ej: -3.14159"
    );

    const contadorBits = createSpan("contador-bits", "resultado-texto", "");
    contadorBits.style.display = "none";

    const label2 = createLabel(
        "label-precision",
        "label-input",
        "input-precision",
        "Ingrese bits a usar:"
    );

    const inputPrecicion = createInput(
        "input-precision",
        "input-number",
        "number",
        "Ej: 16,32 ó 64"
    );

    const errorMessage = createSpan(
        "general-error",
        "error-message",
        ""
    );
    const buttonSend = createButton("send-button","Calcular");

    titleH2.textContent = MODOS.float.titulo;

    inputPrecicion.min = 16;
    inputPrecicion.max = 64;
    inputPrecicion.step = 16;

    errorMessage.style.display = "none";

    inputDiv.appendChild(titleH2);
    inputDiv.appendChild(buttonModo);
    inputDiv.appendChild(label1);
    inputDiv.appendChild(inputNumber);
    inputDiv.appendChild(contadorBits);
    inputDiv.appendChild(label2);
    inputDiv.appendChild(inputPrecicion);
    inputDiv.appendChild(errorMessage);
    inputDiv.appendChild(buttonSend);

    sectionInput.appendChild(inputDiv);
    article.appendChild(sectionInput);

    function soloBits() {
        return inputNumber.value.replace(/[\s_]/g, "");
    }

    function actualizarContador() {
        if (modo !== "bin") return;
        const n = soloBits().length;
        contadorBits.textContent = `Llevas ${n} bits`;
    }

    // Cambia el sentido de la conversion: textos, tipo de input y limpia resultados
    buttonModo.addEventListener("click", () => {
        modo = modo === "float" ? "bin" : "float";
        const textos = MODOS[modo];
        titleH2.textContent = textos.titulo;
        label1.textContent = textos.etiqueta;
        inputNumber.type = textos.tipo;
        inputNumber.className = textos.tipo === "number" ? "input-number" : "input-text";
        inputNumber.placeholder = textos.placeholder;
        inputNumber.value = "";
        buttonModo.textContent = textos.boton;
        contadorBits.style.display = modo === "bin" ? "block" : "none";
        actualizarContador();
        errorMessage.style.display = "none";
        document.getElementById("resultados-section")?.remove();
    });

    inputNumber.addEventListener("input", actualizarContador);

    buttonSend.addEventListener("click", async () => {
        const precision = inputPrecicion.value;

        if (![16, 32, 64].includes(Number(precision))) {
            mostrarError(errorMessage,"Los valores de la presicion solo pueden ser 16,32 o 64.")
            return;
        }

        errorMessage.style.display = "none";

        let body;
        let ruta;

        if (modo === "float") {
            const float_number = inputNumber.value !== "" ? inputNumber.value : "0";
            if(inputNumber.value === "") inputNumber.value = 0;

            body = JSON.stringify({
                "number": float_number,
                "bits": precision
            });
            ruta = "float_number";
        } else {
            const binario = soloBits();
            if (binario === "" || /[^01]/.test(binario)) {
                mostrarError(errorMessage, "El binario solo puede tener 0 y 1 (los espacios se ignoran).");
                return;
            }
            if (binario.length !== Number(precision)) {
                mostrarError(errorMessage, `Escribiste ${binario.length} bits, pero elegiste ${precision}. Deben coincidir.`);
                return;
            }
            body = JSON.stringify({
                "binario": binario,
                "bits": Number(precision)
            });
            ruta = "bin_to_float";
        }

        const res = await conectApi(body, ruta);

        document.getElementById("resultados-section")?.remove();

        if (!res) {
            mostrarError(errorMessage, mensajeErrorApi());
            return;
        }

        if (modo === "float") {
            reesultados(res);
        } else {
            resultadosInversa(res);
        }
    });
}

function reesultados(res) {
    const sectionResultados = createSection(
        "resultados-section",
        "section-resultados"
    );

    const divResultados = createDiv(
        "container-res",
        "container-div"
    );

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Resultados";

    const encabezados = [
        "Signo",
        "Exponente",
        "Mantisa",
        "Float en binario"
    ];

    const datos = [[
        res.bit_signo,
        res.bits_exponente,
        res.bits_mantisa,
        res.float_in_bin
    ]];

    const tabla = createGenericTable(
        "tabla-float-to-bin",
        "tabla-resultados",
        encabezados,
        datos
    );

    divResultados.appendChild(titleH2);
    if (res.mensaje) {
        divResultados.appendChild(createSpan("mensaje-float", "resultado-texto", res.mensaje));
    }
    divResultados.appendChild(tabla);

    sectionResultados.appendChild(divResultados);
    article.appendChild(sectionResultados);
}

// Resultado de binario -> flotante: los tres campos, como se leen y el numero final
function resultadosInversa(res) {
    const sectionResultados = createSection(
        "resultados-section",
        "section-resultados"
    );

    const divResultados = createDiv(
        "container-res",
        "container-div"
    );

    const titleH2 = document.createElement("h2");
    titleH2.textContent = "Resultados";
    divResultados.appendChild(titleH2);

    divResultados.appendChild(createSpan("valor-float", "resultado-texto", `Número: ${res.valor}`));
    if (res.valor_exacto && res.valor_exacto !== res.valor) {
        divResultados.appendChild(createSpan("valor-exacto", "resultado-texto", `Valor exacto guardado: ${res.valor_exacto}`));
    }
    divResultados.appendChild(createSpan("formula-float", "resultado-texto", `Fórmula: ${res.formula}`));
    if (res.mensaje) {
        divResultados.appendChild(createSpan("mensaje-float", "resultado-texto", res.mensaje));
    }

    const encabezados = ["Campo", "Bits", "Se lee como"];
    const exponenteTexto = res.exponente_real === null
        ? `${res.exponente_campo} (todos en 1: caso especial)`
        : `${res.exponente_campo} → exponente real ${res.exponente_real}`;
    const datos = [
        ["Signo", String(res.bit_signo), res.bit_signo ? "negativo" : "positivo"],
        ["Exponente", res.bits_exponente, exponenteTexto],
        ["Mantisa", res.bits_mantisa, res.mantisa_valor === null ? "-" : `${res.mantisa_valor} (${res.tipo})`]
    ];

    const tabla = createGenericTable(
        "tabla-bin-to-float",
        "tabla-resultados",
        encabezados,
        datos
    );
    divResultados.appendChild(tabla);

    sectionResultados.appendChild(divResultados);
    article.appendChild(sectionResultados);
}

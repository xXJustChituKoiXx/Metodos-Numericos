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

function crearCampoGrid(idInput, labelTexto, valorInicial, paso = "any") {
    const grupo = createDiv("", "bungee-field");
    const label = createLabel(`label-${idInput}`, "label-input", idInput, labelTexto);
    const input = createInput(idInput, "input-number", "number", valorInicial);
    input.step = paso;
    input.value = valorInicial;
    grupo.appendChild(label);
    grupo.appendChild(input);
    return { grupo, input };
}

function crearGridInputs(campos) {
    const grid = createDiv("", "bungee-grid");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(170px, 1fr))";
    grid.style.gap = "10px";
    campos.forEach((c) => grid.appendChild(c.grupo));
    return grid;
}

function crearSubEncabezado(base, sub) {
    const span = createSpan("", "", base);
    span.appendChild(createSubscript(sub));
    return span;
}

function graficarSaltadoresBungee(data) {
    const ts = Array.isArray(data.t) ? data.t : [];
    if (ts.length === 0) return;

    const serie = (arr) => ts.map((t, i) => ({ x: Number(t), y: Number(arr[i]) }));

    const secPos = createChartCanvas(
        "grafica-section-bungee-pos",
        "bungeePosChart",
        "Posición de cada saltador vs Tiempo (RK4)"
    );
    document.querySelector("article").appendChild(secPos);

    renderizarGrafica("bungeePosChart", [
        {
            label: "Saltador 1: x1(t) [m]",
            data: serie(data.x1),
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Saltador 2: x2(t) [m]",
            data: serie(data.x2),
            type: "line",
            borderColor: "#f57eb6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Saltador 3: x3(t) [m]",
            data: serie(data.x3),
            type: "line",
            borderColor: "#4ade80",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        }
    ]);

    const secVel = createChartCanvas(
        "grafica-section-bungee-vel",
        "bungeeVelChart",
        "Velocidad de cada saltador vs Tiempo (RK4)"
    );
    document.querySelector("article").appendChild(secVel);

    renderizarGrafica("bungeeVelChart", [
        {
            label: "Saltador 1: v1(t) [m/s]",
            data: serie(data.v1),
            type: "line",
            borderColor: "#3b82f6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Saltador 2: v2(t) [m/s]",
            data: serie(data.v2),
            type: "line",
            borderColor: "#f57eb6",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        },
        {
            label: "Saltador 3: v3(t) [m/s]",
            data: serie(data.v3),
            type: "line",
            borderColor: "#4ade80",
            borderWidth: 2,
            fill: false,
            pointRadius: 0
        }
    ]);
}

export function bungee_rk4_init() {
    const article = document.querySelector("article");

    const sectionInput = createSection("main-section-bungee-rk4", "main-section-bungee-rk4");
    const inputDiv = createDiv("input-section-bungee-rk4", "inputs-div");

    const h2 = document.createElement("h2");
    h2.textContent = "Problema 11 (25.26): Tres Saltadores de Bungee Acoplados — RK4";

    const desc = createSpan(
        "desc-bungee-rk4",
        "resultado-texto",
        "Sistema: m1·x1'' = m1·g + k2(x2 - x1) - k1·x1,  m2·x2'' = m2·g + k3(x3 - x2) + k2(x1 - x2),  m3·x3'' = m3·g + k3(x2 - x3)"
    );

    const fM1 = crearCampoGrid("input-m1-bungee", "Masa m1 (kg):", "60");
    const fM2 = crearCampoGrid("input-m2-bungee", "Masa m2 (kg):", "70");
    const fM3 = crearCampoGrid("input-m3-bungee", "Masa m3 (kg):", "80");

    const fK1 = crearCampoGrid("input-k1-bungee", "Resorte k1 (N/m):", "50");
    const fK2 = crearCampoGrid("input-k2-bungee", "Resorte k2 (N/m):", "100");
    const fK3 = crearCampoGrid("input-k3-bungee", "Resorte k3 (N/m):", "50");
    const fG  = crearCampoGrid("input-g-bungee", "Gravedad g (m/s²):", "9.81");

    const fX1_0 = crearCampoGrid("input-x10-bungee", "x1(t0) inicial (m):", "0");
    const fX2_0 = crearCampoGrid("input-x20-bungee", "x2(t0) inicial (m):", "0");
    const fX3_0 = crearCampoGrid("input-x30-bungee", "x3(t0) inicial (m):", "0");
    const fV1_0 = crearCampoGrid("input-v10-bungee", "v1(t0) inicial (m/s):", "0");
    const fV2_0 = crearCampoGrid("input-v20-bungee", "v2(t0) inicial (m/s):", "0");
    const fV3_0 = crearCampoGrid("input-v30-bungee", "v3(t0) inicial (m/s):", "0");

    const fT0 = crearCampoGrid("input-t0-bungee", "Tiempo inicial t0 (s):", "0");
    const fTf = crearCampoGrid("input-tf-bungee", "Tiempo final tf (s):", "20");

    const lModoPaso = createLabel("label-paso-modo-bungee", "label-input", "select-paso-modo-bungee", "Definir paso por:");
    const selectPasoModo = document.createElement("select");
    selectPasoModo.id = "select-paso-modo-bungee";
    selectPasoModo.className = "input-text";

    const optH = document.createElement("option");
    optH.value = "h";
    optH.textContent = "Tamaño de paso (h)";
    const optN = document.createElement("option");
    optN.value = "n";
    optN.textContent = "Número de pasos (n)";
    selectPasoModo.appendChild(optH);
    selectPasoModo.appendChild(optN);

    const lPaso = createLabel("label-paso-bungee", "label-input", "input-paso-bungee", "Paso h (s):");
    const iPaso = createInput("input-paso-bungee", "input-number", "number", "Ej: 0.1");
    iPaso.step = "any";
    iPaso.value = "0.1";

    selectPasoModo.addEventListener("change", () => {
        if (selectPasoModo.value === "h") {
            lPaso.textContent = "Paso h (s):";
            iPaso.placeholder = "Ej: 0.1";
            iPaso.step = "any";
            iPaso.value = "0.1";
        } else {
            lPaso.textContent = "Número de pasos n:";
            iPaso.placeholder = "Ej: 200";
            iPaso.step = "1";
            iPaso.value = "200";
        }
    });

    const errorMensaje = createSpan("error-bungee-rk4", "error-message", "");
    errorMensaje.style.display = "none";

    const buttonSend = createButton("send-button", "Calcular");

    inputDiv.appendChild(h2);
    inputDiv.appendChild(desc);
    inputDiv.appendChild(crearGridInputs([fM1, fM2, fM3]));
    inputDiv.appendChild(crearGridInputs([fK1, fK2, fK3, fG]));
    inputDiv.appendChild(crearGridInputs([fX1_0, fX2_0, fX3_0, fV1_0, fV2_0, fV3_0]));
    inputDiv.appendChild(crearGridInputs([fT0, fTf]));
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

        const campos = [
            ["m1", fM1.input], ["m2", fM2.input], ["m3", fM3.input],
            ["k1", fK1.input], ["k2", fK2.input], ["k3", fK3.input], ["g", fG.input],
            ["x1(t0)", fX1_0.input], ["x2(t0)", fX2_0.input], ["x3(t0)", fX3_0.input],
            ["v1(t0)", fV1_0.input], ["v2(t0)", fV2_0.input], ["v3(t0)", fV3_0.input],
            ["t0", fT0.input], ["tf", fTf.input], ["paso", iPaso]
        ];

        const vals = {};
        for (const [nombre, inp] of campos) {
            const raw = inp.value.trim();
            const num = Number(raw);
            if (raw === "" || !isFinite(num)) {
                mostrarError(errorMensaje, `El campo '${nombre}' debe ser un número válido.`);
                return;
            }
            vals[nombre] = num;
        }

        if (vals.m1 <= 0 || vals.m2 <= 0 || vals.m3 <= 0) {
            mostrarError(errorMensaje, "Las masas m1, m2 y m3 deben ser mayores que 0.");
            return;
        }
        if (vals.k1 < 0 || vals.k2 < 0 || vals.k3 < 0) {
            mostrarError(errorMensaje, "Las constantes de resorte k1, k2 y k3 no pueden ser negativas.");
            return;
        }
        if (vals.t0 === vals.tf) {
            mostrarError(errorMensaje, "t0 y tf deben ser distintos.");
            return;
        }

        const payload = {
            m1: vals.m1,
            m2: vals.m2,
            m3: vals.m3,
            k1: vals.k1,
            k2: vals.k2,
            k3: vals.k3,
            g: vals.g,
            t0: vals.t0,
            tf: vals.tf,
            x1_0: vals["x1(t0)"],
            x2_0: vals["x2(t0)"],
            x3_0: vals["x3(t0)"],
            v1_0: vals["v1(t0)"],
            v2_0: vals["v2(t0)"],
            v3_0: vals["v3(t0)"]
        };

        if (selectPasoModo.value === "h") {
            if (vals.paso === 0) {
                mostrarError(errorMensaje, "El paso h debe ser distinto de 0.");
                return;
            }
            if ((vals.tf - vals.t0) * vals.paso < 0) {
                mostrarError(errorMensaje, "El signo de h no coincide con la dirección de t0 a tf.");
                return;
            }
            payload.h = vals.paso;
        } else {
            if (!Number.isInteger(vals.paso) || vals.paso < 1) {
                mostrarError(errorMensaje, "El número de pasos n debe ser un entero ≥ 1.");
                return;
            }
            payload.n = vals.paso;
        }

        const respuesta = await conectApi(JSON.stringify(payload), "ecuaciones_diferenciales/bungee_rk4");
        if (!respuesta) {
            mostrarError(errorMensaje, mensajeErrorApi());
            return;
        }

        bungee_rk4_result(respuesta);
    });
}

export function bungee_rk4_result(data) {
    const article = document.querySelector("article");

    ["result-section-bungee-rk4", "grafica-section-bungee-pos", "grafica-section-bungee-vel"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.remove();
    });

    const section = createSection("result-section-bungee-rk4", "main-section-bungee-rk4 section-resultados");
    const div = createDiv("result-div-bungee-rk4", "inputs-div container-res");

    const h2 = document.createElement("h2");
    h2.textContent = "Resultados — Saltadores de Bungee (RK4)";
    div.appendChild(h2);

    if (!data.tabla || data.tabla.length === 0 || !data.resultado) {
        div.appendChild(createSpan("aviso-bungee-rk4", "error-message", data.mensaje || "No se pudo calcular."));
        section.appendChild(div);
        article.appendChild(section);
        return;
    }

    const r = data.resultado;
    const cardRes = createDiv("", "resultado-card");
    cardRes.appendChild(createLabel("", "", "", `Estado final en t = ${formatearNumero(data.tf)} s (n = ${data.n}, h = ${formatearNumero(data.h)} s):`));
    cardRes.appendChild(createSpan(
        "res-bungee-1",
        "resultado-texto",
        `Saltador 1: x1 = ${formatearNumero(r.x1)} m,  v1 = ${formatearNumero(r.v1)} m/s`
    ));
    cardRes.appendChild(createSpan(
        "res-bungee-2",
        "resultado-texto",
        `Saltador 2: x2 = ${formatearNumero(r.x2)} m,  v2 = ${formatearNumero(r.v2)} m/s`
    ));
    cardRes.appendChild(createSpan(
        "res-bungee-3",
        "resultado-texto",
        `Saltador 3: x3 = ${formatearNumero(r.x3)} m,  v3 = ${formatearNumero(r.v3)} m/s`
    ));

    if (data.equilibrio) {
        const eq = data.equilibrio;
        cardRes.appendChild(createSpan(
            "res-bungee-eq",
            "resultado-texto",
            `Equilibrio estático: x1_eq = ${formatearNumero(eq.x1)} m,  x2_eq = ${formatearNumero(eq.x2)} m,  x3_eq = ${formatearNumero(eq.x3)} m`
        ));
    }
    div.appendChild(cardRes);

    const headers = [
        "Paso",
        "t (s)",
        crearSubEncabezado("x", "1"),
        crearSubEncabezado("v", "1"),
        crearSubEncabezado("x", "2"),
        crearSubEncabezado("v", "2"),
        crearSubEncabezado("x", "3"),
        crearSubEncabezado("v", "3")
    ];

    const tabla = createGenericTable(
        "tabla-bungee-rk4",
        "tabla-iteraciones",
        headers,
        data.tabla,
        (valor, indiceCol) => (indiceCol === 0 ? valor : formatearNumero(valor))
    );
    div.appendChild(tabla);

    section.appendChild(div);
    article.appendChild(section);

    graficarSaltadoresBungee(data);
}

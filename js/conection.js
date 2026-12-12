// Ultimo error de la API, para mostrar un mensaje real en vez de
// "No se pudo conectar" cuando el servidor si respondio pero con un error.
let ultimoError = "No se pudo conectar con el servidor.";

export function mensajeErrorApi() {
    return ultimoError;
}

function describirDetalle(detalle) {
    if (typeof detalle === "string") return detalle;
    if (Array.isArray(detalle) && detalle.length > 0) {
        // Errores de validacion de FastAPI (422): [{loc: ["body", "n"], msg: "..."}]
        return detalle
            .map(d => {
                const campo = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : "";
                const tipo = d.type || "";
                let msg = "dato invalido";
                if (tipo.startsWith("int")) msg = "debe ser un numero entero";
                else if (tipo.startsWith("float")) msg = "debe ser un numero";
                else if (tipo === "missing") msg = "es obligatorio";
                return campo ? `El campo '${campo}' ${msg}.` : msg;
            })
            .join(" ");
    }
    return "";
}

export async function conectApi(body, direction){
    console.log(body)
    let response;
    try {
        response = await fetch(`http://127.0.0.1:8000/${direction}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: body
        });
    } catch (error) {
        console.error("Error al conectar con la API:", error);
        ultimoError = "No se pudo conectar con el servidor. Revisa que la API este encendida.";
        return null;
    }

    if (!response.ok) {
        let detalle = "";
        try {
            detalle = describirDetalle((await response.json()).detail);
        } catch (e) {
            detalle = "";
        }
        if (response.status === 422) {
            ultimoError = detalle || "Algun dato no tiene el formato correcto.";
        } else if (response.status >= 500) {
            ultimoError = "El servidor tuvo un error al calcular con estos datos. Revisa los valores e intenta de nuevo.";
        } else {
            ultimoError = detalle || `El servidor rechazo los datos (error ${response.status}).`;
        }
        console.error("Error de la API:", response.status, ultimoError);
        return null;
    }

    try {
        return await response.json();
    } catch (error) {
        ultimoError = "La respuesta del servidor no se pudo leer.";
        return null;
    }
}

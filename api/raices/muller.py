import cmath

from auxiliares import convertir_complex, crear_funcion_compleja


def muller_core(f, x0, x1, x2, error_max, max_iter):
    """Metodo de Muller sobre una funcion f(z) compleja. Lo usa tambien Deflacion."""
    if error_max <= 0:
        msg = "El error máximo debe ser mayor a cero."
        return {"raiz": None, "tabla": [], "aproximaciones": [], "error_message": msg, "mensaje": msg, "convergio": False}
    if max_iter < 1:
        msg = "Las iteraciones deben ser al menos 1."
        return {"raiz": None, "tabla": [], "aproximaciones": [], "error_message": msg, "mensaje": msg, "convergio": False}

    aproximaciones = [convertir_complex(x0), convertir_complex(x1), convertir_complex(x2)]

    # i | x0 | x1 | x2 | x | error absoluto
    tabla = []
    error_message = ""
    convergio = False
    x = None

    for i in range(max_iter):

        # obtener delta
        delta = (x0 - x2) * (x1 - x2) * (x0 - x1)

        if delta == 0:
            error_message = "No se puede continuar: existen puntos iniciales repetidos."
            break

        # obtener a
        a = (((f(x0) - f(x2)) * (x1 - x2))- ((f(x1) - f(x2)) * (x0 - x2))) / delta

        # obtener b
        b = (((x0 - x2) ** 2) * (f(x1) - f(x2))- ((x1 - x2) ** 2) * (f(x0) - f(x2))) / delta

        # obtener c
        c = f(x2)

        # calcular x
        discriminante = cmath.sqrt(b ** 2 - 4 * a * c)

        if abs(b + discriminante) > abs(b - discriminante):
            denominador = b + discriminante
        else:
            denominador = b - discriminante

        if denominador == 0:
            error_message = "No se puede continuar: el denominador es cero."
            break

        x = x2 - (2 * c) / denominador

        error_abs = abs(x - x2)

        tabla.append([
            i,
            convertir_complex(x0),
            convertir_complex(x1),
            convertir_complex(x2),
            convertir_complex(x),
            error_abs
        ])

        aproximaciones.append(convertir_complex(x))

        if error_abs <= error_max:
            convergio = True
            error_message = f"Se alcanzo la tolerancia de error en la iteracion {i}."
            break

        x0 = x1
        x1 = x2
        x2 = x
    else:
        error_message = (
            f"No convergió en {max_iter} iteraciones: el último valor no cumple "
            "el error máximo. Sube el número de iteraciones o cambia los puntos iniciales."
        )

    return {
        "raiz": convertir_complex(complex(x)) if x is not None else None,
        "tabla": tabla,
        "aproximaciones": aproximaciones,
        "error_message": error_message,
        "mensaje": error_message,
        "convergio": convergio,
    }


def muller_method(data):
    try:
        f = crear_funcion_compleja(data.function)
        return muller_core(f, data.x0, data.x1, data.x2, data.error_max, data.max_iter)
    except (ValueError, ZeroDivisionError, OverflowError) as e:
        mensaje = f"Error: {e}"
        return {
            "raiz": None,
            "tabla": [],
            "aproximaciones": [],
            "error_message": mensaje,
            "mensaje": mensaje,
            "convergio": False,
        }

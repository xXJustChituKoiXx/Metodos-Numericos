from auxiliares import construir_funcion


def fake_position_metod(data):
    ## tabla: i | x0 | x1 | xn | signo f(x0)*f(xn) | signo f(x1)*f(xn) | Error abs
    tabla = []
    aproximaciones = []
    error_message = ""
    convergio = False

    x0 = data.x0
    x1 = data.x1
    xn = None

    try:
        if data.error_max <= 0:
            raise ValueError("El error máximo debe ser mayor a cero.")
        if data.max_iter < 1:
            raise ValueError("Las iteraciones deben ser al menos 1.")

        f = construir_funcion(data.function)

        if (f(x0) * f(x1)) < 0:
            aproximaciones.append(x0)
            aproximaciones.append(x1)

            xn_anterior = None

            for i in range(data.max_iter):
                # Recta secante entre (x0, f(x0)) y (x1, f(x1))
                f0, f1 = f(x0), f(x1)
                denom = f1 - f0
                if abs(denom) < 1e-15:
                    error_message = "Error: El denominador f(x1) - f(x0) se hizo cero."
                    break
                xn = x1 - f1 * (x1 - x0) / denom

                aproximaciones.append(xn)

                if xn_anterior is not None:
                    error_abs = abs(xn - xn_anterior)
                else:
                    error_abs = "-"

                fxn = f(xn)
                signo_x0 = ((f0 * fxn) > 0) - ((f0 * fxn) < 0)
                signo_x1 = ((f1 * fxn) > 0) - ((f1 * fxn) < 0)

                tabla.append([i, x0, x1, xn, signo_x0, signo_x1, error_abs])

                if fxn == 0 or (xn_anterior is not None and error_abs < data.error_max):
                    convergio = True
                    error_message = f"Convergió en {i + 1} iteraciones."
                    break

                xn_anterior = xn

                if (f0 * fxn) < 0:
                    x1 = xn
                else:
                    x0 = xn
            else:
                error_message = (
                    f"No convergió en {data.max_iter} iteraciones: el último valor "
                    "no cumple el error máximo. Sube el número de iteraciones."
                )
        else:
            error_message = "En este intervalo no hay una raiz (f(x0) y f(x1) tienen el mismo signo)"
            xn = None
    except (ValueError, ZeroDivisionError, OverflowError) as e:
        error_message = f"Error: {e}"

    return {
        "tabla": tabla,
        "aproximaciones": aproximaciones,
        "raiz": xn,
        "message_error": error_message,
        "mensaje": error_message,
        "convergio": convergio,
    }

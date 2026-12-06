import re

from auxiliares import construir_edo, preparar_malla_edo


def _runge_kutta_2(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    # Tambien se acepta t como variable independiente (se lee como x)
    f = construir_edo(re.sub(r"(?<![A-Za-z_])t(?![A-Za-z_])", "x", data.function))
    xs, h, n_pasos = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    y_actual = float(data.y0)
    ys = [y_actual]
    tabla = [[0, xs[0], y_actual, None, None, None]]

    for i in range(n_pasos):
        x_act = xs[i]
        h_paso = xs[i + 1] - x_act

        # Punto medio
        k1 = f(x_act, y_actual)
        k2 = f(x_act + 0.5 * h_paso, y_actual + 0.5 * h_paso * k1)

        y_actual = y_actual + h_paso * k2
        ys.append(y_actual)
        tabla.append([i + 1, xs[i + 1], y_actual, k1, k2, h_paso])

    return {
        "x0": float(data.x0),
        "y0": float(data.y0),
        "xf": float(data.xf),
        "h": h,
        "n": n_pasos,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": ys[-1],
        "tabla": tabla,
        "mensaje": f"Método de Runge-Kutta de 2do orden resuelto en {n_pasos} pasos hasta x = {xs[-1]:g}.",
    }


def ctr_runge_kutta_2(data) -> dict:
    try:
        return _runge_kutta_2(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

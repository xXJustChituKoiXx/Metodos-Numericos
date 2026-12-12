import re

from auxiliares import construir_edo, verificar_finito, paso_rk4, preparar_malla_edo


def _adams_bashforth(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    f = construir_edo(re.sub(r"(?<![A-Za-z_])t(?![A-Za-z_])", "x", data.function))
    xs, h, n_pasos = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    y0 = float(data.y0)
    ys = [y0]
    fs = [f(xs[0], y0)]
    tabla = [[0, xs[0], y0, fs[0], None, "Condición inicial"]]

    for i in range(n_pasos):
        h_paso = xs[i + 1] - xs[i]

        if i < 2:
            y_sig = paso_rk4(f, xs[i], ys[i], h_paso)
            etapa = "Arranque RK4"
        else:
            y_sig = ys[i] + (h_paso / 12.0) * (23.0 * fs[i] - 16.0 * fs[i - 1] + 5.0 * fs[i - 2])
            etapa = "AB3"

        verificar_finito(y_sig, xs[i + 1])
        ys.append(y_sig)
        fs.append(f(xs[i + 1], y_sig))
        tabla.append([i + 1, xs[i + 1], y_sig, fs[-1], h_paso, etapa])

    return {
        "x0": float(data.x0),
        "y0": y0,
        "xf": float(data.xf),
        "h": h,
        "n": n_pasos,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": ys[-1],
        "tabla": tabla,
        "mensaje": f"Método Adams-Bashforth de 3 pasos resuelto en {n_pasos} pasos hasta x = {xs[-1]:g}.",
    }


def ctr_adams_bashforth(data) -> dict:
    try:
        return _adams_bashforth(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

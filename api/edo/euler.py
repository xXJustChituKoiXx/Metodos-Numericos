from auxiliares import construir_edo, verificar_finito, preparar_malla_edo


def _euler(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    f = construir_edo(data.function)
    xs, h, n_pasos = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    y_actual = float(data.y0)
    ys = [y_actual]
    f0 = f(xs[0], y_actual)
    tabla = [[0, xs[0], y_actual, f0, None]]

    for i in range(n_pasos):
        x_act = xs[i]
        pendiente = f(x_act, y_actual)
        h_paso = xs[i + 1] - x_act
        y_siguiente = y_actual + h_paso * pendiente

        verificar_finito(y_siguiente, xs[i + 1])
        y_actual = y_siguiente
        ys.append(y_actual)
        f_sig = f(xs[i + 1], y_actual)
        tabla.append([i + 1, xs[i + 1], y_actual, f_sig, h_paso])

    return {
        "x0": float(data.x0),
        "y0": float(data.y0),
        "xf": float(data.xf),
        "h": h,
        "n": n_pasos,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": ys[-1],
        "tabla": tabla,
        "mensaje": f"Método de Euler resuelto en {n_pasos} pasos hasta x = {xs[-1]:g}.",
    }


def ctr_euler(data) -> dict:
    try:
        return _euler(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
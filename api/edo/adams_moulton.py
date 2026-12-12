from auxiliares import construir_edo, verificar_finito, paso_rk4, preparar_malla_edo


def _adams_moulton(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    f = construir_edo(data.function)
    xs, h, n_pasos = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    y0 = float(data.y0)
    ys = [y0]
    fs = [f(xs[0], y0)]
    tabla = [[0, xs[0], y0, None, None, "Condición inicial"]]

    if n_pasos >= 1:
        h0 = xs[1] - xs[0]
        y1 = paso_rk4(f, xs[0], ys[0], h0)
        verificar_finito(y1, xs[1])
        ys.append(y1)
        fs.append(f(xs[1], y1))
        tabla.append([1, xs[1], y1, None, h0, "Arranque RK4"])

    for i in range(1, n_pasos):
        h_paso = xs[i + 1] - xs[i]
        # Predictor AB2: y_{i+1}^* = y_i + (h/2) * [3 f(x_i, y_i) - f(x_{i-1}, y_{i-1})]
        y_pred = ys[i] + (h_paso / 2.0) * (3.0 * fs[i] - fs[i - 1])
        f_pred = f(xs[i + 1], y_pred)

        # Corrector AM2 (orden 3): y_{i+1} = y_i + (h/12) * [5 f(x_{i+1}, y_{i+1}^*) + 8 f(x_i, y_i) - f(x_{i-1}, y_{i-1})]
        y_corr = ys[i] + (h_paso / 12.0) * (5.0 * f_pred + 8.0 * fs[i] - fs[i - 1])

        verificar_finito(y_corr, xs[i + 1])
        ys.append(y_corr)
        fs.append(f(xs[i + 1], y_corr))
        tabla.append([i + 1, xs[i + 1], y_corr, y_pred, h_paso, "AB2 + AM2"])

    return {
        "x0": float(data.x0),
        "y0": y0,
        "xf": float(data.xf),
        "h": h,
        "n": n_pasos,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": ys[-1],
        "tabla": tabla,
        "mensaje": f"Método predictor-corrector Adams-Moulton resuelto en {n_pasos} pasos hasta x = {xs[-1]:g}.",
    }


def ctr_adams_moulton(data) -> dict:
    try:
        return _adams_moulton(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
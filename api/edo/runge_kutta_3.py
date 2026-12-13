from auxiliares import construir_edo, preparar_malla_edo, verificar_finito


def _runge_kutta_3(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    f = construir_edo(data.function)
    xs, h, n = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    ys = [float(data.y0)]
    tabla = []
    y = float(data.y0)

    for i in range(n):
        x = xs[i]
        h_paso = xs[i + 1] - x
        k1 = f(x, y)
        k2 = f(x + h_paso / 2.0, y + (h_paso / 2.0) * k1)
        k3 = f(x + h_paso, y - h_paso * k1 + 2.0 * h_paso * k2)

        y_new = y + (h_paso / 6.0) * (k1 + 4.0 * k2 + k3)
        verificar_finito(y_new, xs[i + 1])

        tabla.append([i, x, y, float(k1), float(k2), float(k3), h_paso, float(y_new)])
        ys.append(float(y_new))
        y = float(y_new)

    return {
        "xf": float(data.xf),
        "resultado": float(ys[-1]),
        "n": n,
        "h": h,
        "tabla": tabla,
        "t": xs,
        "y": ys,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "mensaje": f"Runge-Kutta 3 completado con {n} pasos.",
    }


def ctr_runge_kutta_3(data) -> dict:
    try:
        return _runge_kutta_3(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
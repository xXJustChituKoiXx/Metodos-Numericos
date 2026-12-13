import sympy as sp


def ctr_runge_kutta_3(data) -> dict:
    x_sym, y_sym = sp.symbols("x y")
    f = sp.lambdify((x_sym, y_sym), sp.sympify(data.function), modules="numpy")

    # Calcular h y n
    if data.h is not None and data.h != 0:
        n = int(round((data.xf - data.x0) / data.h))
        if n == 0:
            raise ValueError("El paso h es demasiado grande para el intervalo.")
        h = (data.xf - data.x0) / n
    elif data.n is not None and data.n >= 1:
        n = int(data.n)
        h = (data.xf - data.x0) / n
    else:
        raise ValueError("Debe proporcionar h o n.")

    xs = [float(data.x0)]
    ys = [float(data.y0)]
    tabla = []

    x = float(data.x0)
    y = float(data.y0)

    for i in range(n):
        k1 = f(x, y)
        k2 = f(x + h / 2, y + (h / 2) * k1)
        k3 = f(x + h, y - h * k1 + 2 * h * k2)

        y_new = y + (h / 6) * (k1 + 4 * k2 + k3)
        x_new = x + h

        tabla.append([i, x, y, float(k1), float(k2), float(k3), h, float(y_new)])

        xs.append(x_new)
        ys.append(float(y_new))
        x = x_new
        y = float(y_new)

    return {
        "xf": data.xf,
        "resultado": float(ys[-1]),
        "n": n,
        "h": h,
        "tabla": tabla,
        "t": xs,
        "y": ys,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "mensaje": f"Runge-Kutta 3 completado con {n} pasos.",
    }
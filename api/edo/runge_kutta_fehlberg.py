import sympy as sp


def ctr_runge_kutta_fehlberg(data) -> dict:
    x_sym, y_sym = sp.symbols("x y")
    f = sp.lambdify((x_sym, y_sym), sp.sympify(data.function), modules="numpy")

    x0 = float(data.x0)
    y0 = float(data.y0)
    xf = float(data.xf)
    tol = float(data.tol) if data.tol is not None else 1e-6

    if data.h_inicial is not None and data.h_inicial != 0:
        h = float(data.h_inicial)
    else:
        h = (xf - x0) / 100.0

    # Coeficientes RKF45
    c = [0, 1/4, 3/8, 12/13, 1, 1/2]
    a = [
        [],
        [1/4],
        [3/32, 9/32],
        [1932/2197, -7200/2197, 7296/2197],
        [439/216, -8, 3680/513, -845/4104],
        [-8/27, 2, -3544/2565, 1859/4104, -11/40],
    ]
    b4 = [25/216, 0, 1408/2565, 2197/4104, -1/5, 0]
    b5 = [16/135, 0, 6656/12825, 28561/56430, -9/50, 2/55]

    x = x0
    y = y0
    xs = [x]
    ys = [y]
    tabla = []
    paso = 0

    while x < xf - 1e-12:
        if x + h > xf:
            h = xf - x

        k = []
        for i in range(6):
            yi = y + h * sum(a[i][j] * k[j] for j in range(i))
            xi = x + c[i] * h
            k.append(float(f(xi, yi)))

        y4 = y + h * sum(b4[i] * k[i] for i in range(6))
        y5 = y + h * sum(b5[i] * k[i] for i in range(6))

        error = abs(y5 - y4)
        tabla.append([paso + 1, x, y, h, error, float(y5)])

        if error <= tol:
            x += h
            y = y5
            xs.append(x)
            ys.append(float(y))

        if error == 0:
            factor = 2.0
        else:
            factor = 0.9 * (tol / error) ** 0.2
        factor = min(max(factor, 0.1), 2.0)
        h *= factor

        paso += 1
        if paso > 10000:
            break

    return {
        "xf": xf,
        "resultado": float(ys[-1]),
        "tol": tol,
        "h_inicial": data.h_inicial,
        "tabla": tabla,
        "t": xs,
        "y": ys,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "mensaje": f"RKF45 completado. Pasos aceptados: {len(xs)-1}.",
    }
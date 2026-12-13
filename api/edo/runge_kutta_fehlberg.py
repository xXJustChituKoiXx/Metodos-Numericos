from auxiliares import construir_edo, verificar_finito


def _runge_kutta_fehlberg(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    f = construir_edo(data.function)

    x0 = float(data.x0)
    y0 = float(data.y0)
    xf = float(data.xf)
    if abs(xf - x0) <= 1e-9:
        raise ValueError("El valor inicial x0 y el final xf deben ser distintos.")

    tol = float(data.tol) if data.tol is not None else 1e-6
    if tol <= 0:
        raise ValueError("La tolerancia debe ser mayor que 0.")

    direccion = 1.0 if xf > x0 else -1.0
    if data.h_inicial is not None:
        h0 = float(data.h_inicial)
        if abs(h0) <= 1e-12:
            raise ValueError("El paso 'h_inicial' debe ser distinto de 0.")
        if (xf - x0) * h0 < 0:
            raise ValueError("El signo de 'h_inicial' no coincide con la dirección de x0 a xf.")
        h_abs = abs(h0)
    else:
        h_abs = abs(xf - x0) / 100.0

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

    while abs(xf - x) > 1e-12:
        restante = abs(xf - x)
        if h_abs > restante:
            h_abs = restante
        h = direccion * h_abs

        k = []
        for i in range(6):
            yi = y + h * sum(a[i][j] * k[j] for j in range(i))
            xi = x + c[i] * h
            k.append(f(xi, yi))

        y4 = y + h * sum(b4[i] * k[i] for i in range(6))
        y5 = y + h * sum(b5[i] * k[i] for i in range(6))
        verificar_finito(y5, x + h)

        error = abs(y5 - y4)
        tabla.append([paso + 1, x, y, h, error, float(y5)])

        if error <= tol:
            x += h
            if abs(xf - x) <= 1e-12:
                x = xf
            y = y5
            xs.append(x)
            ys.append(float(y))

        factor = 2.0 if error == 0 else min(max(0.9 * (tol / error) ** 0.2, 0.1), 2.0)
        h_abs *= factor

        paso += 1
        if paso > 10000:
            raise ValueError("Se alcanzó el límite de 10000 pasos sin llegar a xf (la EDO puede divergir o requerir mayor tolerancia).")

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


def ctr_runge_kutta_fehlberg(data) -> dict:
    try:
        return _runge_kutta_fehlberg(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
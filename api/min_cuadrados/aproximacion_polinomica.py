from auxiliares import (
    evaluar_coeficientes,
    generar_puntos_curva,
    parse_puntos,
)

GRADO_MAXIMO = 8


def _invertir(matriz: list) -> list:
    n = len(matriz)
    aug = [list(map(float, fila)) + [1.0 if i == j else 0.0 for j in range(n)] for i, fila in enumerate(matriz)]

    for c in range(n):
        pivote = max(range(c, n), key=lambda r: abs(aug[r][c]))
        if abs(aug[pivote][c]) < 1e-12:
            raise ValueError("La matriz del sistema es singular: revise los puntos o reduzca el grado.")
        aug[c], aug[pivote] = aug[pivote], aug[c]

        aug[c] = [v / aug[c][c] for v in aug[c]]
        for r in range(n):
            if r != c:
                factor = aug[r][c]
                aug[r] = [a - factor * b for a, b in zip(aug[r], aug[c])]

    return [fila[n:] for fila in aug]


def _aproximacion_polinomica(data) -> dict:
    grado = int(data.grado)
    if not 1 <= grado <= GRADO_MAXIMO:
        raise ValueError(f"El grado debe estar entre 1 y {GRADO_MAXIMO}.")

    puntos = sorted([[float(p[0]), float(p[1])] for p in parse_puntos(data.puntos)], key=lambda p: p[0])
    m = len(puntos)
    if grado >= m:
        raise ValueError(f"El grado ({grado}) debe ser menor que la cantidad de puntos ({m}).")

    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]
    k = grado + 1

    encabezados = ["i", "xi", "yi"]
    encabezados += [f"xi^{p}" for p in range(2, 2 * grado + 1)]
    encabezados += ["xi*yi"] + [f"xi^{p}*yi" for p in range(2, grado + 1)]

    sumas_tabla = []
    for i, (x, y) in enumerate(puntos):
        fila = [i, x, y] + [x ** p for p in range(2, 2 * grado + 1)]
        fila += [x ** p * y for p in range(1, grado + 1)]
        sumas_tabla.append(fila)

    sumatoria = [sum(fila[c] for fila in sumas_tabla) for c in range(1, len(encabezados))]

    S = [float(m)] + [sum(x ** p for x in xs) for p in range(1, 2 * grado + 1)]
    T = [sum(x ** p * y for x, y in zip(xs, ys)) for p in range(0, grado + 1)]

    matriz = [[S[i + j] for j in range(k)] + [T[i]] for i in range(k)]
    inversa = _invertir([fila[:k] for fila in matriz])

    a = [sum(inversa[i][j] * T[j] for j in range(k)) for i in range(k)]
    coeficientes = list(reversed(a))  

    y_aprox = [evaluar_coeficientes(coeficientes, x) for x in xs]
    errores = [y - ya for y, ya in zip(ys, y_aprox)]
    sse = sum(e * e for e in errores)

    tabla = [[i + 1, xs[i], ys[i], y_aprox[i], errores[i], errores[i] ** 2] for i in range(m)]

    x_eval = float(data.x_evaluar) if data.x_evaluar is not None else None
    y_eval = evaluar_coeficientes(coeficientes, x_eval) if x_eval is not None else None

    return {
        "grado": grado,
        "num_puntos": m,
        "puntos": puntos,
        "sumas_encabezados": encabezados,
        "sumas_tabla": sumas_tabla,
        "sumatoria": sumatoria,
        "matriz": matriz,
        "inversa": inversa,
        "a": a,
        "coeficientes": coeficientes,
        "curva": generar_puntos_curva(coeficientes, xs),
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "resultado": y_eval if y_eval is not None else coeficientes,
        "error_cuadratico_total": sse,
        "ecm": sse / m,
        "tabla": tabla,
        "mensaje": f"Polinomio de grado {grado} ajustado por ecuaciones normales sobre {m} puntos.",
    }


def ctr_aproximacion_polinomica(data) -> dict:
    try:
        return _aproximacion_polinomica(data)
    except Exception as e:
        return {
            "resultado": None,
            "puntos": [],
            "coeficientes": [],
            "curva": [],
            "tabla": [],
            "mensaje": f"Error: {e}",
        }

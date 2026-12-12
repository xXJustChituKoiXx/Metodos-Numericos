from fractions import Fraction

from auxiliares import (
    evaluar_coeficientes,
    generar_puntos_curva,
    parse_puntos,
)

GRADO_MAXIMO = 8


def _invertir(matriz: list) -> list:
    """Inversa por Gauss-Jordan con fracciones exactas.

    Con numeros en punto flotante, las ecuaciones normales se vuelven
    inestables cuando las x son grandes (por ejemplo anos: 2020, 2021...),
    y el resultado salia muy lejos del real. Con Fraction no se pierde
    ningun digito; al final se convierte a float para mostrar.
    """
    n = len(matriz)
    aug = [
        [Fraction(v) for v in fila] + [Fraction(1 if i == j else 0) for j in range(n)]
        for i, fila in enumerate(matriz)
    ]

    for c in range(n):
        pivote = max(range(c, n), key=lambda r: abs(aug[r][c]))
        if aug[pivote][c] == 0:
            raise ValueError("La matriz del sistema es singular: revise los puntos o reduzca el grado.")
        aug[c], aug[pivote] = aug[pivote], aug[c]

        p = aug[c][c]
        aug[c] = [v / p for v in aug[c]]
        for r in range(n):
            if r != c and aug[r][c] != 0:
                factor = aug[r][c]
                aug[r] = [a - factor * b for a, b in zip(aug[r], aug[c])]

    return [fila[n:] for fila in aug]


def _evaluar_exacto(coeficientes: list, x: float) -> float:
    """Horner con fracciones (los coeficientes de mayor a menor)."""
    xf = Fraction(x)
    y = Fraction(0)
    for c in coeficientes:
        y = y * xf + c
    return float(y)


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

    xs_f = [Fraction(x) for x in xs]
    ys_f = [Fraction(y) for y in ys]
    S = [Fraction(m)] + [sum(x ** p for x in xs_f) for p in range(1, 2 * grado + 1)]
    T = [sum(x ** p * y for x, y in zip(xs_f, ys_f)) for p in range(0, grado + 1)]

    matriz_exacta = [[S[i + j] for j in range(k)] for i in range(k)]
    inversa_exacta = _invertir(matriz_exacta)

    a_exacta = [sum(inversa_exacta[i][j] * T[j] for j in range(k)) for i in range(k)]
    coef_exactos = list(reversed(a_exacta))

    matriz = [[float(S[i + j]) for j in range(k)] + [float(T[i])] for i in range(k)]
    inversa = [[float(v) for v in fila] for fila in inversa_exacta]
    a = [float(v) for v in a_exacta]
    coeficientes = [float(v) for v in coef_exactos]

    y_aprox = [_evaluar_exacto(coef_exactos, x) for x in xs]
    errores = [y - ya for y, ya in zip(ys, y_aprox)]
    sse = sum(e * e for e in errores)

    tabla = [[i + 1, xs[i], ys[i], y_aprox[i], errores[i], errores[i] ** 2] for i in range(m)]

    x_eval = float(data.x_evaluar) if data.x_evaluar is not None else None
    y_eval = _evaluar_exacto(coef_exactos, x_eval) if x_eval is not None else None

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
        "curva": generar_puntos_curva(lambda x: _evaluar_exacto(coef_exactos, x), xs),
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

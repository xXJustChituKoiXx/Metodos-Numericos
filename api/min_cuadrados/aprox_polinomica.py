import numpy as np

from auxiliares import (
    evaluar_coeficientes,
    generar_puntos_curva,
    parse_puntos,
)


def _formatear_polinomio_texto(coeficientes: list[float]) -> str:
    grado = len(coeficientes) - 1
    terminos = []

    for idx, c in enumerate(coeficientes):
        pot = grado - idx
        if abs(c) < 1e-12:
            continue

        signo = "-" if c < 0 else "+"
        mag = abs(c)
        val_str = f"{mag:.8g}"

        if pot == 0:
            cuerpo = val_str
        elif pot == 1:
            cuerpo = "x" if abs(mag - 1.0) < 1e-12 else f"{val_str}*x"
        else:
            cuerpo = f"x**{pot}" if abs(mag - 1.0) < 1e-12 else f"{val_str}*x**{pot}"

        if not terminos:
            terminos.append(f"-{cuerpo}" if signo == "-" else cuerpo)
        else:
            terminos.append(f" {signo} {cuerpo}")

    return "".join(terminos) if terminos else "0"


def _aprox_polinomica_min_cuadrados(data) -> dict:
    grado = int(data.grado)
    if grado < 0:
        raise ValueError("El grado del polinomio debe ser mayor o igual a 0.")

    pares = parse_puntos(data.puntos)
    if len(pares) < 2:
        raise ValueError("Se requieren al menos 2 puntos para ajustar un polinomio.")

    puntos = sorted([[float(p[0]), float(p[1])] for p in pares], key=lambda p: p[0])
    m = len(puntos)

    if grado >= m:
        raise ValueError(
            f"El grado ({grado}) debe ser menor que la cantidad de puntos ({m}) para un ajuste por mínimos cuadrados."
        )

    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    x_arr = np.array(xs, dtype=float)
    y_arr = np.array(ys, dtype=float)

    distintos = len(set(xs))
    if distintos <= grado:
        raise ValueError(
            f"Para grado {grado} se necesitan al menos {grado + 1} valores distintos de x "
            f"(hay {distintos}). Reduce el grado o agrega puntos con otras x."
        )

    # Se ajusta sobre u = (x - centro) / escala para que la matriz no se
    # vuelva casi singular con x grandes (por ejemplo anos: 2020, 2021...).
    centro = float(np.mean(x_arr))
    escala = float(np.max(np.abs(x_arr - centro))) or 1.0
    u_arr = (x_arr - centro) / escala

    vander = np.vander(u_arr, N=grado + 1, increasing=False)
    coef_u, _, rango, _ = np.linalg.lstsq(vander, y_arr, rcond=None)
    if rango < grado + 1:
        raise ValueError("Los puntos no alcanzan para determinar un polinomio de ese grado.")

    def evaluar(x):
        return float(np.polyval(coef_u, (x - centro) / escala))

    # Coeficientes en x para mostrar el polinomio: P(x) = Q((x - centro) / escala)
    coeficientes = [float(c) for c in np.poly1d(coef_u)(np.poly1d([1.0 / escala, -centro / escala])).coeffs]
    coeficientes = [0.0] * (grado + 1 - len(coeficientes)) + coeficientes

    y_pred = [evaluar(x) for x in xs]
    y_pred_arr = np.array(y_pred, dtype=float)

    errores = y_arr - y_pred_arr
    errores_cuad = errores ** 2

    sse = float(np.sum(errores_cuad))
    ecm = float(np.mean(errores_cuad))

    tabla = [
        [
            idx + 1,
            xs[idx],
            ys[idx],
            float(y_pred_arr[idx]),
            float(errores[idx]),
            float(errores_cuad[idx]),
        ]
        for idx in range(m)
    ]

    expresion = _formatear_polinomio_texto(coeficientes)
    curva = generar_puntos_curva(evaluar, xs)

    x_eval = float(data.x_evaluar) if data.x_evaluar is not None else None
    y_eval = evaluar(x_eval) if x_eval is not None else None

    return {
        "grado": grado,
        "num_puntos": m,
        "puntos": puntos,
        "coeficientes": coeficientes,
        "funcion": expresion,
        "curva": curva,
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "resultado": y_eval if y_eval is not None else expresion,
        "error_cuadratico_total": sse,
        "ecm": ecm,
        "tabla": tabla,
        "mensaje": f"Polinomio de grado {grado} ajustado por mínimos cuadrados sobre {m} puntos.",
    }


def ctr_aprox_polinomica_min_cuadrados(data) -> dict:
    try:
        return _aprox_polinomica_min_cuadrados(data)
    except Exception as e:
        return {
            "resultado": None,
            "puntos": [],
            "coeficientes": [],
            "funcion": None,
            "curva": [],
            "tabla": [],
            "mensaje": f"Error: {e}",
        }
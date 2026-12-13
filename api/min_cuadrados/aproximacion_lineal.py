import numpy as np
from auxiliares import evaluar_coeficientes, generar_puntos_curva, parse_puntos


def _aproximacion_lineal(data) -> dict:
    """
    Ajusta una recta y = m*x + b por mínimos cuadrados.
    """
    pares = parse_puntos(data.puntos)
    if len(pares) < 2:
        raise ValueError("Se requieren al menos 2 puntos para la regresión lineal.")

    puntos = sorted([[float(p[0]), float(p[1])] for p in pares], key=lambda p: p[0])
    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    if len(set(xs)) < 2:
        raise ValueError("Se requieren al menos 2 valores distintos de x para ajustar una recta.")

    x_arr = np.array(xs, dtype=float)
    y_arr = np.array(ys, dtype=float)

    # Construir matriz de diseño [x, 1] y resolver por mínimos cuadrados
    A = np.vstack([x_arr, np.ones(len(x_arr))]).T
    m, b = np.linalg.lstsq(A, y_arr, rcond=None)[0]

    y_pred = m * x_arr + b
    errores = y_arr - y_pred
    errores_cuad = errores ** 2

    sse = float(np.sum(errores_cuad))
    ecm = float(np.mean(errores_cuad))

    tabla = [
        [i + 1, xs[i], ys[i], float(y_pred[i]), float(errores[i]), float(errores_cuad[i])]
        for i in range(len(xs))
    ]

    # Formatear la expresión
    expresion = f"{m:.8g}*x + {b:.8g}"

    # Para la gráfica usamos los coeficientes [m, b] (evaluar_coeficientes los interpreta como m*x + b)
    coeficientes = [float(m), float(b)]
    curva = generar_puntos_curva(coeficientes, xs)

    x_eval = float(data.x_evaluar) if getattr(data, "x_evaluar", None) is not None else None
    y_eval = evaluar_coeficientes(coeficientes, x_eval) if x_eval is not None else None

    return {
        "coeficientes": {"pendiente": float(m), "intercepto": float(b)},
        "funcion": expresion,
        "curva": curva,
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "resultado": y_eval if y_eval is not None else expresion,
        "error_cuadratico_total": sse,
        "ecm": ecm,
        "tabla": tabla,
        "mensaje": f"Recta ajustada: y = {expresion}",
    }


def ctr_aproximacion_lineal(data) -> dict:
    try:
        return _aproximacion_lineal(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "curva": [], "puntos": [], "mensaje": f"Error: {e}"}
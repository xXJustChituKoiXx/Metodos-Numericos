import numpy as np
from auxiliares import parse_puntos


def _generar_curva_exponencial(a: float, b: float, xs: list[float], num_muestras: int = 80) -> list[list[float]]:
    """Genera pares [x, a*exp(b*x)] para la gráfica."""
    if not xs:
        return []
    x_min, x_max = min(xs), max(xs)
    paso = (x_max - x_min) / (num_muestras - 1) if x_max > x_min else 1.0
    return [
        [x_min + i * paso, a * np.exp(b * (x_min + i * paso))]
        for i in range(num_muestras)
    ]


def ctr_aproximacion_exponencial(data) -> dict:
    """
    Ajusta una curva y = a * exp(b*x) por mínimos cuadrados
    (transformando a ln(y) = ln(a) + b*x).
    """
    pares = parse_puntos(data.puntos)
    if len(pares) < 2:
        raise ValueError("Se requieren al menos 2 puntos para la regresión exponencial.")

    puntos = sorted([[float(p[0]), float(p[1])] for p in pares], key=lambda p: p[0])
    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    if any(y <= 0 for y in ys):
        raise ValueError("Los valores de y deben ser positivos para la regresión exponencial.")

    x_arr = np.array(xs, dtype=float)
    y_arr = np.array(ys, dtype=float)

    ln_y = np.log(y_arr)

    # Ajuste lineal a (x, ln(y))
    A = np.vstack([x_arr, np.ones(len(x_arr))]).T
    b, ln_a = np.linalg.lstsq(A, ln_y, rcond=None)[0]
    a = float(np.exp(ln_a))

    y_pred = a * np.exp(b * x_arr)
    errores = y_arr - y_pred
    errores_cuad = errores ** 2

    sse = float(np.sum(errores_cuad))
    ecm = float(np.mean(errores_cuad))

    tabla = [
        [i + 1, xs[i], ys[i], float(y_pred[i]), float(errores[i]), float(errores_cuad[i])]
        for i in range(len(xs))
    ]

    expresion = f"{a:.8g}*exp({b:.8g}*x)"
    curva = _generar_curva_exponencial(a, b, xs)

    x_eval = float(data.x_evaluar) if getattr(data, "x_evaluar", None) is not None else None
    y_eval = a * np.exp(b * x_eval) if x_eval is not None else None

    return {
        "coeficientes": {"a": a, "b": float(b)},
        "funcion": expresion,
        "curva": curva,
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "resultado": y_eval if y_eval is not None else expresion,
        "error_cuadratico_total": sse,
        "ecm": ecm,
        "tabla": tabla,
        "mensaje": f"Curva exponencial ajustada: y = {expresion}",
    }
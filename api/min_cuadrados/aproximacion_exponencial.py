import math
import numpy as np
from auxiliares import generar_puntos_curva, parse_puntos


def _exp_segura(a: float, b: float, x: float) -> float:
    exponente = float(b) * float(x)
    if exponente > 709.0:
        raise ValueError(f"La función exponencial se desborda en x = {x:g}.")
    val = float(a * math.exp(exponente))
    if not math.isfinite(val):
        raise ValueError(f"La función exponencial no es finita en x = {x:g}.")
    return val


def _aproximacion_exponencial(data) -> dict:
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

    if len(set(xs)) < 2:
        raise ValueError("Se requieren al menos 2 valores distintos de x para ajustar la curva exponencial.")
    if any(y <= 0 for y in ys):
        raise ValueError("Los valores de y deben ser positivos para la regresión exponencial.")

    x_arr = np.array(xs, dtype=float)
    y_arr = np.array(ys, dtype=float)

    ln_y = np.log(y_arr)

    # Ajuste lineal a (x, ln(y))
    A = np.vstack([x_arr, np.ones(len(x_arr))]).T
    b, ln_a = np.linalg.lstsq(A, ln_y, rcond=None)[0]
    b = float(b)
    if float(ln_a) > 709.0:
        raise ValueError("El parámetro 'a' de la curva exponencial se desborda.")
    a = float(math.exp(float(ln_a)))

    y_pred = np.array([_exp_segura(a, b, x) for x in xs], dtype=float)
    errores = y_arr - y_pred
    errores_cuad = errores ** 2

    sse = float(np.sum(errores_cuad))
    ecm = float(np.mean(errores_cuad))

    tabla = [
        [i + 1, xs[i], ys[i], float(y_pred[i]), float(errores[i]), float(errores_cuad[i])]
        for i in range(len(xs))
    ]

    expresion = f"{a:.8g}*exp({b:.8g}*x)"
    curva = generar_puntos_curva(lambda x: _exp_segura(a, b, x), xs)

    x_eval = float(data.x_evaluar) if getattr(data, "x_evaluar", None) is not None else None
    y_eval = _exp_segura(a, b, x_eval) if x_eval is not None else None

    return {
        "coeficientes": {"a": a, "b": b},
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


def ctr_aproximacion_exponencial(data) -> dict:
    try:
        return _aproximacion_exponencial(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "curva": [], "puntos": [], "mensaje": f"Error: {e}"}
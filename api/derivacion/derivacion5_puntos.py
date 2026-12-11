from auxiliares import (
    construir_funcion,
    evaluar_coeficientes,
    parse_puntos,
)
from interpolacion.lagrange import Lagrange


def _derivar_coeficientes(coeficientes: list) -> list:
    grado = len(coeficientes) - 1
    if grado <= 0:
        return [0.0]
    return [coeficientes[i] * (grado - i) for i in range(grado)]


def _validar_equiespaciados_5(puntos: list, tol: float = 1e-7) -> float:
    if len(puntos) != 5:
        raise ValueError("Se requieren exactamente 5 puntos.")

    ordenados = sorted(puntos, key=lambda p: p[0])
    pasos = [ordenados[i + 1][0] - ordenados[i][0] for i in range(4)]
    h = pasos[0]

    for paso in pasos:
        if abs(paso) < 1e-12:
            raise ValueError("El paso h debe ser distinto de 0.")
        if abs(paso - h) > tol:
            raise ValueError(
                f"Los puntos no estan igualmente espaciados (paso={paso:g}, esperado={h:g})."
            )

    return sum(pasos) / len(pasos)


def _buscar_indice_nodo(puntos: list, x: float, tol: float = 1e-7) -> int:
    for idx, (xk, _) in enumerate(puntos):
        if abs(xk - x) <= tol:
            return idx
    raise ValueError(f"x = {x:g} no coincide con ninguno de los 5 nodos.")


def _formulas_5puntos_valores(y0: float, y1: float, y2: float, y3: float, y4: float, h: float) -> dict:
    # Nodos ordenados: x0, x1, x2 (centro), x3, x4 con paso h
    prog_x0 = (-25.0 * y0 + 48.0 * y1 - 36.0 * y2 + 16.0 * y3 - 3.0 * y4) / (12.0 * h)
    cent_x2 = (y0 - 8.0 * y1 + 8.0 * y3 - y4) / (12.0 * h)
    regr_x4 = (3.0 * y0 - 16.0 * y1 + 36.0 * y2 - 48.0 * y3 + 25.0 * y4) / (12.0 * h)
    return {
        "progresiva_5pts": prog_x0,
        "central_5pts": cent_x2,
        "retro_5pts": regr_x4,
    }


def _resolver_modo_puntos(data) -> dict:
    puntos = sorted(parse_puntos(data.puntos), key=lambda p: p[0])
    h = _validar_equiespaciados_5(puntos)

    interp = Lagrange(puntos)
    coeficientes = interp["coeficientes"]
    coeficientes_derivada = _derivar_coeficientes(coeficientes)

    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]
    derivs_nodos = [evaluar_coeficientes(coeficientes_derivada, xk) for xk in xs]

    if data.x is not None:
        x_eval = float(data.x)
        y_eval = evaluar_coeficientes(coeficientes_derivada, x_eval)
    else:
        x_eval = xs[2]
        y_eval = derivs_nodos[2]

    tabla = [
        [1, "Progresiva (x0)", xs[0], ys[0], derivs_nodos[0], "(h⁴/5)·f⁽⁵⁾(ξ)"],
        [2, "Intermedia (x1)", xs[1], ys[1], derivs_nodos[1], "O(h⁴)"],
        [3, "Central (x2)", xs[2], ys[2], derivs_nodos[2], "(h⁴/30)·f⁽⁵⁾(ξ)"],
        [4, "Intermedia (x3)", xs[3], ys[3], derivs_nodos[3], "O(h⁴)"],
        [5, "Regresiva (x4)", xs[4], ys[4], derivs_nodos[4], "(h⁴/5)·f⁽⁵⁾(ξ)"],
    ]

    return {
        "modo": "puntos",
        "h": h,
        "puntos": puntos,
        "coeficientes": coeficientes,
        "coeficientes_derivada": coeficientes_derivada,
        "x_evaluar": x_eval,
        "resultado": y_eval,
        "tabla": tabla,
        "mensaje": "Derivada calculada con P4'(x) sobre 5 nodos equidistantes.",
    }


def _resolver_modo_funcion(data) -> dict:
    if data.x is None or data.h is None:
        raise ValueError("Para el modo 'funcion' debes enviar 'x' y 'h'.")
    if abs(float(data.h)) < 1e-12:
        raise ValueError("El paso 'h' debe ser distinto de 0.")

    f = construir_funcion(data.function)
    x2 = float(data.x)
    h = float(data.h)

    xs = [x2 - 2.0 * h, x2 - h, x2, x2 + h, x2 + 2.0 * h]
    ys = [f(xk) for xk in xs]
    formulas = _formulas_5puntos_valores(ys[0], ys[1], ys[2], ys[3], ys[4], h)

    tabla = [
        [1, "Progresiva (x-2h)", xs[0], ys[0], formulas["progresiva_5pts"], "(h⁴/5)·f⁽⁵⁾(ξ)"],
        [2, "Central (x)", xs[2], ys[2], formulas["central_5pts"], "(h⁴/30)·f⁽⁵⁾(ξ)"],
        [3, "Regresiva (x+2h)", xs[4], ys[4], formulas["retro_5pts"], "(h⁴/5)·f⁽⁵⁾(ξ)"],
    ]

    return {
        "modo": "funcion",
        "h": h,
        "puntos": [[xk, yk] for xk, yk in zip(xs, ys)],
        "x_evaluar": x2,
        "resultado": formulas["central_5pts"],
        **formulas,
        "tabla": tabla,
        "mensaje": "Fórmulas de 5 puntos equidistantes centradas en x.",
    }


def _derivacion_5_puntos(data) -> dict:
    if data.puntos is not None and str(data.puntos).strip() != "":
        return _resolver_modo_puntos(data)
    if data.function is not None and data.function.strip() != "":
        return _resolver_modo_funcion(data)
    raise ValueError(
        "Debes proporcionar 'puntos' (5 puntos) o 'function' con 'x' y 'h'."
    )


def ctr_derivacion_5_puntos(data) -> dict:
    try:
        return _derivacion_5_puntos(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
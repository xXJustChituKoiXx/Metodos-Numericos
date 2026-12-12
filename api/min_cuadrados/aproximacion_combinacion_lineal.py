import math

from sympy import E, cos, exp, lambdify, log, pi, sin, sqrt, symbols, tan
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

from auxiliares import parse_puntos
from min_cuadrados.aproximacion_polinomica import _invertir

MAX_FUNCIONES = 8
X = symbols("x")
NOMBRES = {
    "x": X, "e": E, "pi": pi,
    "sin": sin, "sen": sin, "Sin": sin, "Sen": sin,
    "cos": cos, "Cos": cos, "tan": tan, "Tan": tan,
    "exp": exp, "Exp": exp, "log": log, "ln": log, "sqrt": sqrt,
}
TRANSFORMACIONES = standard_transformations + (implicit_multiplication_application, convert_xor)


def _construir_base(expresion: str):
    expr = parse_expr(expresion.strip(), local_dict=NOMBRES, transformations=TRANSFORMACIONES)
    libres = expr.free_symbols - {X}
    if libres:
        raise ValueError(f"'{expresion}' solo puede depender de x (sobra: {', '.join(map(str, libres))}).")
    return lambdify(X, expr, modules="math")


def _evaluar(z, nombre: str, x: float) -> float:
    try:
        valor = float(z(x))
    except (ValueError, ZeroDivisionError, OverflowError, TypeError):
        valor = math.nan
    if not math.isfinite(valor):
        raise ValueError(f"{nombre} no se puede evaluar en x = {x:g}.")
    return valor


def _transpuesta(matriz: list) -> list:
    return [list(col) for col in zip(*matriz)]


def _multiplicar(a: list, b: list) -> list:
    return [[sum(x * y for x, y in zip(fila, col)) for col in zip(*b)] for fila in a]


def _aproximacion_combinacion_lineal(data) -> dict:
    funciones = [f.strip() for f in data.funciones if f and f.strip()]
    if not 1 <= len(funciones) <= MAX_FUNCIONES:
        raise ValueError(f"Se requieren entre 1 y {MAX_FUNCIONES} funciones z_k(x).")

    puntos = [[float(p[0]), float(p[1])] for p in parse_puntos(data.puntos)]
    m, k = len(puntos), len(funciones)
    if k >= m:
        raise ValueError(f"Se necesitan mas puntos ({m}) que funciones ({k}).")

    bases = [_construir_base(f) for f in funciones]
    xs = [p[0] for p in puntos]
    ys = [p[1] for p in puntos]

    Z = [[_evaluar(z, f"z{j}(x)", x) for j, z in enumerate(bases)] for x in xs]
    ZT = _transpuesta(Z)
    ZTZ = _multiplicar(ZT, Z)
    ZTY = [fila[0] for fila in _multiplicar(ZT, [[y] for y in ys])]

    try:
        inversa = _invertir(ZTZ)
    except ValueError:
        raise ValueError("ZᵀZ es singular: las funciones no son linealmente independientes en estos puntos.")

    a = [sum(inversa[i][j] * ZTY[j] for j in range(k)) for i in range(k)]

    def f(x):
        return sum(aj * _evaluar(z, f"z{j}(x)", x) for j, (aj, z) in enumerate(zip(a, bases)))

    y_aprox = [sum(aj * zj for aj, zj in zip(a, fila)) for fila in Z]
    errores = [y - ya for y, ya in zip(ys, y_aprox)]
    sse = sum(e * e for e in errores)

    x_min, x_max = min(xs), max(xs)
    curva = []
    for s in range(121):
        x = x_min + (x_max - x_min) * s / 120
        try:
            curva.append([x, f(x)])
        except ValueError:
            pass

    x_eval = float(data.x_evaluar) if data.x_evaluar is not None else None
    y_eval = f(x_eval) if x_eval is not None else None

    return {
        "funciones": funciones,
        "num_puntos": m,
        "puntos": puntos,
        "tabla_z": [[i + 1, xs[i], ys[i], *Z[i]] for i in range(m)],
        "zt": ZT,
        "ztz": ZTZ,
        "zty": ZTY,
        "inversa": inversa,
        "a": a,
        "curva": curva,
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "resultado": y_eval if y_eval is not None else a,
        "error_cuadratico_total": sse,
        "ecm": sse / m,
        "tabla": [[i + 1, xs[i], ys[i], y_aprox[i], errores[i], errores[i] ** 2] for i in range(m)],
        "mensaje": f"Combinación lineal de {k} funciones ajustada por mínimos cuadrados sobre {m} puntos.",
    }


def ctr_aproximacion_combinacion_lineal(data) -> dict:
    try:
        return _aproximacion_combinacion_lineal(data)
    except Exception as e:
        return {
            "resultado": None,
            "puntos": [],
            "a": [],
            "curva": [],
            "tabla": [],
            "mensaje": f"Error: {e}",
        }

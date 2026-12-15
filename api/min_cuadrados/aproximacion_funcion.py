"""Aproximacion polinomial de una FUNCION continua por minimos cuadrados.

A diferencia de la version con puntos, aqui se minimiza el error en todo
el intervalo:  E = integral de a a b de (f(x) - P(x))^2 dx.
Derivando E respecto a cada coeficiente queda el sistema normal

    sum_j a_j * integral(x^(i+j)) = integral(x^i * f(x))     i = 0..n

Las integrales de potencias son exactas; las de x^i * f(x) se aproximan
con Gauss-Legendre compuesta (5 nodos por subintervalo).
"""
import math
from fractions import Fraction

from sympy import Symbol, lambdify

from auxiliares import construir_funcion, verificar_continua
from min_cuadrados.aproximacion_polinomica import _invertir

GRADO_MAXIMO = 8
SUBINTERVALOS = 200

_T = [0.0, -0.5384693101056831, 0.5384693101056831, -0.9061798459386640, 0.9061798459386640]
_W = [0.5688888888888889, 0.4786286704993665, 0.4786286704993665, 0.2369268850561891, 0.2369268850561891]


def _nodos_gauss(a: float, b: float, m: int = SUBINTERVALOS):
    """Nodos x_k y pesos w_k para integrar en [a, b] con Gauss compuesta."""
    h = (b - a) / m
    xs, ws = [], []
    for i in range(m):
        c, d = h / 2, a + (i + 0.5) * h
        for t, w in zip(_T, _W):
            xs.append(c * t + d)
            ws.append(w * c)
    return xs, ws


def _aproximacion_funcion(data) -> dict:
    grado = int(data.grado)
    if not 0 <= grado <= GRADO_MAXIMO:
        raise ValueError(f"El grado debe estar entre 0 y {GRADO_MAXIMO}.")
    a, b = float(data.a), float(data.b)
    if a >= b:
        raise ValueError("Debe cumplirse a < b.")

    f = construir_funcion(data.function)
    verificar_continua(f, a, b)
    f_rapida = lambdify(Symbol("x"), f.expr, modules="math")

    xs, ws = _nodos_gauss(a, b)
    fs = []
    for x in xs:
        try:
            v = float(f_rapida(x))
        except (ValueError, ZeroDivisionError, OverflowError, TypeError):
            v = math.nan
        if not math.isfinite(v):
            raise ValueError(f"La funcion no se puede evaluar en x = {x:g}.")
        fs.append(v)

    k = grado + 1

    af, bf = Fraction(a), Fraction(b)
    integral_pot = [(bf ** (p + 1) - af ** (p + 1)) / (p + 1) for p in range(2 * grado + 1)]
    matriz_exacta = [[integral_pot[i + j] for j in range(k)] for i in range(k)]

    T = [sum(w * x ** i * fx for x, w, fx in zip(xs, ws, fs)) for i in range(k)]

    inversa_exacta = _invertir(matriz_exacta)
    a_coef = [float(sum(inversa_exacta[i][j] * Fraction(T[j]) for j in range(k))) for i in range(k)]
    coeficientes = list(reversed(a_coef))          # de mayor a menor grado

    def P(x):
        y = 0.0
        for c in coeficientes:
            y = y * x + c
        return y

    error_cuadratico = sum(w * (fx - P(x)) ** 2 for x, w, fx in zip(xs, ws, fs))
    error_maximo = max(abs(fx - P(x)) for x, fx in zip(xs, fs))

    curva_f, curva_p = [], []
    for s in range(121):
        x = a + (b - a) * s / 120
        try:
            curva_f.append([x, float(f_rapida(x))])
        except (ValueError, ZeroDivisionError, OverflowError, TypeError):
            pass
        curva_p.append([x, P(x)])

    tabla = [[i, f"x^{i}·f(x)", T[i], a_coef[i]] for i in range(k)]

    x_eval = float(data.x_evaluar) if data.x_evaluar is not None else None
    y_eval = P(x_eval) if x_eval is not None else None
    f_eval = None
    if x_eval is not None:
        try:
            f_eval = float(f_rapida(x_eval))
        except (ValueError, ZeroDivisionError, OverflowError, TypeError):
            f_eval = None

    return {
        "grado": grado,
        "a": a,
        "b": b,
        "funcion": data.function,
        "matriz": [[float(v) for v in fila] for fila in matriz_exacta],
        "integrales_potencias": [float(v) for v in integral_pot],
        "vector_t": T,
        "inversa": [[float(v) for v in fila] for fila in inversa_exacta],
        "a_coef": a_coef,
        "coeficientes": coeficientes,
        "curva": curva_p,
        "curva_funcion": curva_f,
        "x_evaluar": x_eval,
        "y_evaluar": y_eval,
        "f_evaluar": f_eval,
        "resultado": y_eval if y_eval is not None else coeficientes,
        "error_cuadratico": error_cuadratico,
        "error_maximo": error_maximo,
        "tabla": tabla,
        "mensaje": (
            f"Polinomio de grado {grado} que mejor aproxima a f en [{a:g}, {b:g}] "
            f"(integrales con Gauss-Legendre, {SUBINTERVALOS} subintervalos)."
        ),
    }


def ctr_aproximacion_funcion(data) -> dict:
    try:
        return _aproximacion_funcion(data)
    except Exception as e:
        return {
            "resultado": None,
            "coeficientes": [],
            "curva": [],
            "curva_funcion": [],
            "tabla": [],
            "mensaje": f"Error: {e}",
        }

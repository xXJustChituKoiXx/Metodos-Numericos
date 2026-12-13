import math
import sympy as sp

from auxiliares import parsear_expresion, preparar_malla_edo, valor_real, verificar_finito

ORDEN_MAXIMO = 10


def _taylor_orden_n(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar la EDO dy/dx = f(x, y) en 'function'.")

    orden = int(data.orden)
    if not 1 <= orden <= ORDEN_MAXIMO:
        raise ValueError(f"El orden de Taylor debe estar entre 1 y {ORDEN_MAXIMO}.")

    x_sym = sp.Symbol("x", real=True)
    y_sym = sp.Symbol("y", real=True)
    f_expr = parsear_expresion(data.function, variables=("x", "y"), alias={"t": "x"}, real=True)

    # Derivadas sucesivas (derivada total respecto a x)
    derivadas = []
    f_actual = f_expr
    for _ in range(orden):
        derivadas.append(f_actual)
        f_actual = sp.diff(f_actual, x_sym) + sp.diff(f_actual, y_sym) * f_expr

    xs, h, n = preparar_malla_edo(data.x0, data.xf, h=data.h, n=data.n)

    ys = [float(data.y0)]
    tabla = []
    y_act = float(data.y0)

    for i in range(n):
        x_act = xs[i]
        h_paso = xs[i + 1] - x_act
        donde = f"x = {x_act:g}, y = {y_act:g}"

        y_new = y_act
        for k, d_expr in enumerate(derivadas):
            val_k = valor_real(d_expr.subs({x_sym: x_act, y_sym: y_act}), donde)
            y_new += (h_paso ** (k + 1)) / math.factorial(k + 1) * val_k

        verificar_finito(y_new, xs[i + 1])
        tabla.append([i, x_act, y_act, float(y_new)])
        ys.append(float(y_new))
        y_act = float(y_new)

    return {
        "xf": float(data.xf),
        "resultado": float(ys[-1]),
        "orden": orden,
        "n": n,
        "h": h,
        "tabla": tabla,
        "t": xs,
        "y": ys,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "mensaje": f"Taylor de orden {orden} completado con {n} pasos.",
    }


def ctr_taylor_orden_n(data) -> dict:
    try:
        return _taylor_orden_n(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
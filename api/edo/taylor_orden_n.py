import math
import sympy as sp


def ctr_taylor_orden_n(data) -> dict:
    x_sym, y_sym = sp.symbols("x y")
    f_expr = sp.sympify(data.function)

    # Derivadas sucesivas (derivada total respecto a x)
    derivadas = []
    f_actual = f_expr
    for _ in range(data.orden):
        derivadas.append(f_actual)
        f_actual = sp.diff(f_actual, x_sym) + sp.diff(f_actual, y_sym) * f_expr

    f_num = sp.lambdify((x_sym, y_sym), derivadas, modules="numpy")

    # Calcular h y n
    if data.h is not None and data.h != 0:
        n = int(round((data.xf - data.x0) / data.h))
        if n == 0:
            raise ValueError("El paso h es demasiado grande para el intervalo.")
        h = (data.xf - data.x0) / n
    elif data.n is not None and data.n >= 1:
        n = int(data.n)
        h = (data.xf - data.x0) / n
    else:
        raise ValueError("Debe proporcionar h o n.")

    xs = [float(data.x0)]
    ys = [float(data.y0)]
    tabla = []

    x_act = float(data.x0)
    y_act = float(data.y0)

    for i in range(n):
        vals = f_num(x_act, y_act)
        if not isinstance(vals, (list, tuple)):
            vals = [vals]

        y_new = y_act
        for k in range(data.orden):
            y_new += (h ** (k + 1)) / math.factorial(k + 1) * float(vals[k])

        x_new = x_act + h
        tabla.append([i, x_act, y_act, float(y_new)])

        xs.append(x_new)
        ys.append(float(y_new))
        x_act = x_new
        y_act = float(y_new)

    return {
        "xf": data.xf,
        "resultado": float(ys[-1]),
        "orden": data.orden,
        "n": n,
        "h": h,
        "tabla": tabla,
        "t": xs,
        "y": ys,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "mensaje": f"Taylor de orden {data.orden} completado con {n} pasos.",
    }
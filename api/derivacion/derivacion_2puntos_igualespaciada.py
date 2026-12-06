from auxiliares import construir_funcion, parse_puntos


def _validar_equiespaciados(puntos: list, tol: float = 1e-7) -> float:
    if len(puntos) < 2:
        raise ValueError("Se requieren al menos 2 puntos.")

    pasos = [puntos[i + 1][0] - puntos[i][0] for i in range(len(puntos) - 1)]
    h = pasos[0]

    for paso in pasos:
        if abs(paso) < 1e-12:
            raise ValueError("El paso h debe ser distinto de 0.")
        if abs(paso - h) > tol:
            raise ValueError(
                f"Los puntos no estan igualmente espaciados (h1={h:g}, h2={paso:g})."
            )

    return sum(pasos) / len(pasos)


def _formulas_en_nodo(puntos: list, i: int, h: float) -> tuple:
    # En los extremos no existen todas las formulas, se regresa None
    y = puntos[i][1]
    ym = puntos[i - 1][1] if i > 0 else None
    yp = puntos[i + 1][1] if i < len(puntos) - 1 else None

    prog = (yp - y) / h if yp is not None else None
    regr = (y - ym) / h if ym is not None else None
    cent = (yp - ym) / (2 * h) if ym is not None and yp is not None else None

    return prog, regr, cent


def _buscar_nodo(puntos: list, x: float, tol: float = 1e-7) -> int:
    for i, punto in enumerate(puntos):
        if abs(punto[0] - x) <= tol:
            return i
    raise ValueError(f"x = {x:g} no es uno de los nodos de la tabla.")


def _calcular(puntos: list, h: float, x_eval: float, modo: str) -> dict:
    i = _buscar_nodo(puntos, x_eval)
    y = puntos[i][1]
    prog, regr, cent = _formulas_en_nodo(puntos, i, h)

    tabla = []
    if prog is not None:
        tabla.append([len(tabla) + 1, "Progresiva", y, puntos[i + 1][1], prog, "O(h)"])
    if regr is not None:
        tabla.append([len(tabla) + 1, "Regresiva", y, puntos[i - 1][1], regr, "O(h)"])
    if cent is not None:
        tabla.append([len(tabla) + 1, "Central", puntos[i - 1][1], puntos[i + 1][1], cent, "O(h²)"])

    # Se prefiere la central; en los extremos queda la unica disponible
    if cent is not None:
        resultado, formula = cent, "central"
    elif prog is not None:
        resultado, formula = prog, "progresiva"
    else:
        resultado, formula = regr, "regresiva"

    # Derivada en todos los nodos: [i, x, y, progresiva, regresiva, central]
    derivadas = [
        [k, xk, yk, *_formulas_en_nodo(puntos, k, h)]
        for k, (xk, yk) in enumerate(puntos)
    ]

    return {
        "modo": modo,
        "h": h,
        "puntos": puntos,
        "x_evaluar": puntos[i][0],
        "resultado": resultado,
        "progresiva": prog,
        "regresiva": regr,
        "central": cent,
        "tabla": tabla,
        "derivadas": derivadas,
        "taylor": [
            "Progresiva: f'(x) = [f(x+h) - f(x)]/h - (h/2)·f''(ξ)",
            "Regresiva : f'(x) = [f(x) - f(x-h)]/h + (h/2)·f''(ξ)",
            "Central   : f'(x) = [f(x+h) - f(x-h)]/(2h) - (h²/6)·f'''(ξ)",
        ],
        "mensaje": f"Derivada en x = {puntos[i][0]:g} con la formula {formula}.",
    }


def _resolver_modo_puntos(data) -> dict:
    puntos = sorted(parse_puntos(data.puntos), key=lambda p: p[0])
    h = _validar_equiespaciados(puntos)
    x_eval = float(data.x) if data.x is not None else puntos[len(puntos) // 2][0]

    return _calcular(puntos, h, x_eval, "puntos")


def _resolver_modo_funcion(data) -> dict:
    if data.x is None or data.h is None:
        raise ValueError("Para el modo 'funcion' debes enviar 'x' y 'h'.")
    if data.h == 0:
        raise ValueError("El paso 'h' debe ser distinto de 0.")

    f = construir_funcion(data.function)
    x = float(data.x)
    h = float(data.h)

    # Nodos x-h, x, x+h (con h negativo se invierte el orden, h se conserva)
    puntos = [[xk, f(xk)] for xk in (x - h, x, x + h)]

    return _calcular(puntos, h, x, "funcion")


def _derivacion_2puntos_igualespaciada(data) -> dict:
    if data.puntos is not None and str(data.puntos).strip() != "":
        return _resolver_modo_puntos(data)
    if data.function is not None and data.function.strip() != "":
        return _resolver_modo_funcion(data)
    raise ValueError("Debes proporcionar 'puntos' o 'function' con 'x' y 'h'.")


def ctr_derivacion_2puntos_igualespaciada(data) -> dict:
    try:
        return _derivacion_2puntos_igualespaciada(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

from auxiliares import (
    construir_funcion,
    generar_nodos_equiespaciados,
    parse_puntos,
    simpson_1_3_panel,
    validar_intervalo_y_paso,
)

ERROR_LOCAL = "-(h⁵/90)·f⁽⁴⁾(ξ)"


def _validar_nodos_simpson_1_3(puntos: list, tol: float = 1e-7) -> tuple[list[float], list[float], float]:
    ordenados = sorted(puntos, key=lambda p: p[0])
    n_sub = len(ordenados) - 1

    if n_sub < 2 or n_sub % 2 != 0:
        raise ValueError(
            "Para Simpson 1/3 se requieren 2k + 1 puntos (ej. 3 puntos para simple, 5 para 2 paneles, etc.)."
        )

    xs = [p[0] for p in ordenados]
    ys = [p[1] for p in ordenados]
    hs = [xs[i + 1] - xs[i] for i in range(n_sub)]

    if any(abs(h) < 1e-12 for h in hs):
        raise ValueError("El paso h debe ser distinto de 0.")

    h_prom = sum(hs) / len(hs)
    if any(abs(h - h_prom) > tol for h in hs):
        raise ValueError("Los nodos no están igualmente espaciados.")

    return xs, ys, h_prom


def _armar_resultado(modo: str, xs: list, ys: list, h: float, integrales: list) -> dict:
    n_sub = len(xs) - 1
    es_simple = n_sub == 2

    # Un renglon por panel de 2 subintervalos: [#, intervalo, x0, x2, integral, error]
    tabla = []
    for k, integral in enumerate(integrales):
        x0, x2 = xs[2 * k], xs[2 * k + 2]
        tabla.append([k + 1, f"[{x0:g}, {x2:g}]", x0, x2, integral, ERROR_LOCAL])

    return {
        "modo": modo,
        "tipo": "simple" if es_simple else "compuesta",
        "a": xs[0],
        "b": xs[-1],
        "n": n_sub,
        "h": h,
        "puntos": [[x, y] for x, y in zip(xs, ys)],
        "resultado": sum(integrales),
        "tabla": tabla,
        "notas": [
            "Simple (2 subintervalos): ∫[x0,x2] f(x)dx ≈ (h/3)[f(x0) + 4f(x1) + f(x2)]",
            "Compuesta (n par): (h/3)[f(x0) + 4∑f(x impares) + 2∑f(x pares) + f(xn)]",
            f"Error local: {ERROR_LOCAL}",
        ],
        "mensaje": (
            "Integral calculada con Simpson 1/3 simple (n = 2)."
            if es_simple
            else f"Integral calculada con Simpson 1/3 compuesta en {n_sub} subintervalos."
        ),
    }


def _resolver_modo_puntos(data) -> dict:
    xs, ys, h = _validar_nodos_simpson_1_3(parse_puntos(data.puntos))

    integrales = [
        (h / 3.0) * (ys[i] + 4.0 * ys[i + 1] + ys[i + 2])
        for i in range(0, len(xs) - 1, 2)
    ]

    return _armar_resultado("puntos", xs, ys, h, integrales)


def _resolver_modo_funcion(data) -> dict:
    if data.a is None or data.b is None:
        raise ValueError("Para el modo 'funcion' debes enviar 'a' y 'b'.")

    n_val = 2 if data.n is None else int(data.n)
    a, b, n_sub, h = validar_intervalo_y_paso(data.a, data.b, n=n_val, multiplo=2)
    f = construir_funcion(data.function)
    xs, _ = generar_nodos_equiespaciados(a, b, n_sub)
    ys = [f(x) for x in xs]

    integrales = [simpson_1_3_panel(f, xs[i], xs[i + 2]) for i in range(0, n_sub, 2)]

    return _armar_resultado("funcion", xs, ys, h, integrales)


def _simpson_1_3(data) -> dict:
    if data.puntos is not None and str(data.puntos).strip() != "":
        return _resolver_modo_puntos(data)
    if data.function is not None and data.function.strip() != "":
        return _resolver_modo_funcion(data)
    raise ValueError("Debes proporcionar 'function' (con 'a' y 'b') o 'puntos'.")


def ctr_simpson_1_3(data) -> dict:
    try:
        return _simpson_1_3(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

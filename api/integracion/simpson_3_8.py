from auxiliares import (
    construir_funcion,
    verificar_continua,
    generar_nodos_equiespaciados,
    parse_puntos,
    simpson_3_8_panel,
    validar_intervalo_y_paso,
)


def _validar_nodos_simpson_3_8(puntos: list, tol: float = 1e-7) -> tuple[list[float], list[float], float]:
    ordenados = sorted(puntos, key=lambda p: p[0])
    n_pts = len(ordenados)
    n_sub = n_pts - 1

    if n_sub < 3 or n_sub % 3 != 0:
        raise ValueError(
            "Para Simpson 3/8 se requieren 3k + 1 puntos (ej. 4 puntos para simple, 7 para 2 paneles, etc.)."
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


def _resolver_modo_puntos(data) -> dict:
    puntos = parse_puntos(data.puntos)
    xs, ys, h = _validar_nodos_simpson_3_8(puntos)
    n_sub = len(xs) - 1
    es_simple = n_sub == 3

    # Evaluamos por bloques de 3 subintervalos (4 nodos por bloque)
    total = 0.0
    tabla = []
    idx_panel = 1

    for i in range(0, n_sub, 3):
        x0, x1, x2, x3 = xs[i], xs[i + 1], xs[i + 2], xs[i + 3]
        y0, y1, y2, y3 = ys[i], ys[i + 1], ys[i + 2], ys[i + 3]
        val_panel = (3.0 * h / 8.0) * (y0 + 3.0 * y1 + 3.0 * y2 + y3)
        total += val_panel
        tabla.append([
            idx_panel,
            f"[{x0:g}, {x3:g}]",
            x0,
            x3,
            val_panel,
            "-(3·h⁵/80)·f⁽⁴⁾(ξ)",
        ])
        idx_panel += 1

    return {
        "modo": "puntos",
        "tipo": "simple" if es_simple else "compuesta",
        "a": xs[0],
        "b": xs[-1],
        "n": n_sub,
        "h": h,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": total,
        "tabla": tabla,
        "notas": [
            "Simple (3 subintervalos): ∫[x0,x3] f(x)dx ≈ (3h/8)[f(x0) + 3f(x1) + 3f(x2) + f(x3)]",
            "Compuesta (n múltiplo de 3): (3h/8)[f(x0) + 3∑f(xi) + 2∑f(xj) + f(xn)]",
            "Error local: -(3h⁵/80)·f⁽⁴⁾(ξ)",
        ],
        "mensaje": (
            "Integral calculada con Simpson 3/8 simple sobre 4 nodos equidistantes."
            if es_simple
            else f"Integral calculada con Simpson 3/8 compuesta en {n_sub} subintervalos."
        ),
    }


def _resolver_modo_funcion(data) -> dict:
    if data.a is None or data.b is None:
        raise ValueError("Para el modo 'funcion' debes enviar 'a' y 'b'.")

    n_val = 3 if data.n is None else int(data.n)
    a, b, n_sub, h = validar_intervalo_y_paso(data.a, data.b, n=n_val, multiplo=3)
    f = construir_funcion(data.function)
    verificar_continua(f, a, b)
    xs, _ = generar_nodos_equiespaciados(a, b, n_sub)
    ys = [f(x) for x in xs]

    es_simple = n_sub == 3
    total = 0.0
    tabla = []
    idx_panel = 1

    for i in range(0, n_sub, 3):
        x0 = xs[i]
        x3 = xs[i + 3]
        val_panel, _ = simpson_3_8_panel(f, x0, x3)
        total += val_panel
        tabla.append([
            idx_panel,
            f"[{x0:g}, {x3:g}]",
            x0,
            x3,
            val_panel,
            "-(3·h⁵/80)·f⁽⁴⁾(ξ)",
        ])
        idx_panel += 1

    return {
        "modo": "funcion",
        "tipo": "simple" if es_simple else "compuesta",
        "a": a,
        "b": b,
        "n": n_sub,
        "h": h,
        "puntos": [[xs[i], ys[i]] for i in range(len(xs))],
        "resultado": total,
        "tabla": tabla,
        "mensaje": (
            "Fórmula de Simpson 3/8 simple evaluada en [a, b] con n = 3."
            if es_simple
            else f"Fórmula de Simpson 3/8 compuesta evaluada en [a, b] con n = {n_sub}."
        ),
    }


def _simpson_3_8(data) -> dict:
    if data.puntos is not None and str(data.puntos).strip() != "":
        return _resolver_modo_puntos(data)
    if data.function is not None and data.function.strip() != "":
        return _resolver_modo_funcion(data)
    raise ValueError("Debes proporcionar 'function' (con 'a' y 'b') o 'puntos'.")


def ctr_simpson_3_8(data) -> dict:
    try:
        return _simpson_3_8(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
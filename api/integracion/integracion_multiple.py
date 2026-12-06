from auxiliares import construir_edo, construir_funcion

MAX_SUBINTERVALOS = 50


def _pesos_trapecio(n: int) -> list:
    return [1 if k in (0, n) else 2 for k in range(n + 1)]


def _integracion_multiple(data) -> dict:
    a, b, n, m = float(data.a), float(data.b), data.n, data.m

    if a == b:
        raise ValueError("Los limites 'a' y 'b' no pueden ser iguales.")
    if not 1 <= n <= MAX_SUBINTERVALOS or not 1 <= m <= MAX_SUBINTERVALOS:
        raise ValueError(f"n y m deben estar entre 1 y {MAX_SUBINTERVALOS}.")

    f = construir_edo(data.function)
    # Limites interiores: numeros o expresiones en x
    c = construir_funcion(data.c.replace("^", "**"))
    d = construir_funcion(data.d.replace("^", "**"))

    h = (b - a) / n
    pesos_x = _pesos_trapecio(n)
    pesos_y = _pesos_trapecio(m)

    tabla, nodos_y, valores = [], [], []
    suma = 0.0

    for i in range(n + 1):
        x = a + i * h
        ci, di = c(x), d(x)
        k = (di - ci) / m

        ys = [ci + j * k for j in range(m + 1)]
        fs = [f(x, y) for y in ys]

        # Trapecio compuesto en y, con x fija
        interna = (k / 2) * sum(w * v for w, v in zip(pesos_y, fs))
        aporte = pesos_x[i] * interna
        suma += aporte

        nodos_y.append(ys)
        valores.append(fs)
        tabla.append([i, x, ci, di, k, interna, pesos_x[i], aporte])

    # Trapecio compuesto en x sobre las integrales internas
    resultado = (h / 2) * suma
    tipo = "simple" if n == 1 and m == 1 else "compuesto"

    return {
        "resultado": resultado,
        "tipo": tipo,
        "a": a,
        "b": b,
        "n": n,
        "m": m,
        "h": h,
        "suma": suma,
        "tabla": tabla,
        "nodos_y": nodos_y,
        "valores": valores,
        "pesos_y": pesos_y,
        "mensaje": f"Integral doble con Trapecio {tipo} (n = {n}, m = {m}).",
    }


def ctr_integracion_multiple(data) -> dict:
    try:
        return _integracion_multiple(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

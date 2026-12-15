from auxiliares import construir_edo, construir_funcion

MAX_SUBINTERVALOS = 50


def _pesos_trapecio(n: int) -> list:
    return [1 if k in (0, n) else 2 for k in range(n + 1)]


def _pesos_simpson(n: int) -> list:
    return [1 if k in (0, n) else (4 if k % 2 == 1 else 2) for k in range(n + 1)]


METODOS = {
    "trapecio": (_pesos_trapecio, 2, "Trapecio"),
    "simpson": (_pesos_simpson, 3, "Simpson 1/3"),
}


def _integracion_multiple(data) -> dict:
    a, b, n, m = float(data.a), float(data.b), data.n, data.m

    if a == b:
        raise ValueError("Los limites 'a' y 'b' no pueden ser iguales.")
    if not 1 <= n <= MAX_SUBINTERVALOS or not 1 <= m <= MAX_SUBINTERVALOS:
        raise ValueError(f"n y m deben estar entre 1 y {MAX_SUBINTERVALOS}.")

    metodo = (data.metodo or "trapecio").strip().lower()
    if metodo not in METODOS:
        raise ValueError("El metodo debe ser 'trapecio' o 'simpson'.")
    pesos, divisor, nombre = METODOS[metodo]
    if metodo == "simpson" and (n % 2 != 0 or m % 2 != 0):
        raise ValueError("Para Simpson 1/3, n y m deben ser pares.")

    f = construir_edo(data.function)
    c = construir_funcion(data.c.replace("^", "**"))
    d = construir_funcion(data.d.replace("^", "**"))

    h = (b - a) / n
    pesos_x = pesos(n)
    pesos_y = pesos(m)

    tabla, nodos_y, valores = [], [], []
    suma = 0.0

    for i in range(n + 1):
        x = a + i * h
        ci, di = c(x), d(x)
        k = (di - ci) / m

        ys = [ci + j * k for j in range(m + 1)]
        fs = [f(x, y) for y in ys]

        interna = (k / divisor) * sum(w * v for w, v in zip(pesos_y, fs))
        aporte = pesos_x[i] * interna
        suma += aporte

        nodos_y.append(ys)
        valores.append(fs)
        tabla.append([i, x, ci, di, k, interna, pesos_x[i], aporte])

    resultado = (h / divisor) * suma
    minimo = 1 if metodo == "trapecio" else 2
    tipo = "simple" if n == minimo and m == minimo else "compuesto"

    return {
        "resultado": resultado,
        "metodo": metodo,
        "divisor": divisor,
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
        "mensaje": f"Integral doble con {nombre} {tipo} (n = {n}, m = {m}).",
    }


def ctr_integracion_multiple(data) -> dict:
    try:
        return _integracion_multiple(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

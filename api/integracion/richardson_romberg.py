from auxiliares import construir_funcion

MAX_NIVELES = 15


def _agregar_extrapolaciones(tabla: list, base: float, potencia: int) -> list:
    # R[i][j] = R[i][j-1] + (R[i][j-1] - R[i-1][j-1]) / (potencia^j - 1)
    i = len(tabla)
    fila = [base]

    for j in range(1, i + 1):
        fila.append(fila[j - 1] + (fila[j - 1] - tabla[i - 1][j - 1]) / (potencia ** j - 1))

    tabla.append(fila)
    return fila


def _iterar(calcular_base, potencia: int, error_max: float, max_niveles: int) -> tuple:
    tabla, errores = [], []

    for i in range(max_niveles):
        _agregar_extrapolaciones(tabla, calcular_base(i), potencia)

        # abs(-): diferencia entre los dos ultimos valores de la diagonal
        error = abs(tabla[i][i] - tabla[i - 1][i - 1]) if i > 0 else None
        errores.append(error)

        if error is not None and error <= error_max:
            return tabla, errores, True

    return tabla, errores, False


def _armar_resultado(metodo: str, pasos: list, tabla: list, errores: list, convergio: bool) -> dict:
    niveles = len(tabla)
    estado = (
        f"Se cumplio el error maximo en {niveles} niveles."
        if convergio
        else f"No se alcanzo el error maximo en {niveles} niveles."
    )

    return {
        "metodo": metodo,
        "pasos": pasos[:niveles],
        "tabla": tabla,
        "errores": errores,
        "resultado": tabla[-1][-1],
        "error": errores[-1],
        "convergio": convergio,
        "niveles": niveles,
        "mensaje": estado,
    }


def _richardson(f, data, error_max: float, max_niveles: int) -> dict:
    if data.x is None or data.h is None:
        raise ValueError("Para Richardson debes enviar 'x' y 'h'.")
    if data.h == 0:
        raise ValueError("El paso 'h' debe ser distinto de 0.")

    x = float(data.x)
    pasos = [float(data.h) / 2 ** i for i in range(max_niveles)]
    fx = f(x)

    # Columna base O(h): diferencia progresiva
    def base(i):
        return (f(x + pasos[i]) - fx) / pasos[i]

    resultado = _armar_resultado("richardson", pasos, *_iterar(base, 2, error_max, max_niveles))
    resultado["x"] = x
    return resultado


def _romberg(f, data, error_max: float, max_niveles: int) -> dict:
    if data.a is None or data.b is None:
        raise ValueError("Para Romberg debes enviar 'a' y 'b'.")
    if data.a == data.b:
        raise ValueError("Los limites 'a' y 'b' no pueden ser iguales.")

    a, b = float(data.a), float(data.b)
    pasos = [2 ** i for i in range(max_niveles)]
    extremos = f(a) + f(b)
    interiores = 0.0

    # Columna base: trapecio compuesto, solo se evaluan los puntos nuevos
    def base(i):
        nonlocal interiores
        n = pasos[i]
        h = (b - a) / n
        if i > 0:
            interiores += sum(f(a + k * h) for k in range(1, n, 2))
        return (h / 2) * (extremos + 2 * interiores)

    resultado = _armar_resultado("romberg", pasos, *_iterar(base, 4, error_max, max_niveles))
    resultado["a"] = a
    resultado["b"] = b
    return resultado


def _richardson_romberg(data) -> dict:
    metodos = {"richardson": _richardson, "romberg": _romberg}
    if data.metodo not in metodos:
        raise ValueError("El metodo debe ser 'richardson' o 'romberg'.")
    if data.error_max <= 0:
        raise ValueError("El error maximo debe ser mayor que 0.")
    if not 2 <= data.max_niveles <= MAX_NIVELES:
        raise ValueError(f"Los niveles deben estar entre 2 y {MAX_NIVELES}.")

    f = construir_funcion(data.function.replace("^", "**"))
    return metodos[data.metodo](f, data, data.error_max, data.max_niveles)


def ctr_richardson_romberg(data) -> dict:
    try:
        return _richardson_romberg(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

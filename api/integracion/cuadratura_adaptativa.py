# Profundidad minima antes de aceptar un subintervalo. Sin esto, funciones
# como sin(4*pi*x)^2 en [0, 1] valen 0 en los 5 primeros nodos, el metodo
# creia que el error era 0 y devolvia 0 (lo correcto es 0.5).
PROFUNDIDAD_MINIMA = 3

from auxiliares import (
    construir_funcion,
    simpson_1_3_panel,
    validar_intervalo_y_paso,
    verificar_continua,
)


def _adaptar(f, a: float, b: float, tol: float, profundidad: int, max_prof: int, filas: list, contador: list) -> float:
    m = 0.5 * (a + b)
    s_1 = simpson_1_3_panel(f, a, b)
    s_izq = simpson_1_3_panel(f, a, m)
    s_der = simpson_1_3_panel(f, m, b)
    s_2 = s_izq + s_der
    error_est = abs(s_2 - s_1) / 15.0

    min_prof = min(PROFUNDIDAD_MINIMA, max_prof)
    if (error_est <= tol and profundidad >= min_prof) or profundidad >= max_prof:
        contador[0] += 1
        aprox_refinada = s_2 + (s_2 - s_1) / 15.0
        estado = "Aceptado" if error_est <= tol else "Límite prof."
        filas.append([
            contador[0],
            profundidad,
            a,
            b,
            aprox_refinada,
            error_est,
            estado,
        ])
        return aprox_refinada

    mitad_tol = 0.5 * tol
    izq_val = _adaptar(f, a, m, mitad_tol, profundidad + 1, max_prof, filas, contador)
    der_val = _adaptar(f, m, b, mitad_tol, profundidad + 1, max_prof, filas, contador)
    return izq_val + der_val


def _cuadratura_adaptativa(data) -> dict:
    if not data.function or not data.function.strip():
        raise ValueError("Debes proporcionar 'function'.")
    if data.error_max <= 0:
        raise ValueError("'error_max' debe ser mayor que 0.")
    if data.max_profundidad < 1:
        raise ValueError("'max_profundidad' debe ser al menos 1.")

    a, b, _, _ = validar_intervalo_y_paso(data.a, data.b)
    f = construir_funcion(data.function)
    verificar_continua(f, a, b)

    filas: list = []
    contador = [0]
    resultado = _adaptar(
        f=f,
        a=a,
        b=b,
        tol=float(data.error_max),
        profundidad=0,
        max_prof=int(data.max_profundidad),
        filas=filas,
        contador=contador,
    )

    error_total_est = sum(fila[5] for fila in filas)
    profundidad_max_alcanzada = max((fila[1] for fila in filas), default=0)

    return {
        "modo": "funcion",
        "a": a,
        "b": b,
        "error_max": float(data.error_max),
        "error_estimado": error_total_est,
        "subintervalos_aceptados": len(filas),
        "profundidad_maxima": profundidad_max_alcanzada,
        "resultado": resultado,
        "tabla": filas,
        "mensaje": f"Cuadratura adaptativa completada en {len(filas)} subintervalos aceptados.",
    }


def ctr_cuadratura_adaptativa(data) -> dict:
    try:
        return _cuadratura_adaptativa(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}
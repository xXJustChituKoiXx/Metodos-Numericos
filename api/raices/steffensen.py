"""Metodo de Steffensen para f(x) = 0.

Se toma g(x) = x + f(x) y se acelera con Aitken:
    p1 = g(p0),  p2 = g(p1)
    p  = p0 - (p1 - p0)^2 / (p2 - 2*p1 + p0)
que es lo mismo que  p = p0 - f(p0)^2 / (f(p0 + f(p0)) - f(p0)).

Antes el metodo arrancaba siempre en el intervalo fijo [3, 5] con biseccion,
por eso fallaba con x^2 - 2 y daba un valor equivocado con x^2 - 15.
Ahora usa la aproximacion inicial x0 del usuario, o si no llega, busca
un cambio de signo cerca del 0.
"""
from auxiliares import construir_funcion


def _buscar_inicio(f):
    """Primer cambio de signo cerca de 0, en ventanas cada vez mas grandes."""
    for radio in (1, 10, 100, 1000):
        n = 400
        paso = 2 * radio / n
        xs = [-radio + k * paso for k in range(n + 1)]
        xs.sort(key=abs)
        for x in xs:
            for vecino in (x - paso, x + paso):
                try:
                    if f(x) == 0:
                        return x
                    if f(x) * f(vecino) < 0:
                        return (x + vecino) / 2
                except ValueError:
                    continue
    return None


def Steffensen(f, p0, MAX_iter, MAX_err):
    tabla = []
    resultado = {"raiz": None, "tabla": tabla, "convergio": False, "mensaje": ""}
    if MAX_err <= 0:
        resultado["mensaje"] = "El error máximo debe ser mayor a cero."
        return resultado
    if MAX_iter < 1:
        resultado["mensaje"] = "Las iteraciones deben ser al menos 1."
        return resultado

    for i in range(1, MAX_iter + 1):
        fp0 = f(p0)
        if fp0 == 0:
            resultado.update(raiz=p0, convergio=True, mensaje=f"Convergió en {i - 1} iteraciones.")
            return resultado

        p1 = p0 + fp0
        p2 = p1 + f(p1)
        denominador = p2 - 2 * p1 + p0
        if denominador == 0:
            resultado.update(
                raiz=p0,
                mensaje=f"En la iteracion {i} el denominador se hizo cero. Prueba con otro x0.",
            )
            return resultado

        p = p0 - (p1 - p0) ** 2 / denominador
        error = abs(p - p0)
        tabla.append([i, p0, p1, p2, error])

        if error <= MAX_err:
            resultado.update(raiz=p, convergio=True, mensaje=f"Convergió en {i} iteraciones.")
            return resultado
        p0 = p

    resultado.update(
        raiz=p0,
        mensaje=(
            f"No convergió en {MAX_iter} iteraciones: el último valor no es una raíz "
            "confiable. Prueba con otro x0."
        ),
    )
    return resultado


def ctr_Steff(data):
    try:
        f = construir_funcion(data.function)
        x0 = data.x0
        if x0 is None:
            x0 = _buscar_inicio(f)
            if x0 is None:
                mensaje = "No encontré un cambio de signo en [-1000, 1000]. Escribe una aproximación inicial x0."
                return {"raiz": None, "tabla": [], "convergio": False, "mensaje": mensaje, "error": mensaje}
        return Steffensen(f, float(x0), data.max_iter, data.error_max)
    except (ValueError, OverflowError, ZeroDivisionError) as e:
        mensaje = f"Error: {e}"
        return {"raiz": None, "tabla": [], "convergio": False, "mensaje": mensaje, "error": mensaje}

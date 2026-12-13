from auxiliares import (
    escalar_coeficientes,
    evaluar_coeficientes,
    limpiar_ceros,
    multiplicar_por_factor,
    parse_puntos,
    sumar_coeficientes,
)

def Lagrange(puntos, x_evaluar=None) -> dict:
    """Interpolación de Lagrange pura (solo cálculos numéricos)."""
    n = len(puntos)
    acumulado = [0.0]
    tabla = []

    for i in range(n):
        xi = puntos[i][0]
        yi = puntos[i][1]

        Li = [1.0]
        denominador = 1.0

        for j in range(n):
            if j != i:
                xj = puntos[j][0]
                Li = multiplicar_por_factor(Li, xj)
                denominador = denominador * (xi - xj)

        Li = escalar_coeficientes(Li, 1.0 / denominador)
        
        # Guardamos los coeficientes numéricos de L_i en la tabla
        tabla.append([i, xi, yi, Li])

        acumulado = sumar_coeficientes(acumulado, escalar_coeficientes(Li, yi))

    coeficientes = limpiar_ceros(acumulado)

    resultado = {
        "coeficientes": coeficientes,
        "grado": len(coeficientes) - 1,
        "tabla": tabla,
        "evaluacion": None
    }

    if x_evaluar is not None:
        x = float(x_evaluar)
        resultado["evaluacion"] = {
            "x": x,
            "y": evaluar_coeficientes(coeficientes, x)
        }

    return resultado

def lagrange_method(data) -> dict:
    try:
        puntos = parse_puntos(data.puntos)
        if len(puntos) < 2:
            raise ValueError("Se requieren al menos 2 puntos.")
        xs_ord = sorted(x for x, _ in puntos)
        for i in range(len(xs_ord) - 1):
            if abs(xs_ord[i + 1] - xs_ord[i]) < 1e-15:
                raise ValueError(f"La x = {xs_ord[i]:g} está repetida. Cada x debe ser única.")
        return Lagrange(puntos, data.x_evaluar)
    except Exception as e:
        return {"coeficientes": [], "grado": None, "tabla": [], "evaluacion": None, "mensaje": f"Error: {e}"}
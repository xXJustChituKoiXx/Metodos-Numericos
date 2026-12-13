import sympy as sp

from auxiliares import parsear_expresion, valor_real


def newton_raphson(data):
    ## tabla: i | xn | f(x) | f'(x) | xnp1 | Error abs
    tabla = []
    aproximaciones = []
    error_message = ""
    convergio = False
    x = sp.Symbol('x', real=True)

    if data.error_max <= 0:
        msg = "El error máximo debe ser mayor a cero."
        return {"raiz": None, "tabla": [], "aproximaciones": [], "error_message": msg, "mensaje": msg, "convergio": False}
    if data.max_iter < 1:
        msg = "Las iteraciones deben ser al menos 1."
        return {"raiz": None, "tabla": [], "aproximaciones": [], "error_message": msg, "mensaje": msg, "convergio": False}

    try:
        function = parsear_expresion(data.function, real=True)
    except ValueError as e:
        return {
            "raiz": None,
            "tabla": [],
            "aproximaciones": [],
            "error_message": f"Error: {e}",
            "mensaje": f"Error: {e}",
            "convergio": False,
        }
    derivada = sp.diff(function, x)

    xn = float(data.x0)
    aproximaciones.append(xn)

    try:
        for i in range(data.max_iter):
            f_xn = valor_real(function.subs(x, xn), f"x = {xn:g}")
            if f_xn == 0:
                convergio = True
                error_message = f"Convergió en {i} iteraciones."
                break

            df_xn = valor_real(derivada.subs(x, xn), f"x = {xn:g}")

            if abs(df_xn) < 1e-15:
                error_message = "Error: La derivada se hizo cero. El método no puede continuar."
                break

            xnp1 = xn - (f_xn / df_xn)
            error = abs(xnp1 - xn)
            tabla.append([i, xn, f_xn, df_xn, xnp1, error])
            xn = xnp1
            aproximaciones.append(xn)

            if error <= data.error_max:
                convergio = True
                error_message = f"Convergió en {i + 1} iteraciones."
                break
        else:
            error_message = (
                f"No convergió en {data.max_iter} iteraciones: el último valor "
                "no es una raíz confiable. Prueba con otro x0 o revisa si la función tiene raíz real."
            )
    except (ValueError, ZeroDivisionError, OverflowError) as e:
        error_message = f"Error: {e}"

    return {
        "raiz": xn,
        "tabla": tabla,
        "aproximaciones": aproximaciones,
        "error_message": error_message,
        "mensaje": error_message,
        "convergio": convergio,
    }

'''
lo que hace este metodo, es que usando algun metodo que obtenga la raiz
de la funcion normal, nosotros la bajamos un grado para ir obteniendo todas las raices

asi por ejemplo usamos Muller y sacamos una raiz, bajamos un grado (division
sintetica) y sacamos otra hasta que sea de grado 2 y se resuelva con la formula general

'''
import cmath

import sympy as sp

from auxiliares import convertir_complex, parsear_expresion

from .muller import muller_core


def _parse_coeficientes(coeficientes) -> list:
    if isinstance(coeficientes, str):
        partes = [p for p in coeficientes.replace(";", ",").split(",") if p.strip()]
    else:
        partes = list(coeficientes)
    try:
        return [complex(str(c).replace(" ", "")) if isinstance(c, str) else complex(c) for c in partes]
    except ValueError:
        raise ValueError("Coeficientes invalidos. Usa por ejemplo: 1, 0, -2  o  1, 1+1j, 2j") from None


def _coeficientes_de_funcion(funcion: str) -> list:
    expr = parsear_expresion(funcion)
    try:
        poly = sp.Poly(sp.expand(expr), sp.Symbol("x"))
    except sp.PolynomialError:
        raise ValueError("Deflacion solo funciona con polinomios.") from None
    return [complex(c) for c in poly.all_coeffs()]


def _evaluar(coef: list, z: complex) -> complex:
    y = 0j
    for c in coef:
        y = y * z + c
    return y


def _derivada(coef: list) -> list:
    n = len(coef) - 1
    return [c * (n - i) for i, c in enumerate(coef[:-1])]


def _division_sintetica(coef: list, r: complex) -> list:
    b = [coef[0]]
    for c in coef[1:-1]:
        b.append(c + r * b[-1])
    return b


def _pulir(coef: list, z: complex, iteraciones: int = 20) -> complex:
    """Unos pasos de Newton sobre el polinomio ORIGINAL para quitar el error
    que se acumula al deflactar."""
    d = _derivada(coef)
    for _ in range(iteraciones):
        dp = _evaluar(d, z)
        if dp == 0:
            break
        paso = _evaluar(coef, z) / dp
        z -= paso
        if abs(paso) < 1e-15 * max(1.0, abs(z)):
            break
    return z


def _limpiar(z: complex) -> complex:
    re = 0.0 if abs(z.real) < 1e-12 else z.real
    im = 0.0 if abs(z.imag) < 1e-10 * max(1.0, abs(z)) else z.imag
    return complex(re, im)


def ctr_deflacion(data):
    try:
        if data.coeficientes is not None and str(data.coeficientes).strip() not in ("", "[]"):
            coef = _parse_coeficientes(data.coeficientes)
        elif data.function:
            coef = _coeficientes_de_funcion(data.function)
        else:
            raise ValueError("Escribe la funcion o los coeficientes del polinomio.")

        while len(coef) > 1 and coef[0] == 0:
            coef.pop(0)
        if len(coef) < 2:
            raise ValueError("El polinomio debe ser al menos de grado 1.")
        if data.grado is not None and data.grado != len(coef) - 1:
            raise ValueError(
                f"El grado ({data.grado}) no coincide con los coeficientes "
                f"({len(coef)} valores → grado {len(coef) - 1})."
            )

        original = list(coef)
        actual = list(coef)
        raices = []

        # Puntos iniciales para Muller. Si con unos falla (por ejemplo, por
        # simetria del polinomio f vale lo mismo en los tres), se prueban otros.
        iniciales = [
            (0.5 + 0.5j, -0.5 + 0.5j, 0.5 - 0.5j),
            (0.3 + 0.7j, -0.6 + 0.2j, 0.1 - 0.4j),
            (1.1 + 0.3j, 0.2 + 1.3j, -0.7 - 0.9j),
            (0.0, 1.0, 2.0),
        ]
        if None not in (data.x0, data.x1, data.x2):
            iniciales.insert(0, (complex(data.x0), complex(data.x1), complex(data.x2)))

        siguiente = None
        while len(actual) - 1 > 2:
            f = lambda z, c=actual: _evaluar(c, z)
            intentos = ([siguiente] if siguiente else []) + iniciales
            res = None
            for p0, p1, p2 in intentos:
                res = muller_core(f, p0, p1, p2, data.error_max, data.max_iter)
                if res["raiz"] is not None and res["convergio"]:
                    break
            else:
                raise ValueError(
                    f"Muller no encontro la raiz {len(raices) + 1}: {res['error_message']}"
                )
            r = complex(res["raiz"]["real"], res["raiz"]["imag"])
            r = _pulir(original, r)
            raices.append(r)
            actual = _division_sintetica(actual, r)
            siguiente = (r + 0.1, r - 0.1j, r + 0.1j)

        if len(actual) - 1 == 2:
            a, b, c = actual
            disc = cmath.sqrt(b * b - 4 * a * c)
            raices += [_pulir(original, (-b + disc) / (2 * a)), _pulir(original, (-b - disc) / (2 * a))]
        else:
            a, b = actual
            raices.append(_pulir(original, -b / a))

        tabla = [
            {"raiz": i + 1, "valor": convertir_complex(_limpiar(r))}
            for i, r in enumerate(raices)
        ]
        return {
            "tabla": tabla,
            "funcion": data.function,
            "mensaje": f"Se encontraron las {len(raices)} raices del polinomio.",
        }
    except (ValueError, ZeroDivisionError, OverflowError) as e:
        return {"tabla": [], "funcion": data.function, "mensaje": f"Error: {e}"}

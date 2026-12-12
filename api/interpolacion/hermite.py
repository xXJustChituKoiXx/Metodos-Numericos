from auxiliares import (
    escalar_coeficientes,
    evaluar_coeficientes,
    limpiar_ceros,
    multiplicar_por_factor,
    sumar_coeficientes,
)


def _parse_puntos(puntos):
    if not isinstance(puntos, list):
        txt = str(puntos).replace("\n", ";")
        puntos = [chunk.split(",") for chunk in txt.split(";") if chunk.strip()]

    ternas = []
    for p in puntos:
        if not isinstance(p, (list, tuple)) or len(p) != 3:
            raise ValueError(f"Punto invalido: '{p}' (debe ser 'x,y,dy')")
        ternas.append([float(v) for v in p])
    return ternas


def diferencias_hermite(z, q0, derivadas):
    m = len(z)
    tabla = [[valor] for valor in q0]

    for nivel in range(1, m):
        for i in range(m - nivel):
            denom = z[i + nivel] - z[i]

            if abs(denom) < 1e-15:
                tabla[i].append(derivadas[i])
            else:
                tabla[i].append((tabla[i + 1][nivel - 1] - tabla[i][nivel - 1]) / denom)

    return tabla


def _coeficientes_newton_hermite(z, diagonal):
    acumulado = [0.0]
    base_poly = [1.0]

    for i, c in enumerate(diagonal):
        if i > 0:
            base_poly = multiplicar_por_factor(base_poly, z[i - 1])
        acumulado = sumar_coeficientes(acumulado, escalar_coeficientes(base_poly, c))

    return limpiar_ceros(acumulado)


def _raices_reales(coeficientes, a, b, subdivisiones=1000, tol=1e-10, max_iter=100):
    """Raices reales en [a, b]: cambios de signo + raices dobles.

    Una raiz doble (la curva toca el eje sin cruzarlo) no cambia de signo,
    asi que tambien se revisan los puntos criticos (raices de P') donde P
    vale practicamente 0.
    """
    raices = _cambios_de_signo(coeficientes, a, b, subdivisiones, tol, max_iter)

    grado = len(coeficientes) - 1
    if grado >= 2:
        derivada = [c * (grado - i) for i, c in enumerate(coeficientes[:-1])]
        escala = max(abs(evaluar_coeficientes(coeficientes, a + k * (b - a) / 50)) for k in range(51))
        escala = max(escala, max(abs(c) for c in coeficientes), 1.0)
        for c in _cambios_de_signo(derivada, a, b, subdivisiones, 1e-14, max_iter):
            if abs(evaluar_coeficientes(coeficientes, c)) <= 1e-9 * escala:
                raices.append(c)

    unicas = []
    for r in sorted(raices):
        if not unicas or abs(r - unicas[-1]) > 1e-6:
            unicas.append(0.0 if abs(r) < 1e-8 else round(r, 10))
    return unicas


def _cambios_de_signo(coeficientes, a, b, subdivisiones=1000, tol=1e-10, max_iter=100):
    if len(coeficientes) <= 1:
        return []

    raices = []
    paso = (b - a) / subdivisiones
    x_izq = a
    y_izq = evaluar_coeficientes(coeficientes, x_izq)

    for k in range(1, subdivisiones + 1):
        x_der = a + k * paso
        y_der = evaluar_coeficientes(coeficientes, x_der)

        if abs(y_izq) < tol:
            raices.append(x_izq)
        elif y_izq * y_der < 0:
            izq, der = x_izq, x_der
            for _ in range(max_iter):
                medio = (izq + der) / 2
                y_medio = evaluar_coeficientes(coeficientes, medio)
                if abs(y_medio) < tol or (der - izq) / 2 < tol:
                    break
                if evaluar_coeficientes(coeficientes, izq) * y_medio < 0:
                    der = medio
                else:
                    izq = medio
            raices.append((izq + der) / 2)

        x_izq, y_izq = x_der, y_der

    if abs(y_izq) < tol:
        raices.append(x_izq)

    return raices


def interpolacion_hermite(puntos, x_evaluar=None) -> dict:
    ternas = _parse_puntos(puntos)
    n = len(ternas)
    if n < 1:
        return {
            "coeficientes": [],
            "tabla": [],
            "mensaje": "Se requiere al menos 1 punto.",
        }

    xs = sorted(p[0] for p in ternas)
    for i in range(n - 1):
        if abs(xs[i + 1] - xs[i]) < 1e-15:
            raise ValueError("Nodos repetidos en x")

    z, q0, derivadas = [], [], []
    for x, y, dy in ternas:
        z += [x, x]
        q0 += [y, y]
        derivadas += [dy, dy]

    tabla_raw = diferencias_hermite(z, q0, derivadas)
    diagonal = tabla_raw[0]
    coeficientes = _coeficientes_newton_hermite(z, diagonal)

    m = len(z)
    tabla_formateada = []
    for i in range(m):
        fila = [i, z[i], q0[i]]
        for nivel in range(1, m):
            fila.append(tabla_raw[i][nivel] if i < m - nivel else None)
        tabla_formateada.append(fila)

    evaluacion = None
    if x_evaluar is not None:
        x_val = float(x_evaluar)
        evaluacion = {
            "x": x_val,
            "y": evaluar_coeficientes(coeficientes, x_val),
        }

    margen = max(1.0, (xs[-1] - xs[0]) * 0.5)

    return {
        "coeficientes": coeficientes,
        "grado": len(coeficientes) - 1,
        "tabla": tabla_formateada,
        "n": n,
        "z": z,
        "diagonal": diagonal,
        "raices": _raices_reales(coeficientes, xs[0] - margen, xs[-1] + margen),
        "evaluacion": evaluacion,
    }


def ctr_hermite(data) -> dict:
    try:
        x_eval = getattr(data, "x_evaluar", None)
        return interpolacion_hermite(data.puntos, x_eval)
    except Exception as e:
        return {
            "coeficientes": [],
            "tabla": [],
            "mensaje": f"Error: {e}",
        }

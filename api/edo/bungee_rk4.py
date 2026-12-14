from auxiliares import preparar_malla_edo, verificar_finito


def _derivadas_bungee(
    estado: list[float],
    m1: float,
    m2: float,
    m3: float,
    k1: float,
    k2: float,
    k3: float,
    g: float,
) -> list[float]:
    """Sistema de 6 EDOs de primer orden para los tres saltadores de bungee acoplados."""
    x1, v1, x2, v2, x3, v3 = estado
    a1 = g + (k2 / m1) * (x2 - x1) - (k1 / m1) * x1
    a2 = g + (k3 / m2) * (x3 - x2) + (k2 / m2) * (x1 - x2)
    a3 = g + (k3 / m3) * (x2 - x3)
    return [v1, a1, v2, a2, v3, a3]


def _paso_rk4_sistema(
    estado: list[float],
    h: float,
    m1: float,
    m2: float,
    m3: float,
    k1: float,
    k2: float,
    k3: float,
    g: float,
) -> list[float]:
    k1_v = _derivadas_bungee(estado, m1, m2, m3, k1, k2, k3, g)
    e2 = [estado[j] + 0.5 * h * k1_v[j] for j in range(6)]
    k2_v = _derivadas_bungee(e2, m1, m2, m3, k1, k2, k3, g)
    e3 = [estado[j] + 0.5 * h * k2_v[j] for j in range(6)]
    k3_v = _derivadas_bungee(e3, m1, m2, m3, k1, k2, k3, g)
    e4 = [estado[j] + h * k3_v[j] for j in range(6)]
    k4_v = _derivadas_bungee(e4, m1, m2, m3, k1, k2, k3, g)

    return [
        estado[j] + (h / 6.0) * (k1_v[j] + 2.0 * k2_v[j] + 2.0 * k3_v[j] + k4_v[j])
        for j in range(6)
    ]


def _bungee_rk4(data) -> dict:
    m1, m2, m3 = float(data.m1), float(data.m2), float(data.m3)
    k1, k2, k3 = float(data.k1), float(data.k2), float(data.k3)
    g = float(data.g)

    if m1 <= 0 or m2 <= 0 or m3 <= 0:
        raise ValueError("Las masas m1, m2 y m3 deben ser mayores que 0.")
    if k1 < 0 or k2 < 0 or k3 < 0:
        raise ValueError("Las constantes de resorte k1, k2 y k3 no pueden ser negativas.")

    ts, h, n_pasos = preparar_malla_edo(data.t0, data.tf, h=data.h, n=data.n)

    estado = [
        float(data.x1_0),
        float(data.v1_0),
        float(data.x2_0),
        float(data.v2_0),
        float(data.x3_0),
        float(data.v3_0),
    ]
    for val in estado:
        verificar_finito(val, ts[0])

    x1s = [estado[0]]
    v1s = [estado[1]]
    x2s = [estado[2]]
    v2s = [estado[3]]
    x3s = [estado[4]]
    v3s = [estado[5]]
    tabla = [[0, ts[0], *estado]]

    for i in range(n_pasos):
        h_paso = ts[i + 1] - ts[i]
        estado = _paso_rk4_sistema(estado, h_paso, m1, m2, m3, k1, k2, k3, g)
        for val in estado:
            verificar_finito(val, ts[i + 1])

        x1s.append(estado[0])
        v1s.append(estado[1])
        x2s.append(estado[2])
        v2s.append(estado[3])
        x3s.append(estado[4])
        v3s.append(estado[5])
        tabla.append([i + 1, ts[i + 1], *estado])

    equilibrio = None
    if k1 > 0 and k2 > 0 and k3 > 0:
        eq1 = (m1 + m2 + m3) * g / k1
        eq2 = eq1 + (m2 + m3) * g / k2
        eq3 = eq2 + m3 * g / k3
        equilibrio = {"x1": eq1, "x2": eq2, "x3": eq3}

    return {
        "t0": float(data.t0),
        "tf": float(data.tf),
        "h": h,
        "n": n_pasos,
        "t": ts,
        "x1": x1s,
        "v1": v1s,
        "x2": x2s,
        "v2": v2s,
        "x3": x3s,
        "v3": v3s,
        "equilibrio": equilibrio,
        "resultado": {
            "x1": x1s[-1],
            "v1": v1s[-1],
            "x2": x2s[-1],
            "v2": v2s[-1],
            "x3": x3s[-1],
            "v3": v3s[-1],
        },
        "tabla": tabla,
        "mensaje": f"Sistema de saltadores bungee (RK4) resuelto en {n_pasos} pasos hasta t = {ts[-1]:g} s.",
    }


def ctr_bungee_rk4(data) -> dict:
    try:
        return _bungee_rk4(data)
    except Exception as e:
        return {"resultado": None, "tabla": [], "mensaje": f"Error: {e}"}

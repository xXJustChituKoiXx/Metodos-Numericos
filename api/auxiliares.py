import cmath
import math

from sympy.parsing.sympy_parser import (
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)
FUNCIONES_PERMITIDAS = {
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "exp": math.exp,
    "log": math.log,
    "log10": math.log10,
    "sqrt": math.sqrt,
    "abs": abs,
    "pi": math.pi,
    "e": math.e,
}

def construir_funcion(expresion: str):
    transformations = standard_transformations + (
        implicit_multiplication_application,
    )
    funcion = parse_expr(
        expresion,
        transformations=transformations
    )
    def f(x):
        return float(funcion.subs("x", x))
    return f

def int_to_bin(num: int) -> str:
    if num == 0:
        return "0"
    num_bin: str = ""
    while num > 0: 
        num_bin = str(num % 2) + num_bin
        num = num // 2
    return num_bin

def dec_to_bin(num: float, len_int: int) -> str:
    if num == 0.0:
        return "0"
    dec_bin: str = ""
    bits_faltantes: int = 11 - len_int 
    for _ in range(bits_faltantes):
        mult_num = num * 2
        mult_str = str(mult_num)
        dot_pos = mult_str.find(".")
        bit_entero = mult_str[:dot_pos]
        dec_bin = dec_bin + bit_entero
        num = mult_num - int(bit_entero)
        if num == 0.0:
            break
    return dec_bin

def normalizar_bin(int_part: str, dec_part: str) -> dict:
    bin_num: str = f"{int_part}.{dec_part}"
    dot_pos: int = bin_num.find(".")
    first_one: int = bin_num.find("1")
    exponente: int

    if dot_pos > first_one:
        exponente = dot_pos - first_one - 1
    else:
        exponente = dot_pos - first_one

    cadena_sin_punto: str = bin_num.replace(".", "")
    idx_ajustado = first_one if first_one < dot_pos else first_one - 1
    parte_despues_del_uno = cadena_sin_punto[idx_ajustado + 1:]
    if not parte_despues_del_uno:
        parte_despues_del_uno = "0"
        
    mantisa_normalizada = f"1.{parte_despues_del_uno}"
    return {
        "exponente": exponente,
        "mantisa_normalizada": mantisa_normalizada,
        "bits_mantisa": parte_despues_del_uno 
    }

def crear_funcion_compleja(funcion):
    def f(x):
        return eval(
            funcion,
            {
                "x": x,
                "sqrt": cmath.sqrt,
                "sin": cmath.sin,
                "cos": cmath.cos,
                "tan": cmath.tan,
                "exp": cmath.exp,
                "log": cmath.log,
                "pi": cmath.pi,
                "e": cmath.e
            }
        )
    return f

def convertir_complex(valor):
    if isinstance(valor, complex):
        return {
            "real": valor.real,
            "imag": valor.imag
        }
    return valor


def multiplicar_por_factor(coeficientes: list, r: float) -> list:
    n = len(coeficientes)
    A = coeficientes + [0.0]
    B = [0.0] + [c * (-r) for c in coeficientes]
    return [A[k] + B[k] for k in range(n + 1)]

def sumar_coeficientes(a: list, b: list) -> list:
    largo = max(len(a), len(b))
    a_ajustada = [0.0] * (largo - len(a)) + list(a)
    b_ajustada = [0.0] * (largo - len(b)) + list(b)
    return [a_ajustada[k] + b_ajustada[k] for k in range(largo)]

def escalar_coeficientes(coeficientes: list, k: float) -> list:
    return [c * k for c in coeficientes]

def limpiar_ceros(coeficientes: list) -> list:
    limpios = list(coeficientes)
    while len(limpios) > 1 and abs(limpios[0]) < 1e-12:
        limpios.pop(0)
    return limpios

def evaluar_coeficientes(coeficientes: list, x: float) -> float:
    y = 0.0
    for c in coeficientes:
        y = y * x + c
    return y

def parse_puntos(puntos) -> list:
    if isinstance(puntos, list):
        pares = []
        for p in puntos:
            if not isinstance(p, (list, tuple)) or len(p) != 2:
                raise ValueError(f"Punto invalido: '{p}'")
            pares.append([float(p[0]), float(p[1])])
        return pares

    txt = str(puntos).replace("\n", ";")
    pares = []
    for chunk in txt.split(";"):
        chunk = chunk.strip()
        if not chunk:
            continue
        vals = chunk.split(",")
        if len(vals) != 2:
            raise ValueError(f"Punto invalido: '{chunk}' (debe ser 'x,y')")
        pares.append([float(vals[0].strip()), float(vals[1].strip())])
    return pares

def validar_intervalo_y_paso(a: float, b: float, n: int | None = None, multiplo: int = 1) -> tuple[float, float, int | None, float | None]:
    a_val = float(a)
    b_val = float(b)
    if a_val == b_val:
        raise ValueError("Los límites 'a' y 'b' no pueden ser iguales.")
    if n is None:
        return a_val, b_val, None, None
    n_val = int(n)
    if n_val <= 0:
        raise ValueError("El número de subintervalos 'n' debe ser mayor que 0.")
    if multiplo > 1 and n_val % multiplo != 0:
        raise ValueError(f"El número de subintervalos 'n' debe ser múltiplo de {multiplo} (recibido: {n_val}).")
    h = (b_val - a_val) / n_val
    return a_val, b_val, n_val, h


def generar_nodos_equiespaciados(a: float, b: float, n: int) -> tuple[list[float], float]:
    _, _, n_val, h = validar_intervalo_y_paso(a, b, n=n, multiplo=1)
    xs = [a + i * h for i in range(n_val + 1)]
    xs[-1] = float(b)
    return xs, h


def simpson_3_8_panel(f, x0: float, x3: float) -> tuple[float, float]:
    """Evalúa Simpson 3/8 simple en [x0, x3]. Retorna (integral, h)."""
    h = (x3 - x0) / 3.0
    x1 = x0 + h
    x2 = x0 + 2.0 * h
    y0, y1, y2, y3 = f(x0), f(x1), f(x2), f(x3)
    integral = (3.0 * h / 8.0) * (y0 + 3.0 * y1 + 3.0 * y2 + y3)
    return integral, h


def simpson_1_3_panel(f, a: float, b: float) -> float:
    """Evalúa Simpson 1/3 simple en [a, b] (útil para estimar error en cuadratura adaptativa)."""
    h = (b - a) / 2.0
    m = a + h
    return (h / 3.0) * (f(a) + 4.0 * f(m) + f(b))

def construir_edo(expresion: str):
    expr_limpia = expresion.strip().replace("^", "**")
    if "'" in expr_limpia or '"' in expr_limpia:
        raise ValueError("No se permiten comillas en la expresión de la EDO, debe ser una ecuacion de primer orden.")

    transformations = standard_transformations + (
        implicit_multiplication_application,
    )
    funcion = parse_expr(
        expr_limpia,
        transformations=transformations
    )

    def f(x: float, y: float) -> float:
        return float(funcion.subs({"x": x, "y": y}))

    return f

def preparar_malla_edo(
    x0: float,
    xf: float,
    h: float | None = None,
    n: int | None = None,
    tol: float = 1e-9,
) -> tuple[list[float], float, int]:
    x0_val = float(x0)
    xf_val = float(xf)
    if abs(xf_val - x0_val) <= tol:
        raise ValueError("El valor inicial x0 y el final xf deben ser distintos.")

    if h is not None:
        h_val = float(h)
        if abs(h_val) <= tol:
            raise ValueError("El paso 'h' debe ser distinto de 0.")
        if (xf_val - x0_val) * h_val < 0:
            raise ValueError("El signo de 'h' no coincide con la dirección de x0 a xf.")

        cociente = (xf_val - x0_val) / h_val
        n_pasos = int(round(cociente))
        if n_pasos < 1:
            raise ValueError("Se requiere al menos 1 paso.")
        if abs(cociente - n_pasos) > 1e-6:
            raise ValueError(
                f"El paso h={h_val:g} no divide exactamente el intervalo [{x0_val:g}, {xf_val:g}]."
            )

        xs = [x0_val + i * h_val for i in range(n_pasos)]
        xs.append(xf_val)
        return xs, h_val, n_pasos

    if n is not None:
        n_pasos = int(n)
        if n_pasos < 1:
            raise ValueError("El número de pasos 'n' debe ser al menos 1.")
        h_val = (xf_val - x0_val) / n_pasos
        xs = [x0_val + i * h_val for i in range(n_pasos + 1)]
        xs[-1] = xf_val
        return xs, h_val, n_pasos

    raise ValueError("Debes proporcionar 'h' o 'n'.")

def paso_rk4(f, x: float, y: float, h: float) -> float:
    k1 = f(x, y)
    k2 = f(x + 0.5 * h, y + 0.5 * h * k1)
    k3 = f(x + 0.5 * h, y + 0.5 * h * k2)
    k4 = f(x + h, y + h * k3)
    return y + (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)

def generar_puntos_curva(coeficientes: list[float], xs: list[float], num_muestras: int = 80) -> list[list[float]]:
    """Genera pares [x, P(x)] en el rango de xs para graficar la curva en el frontend."""
    if not xs:
        return []
    x_min = min(xs)
    x_max = max(xs)
    if abs(x_max - x_min) < 1e-12:
        x_min -= 1.0
        x_max += 1.0

    paso = (x_max - x_min) / (num_muestras - 1)
    return [
        [float(x_min + i * paso), float(evaluar_coeficientes(coeficientes, x_min + i * paso))]
        for i in range(num_muestras)
    ]
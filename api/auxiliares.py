import math
import re
from fractions import Fraction

from sympy import (
    Abs, E, FiniteSet, Interval, N, Rational, Symbol, acos, asin, atan, cos, cosh, exp, log, pi,
    sin, sinh, sqrt, tan, tanh,
)
from sympy.calculus.util import continuous_domain
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

# ---------------------------------------------------------------------------
# Lectura segura de expresiones
# Antes se usaba eval/parse_expr directo sobre el texto del usuario, lo que
# permitia ejecutar codigo. Ahora el texto se revisa primero: solo se aceptan
# numeros, operadores, parentesis, las variables del metodo y las funciones
# de esta lista. Con eso, todos los metodos aceptan la misma sintaxis.
# ---------------------------------------------------------------------------

TRANSFORMACIONES = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)

FUNCIONES_PERMITIDAS = {
    "sin": sin, "sen": sin, "cos": cos, "tan": tan,
    "asin": asin, "acos": acos, "atan": atan,
    "sinh": sinh, "cosh": cosh, "tanh": tanh,
    "exp": exp, "log": log, "ln": log, "log10": lambda z: log(z, 10),
    "sqrt": sqrt, "abs": Abs,
}
CONSTANTES_PERMITIDAS = {"e": E, "pi": pi}

_NUMERO = re.compile(r"(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?")
_NOMBRE = re.compile(r"[A-Za-z][A-Za-z0-9]*")
_CARACTERES_VALIDOS = re.compile(r"^[0-9A-Za-z\s.+\-*/^(),]*$")


def parsear_expresion(expresion, variables=("x",), alias=None, real: bool = False):
    """Convierte el texto en una expresion de SymPy, sin ejecutar codigo.

    variables : nombres de variables aceptadas (ej. ("x",) o ("x", "y"))
    alias     : nombres extra que equivalen a una variable (ej. {"t": "x"})
    real      : si True, declara los simbolos como reales (util al derivar abs(x))
    """
    if expresion is None or not str(expresion).strip():
        raise ValueError("Escribe una funcion.")

    texto = str(expresion).strip()
    if not _CARACTERES_VALIDOS.match(texto):
        raise ValueError(
            f"La funcion '{texto}' tiene caracteres no permitidos. "
            "Usa solo numeros, x, operadores (+ - * / ^) y parentesis."
        )
    if re.search(r"\.(?!\d)", texto):
        raise ValueError(f"La funcion '{texto}' tiene un punto que no es parte de un numero.")

    alias = alias or {}
    simbolos = {v: (Symbol(v, real=True) if real else Symbol(v)) for v in variables}
    permitidos = {**FUNCIONES_PERMITIDAS, **CONSTANTES_PERMITIDAS}

    # Pasar a minusculas los nombres conocidos (Sin -> sin, X -> x) y
    # rechazar cualquier otro nombre (asi no se cuela codigo).
    def normalizar(match):
        nombre = match.group(0)
        if nombre in simbolos or nombre in permitidos or nombre in alias:
            return nombre
        if nombre.lower() in simbolos or nombre.lower() in permitidos or nombre.lower() in alias:
            return nombre.lower()
        raise ValueError(
            f"No reconozco '{nombre}' en la funcion. Variables validas: "
            f"{', '.join(list(variables) + list(alias))}. Para multiplicar usa * (ej. x*y)."
        )

    partes = []
    ultimo = 0
    for m in _NUMERO.finditer(texto):
        partes.append(_NOMBRE.sub(normalizar, texto[ultimo:m.start()]))
        partes.append(m.group(0))
        ultimo = m.end()
    partes.append(_NOMBRE.sub(normalizar, texto[ultimo:]))
    texto = "".join(partes)

    local = {**permitidos, **simbolos}
    for nombre, destino in alias.items():
        local[nombre] = simbolos[destino]

    try:
        expr = parse_expr(texto, local_dict=local, transformations=TRANSFORMACIONES)
    except Exception:
        raise ValueError(
            f"La funcion '{expresion}' no es valida. Revisa parentesis y operadores."
        ) from None

    if not hasattr(expr, "free_symbols"):
        raise ValueError(f"La funcion '{expresion}' no es valida.")
    sobran = expr.free_symbols - set(simbolos.values())
    if sobran:
        raise ValueError(f"La funcion '{expresion}' usa variables no validas: {', '.join(map(str, sobran))}.")
    return expr


def _formato_punto(valor) -> str:
    try:
        return f"{float(valor):g}"
    except (TypeError, ValueError):
        return str(valor)


def valor_real(valor, donde: str) -> float:
    """Convierte un resultado de SymPy a float, con un mensaje claro si no se puede."""
    try:
        c = complex(N(valor))
    except OverflowError:
        raise ValueError(f"El valor se disparo a infinito en {donde}.") from None
    except (TypeError, ValueError):
        raise ValueError(f"La funcion no esta definida en {donde}.") from None
    if math.isinf(c.real) or math.isinf(c.imag):
        raise ValueError(f"El valor se disparo a infinito en {donde}.")
    if not (math.isfinite(c.real) and math.isfinite(c.imag)):
        raise ValueError(f"La funcion no esta definida en {donde}.")
    if abs(c.imag) > 1e-12 * max(1.0, abs(c.real)):
        raise ValueError(f"La funcion no da un valor real en {donde}.")
    return c.real


def construir_funcion(expresion: str):
    expr = parsear_expresion(expresion)
    x = Symbol("x")

    def f(valor_x):
        return valor_real(expr.subs(x, valor_x), f"x = {_formato_punto(valor_x)}")

    f.expr = expr
    return f


def verificar_continua(f, a: float, b: float) -> None:
    """Avisa si la funcion se rompe (no es continua o no es real) dentro de (a, b).

    Las formulas de integracion solo evaluan nodos sueltos, asi que sin este
    chequeo darian un numero aunque la integral no exista (ej. 1/x en [-1, 2]).
    """
    expr = getattr(f, "expr", None)
    if expr is None:
        return
    lo, hi = (a, b) if a < b else (b, a)
    try:
        r_lo, r_hi = Rational(repr(float(lo))), Rational(repr(float(hi)))
        dominio = continuous_domain(expr, Symbol("x"), Interval(r_lo, r_hi))
        fuera = Interval.open(r_lo, r_hi) - dominio
        if fuera.is_empty is not False:
            return
    except Exception:
        return
    if isinstance(fuera, FiniteSet) and len(fuera) <= 3:
        detalle = " (problema en x = " + ", ".join(str(p) for p in fuera) + ")"
    elif isinstance(fuera, Interval):
        detalle = f" (problema entre x = {fuera.start} y x = {fuera.end})"
    else:
        detalle = ""
    raise ValueError(
        f"La funcion no es continua (o no es real) en todo el intervalo [{lo:g}, {hi:g}]{detalle}, "
        "asi que esta integral no se puede aproximar con este metodo."
    )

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
    bits_faltantes: int = max(0, 11 - len_int)
    for _ in range(bits_faltantes):
        mult_num = num * 2
        bit = int(mult_num)
        dec_bin += str(bit)
        num = mult_num - bit
        if num == 0.0:
            break
    return dec_bin or "0"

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
    """Funcion que acepta y devuelve numeros complejos (para Muller y Deflacion)."""
    expr = parsear_expresion(funcion)
    x = Symbol("x")

    def f(z):
        try:
            c = complex(N(expr.subs(x, complex(z))))
        except (TypeError, ValueError, OverflowError):
            raise ValueError(f"La funcion no esta definida en x = {z}.") from None
        if not (math.isfinite(c.real) and math.isfinite(c.imag)):
            raise ValueError(f"La funcion no esta definida en x = {z}.")
        return c

    f.expr = expr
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

def tiene_puntos(puntos) -> bool:
    """Devuelve True si 'puntos' contiene datos no vacios (lista o cadena)."""
    if puntos is None:
        return False
    if isinstance(puntos, (list, tuple)):
        return len(puntos) > 0
    return str(puntos).strip() not in ("", "[]")


def validar_pasos_equiespaciados(hs: list[float], tol_rel: float = 1e-6) -> float:
    """Valida que los pasos sean distintos de 0 y uniformes usando tolerancia relativa."""
    if any(abs(h) < 1e-12 for h in hs):
        raise ValueError("El paso h debe ser distinto de 0.")
    h_prom = sum(hs) / len(hs)
    tol = max(tol_rel * abs(h_prom), 1e-15)
    for h in hs:
        if abs(h - h_prom) > tol:
            raise ValueError(
                f"Los puntos no estan igualmente espaciados (h1={hs[0]:g}, h2={h:g})."
            )
    return h_prom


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
    """f(x, y) para dy/dx = f(x, y). Acepta t como sinonimo de x en todos los metodos."""
    if expresion and ("'" in expresion or '"' in expresion):
        raise ValueError("No se permiten comillas en la expresión de la EDO, debe ser una ecuacion de primer orden.")

    expr = parsear_expresion(expresion, variables=("x", "y"), alias={"t": "x"})
    sx, sy = Symbol("x"), Symbol("y")

    def f(x: float, y: float) -> float:
        return valor_real(
            expr.subs({sx: x, sy: y}),
            f"x = {_formato_punto(x)}, y = {_formato_punto(y)}",
        )

    f.expr = expr
    return f


def verificar_finito(valor: float, x: float) -> None:
    """Corta la EDO con un mensaje claro si la solucion se dispara a infinito."""
    if not math.isfinite(valor) or abs(valor) > 1e100:
        raise ValueError(
            f"La solucion se disparo (diverge) cerca de x = {x:g}. "
            "Prueba con un paso h mas chico o un intervalo mas corto."
        )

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
        if n_pasos > 100000:
            raise ValueError("El número de pasos excede el máximo permitido (100000).")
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
        if n_pasos > 100000:
            raise ValueError("El número de pasos excede el máximo permitido (100000).")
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

def generar_puntos_curva(coeficientes, xs: list[float], num_muestras: int = 80) -> list[list[float]]:
    """Genera pares [x, P(x)] en el rango de xs para graficar la curva en el frontend.

    coeficientes puede ser la lista de coeficientes o directamente una funcion P(x).
    """
    if not xs:
        return []
    if callable(coeficientes):
        evaluar = coeficientes
    else:
        evaluar = lambda x: evaluar_coeficientes(coeficientes, x)
    x_min = min(xs)
    x_max = max(xs)
    if abs(x_max - x_min) < 1e-12:
        x_min -= 1.0
        x_max += 1.0

    paso = (x_max - x_min) / (num_muestras - 1)
    return [
        [float(x_min + i * paso), float(evaluar(x_min + i * paso))]
        for i in range(num_muestras)
    ]
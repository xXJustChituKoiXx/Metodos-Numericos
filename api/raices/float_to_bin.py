"""Representacion IEEE 754 de un numero en 16, 32 o 64 bits.

Se hace a mano (sin struct) para que se vea el procedimiento, pero con
aritmetica exacta (Fraction) para no perder bits:
  1. signo
  2. exponente: la potencia de 2 tal que 1 <= |x| / 2^e < 2
  3. mantisa: los bits despues del 1 implicito, redondeados al par mas cercano
  4. casos especiales: cero (+0 y -0), subnormales, infinito y NaN
"""
from decimal import Decimal, InvalidOperation
from fractions import Fraction

from fastapi import HTTPException, status

FORMATOS = {
    16: (15, 5, 10),     
    32: (127, 8, 23),
    64: (1023, 11, 52),
}


def _bits(valor: int, ancho: int) -> str:
    return format(valor, f"0{ancho}b")


def _redondear_par(numerador: int, denominador: int) -> int:
    """Divide y redondea al entero mas cercano; en empate, al par."""
    q, r = divmod(numerador, denominador)
    if 2 * r > denominador or (2 * r == denominador and q % 2 == 1):
        q += 1
    return q


def float_to_bin(data):
    if data.bits not in FORMATOS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La representación debe ser de 16, 32 o 64 bits."
        )
    sesgo, tam_exponente, tam_mantisa = FORMATOS[data.bits]

    texto = str(data.number).strip().replace(",", ".")
    try:
        decimal = Decimal(texto)
    except InvalidOperation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El número no es un float válido."
        )

    signo = 1 if decimal.is_signed() else 0   
    exp_max = (1 << tam_exponente) - 1
    mensaje = ""

    if decimal.is_nan():
        exponente_bin = "1" * tam_exponente
        mantisa = "1" + "0" * (tam_mantisa - 1)
        mensaje = "NaN (no es un numero)."
    elif decimal.is_infinite():
        exponente_bin = "1" * tam_exponente
        mantisa = "0" * tam_mantisa
        mensaje = "Infinito."
    else:
        if decimal == 0:
            exponente_bin = "0" * tam_exponente
            mantisa = "0" * tam_mantisa
            mensaje = "Cero con signo negativo." if signo else ""
        elif decimal.adjusted() > 400:
            exponente_bin = "1" * tam_exponente
            mantisa = "0" * tam_mantisa
            mensaje = f"El numero no cabe en {data.bits} bits: se representa como infinito."
        elif decimal.adjusted() < -400:
            exponente_bin = "0" * tam_exponente
            mantisa = "0" * tam_mantisa
            mensaje = "Numero subnormal (muy cercano a cero)."
        else:
            valor = abs(Fraction(decimal))
            e = valor.numerator.bit_length() - valor.denominator.bit_length()
            if Fraction(2) ** e > valor:
                e -= 1

            e_min = 1 - sesgo
            if e < e_min:
                escala = valor / (Fraction(2) ** e_min) * (1 << tam_mantisa)
                m = _redondear_par(escala.numerator, escala.denominator)
                if m >> tam_mantisa:          
                    exponente_campo, m = 1, m - (1 << tam_mantisa)
                else:
                    exponente_campo = 0
                    mensaje = "Numero subnormal (muy cercano a cero)."
            else:
                escala = valor / (Fraction(2) ** e) * (1 << tam_mantisa)
                m = _redondear_par(escala.numerator, escala.denominator)
                if m >> (tam_mantisa + 1):   
                    e += 1
                    m >>= 1
                m -= 1 << tam_mantisa        
                exponente_campo = e + sesgo

            if exponente_campo >= exp_max:
                exponente_campo, m = exp_max, 0
                mensaje = f"El numero no cabe en {data.bits} bits: se representa como infinito."

            exponente_bin = _bits(exponente_campo, tam_exponente)
            mantisa = _bits(m, tam_mantisa)

    float_in_bin = f"{signo}{exponente_bin}{mantisa}"

    return {
        "bit_signo": signo,
        "bits_exponente": exponente_bin,
        "bits_mantisa": mantisa,
        "float_in_bin": float_in_bin,
        "mensaje": mensaje,
    }

def _decimal_exacto(valor: Fraction, max_digitos: int = 60) -> str:
    """Escribe una fraccion con denominador potencia de 2 en decimal.

    Ese tipo de fraccion siempre tiene un decimal finito. Si es muy largo
    (subnormales de 64 bits) se recorta a max_digitos cifras con '...'.
    """
    signo = "-" if valor < 0 else ""
    valor = abs(valor)
    entero, resto = divmod(valor.numerator, valor.denominator)
    digitos = []
    while resto and len(digitos) < 1200:
        resto *= 10
        d, resto = divmod(resto, valor.denominator)
        digitos.append(str(d))
    texto = str(entero) + ("." + "".join(digitos) if digitos else "")
    significativos = texto.replace(".", "").lstrip("0")
    if len(significativos) > max_digitos:
        texto = f"{float(valor):.{max_digitos - 1}e}"
        return signo + texto + " (aprox.)"
    return signo + texto


def bin_to_float(data):
    bits_texto = "".join(str(data.binario).split()).replace("_", "")
    if bits_texto == "" or any(c not in "01" for c in bits_texto):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El binario solo puede tener 0 y 1 (los espacios se ignoran)."
        )

    ancho = len(bits_texto)
    if data.bits is not None and data.bits != ancho:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Escribiste {ancho} bits, pero elegiste {data.bits}. Deben coincidir."
        )
    if ancho not in FORMATOS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El binario debe tener 16, 32 o 64 bits (tiene {ancho})."
        )
    sesgo, tam_exponente, tam_mantisa = FORMATOS[ancho]

    signo = int(bits_texto[0])
    exponente_bin = bits_texto[1:1 + tam_exponente]
    mantisa_bin = bits_texto[1 + tam_exponente:]
    exponente_campo = int(exponente_bin, 2)
    m = int(mantisa_bin, 2)
    exp_max = (1 << tam_exponente) - 1
    s = "-" if signo else ""

    if exponente_campo == exp_max:
        tipo = "NaN" if m else "infinito"
        texto = "NaN" if m else f"{s}infinito"
        return {
            "bit_signo": signo, "bits_exponente": exponente_bin, "bits_mantisa": mantisa_bin,
            "exponente_campo": exponente_campo, "exponente_real": None, "mantisa_valor": None,
            "tipo": tipo, "valor": texto, "valor_exacto": texto,
            "formula": "exponente con todos los bits en 1",
            "mensaje": "NaN (no es un numero)." if m else "Infinito.",
        }

    if exponente_campo == 0:
        exponente_real = 1 - sesgo
        mantisa = Fraction(m, 1 << tam_mantisa)
        tipo = "cero" if m == 0 else "subnormal"
        formula = f"(-1)^{signo} × 0.{mantisa_bin} × 2^({exponente_real})"
    else:
        exponente_real = exponente_campo - sesgo
        mantisa = 1 + Fraction(m, 1 << tam_mantisa)
        tipo = "normal"
        formula = f"(-1)^{signo} × 1.{mantisa_bin} × 2^({exponente_campo} - {sesgo})"

    valor = (-1 if signo else 1) * mantisa * Fraction(2) ** exponente_real
    if valor == 0:
        valor_texto = f"{s}0"
    else:
        valor_texto = repr(float(valor))

    return {
        "bit_signo": signo,
        "bits_exponente": exponente_bin,
        "bits_mantisa": mantisa_bin,
        "exponente_campo": exponente_campo,
        "exponente_real": exponente_real,
        "mantisa_valor": _decimal_exacto(mantisa),
        "tipo": tipo,
        "valor": valor_texto,
        "valor_exacto": f"{s}0" if valor == 0 else _decimal_exacto(valor),
        "formula": formula,
        "mensaje": "Numero subnormal (muy cercano a cero)." if tipo == "subnormal" else "",
    }
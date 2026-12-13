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
    16: (15, 5, 10),     # (sesgo, bits de exponente, bits de mantisa)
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

    signo = 1 if decimal.is_signed() else 0   # tambien detecta -0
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
            # Evita construir Fraction(10^N) gigantes antes de detectar desbordamiento.
            exponente_bin = "1" * tam_exponente
            mantisa = "0" * tam_mantisa
            mensaje = f"El numero no cabe en {data.bits} bits: se representa como infinito."
        elif decimal.adjusted() < -400:
            exponente_bin = "0" * tam_exponente
            mantisa = "0" * tam_mantisa
            mensaje = "Numero subnormal (muy cercano a cero)."
        else:
            valor = abs(Fraction(decimal))
            # exponente e tal que 2^e <= valor < 2^(e+1)
            e = valor.numerator.bit_length() - valor.denominator.bit_length()
            if Fraction(2) ** e > valor:
                e -= 1

            e_min = 1 - sesgo
            if e < e_min:
                # Subnormal: 0.mantisa * 2^(1 - sesgo)
                escala = valor / (Fraction(2) ** e_min) * (1 << tam_mantisa)
                m = _redondear_par(escala.numerator, escala.denominator)
                if m >> tam_mantisa:          # se redondeo hasta el menor normal
                    exponente_campo, m = 1, m - (1 << tam_mantisa)
                else:
                    exponente_campo = 0
                    mensaje = "Numero subnormal (muy cercano a cero)."
            else:
                escala = valor / (Fraction(2) ** e) * (1 << tam_mantisa)
                m = _redondear_par(escala.numerator, escala.denominator)
                if m >> (tam_mantisa + 1):    # el redondeo paso a 2.0
                    e += 1
                    m >>= 1
                m -= 1 << tam_mantisa         # quitar el 1 implicito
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

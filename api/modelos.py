from pydantic import BaseModel
from typing import Union, List, Optional, Any, Callable


class FloatNumberModel(BaseModel):
    number: str
    bits: int


class BinToFloatModel(BaseModel):
    binario: str
    bits: Optional[int] = None


class BisexionModel(BaseModel):
    function: str
    a: float
    b: float
    error_max: float = 1e-8
    max_iter: int = 100


class SecanteModel(BaseModel):
    funcion: str
    a: float
    b: float
    error_max: float = 1e-8
    max_iter: int = 100


class NewthonRaphsonModel(BaseModel):
    function: str
    x0: float
    error_max: float = 1e-8
    max_iter: int = 100


class PuntoFijoModel(BaseModel):
    funcion: str
    a: float
    error_max: float = 1e-8
    max_iter: int = 100


class FakePositionModel(BaseModel):
    function: str
    x0: float
    x1: float
    error_max: float = 1e-8
    max_iter: int = 100


class SteffencenModel(BaseModel):
    function: str
    error_max: float = 1e-8
    max_iter: int = 100
    # Aproximacion inicial (opcional): si no llega, se busca un cambio de signo.
    x0: Optional[float] = None


class MullerModel(BaseModel):
    function: str
    x0: float
    x1: float
    x2: float
    error_max: float = 1e-8
    max_iter: int = 100


class HornerModel(BaseModel):
    coeficientes: Union[str, List[float]]
    a: float
    error_max: float = 1e-8
    max_iter: int = 100


class DeflacionModel(BaseModel):
    # El front manda la funcion, los coeficientes y el grado. x0, x1 y x2
    # quedan opcionales (puntos iniciales de Muller) por compatibilidad.
    function: Optional[str] = None
    coeficientes: Optional[Union[str, List[Union[float, str]]]] = None
    grado: Optional[int] = None
    x0: Optional[float] = None
    x1: Optional[float] = None
    x2: Optional[float] = None
    error_max: float = 1e-8
    max_iter: int = 100


class LagrangeModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None


class NevilleModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: float


class DiferenciasDivididasModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None


class IgualmenteEspaciadosModel(BaseModel):
    x0: float
    h: float
    y_vals: Union[str, List[float]]
    x_evaluar: Optional[float] = None

class Derivacion2PuntosModel(BaseModel):
    function: str
    x: float
    h: float


class TrapecioModel(BaseModel):
    function: str
    a: float
    b: float
    n: int = 1


class GaussianaModel(BaseModel):
    function: str
    a: float
    b: float
    n: int = 2
    m: int = 1

class SplinesModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None

class HermiteModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None

class Derivacion2PuntosIgualEspaciadaModel(BaseModel):
    function: Optional[str] = None
    puntos: Optional[Union[str, List[List[float]]]] = None
    x: Optional[float] = None
    h: Optional[float] = None

class Derivacion3PuntosModel(BaseModel):
    function: Optional[str] = None
    puntos: Optional[Union[str, List[List[float]]]] = None
    x: Optional[float] = None
    h: Optional[float] = None

class RichardsonRombergModel(BaseModel):
    metodo: str
    function: str
    x: Optional[float] = None
    h: Optional[float] = None
    a: Optional[float] = None
    b: Optional[float] = None
    error_max: float = 1e-5
    max_niveles: int = 10

class IntegracionMultipleModel(BaseModel):
    function: str
    a: float
    b: float
    c: str
    d: str
    n: int = 4
    m: int = 4
    metodo: str = "trapecio"   # "trapecio" o "simpson" (Simpson 1/3 compuesto)

class Simpson13Model(BaseModel):
    function: Optional[str] = None
    puntos: Optional[Union[str, List[List[float]]]] = None
    a: Optional[float] = None
    b: Optional[float] = None
    n: int = 2

class Simpson38Model(BaseModel):
    function: Optional[str] = None
    puntos: Optional[Union[str, List[List[float]]]] = None
    a: Optional[float] = None
    b: Optional[float] = None
    n: int = 3


class CuadraturaAdaptativaModel(BaseModel):
    function: str
    a: float
    b: float
    error_max: float = 1e-6
    max_profundidad: int = 20

class EulerModel(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None

class RK2Model(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None

class RK4Model(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None

class AdamsBashforthModel(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None

class AdamsMoultonModel(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None


class Derivacion5PuntosModel(BaseModel):
    function: Optional[str] = None
    puntos: Optional[Union[str, List[List[float]]]] = None
    x: Optional[float] = None
    h: Optional[float] = None


class AproximacionCombinacionLinealModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    funciones: List[str]
    x_evaluar: Optional[float] = None


class AproximacionPolinomicaModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    grado: int = 3
    x_evaluar: Optional[float] = None


class MinCuadradosPolinomicoModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    grado: int = 2
    x_evaluar: Optional[float] = None

class AproximacionFuncionModel(BaseModel):
    # Aproximar una funcion continua f(x) en [a, b] (no puntos sueltos)
    function: str
    a: float
    b: float
    grado: int = 2
    x_evaluar: Optional[float] = None

class AproximacionLinealModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None

class AproximacionExponencialModel(BaseModel):
    puntos: Union[str, List[List[float]]]
    x_evaluar: Optional[float] = None

class TaylorOrdenNModel(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None
    orden: int = 2                    


class RungeKutta3Model(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h: Optional[float] = None
    n: Optional[int] = None


class RungeKuttaFehlbergModel(BaseModel):
    function: str
    x0: float
    y0: float
    xf: float
    h_inicial: Optional[float] = None
    tol: Optional[float] = 1e-6


class BungeeRK4Model(BaseModel):
    m1: float = 60.0
    m2: float = 70.0
    m3: float = 80.0
    k1: float = 50.0
    k2: float = 100.0
    k3: float = 50.0
    g: float = 9.81
    t0: float = 0.0
    tf: float = 20.0
    h: Optional[float] = 0.1
    n: Optional[int] = None
    x1_0: float = 0.0
    x2_0: float = 0.0
    x3_0: float = 0.0
    v1_0: float = 0.0
    v2_0: float = 0.0
    v3_0: float = 0.0
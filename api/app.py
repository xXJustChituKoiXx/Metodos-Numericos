from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from min_cuadrados.aprox_polinomica import ctr_aprox_polinomica_min_cuadrados
from modelos import MinCuadradosPolinomicoModel
from min_cuadrados.aproximacion_polinomica import ctr_aproximacion_polinomica
from min_cuadrados.aproximacion_funcion import ctr_aproximacion_funcion
from modelos import AproximacionPolinomicaModel
from min_cuadrados.aproximacion_combinacion_lineal import ctr_aproximacion_combinacion_lineal
from modelos import AproximacionCombinacionLinealModel
from derivacion.derivacion5_puntos import ctr_derivacion_5_puntos
from modelos import Derivacion5PuntosModel
from edo.adams_moulton import ctr_adams_moulton
from edo.adams_bashforth import ctr_adams_bashforth
from edo.runge_kutta_4 import ctr_runge_kutta_4
from edo.runge_kutta_2 import ctr_runge_kutta_2
from edo.euler import ctr_euler
from integracion.cuadratura_adaptativa import ctr_cuadratura_adaptativa
from integracion.simpson_3_8 import ctr_simpson_3_8
from integracion.simpson_1_3 import ctr_simpson_1_3
from integracion.richardson_romberg import ctr_richardson_romberg
from integracion.integracion_multiple import ctr_integracion_multiple
from derivacion.derivacion_2puntos import ctr_derivacion_2puntos
from derivacion.derivacion_2puntos_igualespaciada import ctr_derivacion_2puntos_igualespaciada
from integracion.gaussiana import ctr_gaussiana
from integracion.trapecio import ctr_trapecio
from interpolacion.diferiencias_divididas import init_dif_divididas
from interpolacion.Igualmente_esp import ctr_igualmente_espaciados
from interpolacion.lagrange import lagrange_method
from interpolacion.neville import ctr_neville
from interpolacion.splines_cubicos import ctr_splines
from interpolacion.hermite import ctr_hermite
from min_cuadrados.aproximacion_lineal import ctr_aproximacion_lineal
from min_cuadrados.aproximacion_exponencial import ctr_aproximacion_exponencial
from modelos import AproximacionLinealModel, AproximacionExponencialModel
from edo.taylor_orden_n import ctr_taylor_orden_n
from edo.runge_kutta_3 import ctr_runge_kutta_3
from edo.runge_kutta_fehlberg import ctr_runge_kutta_fehlberg
from edo.bungee_rk4 import ctr_bungee_rk4
from modelos import TaylorOrdenNModel, RungeKutta3Model, RungeKuttaFehlbergModel, BungeeRK4Model

from modelos import (
    BisexionModel,
    DeflacionModel,
    Derivacion2PuntosModel,
    Derivacion2PuntosIgualEspaciadaModel,
    DiferenciasDivididasModel,
    FakePositionModel,
    FloatNumberModel,
    BinToFloatModel,
    AproximacionFuncionModel,
    GaussianaModel,
    HornerModel,
    IgualmenteEspaciadosModel,
    LagrangeModel,
    MullerModel,
    NevilleModel,
    NewthonRaphsonModel,
    PuntoFijoModel,
    SecanteModel,
    SteffencenModel,
    TrapecioModel,
    SplinesModel,
    HermiteModel,
    CuadraturaAdaptativaModel,
    Simpson38Model,
    Simpson13Model,
    RichardsonRombergModel,
    IntegracionMultipleModel,
    EulerModel,
    RK4Model,
    RK2Model,
    AdamsMoultonModel,
    AdamsBashforthModel,
    AproximacionLinealModel,
    AproximacionExponencialModel,
    TaylorOrdenNModel,
    RungeKutta3Model,
    RungeKuttaFehlbergModel
)
from raices.bisexion import biseccion
from raices.deflacion import ctr_deflacion
from raices.falsa_posicion import fake_position_metod
from raices.float_to_bin import float_to_bin, bin_to_float
from raices.horner import horner_method
from raices.muller import muller_method
from raices.newthon_raphson import newton_raphson
from raices.punto_fijo import pf_method
from raices.secante import sec_method
from raices.steffensen import ctr_Steff
from derivacion.derivacion_3_puntos import ctr_derivacion_3puntos
from modelos import Derivacion3PuntosModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/float_number")
def float_number_representation(data: FloatNumberModel):
    return float_to_bin(data)

@app.post("/bin_to_float")
def binary_to_float_number(data: BinToFloatModel):
    return bin_to_float(data)

@app.post("/biseccion")
def calcular_Bisexion(data: BisexionModel):
    return biseccion(data)

@app.post("/secante")
def calcular_secante(data: SecanteModel):
    return sec_method(data)

@app.post("/newton_raphson")
def calcular_newton_raphson(data: NewthonRaphsonModel):
    return newton_raphson(data)

@app.post("/punto_fijo")
def calcular_punto_fijo(data: PuntoFijoModel):
    return pf_method(data)

@app.post("/fake_position")
def calcular_fake_position(data: FakePositionModel):
    return fake_position_metod(data)

@app.post("/steffensen")
def calcular_Steffensen(data: SteffencenModel):
    return ctr_Steff(data)

@app.post("/muller")
def calcular_Muller(data: MullerModel):
    return muller_method(data)

@app.post("/horner")
def calcular_Horner(data: HornerModel):
    return horner_method(data)

@app.post("/deflacion")
def calcular_Deflacion(data: DeflacionModel):
    return ctr_deflacion(data)

@app.post("/lagrange")
def calcular_lagrange(data: LagrangeModel):
    return lagrange_method(data)

@app.post("/neville")
def calcular_neville(data: NevilleModel):
    return ctr_neville(data)

@app.post("/diferencias_divididas")
def calcular_diferencias_divididas(data: DiferenciasDivididasModel):
    return init_dif_divididas(data)

@app.post("/igualmente_espaciados")
def calcular_igualmente_espaciados(data: IgualmenteEspaciadosModel):
    return ctr_igualmente_espaciados(data)

@app.post("/derivacion_2puntos")
def calcular_derivacion_2puntos(data: Derivacion2PuntosModel):
    return ctr_derivacion_2puntos(data)

@app.post("/derivacion_2puntos_igualespaciada")
def calcular_derivacion_2puntos_igualespaciada(data: Derivacion2PuntosIgualEspaciadaModel):
    return ctr_derivacion_2puntos_igualespaciada(data)

@app.post("/trapecio")
def calcular_trapecio(data: TrapecioModel):
    return ctr_trapecio(data)

@app.post("/gaussiana")
def calcular_gaussiana(data: GaussianaModel):
    return ctr_gaussiana(data)

@app.post("/splines")
def splines_cubicos(data:SplinesModel):
    return ctr_splines(data)

@app.post("/hermite")
def calcular_hermite(data: HermiteModel):
    return ctr_hermite(data)

@app.post("/derivacion_3puntos")
def calcular_derivacion_3puntos(data: Derivacion3PuntosModel):
    return ctr_derivacion_3puntos(data)

@app.post("/richardson_romberg")
def calcular_richardson_romberg(data: RichardsonRombergModel):
    return ctr_richardson_romberg(data)

@app.post("/integracion_multiple")
def calcular_integracion_multiple(data: IntegracionMultipleModel):
    return ctr_integracion_multiple(data)

@app.post("/simpson_1_3")
def calcular_simpson_1_3(data: Simpson13Model):
    return ctr_simpson_1_3(data)

@app.post("/simpson_3_8")
def calcular_simpson_3_8(data: Simpson38Model):
    return ctr_simpson_3_8(data)


@app.post("/cuadratura_adaptativa")
def calcular_cuadratura_adaptativa(data: CuadraturaAdaptativaModel):
    return ctr_cuadratura_adaptativa(data)

@app.post("/euler")
def calcular_euler(data: EulerModel):
    return ctr_euler(data)

@app.post("/runge_kutta_2")
def calcular_runge_kutta_2(data: RK2Model):
    return ctr_runge_kutta_2(data)

@app.post("/runge_kutta_4")
def calcular_runge_kutta_4(data: RK4Model):
    return ctr_runge_kutta_4(data)

@app.post("/adams_bashforth")
def calcular_adams_bashforth(data: AdamsBashforthModel):
    return ctr_adams_bashforth(data)

@app.post("/adams_moulton")
def calcular_adams_moulton(data: AdamsMoultonModel):
    return ctr_adams_moulton(data)

@app.post("/derivacion_5_puntos")
def calcular_derivacion_5_puntos(data: Derivacion5PuntosModel):
    return ctr_derivacion_5_puntos(data)

@app.post("/aproximacion_combinacion_lineal")
def calcular_aproximacion_combinacion_lineal(data: AproximacionCombinacionLinealModel):
    return ctr_aproximacion_combinacion_lineal(data)

@app.post("/aproximacion_polinomica")
def calcular_aproximacion_polinomica(data: AproximacionPolinomicaModel):
    return ctr_aproximacion_polinomica(data)

@app.post("/min_cuadrados_polinomico")
def calcular_min_cuadrados_polinomico(data: MinCuadradosPolinomicoModel):
    return ctr_aprox_polinomica_min_cuadrados(data)

@app.post("/min_cuadrados/aproximacion_lineal")
def aproximacion_lineal(data: AproximacionLinealModel):
    return ctr_aproximacion_lineal(data)

@app.post("/min_cuadrados/aproximacion_exponencial")
def aproximacion_exponencial(data: AproximacionExponencialModel):
    return ctr_aproximacion_exponencial(data)

@app.post("/ecuaciones_diferenciales/taylor_orden_n")
def taylor_orden_n(data: TaylorOrdenNModel):
    return ctr_taylor_orden_n(data)


@app.post("/ecuaciones_diferenciales/runge_kutta_3")
def runge_kutta_3(data: RungeKutta3Model):
    return ctr_runge_kutta_3(data)


@app.post("/ecuaciones_diferenciales/runge_kutta_fehlberg")
def runge_kutta_fehlberg(data: RungeKuttaFehlbergModel):
    return ctr_runge_kutta_fehlberg(data)


@app.post("/ecuaciones_diferenciales/bungee_rk4")
def bungee_rk4(data: BungeeRK4Model):
    return ctr_bungee_rk4(data)

@app.post("/min_cuadrados/aproximacion_funcion")
def aproximacion_funcion(data: AproximacionFuncionModel):
    return ctr_aproximacion_funcion(data)

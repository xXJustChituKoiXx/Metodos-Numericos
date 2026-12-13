# metodo de la biseccion
#nos daran maximo de iter, limites, funcion, error maximo abs

##tabla: i| a | b | c | f(a) - signo|f(c)|f(b)|Error abs
from auxiliares import construir_funcion

def sign_of(y):
    return '+' if y>=0 else '-'

def biseccion(data):
    try:
        f = construir_funcion(data.function)
        f(data.a)
        f(data.b)
    except ValueError as e:
        return {"error": str(e), "mensaje": f"Error: {e}", "raiz": None, "tabla": [], "aproximaciones": []}

    a= data.a
    b= data.b
    MAX_err = data.error_max
    MAX_iter = data.max_iter

    if MAX_err <= 0:
        mensaje = "El error máximo debe ser mayor a cero."
        return {"error": mensaje, "mensaje": mensaje, "raiz": None, "tabla": [], "aproximaciones": [], "convergio": False}
    if MAX_iter < 1:
        mensaje = "Las iteraciones deben ser al menos 1."
        return {"error": mensaje, "mensaje": mensaje, "raiz": None, "tabla": [], "aproximaciones": [], "convergio": False}

    tabla= []
    c= (a+b)/2.0
    Error= 0
    i=0
    aprox =[]

    resultado={"raiz":None,"tabla":tabla, "aproximaciones":aprox, "convergio": False, "mensaje": ""}

    def agregar(i, a,b,c, Error):
        tabla.append([i+1,a,b,c,sign_of(f(a)), sign_of(f(c)),sign_of(f(b)),Error])

    if f(a)*f(b) > 0:
        mensaje = "No hay raiz o hay un numero par de raíces en el intervalo"
        return {"error": mensaje, "mensaje": mensaje}
    if f(a)==0 or f(b)==0:
        raiz = a if f(a) == 0 else b
        agregar(i, a,b,c, Error)
        resultado["raiz"] = raiz
        resultado["convergio"] = True
        resultado["mensaje"] = "Uno de los extremos ya es raíz."
        aprox.append(raiz)
        return resultado

    try:
        while (i<MAX_iter):
            c_viejo=c
            c= (a+b)/2.0
            if i == 0:
                Error = abs(b - a) / 2.0
            else:
                Error = abs(c - c_viejo)

            if f(c) == 0 or Error <= MAX_err:
                agregar(i, a,b,c, Error)
                resultado["raiz"] = c
                resultado["convergio"] = True
                resultado["mensaje"] = f"Convergió en {i + 1} iteraciones."
                aprox.append(c)
                return resultado

            if f(a)*f(c) < 0:
                b=c
            elif f(c)*f(b) < 0:
                a=c
            agregar(i, a,b,c, Error)
            aprox.append(c)
            i+=1
    except ValueError as e:
        resultado["mensaje"] = f"Error: {e}"
        resultado["raiz"] = c
        return resultado

    resultado["raiz"] = c
    resultado["mensaje"] = (
        f"No convergió en {MAX_iter} iteraciones: el último valor no cumple "
        "el error máximo. Sube el número de iteraciones."
    )
    return resultado

import {createMenuButton} from "./factories.js";
import { secante_init } from "./metodos/secante-init.js";
import {float_to_bin_init} from "./metodos/float-to-bin-init.js";
import {falsa_posicion_init} from "./metodos/falsa-posicion.js";
import {newton_raphson_init} from "./metodos/newthon-raphson.js";
import { muller_init } from "./metodos/muller.js";
import { punto_fijo_init } from "./metodos/punto-fijo-init.js";
import { horner_init } from "./metodos/horner-init.js";
import {deflacion_init} from "./metodos/deflacion.js";
import {biseccion_init} from "./metodos/biseccion.js";
import {steffensen_init} from "./metodos/steffensen.js";
import {lagrange_init} from "./interpolacion/lagrange-init.js";
import { neville_init } from "./interpolacion/neville.js";
import { igualmente_espaciados_init } from "./interpolacion/igualmente_espaciados.js";
import { derivacion_2puntos_init } from "./derivacion/derivacion_2puntos.js";
import { derivacion_2puntos_igualespaciada_init } from "./derivacion/derivacion_2puntos_igualespaciada.js";
import { trapecio_init } from "./integracion/trapecio.js";
import { gaussiana_init } from "./integracion/gaussiana.js";
import { diferencias_divididas_init } from "./interpolacion/dif_divididas.js";
import { splines_init } from "./interpolacion/splines_cubicos.js";
import { hermite_init } from "./interpolacion/hermite.js";
import { derivacion_3puntos_init } from "./derivacion/derivacion_3_puntos.js";
import { derivacion_5puntos_init } from "./derivacion/derivacion_5_puntos.js";
import { simpson_3_8_init } from "./integracion/simpson_3_8.js";
import { simpson_1_3_init } from "./integracion/simpson_1_3.js";
import { richardson_romberg_init } from "./integracion/richardson_romberg.js";
import { integracion_multiple_init } from "./integracion/integracion_multiple.js";
import { cuadratura_adaptativa_init } from "./integracion/cuadratura_adaptativa.js";
import { euler_init } from "./edo/euler.js";
import { runge_kutta_4_init } from "./edo/runge_kutta_4.js";
import { runge_kutta_2_init } from "./edo/runge_kutta_2.js";
import { adams_moulton_init } from "./edo/adams_moulton.js";
import { adams_bashforth_init } from "./edo/adams_bashforth.js";
import { min_cuadrados_init } from "./min_cuadrados/min_cuadrados_polinomico.js";
import { aproximacion_polinomica_init } from "./min_cuadrados/aproximacion_polinomica.js";
import { aproximacion_combinacion_lineal_init } from "./min_cuadrados/aproximacion_combinacion_lineal.js";
import { taylor_orden_n_init } from "./edo/taylor_orden_n.js";
import { runge_kutta_3_init } from "./edo/runge_kutta_3.js";
import { runge_kutta_fehlberg_init } from "./edo/runge_kutta_fehlberg.js";
import { bungee_rk4_init } from "./edo/bungee_rk4.js";
import { aproximacion_lineal_init } from "./min_cuadrados/aproximacion_lineal.js";
import { aproximacion_exponencial_init } from "./min_cuadrados/aproximacion_exponencial.js";
import { aproximacion_funcion_init } from "./min_cuadrados/aproximacion_funcion.js";

const aside = document.querySelector("aside");
const article = document.querySelector("article");

// Toggle cambio de modo obscuro/claro
const toggleSwitch = document.querySelector('#checkbox');
const html = document.documentElement;
toggleSwitch.addEventListener('change', (e) => {
    if (e.target.checked) {
        html.setAttribute('data-theme', 'light'); 
    } else {
        html.setAttribute('data-theme', 'dark');  
    }
});

const parc1Button = document.getElementById('parc1');
const parc2Button = document.getElementById('parc2');
const parc3Button = document.getElementById('parc3');
const parc4Button = document.getElementById('parc4');
const parc5Button = document.getElementById('parc5');
parc1Button.addEventListener("click", () => {
    //vacear el aside y el article para cambiar de parcial o metodo
    aside.innerHTML = "";
    article.innerHTML = "";

    //arreglo de metodos a agregar
    const menuMethods = [
        {"text" : "Flotante en Binario"},
        {"text" : "Metodo Biseccion"},
        {"text" : "Metodo Secante"},
        {"text" : "Falsa Posicion"},
        {"text" : "Newton-Raphson"},
        {"text" : "Punto Fijo"},
        {"text" : "Steffensen"},
        {"text" : "Deflacion"},
        {"text" : "Horner"},
        {"text" : "Müller"}
    ];

    //crea los elementos de este parcial
    const menuButtons = createMenuButton("div","menu-metodos","menu-metodos","methods-parc1-btn",menuMethods);
    const buttons = menuButtons.querySelectorAll(".methods-parc1-btn");

    buttons[0].addEventListener("click", () => {
        article.innerHTML = "";
        float_to_bin_init();
    });

    buttons[1].addEventListener("click", () => {
        article.innerHTML = "";
        biseccion_init();
    });

    buttons[2].addEventListener("click", () => {
        article.innerHTML = "";
        secante_init();
    });
    buttons[3].addEventListener("click", () => {
        article.innerHTML = "";
        falsa_posicion_init();
    });
    buttons[4].addEventListener("click", () => {
        article.innerHTML = "";
        newton_raphson_init();
    });
    buttons[5].addEventListener("click", () => {
        article.innerHTML = "";
        punto_fijo_init();
    });
    buttons[6].addEventListener("click", () => {
        article.innerHTML = "";
        steffensen_init();
    });
    buttons[7].addEventListener("click", () => {
        article.innerHTML = "";
        deflacion_init();
    });
    buttons[8].addEventListener("click", () => {
        article.innerHTML = "";
        horner_init();
    });
    buttons[9].addEventListener("click", () => {
        article.innerHTML = "";
        muller_init();
    });

    aside.appendChild(menuButtons);
});

parc2Button.addEventListener("click", () => {
    //vacear el aside y el article para cambiar de parcial o metodo
    aside.innerHTML = "";
    article.innerHTML = "";

    //arreglo de metodos a agregar
    const menuMethods = [
        {"text" : "Lagrange"},
        {"text" : "Neville"},
        {"text" : "Puntos igualmente espaciados"},
        {"text" : "Diferencias divididas"},
        {"text" : "Splines Cubicos"},
        {"text" : "Hermite"},
    ];

    //crea los elementos de este parcial
    const menuButtons = createMenuButton("div","menu-metodos","menu-metodos","methods-parc1-btn",menuMethods);
    const buttons = menuButtons.querySelectorAll(".methods-parc1-btn");

    buttons[0].addEventListener("click", () => {
        article.innerHTML = "";
        lagrange_init();
    });

    buttons[1].addEventListener("click", () => {
        article.innerHTML = "";
        neville_init();
    });

    buttons[2].addEventListener("click", () => {
        article.innerHTML = "";
        igualmente_espaciados_init();
    });
    
    buttons[3].addEventListener("click", () => {
        article.innerHTML = "";
        diferencias_divididas_init();
    });
    buttons[4].addEventListener("click", () => {
        article.innerHTML = "";
        splines_init();
    });
    buttons[5].addEventListener("click", () => {
        article.innerHTML = "";
        hermite_init();
    });
    aside.appendChild(menuButtons);
});

parc3Button.addEventListener("click", () => {
    aside.innerHTML = "";
    article.innerHTML = "";

    const menuMethods = [
        {"text" : "Derivacion 2 puntos"},
        {"text" : "Derivacion 3 puntos"},
        {"text" : "Regla del Trapecio"},
        {"text" : "Cuadratura Gaussiana"},
        {"text" : "Simpson 3/8"},
        {"text" : "Cuadratura Adaptativa"},
        {"text" : "Derivacion 2 puntos igual espaciada"},
        {"text" : "Simpson 1/3"},
        {"text" : "Richardson y Romberg"},
        {"text" : "Integracion Multiple"},
        {"text" : "Derivacion 5 puntos"}
    ];

    const menuButtons = createMenuButton("div","menu-metodos","menu-metodos","methods-parc1-btn",menuMethods);
    const buttons = menuButtons.querySelectorAll(".methods-parc1-btn");

    buttons[0].addEventListener("click", () => {
        article.innerHTML = "";
        derivacion_2puntos_init();
    });

    buttons[1].addEventListener("click", () => {
        article.innerHTML = "";
        derivacion_3puntos_init();
    });

    buttons[2].addEventListener("click", () => {
        article.innerHTML = "";
        trapecio_init();
    });

    buttons[3].addEventListener("click", () => {
        article.innerHTML = "";
        gaussiana_init();
    });

    buttons[4].addEventListener("click", () => {
        article.innerHTML = "";
        simpson_3_8_init();
    });
    buttons[5].addEventListener("click", () => {
        article.innerHTML = "";
        cuadratura_adaptativa_init();   
    });
    buttons[6].addEventListener("click", () => {
        article.innerHTML = "";
        derivacion_2puntos_igualespaciada_init();
    });
    buttons[7].addEventListener("click", () => {
        article.innerHTML = "";
        simpson_1_3_init();
    });
    buttons[8].addEventListener("click", () => {
        article.innerHTML = "";
        richardson_romberg_init();
    });
    buttons[9].addEventListener("click", () => {
        article.innerHTML = "";
        integracion_multiple_init();
    });
    buttons[10].addEventListener("click", () => {
        article.innerHTML = "";
        derivacion_5puntos_init();
    });
    aside.appendChild(menuButtons);
});

parc4Button.addEventListener("click", () => {
    aside.innerHTML = "";
    article.innerHTML = "";

    const menuMethods = [
        {"text": "Euler"},
        {"text": "Runge-Kutta 4"},
        {"text": "Adams-Moulton"},
        {"text": "Runge-Kutta 2"},
        {"text": "Adams-Bashforth"},
        {"text": "Taylor de Orden n"},            
        {"text": "Runge-Kutta 3"},               
        {"text": "Runge-Kutta Fehlberg"},
        {"text": "Saltadores Bungee (Prob. 11)"}
    ];

    const menuButtons = createMenuButton("div", "menu-metodos", "menu-metodos", "methods-parc1-btn", menuMethods);
    const buttons = menuButtons.querySelectorAll(".methods-parc1-btn");

    buttons[0].addEventListener("click", () => {
        article.innerHTML = "";
        euler_init();
    });

    buttons[1].addEventListener("click", () => {
        article.innerHTML = "";
        runge_kutta_4_init();
    });

    buttons[2].addEventListener("click", () => {
        article.innerHTML = "";
        adams_moulton_init();
    });

    buttons[3].addEventListener("click", () => {
        article.innerHTML = "";
        runge_kutta_2_init();
    });

    buttons[4].addEventListener("click", () => {
        article.innerHTML = "";
        adams_bashforth_init();
    });

    buttons[5].addEventListener("click", () => {
        article.innerHTML = "";
        taylor_orden_n_init();
    });

    buttons[6].addEventListener("click", () => {
        article.innerHTML = "";
        runge_kutta_3_init();
    });

    buttons[7].addEventListener("click", () => {
        article.innerHTML = "";
        runge_kutta_fehlberg_init();
    });

    buttons[8].addEventListener("click", () => {
        article.innerHTML = "";
        bungee_rk4_init();
    });

    aside.appendChild(menuButtons);
});


parc5Button.addEventListener("click", () => {
    aside.innerHTML = "";
    article.innerHTML = "";

    const menuMethods = [
        {"text": "Aproximacion Polinomica por minimos cuadrados (puntos)"},
        {"text": "Aproximacion Polinomica"},
        {"text": "Aproximacion Combinacion Lineal"},
        {"text": "Aproximacion Lineal"},        
        {"text": "Aproximacion Exponencial"},
        {"text": "Aproximacion Polinomica de funciones (continua)"}
    ];

    const menuButtons = createMenuButton("div", "menu-metodos", "menu-metodos", "methods-parc1-btn", menuMethods);
    const buttons = menuButtons.querySelectorAll(".methods-parc1-btn");

    buttons[0].addEventListener("click", () => {
        article.innerHTML = "";
        min_cuadrados_init();
    });

    buttons[1].addEventListener("click", () => {
        article.innerHTML = "";
        aproximacion_polinomica_init();
    });

    buttons[2].addEventListener("click", () => {
        article.innerHTML = "";
        aproximacion_combinacion_lineal_init();
    });

    buttons[3].addEventListener("click", () => {
        article.innerHTML = "";
        aproximacion_lineal_init();
    });

    buttons[4].addEventListener("click", () => {
        article.innerHTML = "";
        aproximacion_exponencial_init();
    });

    buttons[5].addEventListener("click", () => {
        article.innerHTML = "";
        aproximacion_funcion_init();
    });

    aside.appendChild(menuButtons);
});
"""Genera la recreación provisoria del logo de Fútbol Comercial.

Uso:  python3 generar.py [carpeta_salida]

La geometría se ajustó midiendo una imagen del logo original (coincidencia ~95 %
píxel a píxel). Modelo: 7 aspas iguales giradas 360/7°. Cada aspa tiene 3 franjas
paralelas a su borde, con extremo exterior en arco (entre todas forman un círculo)
y extremo interior cortado en paralelo a la primera franja del aspa siguiente,
dejando un canal del mismo ancho que el espacio entre franjas.
Unidades: radio del isotipo = 100.
"""
import math
import os
import sys

# --- Parámetros medidos ------------------------------------------------------
ASPAS = 7
FRANJAS = 3
RADIO = 100.0
ANCHO = 11.06        # ancho de cada franja
ESPACIO = 8.95       # espacio entre franjas (y canal entre aspas)
DESFASE = 4.15       # distancia de la primera franja a la línea que pasa por el centro
GIRO = 21.0          # grados: orientación de la primera aspa (y hacia abajo, como SVG)

# Texto (medido): dos líneas justificadas al ancho del isotipo (2 × RADIO)
TEXTO_ANCHO = 200
FUTBOL_BASE, COMERCIAL_BASE = 134.8, 165.4   # líneas de base
TAMANO_LETRA = 33.5                          # altura de mayúscula medida ≈ 23.5
FUENTE = "'Century Gothic', Montserrat, 'Avenir Next', Arial, sans-serif"

# Círculo naranja de la versión circular (medido respecto del isotipo)
CIRCULO_CY, CIRCULO_R = 33.1, 262.7
NARANJA = "#FF6600"          # medido en la imagen (zona sin brillo)

NOTA = ("<!-- Recreación APROXIMADA del logo de Fútbol Comercial, ajustada a partir de una "
        "imagen. No oficial: reemplazar por el vectorial original cuando lo entregue la liga. -->")


def _franjas():
    """Devuelve una lista de polígonos (listas de puntos) en coordenadas del isotipo."""
    alfa = 2 * math.pi / ASPAS
    corte = DESFASE - ESPACIO  # línea de corte respecto de la normal del aspa siguiente
    poligonos = []
    for i in range(ASPAS):
        phi = math.radians(GIRO) + i * alfa
        u = (math.cos(phi), math.sin(phi))
        n = (-math.sin(phi), math.cos(phi))
        for k in range(FRANJAS):
            a = DESFASE + k * (ANCHO + ESPACIO)
            b = a + ANCHO

            def interior(y):
                return (y * math.cos(alfa) - corte) / math.sin(alfa)

            def exterior(y):  # punto sobre el círculo: el extremo exterior es un arco
                return math.sqrt(RADIO ** 2 - y ** 2)

            locales = [(interior(a), a), (exterior(a), a), (exterior(b), b), (interior(b), b)]
            poligonos.append([(x * u[0] + y * n[0], x * u[1] + y * n[1]) for x, y in locales])
    return poligonos


def isotipo(fill="#FFFFFF"):
    """Cada franja: borde, arco exterior sobre el círculo de RADIO, borde y corte interior."""
    tramos = []
    for p1, p2, p3, p4 in _franjas():
        tramos.append(f"M{p1[0]:.2f},{p1[1]:.2f} L{p2[0]:.2f},{p2[1]:.2f} "
                      f"A{RADIO:g},{RADIO:g} 0 0 1 {p3[0]:.2f},{p3[1]:.2f} "
                      f"L{p4[0]:.2f},{p4[1]:.2f} Z")
    return f'<path fill="{fill}" d="{" ".join(tramos)}"/>'


def texto(fill="#FFFFFF"):
    comun = (f'x="{-TEXTO_ANCHO / 2}" textLength="{TEXTO_ANCHO}" lengthAdjust="spacing" '
             f'font-family="{FUENTE}" font-size="{TAMANO_LETRA}" fill="{fill}"')
    return (f'<text y="{FUTBOL_BASE}" font-weight="300" {comun}>FUTBOL</text>'
            f'<text y="{COMERCIAL_BASE}" font-weight="600" {comun}>COMERCIAL</text>')


def svg(cuerpo, viewbox):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}" role="img" '
            f'aria-label="Fútbol Comercial">\n  {NOTA}\n  {cuerpo}\n</svg>\n')


def main(salida):
    r = CIRCULO_R
    archivos = {
        # Solo el molinete, blanco, fondo transparente (sobre naranja o azul)
        "isotipo-blanco.svg": svg(isotipo(), "-102 -102 204 204"),
        # Molinete dentro del círculo naranja (header claro, favicon)
        "isotipo-circular.svg": svg(f'<circle r="150" fill="{NARANJA}"/>{isotipo()}', "-150 -150 300 300"),
        # Molinete + texto, blanco, fondo transparente (login sobre naranja)
        "logo-blanco.svg": svg(f'{isotipo()}{texto()}', "-105 -105 210 278"),
        # Molinete + texto dentro del círculo naranja (como el original)
        "logo-circular.svg": svg(f'<circle cy="{CIRCULO_CY}" r="{r}" fill="{NARANJA}"/>{isotipo()}{texto()}',
                                 f"{-r} {CIRCULO_CY - r:.1f} {2 * r} {2 * r}"),
    }
    for nombre, contenido in archivos.items():
        with open(os.path.join(salida, nombre), "w") as f:
            f.write(contenido)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")

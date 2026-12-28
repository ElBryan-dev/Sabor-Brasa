<div align="center">

# Sabor a Brasa

**Tradición que se siente, sabor que trasciende.**

Página web de una pollería en Miraflores, con carta interactiva,<br>reserva de mesas y panel para el personal.

### [Ver la página](https://elbryan-dev.github.io/Sabor-Brasa/) &nbsp;·&nbsp; [Carta](https://elbryan-dev.github.io/Sabor-Brasa/menu.html) &nbsp;·&nbsp; [Panel](https://elbryan-dev.github.io/Sabor-Brasa/admin.html)

<a href="https://elbryan-dev.github.io/Sabor-Brasa/"><img src="docs/inicio.webp" width="880" alt="Recorrido por la página de inicio"></a>

</div>

## La carta

Un plato por pantalla, cada uno con su color. Se pasa con scroll, con las flechas del teclado o tocando las miniaturas.

<a href="https://elbryan-dev.github.io/Sabor-Brasa/menu.html"><img src="docs/carta.webp" width="880" alt="Cambio de platos en la carta"></a>

## Reservas

<table>
<tr>
<td width="50%"><img src="docs/reservas.webp" alt="Formulario de reserva con zonas, horarios y resumen"></td>
<td width="50%"><img src="docs/panel.webp" alt="Panel del personal con las reservas del día"></td>
</tr>
<tr>
<td valign="top"><b>Cliente</b><br>Elige zona, día y hora, y ve los asientos libres de cada turno. Recibe un código para cambiar el horario o cancelar.</td>
<td valign="top"><b>Personal</b><br>Reservas del día, ocupación por zona, cambios de estado y exportación a CSV. Se entra con el PIN <code>1234</code>.</td>
</tr>
</table>

## En el celular

<img src="docs/celular.webp" alt="Portada, carta y reservas en el celular">

## Hecho con

HTML, CSS y JavaScript, sin frameworks. GSAP y Lenis para las animaciones, WebGL para el humo de la portada y `localStorage` para las reservas.

```
├── index.html     inicio y reservas
├── menu.html      carta
├── admin.html     panel del personal
├── css/
├── js/
└── assets/        platos, recortes, ambientes y fuentes
```

## Probarlo en local

```bash
git clone https://github.com/ElBryan-dev/Sabor-Brasa.git
cd Sabor-Brasa
python3 -m http.server 8000
```

Y abrir `http://localhost:8000`.

# Sabor a Brasa

Página web de una pollería en Miraflores, con carta interactiva y reserva de mesas.

**Ver la página: https://elbryan-dev.github.io/Sabor-Brasa/**

[![Portada de Sabor a Brasa](docs/portada.webp)](https://elbryan-dev.github.io/Sabor-Brasa/)

## Qué tiene

- [Inicio](https://elbryan-dev.github.io/Sabor-Brasa/) con los platos de la casa, los ambientes del local y el formulario de reservas.
- [Carta](https://elbryan-dev.github.io/Sabor-Brasa/menu.html) a pantalla completa, un plato a la vez. Se recorre con scroll, con las flechas o desde las miniaturas.
- Reservas por zona, fecha y hora, con los asientos libres de cada turno. Con el código y el celular se puede cambiar el horario o cancelar.
- [Panel del personal](https://elbryan-dev.github.io/Sabor-Brasa/admin.html) para ver las reservas del día, cambiar su estado y exportarlas a CSV. PIN: `1234`.

![Platos de la casa](docs/platos.webp)

![Carta](docs/carta.webp)

## Tecnologías

HTML, CSS y JavaScript, sin frameworks. Las animaciones usan GSAP y Lenis, y el humo de la portada es un shader en WebGL. Las reservas se guardan en `localStorage`.

## Usarlo en local

```bash
git clone https://github.com/ElBryan-dev/Sabor-Brasa.git
cd Sabor-Brasa
python3 -m http.server 8000
```

Abrir `http://localhost:8000`.

## Créditos

Parte de las fotos son de [Unsplash](https://unsplash.com). Tipografías: Marcellus y Hanken Grotesk.

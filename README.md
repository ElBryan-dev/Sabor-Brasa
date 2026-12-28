# Sabor a Brasa

Sitio de una pollería en Miraflores: carta a pantalla completa, reservas en línea con disponibilidad por horario y panel para el personal.

![Portada: pollo dorado sobre madera oscura junto al titular](docs/portada.webp)

| Los platos | La carta |
|---|---|
| ![Recorrido horizontal de platos con precio](docs/platos.webp) | ![Un plato por pantalla, foto a un lado y detalle al otro](docs/carta.webp) |

HTML, CSS y JavaScript sin compilación. Fuentes, fotos y librerías se sirven desde el propio repositorio.

## Ejecutar

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Páginas

| Archivo | Para quién | Qué hace |
|---|---|---|
| `index.html` | Clientes | Portada, platos, reserva de mesa y **Mi reserva** (consultar, cambiar horario o cancelar con código y celular). |
| `menu.html` | Clientes | Carta a pantalla completa. Se navega con scroll, flechas, categorías o el índice lateral. `menu.html#bife` abre directo ese plato. |
| `admin.html` | Personal | Reservas por día, ocupación por zona, cambios de estado, reservas telefónicas y exportación a CSV. PIN de demo: `1234`. |

## Cómo está hecho

| Escena | Qué pasa |
|---|---|
| Portada | La foto se abre como un telón y ocupa toda la pantalla al bajar, con chispas de brasa flotando. |
| Nosotros | Las palabras se encienden a medida que se leen. |
| Preparación | Tres fotos que se cubren una a otra: marinado, carbón y mesa. |
| Platos | El scroll recorre los platos en horizontal; en celular se deslizan con el dedo. |
| Reservas | Zonas con foto y asientos libres según día y hora, y resumen que se llena en vivo. |

Las animaciones están en `js/inicio.js` y `js/menu.js`. Con «reducir movimiento» activado el sitio muestra el mismo contenido sin animación. Todo se puede usar con teclado.

**Diseño.** Café tostado `#14100d`, marfil `#f4ede2` y ámbar `#e9a23b`. Títulos en Marcellus y textos en Hanken Grotesk.

## Cambiar cosas

- **Agregar un plato a la carta:** copia una `<section class="menu-slide">` de `menu.html` y cambia `id`, la foto y los textos. El índice lateral se actualiza solo.
- **Fotos:** los platos están en `assets/platos/`, los ambientes en `assets/escenas/` y las originales en `assets/originales/`.
- **Reglas de reserva:** objeto `CONFIG` en `js/reservas-store.js`.

| Regla | Valor actual |
|---|---|
| Horario | 12:00 a 23:00, turnos cada 30 min, último a las 21:30 |
| Duración por mesa | 90 min |
| Capacidad | Salón 60, Terraza 30, Barra 12 (máx. 4 por grupo), VIP 20 (mín. 6) |
| Grupo máximo en línea | 12 personas; más grandes, por WhatsApp |
| Anticipación | Desde 1 hora hasta 60 días |
| Cambios del cliente | Hasta 2 horas antes |

## Antes de publicarlo

- [ ] **Conectar un backend.** Las reservas se guardan en `localStorage`, es decir, solo en el navegador donde se hicieron: el panel no ve las de otros dispositivos. Hay que reemplazar `load()` y `save()` en `js/reservas-store.js` (Firebase, Supabase o una API propia).
- [ ] **Poner un login real.** El PIN de `js/admin.js` es visible para cualquiera.
- [ ] Cambiar `whatsappPhone`, dirección, teléfono y enlaces de redes por los verdaderos.

## Créditos

Fotos de ambiente (`assets/escenas/`): [Unsplash](https://unsplash.com/license), son referenciales y conviene cambiarlas por fotos propias del local. Animación: [GSAP](https://gsap.com) (licencia estándar gratuita) y [Lenis](https://github.com/darkroomengineering/lenis) (MIT). Letras: Marcellus y Hanken Grotesk (SIL OFL).

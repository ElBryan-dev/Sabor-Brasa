# Sabor a Brasa

Sitio de una pollería en Miraflores: carta a pantalla completa, reservas en línea con disponibilidad por horario y panel para el personal.

![Portada: sartén de hierro con pollo a la brasa bajo el nombre del restaurante](docs/portada.webp)

| Los platos | La carta |
|---|---|
| ![Láminas horizontales con fotos y platos recortados](docs/platos.webp) | ![Un plato por pantalla sobre su propio color](docs/carta.webp) |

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
| `menu.html` | Clientes | Carta a pantalla completa. Se navega con scroll, flechas, categorías o las miniaturas. `menu.html#bife` abre directo ese plato. |
| `admin.html` | Personal | Reservas por día, ocupación por zona, cambios de estado, reservas telefónicas y exportación a CSV. PIN de demo: `1234`. |

## Cómo está hecho

| Escena | Qué pasa |
|---|---|
| Portada | Una sartén de hierro gira bajo el nombre, con humo (WebGL) y chispas. Al bajar se hace a un lado y deja leer quiénes somos. |
| Preparación | Las letras «24 horas» son una ventana que crece hasta mostrar la foto completa; luego vienen el carbón y la mesa. |
| Platos | Láminas en horizontal. Los platos recortados avanzan a otra velocidad que su fondo. |
| Ambientes | Las cuatro zonas se despliegan y llevan a reservar en la elegida. |
| Reservas | Zonas con foto y asientos libres según día y hora. El resumen se llena en vivo sobre la foto de la zona. |
| Carta | Cada plato tiene su escenario y entra rodando. La tira de miniaturas salta a cualquiera. |

Las animaciones están en `js/inicio.js`, `js/humo.js` y `js/menu.js`. Con «reducir movimiento» activado el sitio muestra una versión quieta. Todo se puede usar con teclado.

**Diseño.** Café tostado `#14100d`, marfil `#f4ede2` y ámbar `#e9a23b`. Títulos en Marcellus y textos en Hanken Grotesk.

## Cambiar cosas

- **Agregar un plato a la carta:** copia una `<section class="menu-slide">` de `menu.html` y cambia `id`, la foto y los textos. La tira de miniaturas se actualiza sola. Para un plato recortado, agrega las clases `recorte` y un color (`c-brasa`, `c-oliva`…).
- **Fotos:** los platos están en `assets/platos/`, los recortes sin fondo en `assets/recortes/`, los ambientes en `assets/escenas/` y las originales en `assets/originales/`.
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

Fotos de ambientes, recortes, parrilla, anticuchos y bife: [Unsplash](https://unsplash.com/license). Son referenciales y conviene cambiarlas por fotos propias. Animación: [GSAP](https://gsap.com) (licencia estándar gratuita) y [Lenis](https://github.com/darkroomengineering/lenis) (MIT). Letras: Marcellus y Hanken Grotesk (SIL OFL).

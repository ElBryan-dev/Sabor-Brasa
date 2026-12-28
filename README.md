# Sabor a Brasa

Sitio de una pollería limeña donde el título arde de verdad, las fotos se queman para dar paso a la siguiente y los platos giran ensartados en un asador. Incluye carta, reservas con disponibilidad por horario y panel para el personal.

![Portada: el nombre del restaurante en llamas](docs/portada.webp)

| El asador | La carta, a medio quemar |
|---|---|
| ![Platos girando en un fierro sobre carbones](docs/asador.webp) | ![Transición de papel quemado entre dos platos](docs/carta.webp) |

HTML, CSS y JavaScript sin compilación. Todo se sirve desde el propio repositorio: fuentes, fotos y librerías.

## Ejecutar

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000`. Si abres `index.html` con doble clic también funciona, pero sin fuego ni quemado: el navegador no deja usar fotos locales en WebGL.

## Páginas

| Archivo | Para quién | Qué hace |
|---|---|---|
| `index.html` | Clientes | Portada, platos, reserva de mesa y **Mi reserva** (consultar, cambiar horario o cancelar con código y celular). |
| `menu.html` | Clientes | Carta a pantalla completa. Se navega con scroll, flechas, categorías o el pincho lateral. `menu.html#bife` abre directo ese plato. |
| `admin.html` | Personal | Reservas por día, ocupación por zona, cambios de estado, reservas telefónicas y exportación a CSV. PIN de demo: `1234`. |

## Cómo está hecho

| Pieza | Archivo | Idea |
|---|---|---|
| Fuego | `js/fx/fuego.js` | Simulación de fluidos en WebGL2. Las letras son el combustible y el puntero mueve el aire. |
| Quemado | `js/fx/quemado.js` | Shader que consume una escena (color y foto) y descubre la siguiente. La gaseosa dorada también es un shader. |
| Crepitar | `js/fx/crepitar.js` | Sonido de brasa sintetizado con WebAudio. Apagado hasta que el visitante lo activa. |
| Asador | `js/inicio.js` | Prismas en CSS 3D que giran con el scroll. |
| Plano de zonas | `js/inicio.js` | Cada punto es un asiento: se ven los ocupados y los tuyos según día y hora. |

**Rendimiento.** Cada efecto se detiene cuando sale de pantalla o cambias de pestaña, y baja su resolución si el equipo no llega a unos 30 cuadros por segundo.

**Accesibilidad.** Con «reducir movimiento» activado, o sin WebGL2, el sitio muestra una versión quieta con el mismo contenido. Todo se puede usar con teclado.

### Paleta y letras

| Morada | Ají | Brasa | Rosado chicha | Huacatay | Crema |
|---|---|---|---|---|---|
| `#240a1f` | `#ffb21a` | `#ff4a1c` | `#f0468a` | `#c7e04b` | `#fff3d6` |

Los colores salen de la cocina peruana y de los carteles chicha. Títulos en Ranchers y textos en Familjen Grotesk. Las variables están al inicio de `css/base.css`.

## Cambiar cosas

- **Agregar un plato a la carta:** copia una `<section class="menu-slide">` de `menu.html` y cambia `id`, `data-img`, `data-color`, `--c` y los textos. El pincho lateral se actualiza solo.
- **Fotos:** las optimizadas están en `assets/platos/` y las originales en `assets/originales/`.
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

[GSAP](https://gsap.com) (licencia estándar gratuita). Ranchers y Familjen Grotesk (SIL OFL, en `assets/fuentes/`).

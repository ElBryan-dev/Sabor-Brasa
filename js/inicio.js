/* Portada: fuego, quemado por scroll, asador 3D, plano de zonas y comanda. */
(() => {
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const raiz = document.documentElement, S = ReservasStore;
    const mov = raiz.classList.contains('mov') && !!window.gsap;
    if (!mov) raiz.classList.remove('mov');
    const entre = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));

    /* ---------- Cabecera que se aparta al bajar ---------- */
    const cab = $('.header'); let ultimo = scrollY;
    addEventListener('scroll', () => {
        const y = scrollY; if (Math.abs(y - ultimo) < 6) return;
        cab.classList.toggle('oculto', y > ultimo && y > innerHeight && !$('.nav').classList.contains('active')); ultimo = y;
    }, { passive: true });

    /* ---------- Sonido ---------- */
    const son = $('#sonido');
    son.addEventListener('click', () => { const on = son.getAttribute('aria-pressed') !== 'true'; son.setAttribute('aria-pressed', on); Crepitar.alternar(on); });

    /* ---------- Plano de zonas ---------- */
    const f = $('#reservation-form'), plano = $('#plano'), sel = f.elements;
    const zonas = Object.entries(S.CONFIG.zones).map(([id, z]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'zona';
        const regla = z.minGuests ? `Desde ${z.minGuests} personas` : z.maxGuests ? `Hasta ${z.maxGuests} personas` : `${z.capacity} asientos`;
        b.innerHTML = `<span><b></b><small></small></span><span class="sillas" aria-hidden="true">${Array.from({ length: z.capacity }, (_, i) => `<i style="--n:${i}"></i>`).join('')}</span>`;
        $('b', b).textContent = z.label; $('small', b).textContent = regla;
        b.addEventListener('click', () => { sel.zone.value = id; sel.zone.dispatchEvent(new Event('change', { bubbles: true })); });
        plano.append(b); return { id, b, z, sillas: $$('i', b) };
    });
    plano.hidden = false; plano.parentElement.classList.add('con-plano'); sel.zone.tabIndex = -1; sel.zone.setAttribute('aria-hidden', 'true');

    const dd = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
    function sincroniza() {
        const v = k => sel[k].value, n = Number(v('guests')) || 0;
        zonas.forEach(({ id, b, sillas }) => {
            const mia = v('zone') === id; b.setAttribute('aria-pressed', mia);
            const oc = v('date') && v('time') ? S.occupiedSeats(v('date'), v('time'), id) : 0;
            sillas.forEach((s, i) => { s.className = i < oc ? 'ocupada' : mia && i < oc + n ? 'tuya' : ''; });
        });
        const datos = { name: v('name').trim(), guests: n ? String(n) : '', zone: S.CONFIG.zones[v('zone')]?.label || '', date: v('date') ? S.formatDate(v('date')) : '', time: S.formatTime(v('time')), occasion: v('occasion') };
        for (const k in datos) if (dd[k].textContent !== datos[k]) {
            dd[k].textContent = datos[k];
            if (k !== 'name') { dd[k].classList.remove('nuevo'); void dd[k].offsetWidth; dd[k].classList.add('nuevo'); }
        }
        $$('#slot-grid .slot').forEach((s, i) => s.style.setProperty('--n', i));
    }
    ['input', 'change'].forEach(e => f.addEventListener(e, sincroniza));
    $('#slot-grid').addEventListener('click', () => setTimeout(sincroniza));
    f.addEventListener('reset', () => setTimeout(sincroniza));
    sincroniza();

    if (!mov) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    gsap.config({ nullTargetWarn: false });

    /* ---------- Chispas al confirmar ---------- */
    const modal = $('#reservation-modal');
    new MutationObserver(() => {
        if (!modal.classList.contains('active') || modal.dataset.on) { if (!modal.classList.contains('active')) delete modal.dataset.on; return; }
        modal.dataset.on = 1;
        for (let i = 0; i < 46; i++) {
            const c = document.createElement('i'); c.className = 'chispa'; document.body.append(c);
            gsap.set(c, { left: innerWidth / 2 + gsap.utils.random(-230, 230), top: innerHeight * .92, scale: gsap.utils.random(.3, 1.2), backgroundColor: gsap.utils.random(['#ffb21a', '#ff4a1c', '#fff3d6']) });
            gsap.to(c, { y: -innerHeight * gsap.utils.random(.5, 1.05), duration: gsap.utils.random(1, 2.4), delay: i * .012, ease: 'power2.out' });
            gsap.to(c, { x: gsap.utils.random(-260, 260), scale: 0, duration: 2.2, ease: 'sine.inOut', onComplete: () => c.remove() });
        }
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });

    /* ---------- Asador ---------- */
    const seccion = $('.asador'), piezas = $$('.pieza'), fierro = $('.fierro'), fn = $('#ficha-nombre'), fd = $('#ficha-desc');
    let lado = 0, pos = 0, meta = 0, activa = 0, brasas = null, impulso = 0, partido = null;
    const N = piezas.length, mide = () => { lado = piezas[0].offsetWidth; };
    mide(); addEventListener('resize', mide);
    const pinta = () => {
        const cerca = Math.round(pos), dif = pos - cerca;
        // descansa en cada plato y gira rápido entre uno y otro
        const suave = cerca + Math.sign(dif) * .5 * Math.pow(Math.abs(dif) * 2, 2.2);
        piezas.forEach((p, i) => {
            const u = i - suave, lejos = Math.abs(u) > 3.2;
            p.style.visibility = lejos ? 'hidden' : '';
            if (!lejos) p.style.transform = `translate3d(${u * lado * 1.32}px,0,${-Math.min(Math.abs(u), 1) * lado * .35}px) rotateX(${u * 90 + impulso}deg)`;
            p.tabIndex = 0;
        });
        fierro.style.setProperty('--giro', `${-suave * 180}px`);
        fd.style.opacity = Math.max(0, 1 - Math.abs(dif) * 5); // las aristas pasan por ahí al girar
        if (cerca !== activa) ficha(cerca);
    };
    function ficha(i) {
        activa = i; const d = piezas[i].dataset;
        partido?.revert();
        fn.textContent = d.nombre; fd.textContent = `${d.desc} S/ ${d.precio}`;
        partido = new SplitText(fn, { type: 'chars' });
        gsap.fromTo(partido.chars, { yPercent: 110, rotation: 14 }, { yPercent: 0, rotation: 0, duration: .55, stagger: .018, ease: 'back.out(1.8)' });
        if (brasas) for (let k = 0; k < 5; k++) brasas.soplar(.3 + k * .1, .12, 0, 2.2, .5);
    }
    fd.textContent += ' S/ 72.00';
    const st = ScrollTrigger.create({ trigger: seccion, start: 'top top', end: 'bottom bottom', onUpdate: s => { meta = s.progress * (N - 1); if (brasas) brasas.est.viento = gsap.utils.clamp(-2, 2, -s.getVelocity() / 1600); } });
    gsap.ticker.add((t, dt) => {
        if (!ScrollTrigger.isInViewport(seccion)) return;
        pos += (meta - pos) * (1 - Math.exp(-dt / 110)); if (Math.abs(meta - pos) < .0004) pos = meta;
        if (brasas) brasas.est.viento *= .95;
        impulso = Math.sin(t * .9) * 2.2; pinta();
    });
    pinta();
    // Con teclado, enfocar un plato lo trae al frente
    piezas.forEach((p, i) => p.addEventListener('focus', () => { if (p.matches(':focus-visible')) scrollTo({ top: st.start + (st.end - st.start) * i / (N - 1), behavior: 'smooth' }); }));

    /* ---------- Borde quemado sobre Reservas ---------- */
    let d = 'M0 46'; for (let x = 0; x <= 1200; x += 10) d += `L${x} ${(24 + 11 * Math.sin(x * .021) + 6 * Math.sin(x * .083) + 7 * Math.random()).toFixed(1)}`;
    $('.borde-quemado').innerHTML = `<svg viewBox="0 0 1200 46" preserveAspectRatio="none"><path d="${d}L1200 46Z" fill="#ff4a1c" transform="translate(0 -7)"/><path d="${d}L1200 46Z" fill="#5a1a0c" transform="translate(0 -3)"/><path d="${d}L1200 46Z" fill="#ffb21a"/></svg>`;

    /* ---------- Marca del pie: letras que crecen como llamas ---------- */
    const marca = new SplitText('.footer-marca', { type: 'chars', tag: 'span' });
    gsap.from(marca.chars, { scaleY: .12, stagger: { each: .05, from: 'center' }, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top 85%', end: 'bottom bottom', scrub: .6 } });

    /* ---------- WebGL ---------- */
    if (location.protocol === 'file:' || !document.createElement('canvas').getContext('webgl2')) return;
    document.fonts.load('200px Ranchers', 'Sabor').then(enciende);

    function enciende() {
        raiz.classList.add('fx');
        const titulo = $('#titulo'), hero = $('.hero'), pie = $('.hero-pie');
        const fuego = Fuego.crear($('#lienzo-fuego'), {
            enciende: 0, empuje: 2.7,
            fuente(ctx, w, h) {
                const cs = getComputedStyle(titulo), base = hero.getBoundingClientRect(), tam = parseFloat(cs.fontSize);
                ctx.font = `${tam}px Ranchers`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
                $$('span', titulo).forEach(s => { const r = s.getBoundingClientRect(); ctx.fillText(s.textContent, r.left - base.left + r.width / 2, r.top - base.top + r.height / 2 + tam * .36, r.width * 1.05); });
            }
        });
        const chico = matchMedia('(max-width: 860px)');
        const proceso = Quemado.crear($('#lienzo-proceso'), [
            { src: 'assets/platos/local.webp', color: '#f0468a', foco: [.5, .42] },
            { src: 'assets/platos/pollo-entero.webp', color: '#ffb21a', foco: [.3, .4] },
            { src: 'assets/platos/medio-pollo.webp', color: '#ff4a1c', foco: [.5, .6] }
        ], { rect: () => chico.matches ? [-.1, -.1, 1.1, .5] : [.5, -.1, 1.1, 1.1] });
        if (!fuego || !proceso) { raiz.classList.remove('fx'); ScrollTrigger.refresh(); return; }
        $$('.lienzo').forEach(c => c.addEventListener('fuegoperdido', () => { raiz.classList.remove('fx'); ScrollTrigger.refresh(); }));

        fuego.medir(true);
        fuego.seguir(hero);
        gsap.to(fuego.est, { enciende: 1, duration: 2.4, ease: 'power1.inOut', delay: .15 });
        gsap.from(pie.children, { opacity: 0, y: 24, duration: .9, stagger: .12, delay: 1.1, ease: 'power3.out' });

        // Línea de tiempo del scroll (unidades = pantallas)
        const pasos = $$('.paso'), textos = pasos.map(p => new SplitText($('h2', p), { type: 'words' }).words), cuenta = $('#cuenta');
        const estado = { q: 0, p: 0, h: 0 };
        const tl = gsap.timeline({ scrollTrigger: { trigger: '.escena', start: 'top top', end: 'bottom bottom', scrub: .5 }, defaults: { ease: 'none' },
            onUpdate() {
                fuego.est.quema = estado.q; proceso.progreso(estado.p); cuenta.textContent = Math.round(estado.h);
                const fuera = estado.q >= 1; if (fuera !== !!fuego.pausa) { fuego.pausa = fuera; hero.style.visibility = fuera ? 'hidden' : ''; fuego.revisa(); }
                const tapado = estado.q <= 0; if (tapado !== proceso.pausa) { proceso.pausa = tapado; proceso.revisa(); }
            } });
        proceso.pausa = true;
        const entra = (i, t) => tl.set(pasos[i], { visibility: 'visible' }, t)
            .from(textos[i], { yPercent: 70, rotation: 7, opacity: 0, stagger: .06, duration: .35, ease: 'back.out(1.6)' }, t)
            .from($('p', pasos[i]), { opacity: 0, y: 30, duration: .3 }, t + .22);
        const sale = (i, t) => tl.to($('.paso-texto', pasos[i]), { y: -90, opacity: 0, duration: .25 }, t).set(pasos[i], { visibility: 'hidden' }, t + .25);
        tl.to(pie, { opacity: 0, y: -40, duration: .22 }, 0)
            .to(estado, { q: 1, duration: 1 }, .05);
        entra(0, .8); sale(0, 1.85);
        tl.to(estado, { p: 1, duration: .8 }, 1.75);
        entra(1, 2.2); tl.fromTo(estado, { h: 0 }, { h: 24, duration: .75, immediateRender: false }, 2.2); sale(1, 3.2);
        tl.to(estado, { p: 2, duration: .8 }, 3.1);
        entra(2, 3.55); tl.to({}, { duration: .5 }, 4.1);

        // Lecho de carbones bajo el asador
        brasas = Fuego.crear($('#lienzo-carbones'), {
            letras: false, transparente: true, fuerza: 1.35, empuje: 2.9, enfria: .95, resta: .22,
            fuente(ctx, w, h) { for (let x = -10; x < w + 20; x += 26) { ctx.beginPath(); ctx.ellipse(x + Math.random() * 10, h - 2, 17 + Math.random() * 9, 14 + Math.random() * 22, 0, 0, 7); ctx.fill(); } }
        });
        if (brasas) brasas.seguir(seccion);
        ScrollTrigger.refresh();
        if (location.hash) $(location.hash)?.scrollIntoView();
    }
})();

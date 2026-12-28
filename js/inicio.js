/* Portada: escenas con scroll, zonas con foto y resumen de la reserva. */
(() => {
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const raiz = document.documentElement, S = ReservasStore;
    const mov = raiz.classList.contains('mov') && !!window.gsap && !!window.ScrollTrigger && !!window.SplitText;
    if (!mov) raiz.classList.remove('mov');

    /* ---------- Cabecera que se aparta al bajar ---------- */
    const cab = $('.header'); let ultimo = scrollY;
    addEventListener('scroll', () => {
        const y = scrollY; if (Math.abs(y - ultimo) < 6) return;
        cab.classList.toggle('oculto', y > ultimo && y > innerHeight * .6 && !$('.nav').classList.contains('active')); ultimo = y;
    }, { passive: true });

    /* ---------- Zonas con foto y asientos libres ---------- */
    const f = $('#reservation-form'), plano = $('#plano'), sel = f.elements;
    const zonas = Object.entries(S.CONFIG.zones).map(([id, z], i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'zona';
        const foto = ['salon', 'terraza', 'barra', 'vip'][i] || 'salon';
        b.innerHTML = `<img src="assets/escenas/zona-${foto}.webp" alt="" loading="lazy" width="640" height="640"><span><b></b><small></small></span>`;
        $('b', b).textContent = z.label;
        b.addEventListener('click', () => { sel.zone.value = id; sel.zone.dispatchEvent(new Event('change', { bubbles: true })); });
        plano.append(b);
        return { id, z, b, nota: $('small', b), regla: z.minGuests ? `Desde ${z.minGuests} personas` : z.maxGuests ? `Hasta ${z.maxGuests} personas` : `${z.capacity} asientos` };
    });
    plano.hidden = false; plano.parentElement.classList.add('con-plano'); sel.zone.tabIndex = -1; sel.zone.setAttribute('aria-hidden', 'true');

    /* ---------- Ambientes que se despliegan ---------- */
    const ambientes = $$('.ambiente'), nota = $('#ambiente-nota'), ids = zonas.map(z => z.id);
    let elegido = 0;
    const abre = i => { if (i === elegido) return; elegido = i; ambientes.forEach((a, k) => { a.classList.toggle('activo', k === i); a.setAttribute('aria-expanded', k === i); }); nota.textContent = zonas[i].z.label; };
    ambientes.forEach((a, i) => { a.addEventListener('click', () => abre(i)); a.addEventListener('focus', () => a.matches(':focus-visible') && abre(i)); a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && abre(i)); });
    $('#ambiente-reservar').addEventListener('click', () => { sel.zone.value = ids[elegido]; sel.zone.dispatchEvent(new Event('change', { bubbles: true })); });

    /* ---------- Abierto o cerrado, con la hora de Lima ---------- */
    const hora = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Lima' }).format(new Date()));
    $('#estado').textContent = hora >= 12 && hora < 23 ? 'Abierto ahora' : 'Cerrado ahora, abrimos a las 12:00 p. m.';

    const fotos = $('#comanda-fotos');
    fotos.innerHTML = zonas.map((_, i) => `<img src="assets/escenas/zona-${['salon', 'terraza', 'barra', 'vip'][i]}.webp" alt="" loading="lazy">`).join('');
    const dd = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
    function sincroniza() {
        const v = k => sel[k].value;
        zonas.forEach(({ id, z, b, nota, regla }, i) => {
            fotos.children[i].classList.toggle('visible', v('zone') === id);
            b.setAttribute('aria-pressed', v('zone') === id);
            const libres = v('date') && v('time') ? Math.max(0, z.capacity - S.occupiedSeats(v('date'), v('time'), id)) : null;
            nota.textContent = libres === null ? regla : libres === 1 ? '1 asiento libre' : `${libres} asientos libres`;
        });
        const datos = { name: v('name').trim(), guests: v('guests'), zone: S.CONFIG.zones[v('zone')]?.label || '', date: v('date') ? S.formatDate(v('date')) : '', time: S.formatTime(v('time')), occasion: v('occasion') };
        for (const k in datos) if (dd[k].textContent !== datos[k]) {
            dd[k].textContent = datos[k];
            if (k !== 'name') { dd[k].classList.remove('nuevo'); void dd[k].offsetWidth; dd[k].classList.add('nuevo'); }
        }
    }
    ['input', 'change'].forEach(e => f.addEventListener(e, sincroniza));
    $('#slot-grid').addEventListener('click', () => setTimeout(sincroniza));
    f.addEventListener('reset', () => setTimeout(sincroniza));
    sincroniza(); document.addEventListener('DOMContentLoaded', sincroniza); // app.js llena las zonas al cargar

    if (!mov) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    /* ---------- Scroll con inercia ---------- */
    if (window.Lenis) {
        const lenis = new Lenis({ lerp: .11, anchors: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
        // con el menú o la confirmación abiertos, la página no se mueve
        new MutationObserver(() => document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start()).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    }

    const mm = gsap.matchMedia(), ESC = '(min-width: 861px)', CEL = '(max-width: 860px)';

    const inicia = () => {
        /* ---------- Portada: la sartén cae sobre la mesa, gira y se hace a un lado ---------- */
        const sarten = $('#sarten'), im = $('img', sarten), marca = $$('.marca-gigante span'), hojas = $$('.hoja'), lados = [$('.mesa-izq'), $('.mesa-der')], man = $('.manifiesto');
        gsap.set([sarten, '.marca-gigante', hojas, lados, man], { visibility: 'visible' });
        const letras = new SplitText(marca, { type: 'chars', mask: 'chars', tag: 'span' }).chars;
        const est = { humo: 0 };
        gsap.timeline({ defaults: { ease: 'expo.out' } })
            .from(letras, { yPercent: 108, duration: 1.3, stagger: .045 }, .1)
            .from(im, { scale: 1.7, rotation: -150, autoAlpha: 0, duration: 1.9 }, .35)
            .from('.sarten-sombra', { opacity: 0, scale: 1.5, duration: 1.6 }, .5)
            .from(hojas, { x: i => [420, -420, -300][i], y: 160, scale: 0, rotation: 260, duration: 1.7, stagger: .06 }, .75)
            .from(lados.flatMap(l => [...l.children]), { y: 28, autoAlpha: 0, duration: 1.1, stagger: .08 }, 1.05)
            .from(cab, { yPercent: -100, duration: 1.1, clearProps: 'transform' }, 1)
            .to(est, { humo: 1, duration: 2.5, ease: 'sine.inOut' }, 1.1);

        const palabras = new SplitText(man, { type: 'words' }).words;
        const giro = { v: 0 };
        mm.add({ esc: ESC, cel: CEL }, c => {
            const esc = c.conditions.esc;
            gsap.set(palabras, { opacity: 0 });
            const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.mesa', start: 'top top', end: 'bottom bottom', scrub: true } });
            tl.to(marca[0], { xPercent: -130, duration: .8, ease: 'power1.in' }, 0).to(marca[1], { xPercent: 130, duration: .8, ease: 'power1.in' }, 0)
                .to(lados[0], { x: -90, autoAlpha: 0, duration: .35 }, 0).to(lados[1], { x: 90, autoAlpha: 0, duration: .35 }, 0)
                .to(sarten, esc ? { x: () => innerWidth * .27, y: () => -innerHeight * .2, scale: 1.24, duration: 1.4, ease: 'sine.inOut' } : { y: () => -innerHeight * .19, scale: .86, duration: 1.2, ease: 'sine.inOut' }, 0)
                .to(giro, { v: 215, duration: 2.4 }, 0)
                .to(palabras, { opacity: 1, duration: .25, stagger: .055 }, .85)
                .to(est, { humo: .55, duration: .8 }, .3)
                .to({}, { duration: .25 });
            hojas.forEach((h, i) => tl.to(h, { y: () => -innerHeight * [.75, 1.05, 1.5][i], rotation: [130, -170, 210][i], duration: 1.7 }, 0));
            return () => gsap.set([sarten, marca, lados, hojas, palabras], { clearProps: 'transform,opacity' });
        });
        // el puntero inclina la escena y la sartén nunca deja de girar, muy lento
        const px = gsap.quickTo('.marca-gigante', 'x', { duration: 1.2, ease: 'power3' }), sx = gsap.quickTo('.sarten-sombra', 'x', { duration: 1.2, ease: 'power3' });
        addEventListener('pointermove', e => { const m = e.clientX / innerWidth - .5; px(m * -26); sx(m * -46); }, { passive: true });
        const fija = $('.mesa-fija'), humo = window.Humo?.crear($('#humo'), () => { const a = fija.getBoundingClientRect(), b = sarten.getBoundingClientRect(); return [(b.left + b.width / 2 - a.left) / a.width, (b.top + b.height * .42 - a.top) / a.height, b.height / 2 / a.height]; });
        let cerca = true; new IntersectionObserver(e => { cerca = e[0].isIntersecting; }).observe(fija);
        gsap.ticker.add(t => { if (!cerca) return; im.style.rotate = `${giro.v + t * 1.6}deg`; humo?.(t, est.humo); });

        /* ---------- Proceso: "24 horas" es una ventana que crece; luego una foto cubre a la otra ---------- */
        const pasos = $$('.paso'), T = [1.5, 2.95];
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.proceso', start: 'top top', end: 'bottom bottom', scrub: true } });
        tl.fromTo($('img', pasos[0]), { scale: 2.3, filter: 'brightness(2)' }, { scale: 1, filter: 'brightness(1)', transformOrigin: '30% 36%', duration: 1.4 }, 0)
            .fromTo(pasos[0], { '--velo': 0 }, { '--velo': 1, duration: .5 }, .8)
            .fromTo('.ventana span', { scale: 1 }, { scale: 46, duration: 1.05, ease: 'power3.in', transformOrigin: '12.2% 58%' }, .12)
            .to('.ventana', { autoAlpha: 0, duration: .12 }, 1.05);
        pasos.forEach((p, i) => {
            if (!i) return;
            const t = T[i - 1] + .35, ant = pasos[i - 1];
            tl.fromTo(p, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .8, ease: 'power1.inOut' }, t)
                .fromTo($('img', p), { yPercent: 22, scale: 1.25 }, { yPercent: 0, scale: 1.1, duration: .8, ease: 'power1.inOut' }, t)
                .to($('img', p), { scale: 1, duration: .7 }, t + .8)
                .to($('.paso-foto', ant), { yPercent: -16, duration: .8, ease: 'power1.inOut' }, t)
                .to($('.paso-texto', ant), { y: -110, opacity: 0, duration: .4 }, t);
        });
        tl.to({}, { duration: .3 });
        pasos.forEach((p, i) => {
            const l = new SplitText($('h2', p), { type: 'lines', mask: 'lines', linesClass: 'renglon' }).lines, d = $('.paso-texto p', p);
            const anim = gsap.timeline({ paused: true }).fromTo(l, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .1, ease: 'expo.out' }).fromTo(d, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out' }, .2);
            const en = i ? T[i - 1] + .85 : 1.0;
            ScrollTrigger.create({ trigger: '.proceso', start: () => `top+=${en / tl.duration() * innerHeight * 4.2} top`, onEnter: () => anim.play(), onLeaveBack: () => anim.reverse() });
        });

        /* ---------- Platos: el scroll recorre las láminas ---------- */
        mm.add(ESC, () => {
            const sec = $('.platos'), pista = $('.platos-pista'), largo = () => Math.max(0, pista.scrollWidth - innerWidth);
            const alto = () => { sec.style.height = `${innerHeight + largo()}px`; };
            alto(); ScrollTrigger.addEventListener('refreshInit', alto);
            const x = gsap.to(pista, { x: () => -largo(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
            const cruza = m => ({ trigger: m, containerAnimation: x, start: 'left right', end: 'right left', scrub: true });
            $$('.lamina-foto', pista).forEach(m => gsap.fromTo($('img', m), { xPercent: 0 }, { xPercent: -15, ease: 'none', scrollTrigger: cruza(m) }));
            // los recortes cruzan a otra velocidad que su fondo: ahí nace la profundidad
            $$('.lamina-recorte', pista).forEach(m => gsap.fromTo($('.lamina-objeto', m), { x: () => innerWidth * .17, rotation: m.classList.contains('plano') ? -70 : 7 }, { x: () => -innerWidth * .17, rotation: m.classList.contains('plano') ? 70 : -7, ease: 'none', scrollTrigger: cruza(m) }));
            const foco = e => { const p = e.target.closest('.lamina'); if (p && e.target.matches(':focus-visible')) { $('.platos-fijo').scrollLeft = 0; scrollTo({ top: x.scrollTrigger.start + Math.min(largo(), Math.max(0, p.offsetLeft - innerWidth * .2)) }); } };
            pista.addEventListener('focusin', foco);
            return () => { ScrollTrigger.removeEventListener('refreshInit', alto); pista.removeEventListener('focusin', foco); sec.style.height = ''; };
        });

        /* ---------- Títulos y pie ---------- */
        ['.ambientes h2', '.reservas-intro h2', '.gestion h2'].forEach(q => new SplitText(q, { type: 'lines', mask: 'lines', linesClass: 'renglon', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 110, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: q, start: 'top 85%' } }) }));
        gsap.from('.ambiente', { yPercent: 40, clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, stagger: .09, ease: 'expo.out', clearProps: 'transform,clipPath', scrollTrigger: { trigger: '.ambientes-fila', start: 'top 85%' } });
        const pie = new SplitText('.footer-marca', { type: 'chars', tag: 'span' });
        gsap.from(pie.chars, { yPercent: 105, stagger: .04, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 45%' } });

        chispas();
        ScrollTrigger.sort(); ScrollTrigger.refresh();
        if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    };

    /* ---------- Chispas: brasas que flotan sobre la portada ---------- */
    function chispas() {
        const c = $('#chispas'), x = c.getContext('2d'); let w, h, viva = true, raton = 0;
        const punto = document.createElement('canvas'); punto.width = punto.height = 32;
        const g = punto.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        d.addColorStop(0, 'rgba(255,225,165,1)'); d.addColorStop(.22, 'rgba(245,150,50,.75)'); d.addColorStop(1, 'rgba(200,70,10,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32);
        const mide = () => { const k = Math.min(devicePixelRatio, 1.5); w = c.clientWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); };
        mide(); addEventListener('resize', mide);
        const nace = (p, y) => Object.assign(p, { x: Math.random() * w, y: y ?? h + 10, r: 1.5 + Math.random() ** 3 * 7, v: 16 + Math.random() * 42, f: Math.random() * 7, a: .35 + Math.random() * .65 });
        const ps = Array.from({ length: innerWidth < 860 ? 22 : 46 }, () => nace({}, Math.random() * h));
        new IntersectionObserver(e => { viva = e[0].isIntersecting; }).observe(c);
        addEventListener('pointermove', e => { raton = (e.clientX / innerWidth - .5) * 26; }, { passive: true });
        gsap.ticker.add((t, dt) => {
            if (!viva) return; dt = Math.min(dt, 50) / 1000;
            x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
            for (const p of ps) {
                p.y -= p.v * dt; p.x += (Math.sin(t * .9 + p.f) * 12 + raton * p.r / 5) * dt;
                if (p.y < -12) nace(p);
                x.globalAlpha = p.a * Math.min(1, Math.max(0, p.y / h) * 1.5) * (.7 + .3 * Math.sin(t * 5 + p.f * 3));
                const s = p.r * 2.4; x.drawImage(punto, p.x - s / 2, p.y - s / 2, s, s);
            }
        });
    }

    // Las líneas se parten con la letra definitiva ya cargada
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(inicia);
})();

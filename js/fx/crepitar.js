/* Crepitar: sonido de brasa sintetizado con WebAudio. Apagado hasta que el visitante lo pida. */
const Crepitar = (() => {
    let ctx, salida, reloj;
    function ruido(seg) {
        const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0);
        let u = 0; for (let i = 0; i < d.length; i++) { u = .985 * u + .015 * (Math.random() * 2 - 1); d[i] = u * 9; }
        return b;
    }
    function chasquido() {
        const t = ctx.currentTime + Math.random() * .12, largo = .004 + Math.random() * .03;
        const o = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * .06, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * largo));
        const f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 4200; f.Q.value = 1.4; g.gain.value = .05 + Math.random() ** 3 * .5;
        o.buffer = b; o.connect(f).connect(g).connect(salida); o.start(t);
    }
    return {
        alternar(on) {
            if (on && !ctx) {
                ctx = new (window.AudioContext || window.webkitAudioContext)();
                salida = ctx.createGain(); salida.gain.value = 0; salida.connect(ctx.destination);
                const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
                s.buffer = ruido(6); s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .3;
                s.connect(f).connect(g).connect(salida); s.start();
            }
            if (!ctx) return;
            clearTimeout(reloj);
            if (on) { ctx.resume(); (function sigue() { chasquido(); reloj = setTimeout(sigue, 30 + Math.random() ** 2 * 420); })(); }
            salida.gain.setTargetAtTime(on ? .5 : 0, ctx.currentTime, .25);
        }
    };
})();

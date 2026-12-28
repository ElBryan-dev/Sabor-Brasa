/* Humo que sube de la sartén. Un solo shader, a baja resolución y con fondo transparente. */
window.Humo = {
    crear(lienzo, origen) {
        const gl = lienzo.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
        const v = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
        const f = `precision highp float;uniform vec2 r;uniform float t,k;uniform vec3 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec2 u=gl_FragCoord.xy/r.y;vec2 c=vec2(o.x*r.x/r.y,o.y);vec2 q=u-c;float y=q.y/o.z;
q.x+=(b(vec2(q.y*2.2-t*.22,t*.06))-.47)*.34*max(y+.4,0.);
vec2 w=vec2(q.x*2.6,q.y*1.5-t*.2);float d=b(w+1.7*vec2(b(w+vec2(0.,-t*.12)),b(w+vec2(4.2,t*.05))));
float an=o.z*(.5+.32*max(y,0.));float m=smoothstep(an,an*.15,abs(q.x))*smoothstep(-.75,.15,y)*smoothstep(2.1,.5,y);
float a=smoothstep(.42,.86,d)*m*.5*k;gl_FragColor=vec4(vec3(1.,.93,.84)*a,a);}`;
        const pr = gl.createProgram();
        [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); });
        gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
        const U = n => gl.getUniformLocation(pr, n), ur = U('r'), ut = U('t'), uk = U('k'), uo = U('o');
        const mide = () => { lienzo.width = Math.ceil(lienzo.clientWidth * .45); lienzo.height = Math.ceil(lienzo.clientHeight * .45); gl.viewport(0, 0, lienzo.width, lienzo.height); };
        mide(); addEventListener('resize', mide);
        return (t, fuerza) => { const [x, y, radio] = origen(); gl.uniform2f(ur, lienzo.width, lienzo.height); gl.uniform1f(ut, t); gl.uniform1f(uk, fuerza); gl.uniform3f(uo, x, 1 - y, radio); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    }
};

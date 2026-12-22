/* Barra 3D em WebGL puro (sem bibliotecas).
   Cada anilha é uma desculpa. A rolagem tira uma por vez até sobrar a da Workout. */
(function () {
  'use strict';
  var canvas = document.getElementById('barra');
  if (!canvas) return;
  var gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) return;

  var parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ANILHAS = [
    ['WORKOUT', 'GYM', '20', 'ANOS'],
    ['JÁ DESISTI', 'ANTES', '20', 'KG'],
    ['SINTO', 'DOR', '20', 'KG'],
    ['TENHO', 'VERGONHA', '20', 'KG'],
    ['NÃO TENHO', 'TEMPO', '20', 'KG']
  ];
  var N = ANILHAS.length, ESP = 0.235, X0 = 0.16, VAO = 3.6;

  /* ---------- shaders ---------- */
  var VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 V;uniform mat4 M;uniform vec2 desvio;' +
    'varying vec3 wp,wn,lp,ln;void main(){vec4 w=M*vec4(p,1.);wp=w.xyz;wn=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;lp=p;ln=n;' +
    'vec4 c=V*w;c.xy+=desvio*c.w;gl_Position=c;}';
  var FS = 'precision highp float;varying vec3 wp,wn,lp,ln;uniform vec3 olho;uniform mat4 M;uniform sampler2D t;uniform float tipo;uniform vec3 cor;uniform float dist;' +
    'float cx(vec3 r,vec3 d,vec3 u,vec2 s,float b){vec3 v=cross(d,u);float z=dot(r,d);vec2 q=vec2(dot(r,v),dot(r,u))/max(z,.001);' +
    'vec2 e=smoothstep(s+b,s-b,abs(q));return z>0.?e.x*e.y:0.;}' +
    'vec3 amb(vec3 r,float a){vec3 c=mix(vec3(.012,.01,.018),vec3(.09,.06,.17),smoothstep(-.6,1.,r.y));' +
    'c+=vec3(1.,.97,1.)*2.4*cx(r,normalize(vec3(.55,.75,.45)),normalize(vec3(-.6,.65,-.3)),vec2(.7,.22),.06+a*.7)/(1.+a*3.);' +
    'c+=vec3(.55,.3,1.)*3.*cx(r,normalize(vec3(.35,.05,-1.)),vec3(0.,1.,0.),vec2(.28,1.3),.06+a*.8)/(1.+a*2.);' +
    'c+=vec3(.8,.7,1.)*.5*cx(r,normalize(vec3(.3,-.25,1.)),vec3(0.,1.,0.),vec2(.12,1.4),.05+a*.7)/(1.+a*2.);return c;}' +
    'void main(){vec3 n=normalize(ln);float m=0.;float raio=length(lp.yz);' +
    'if(tipo>.5&&n.x>.6){vec2 uv=vec2(.5-lp.z*.5,.5-lp.y*.5);float e=.0022;m=texture2D(t,uv).r;' +
    'float gx=texture2D(t,uv+vec2(e,0.)).r-texture2D(t,uv-vec2(e,0.)).r;float gy=texture2D(t,uv+vec2(0.,e)).r-texture2D(t,uv-vec2(0.,e)).r;' +
    'n=normalize(n+vec3(0.,gy,gx)*.55);}' +
    'vec3 N=normalize(mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n);vec3 E=normalize(olho-wp);vec3 R=reflect(-E,N);' +
    'float f=pow(1.-max(dot(N,E),0.),5.);vec3 L=normalize(vec3(.75,.7,.55));float d=max(dot(N,L),0.);float d2=max(dot(N,normalize(vec3(.4,.1,-1.))),0.);' +
    'bool metal=tipo<.5||raio<.175;vec3 c;' +
    'if(metal){c=amb(R,.05)*vec3(1.,.97,1.05)*1.5+vec3(.03,.028,.036)+vec3(.5,.47,.56)*smoothstep(.55,.95,R.y)+vec3(.22,.14,.42)*smoothstep(.25,.0,abs(R.y+.25));}' +
    'else{vec3 b=mix(cor,vec3(.93,.9,.97),m);c=b*(d*.85+.1)+b*vec3(.45,.25,1.)*d2*.9;c+=amb(R,.55)*(.06+.6*f)*(1.-m*.5);}' +
    'if(tipo>.5&&raio>.175&&raio<.21)c*=.35;' +
    'c=c/(1.+c*.35);c=pow(c,vec3(.4545));' +
    'float nv=smoothstep(dist+.7,dist+5.2,length(olho-wp));c=mix(c,vec3(.085,.07,.11),nv*.93);' +
    'c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}';

  function sh(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n');
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var U = {};
  ['V', 'M', 'desvio', 'olho', 't', 'tipo', 'cor', 'dist'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  /* ---------- malhas de revolução em torno do eixo X ---------- */
  function torno(perfil, seg) {
    var v = [], idx = [], b = 0;
    for (var i = 0; i < perfil.length - 1; i++) {
      var a = perfil[i], c = perfil[i + 1], dx = c[0] - a[0], dr = c[1] - a[1], l = Math.hypot(dx, dr) || 1;
      var nx = -dr / l, nr = dx / l;
      for (var s = 0; s <= seg; s++) {
        var t = s / seg * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
        v.push(a[0], a[1] * co, a[1] * si, nx, nr * co, nr * si, c[0], c[1] * co, c[1] * si, nx, nr * co, nr * si);
        if (s < seg) { var o = b + s * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      b += (seg + 1) * 2;
    }
    var vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { vb: vb, ib: ib, n: idx.length };
  }
  // perfis andam de trás (x menor) para a frente, então a normal aponta para fora
  var h = 0.112;
  var meia = [[h - .012, .085], [h, .1], [h, .165], [h - .014, .175], [h - .014, .2], [h - .03, .23], [h - .03, .84], [h - .022, .865], [h, .885], [h, .955], [h - .012, .982], [h - .034, .997], [h - .055, 1]];
  var frente = meia.slice().reverse();
  var tras = meia.map(function (q) { return [-q[0], q[1]]; });
  var anilha = torno(tras.concat(frente), 112);
  var ponta = [[0, .15], [.03, .15], [.05, .135], [.05, .1], [1.52, .1], [1.545, .085], [1.545, .05], [1.53, .045], [1.53, 0]];
  var manga = torno(ponta, 48);
  var haste = torno([[-VAO, .058], [0, .058]], 32);
  var gola = torno([[-.05, .058], [-.05, .135], [-.03, .15], [0, .15]], 48);

  /* ---------- texturas das anilhas ---------- */
  function arco(g, txt, raio, centro, inv, tam, esp) {
    g.font = '800 ' + tam + 'px "League Spartan", "Arial Black", sans-serif';
    var larg = [], tot = 0;
    for (var i = 0; i < txt.length; i++) { larg[i] = g.measureText(txt[i]).width + esp; tot += larg[i]; }
    var a = centro + (inv ? 1 : -1) * tot / 2 / raio;
    for (i = 0; i < txt.length; i++) {
      var p = larg[i] / 2 / raio; a += inv ? -p : p;
      g.save(); g.translate(512 + Math.cos(a) * raio, 512 + Math.sin(a) * raio);
      g.rotate(a + (inv ? -Math.PI / 2 : Math.PI / 2)); g.fillText(txt[i], 0, tam * .06); g.restore();
      a += inv ? -p : p;
    }
  }
  var ext = gl.getExtension('EXT_texture_filter_anisotropic');
  function textura(q, i) {
    var c = document.createElement('canvas'); c.width = c.height = 1024;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var tam = q[0].length > 8 ? 148 : i === 0 ? 164 : 172;
    arco(g, q[0], 300, -Math.PI / 2, false, tam, 4);
    arco(g, q[1], 300, Math.PI / 2, true, tam, 4);
    if (i === 0 || q[1].length < 4) {
      arco(g, q[2], 318, Math.PI - (i ? 0 : .42), false, 62, 2);
      arco(g, q[3], 318, i ? 0 : .42, false, 62, 2);
    }
    g.strokeStyle = '#fff'; g.lineWidth = 7;
    g.beginPath(); g.arc(512, 512, 165, 0, 7); g.stroke();
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  var tex = [];

  /* ---------- matemática ---------- */
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function suave(a, b, x) { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function camera(o, alvo, asp) {
    var z = [o[0] - alvo[0], o[1] - alvo[1], o[2] - alvo[2]], l = Math.hypot(z[0], z[1], z[2]);
    z = z.map(function (k) { return k / l; });
    var x = [z[2], 0, -z[0]]; l = Math.hypot(x[0], x[2]); x[0] /= l; x[2] /= l;
    var y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]];
    var f = 1 / Math.tan(14 * Math.PI / 180), n = .2, fr = 40, A = (fr + n) / (n - fr), B = 2 * fr * n / (n - fr);
    var tx = -(x[0] * o[0] + x[2] * o[2]), ty = -(y[0] * o[0] + y[1] * o[1] + y[2] * o[2]), tz = -(z[0] * o[0] + z[1] * o[1] + z[2] * o[2]);
    var fx = f / asp;
    return new Float32Array([
      fx * x[0], f * y[0], A * z[0], -z[0],
      0, f * y[1], A * z[1], -z[1],
      fx * x[2], f * y[2], A * z[2], -z[2],
      fx * tx, f * ty, A * tz + B, -tz]);
  }
  // giro em X (rolar) seguido de inclinação em Z e translação
  function modelo(x, y, giro, incl) {
    var c = Math.cos(giro), s = Math.sin(giro), k = Math.cos(incl), j = Math.sin(incl);
    return new Float32Array([k, j, 0, 0, -j * c, k * c, s, 0, j * s, -k * s, c, 0, x, y, 0, 1]);
  }

  /* ---------- desenho ---------- */
  var W = 0, H = 0, dprMax = innerWidth < 821 ? 1.6 : 2, escala = 1;
  function medir() {
    var r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, dprMax) * escala;
    W = Math.round(r.width * d); H = Math.round(r.height * d);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    sujo = true;
  }
  function malha(m, M, tipo, cor, t) {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
    gl.uniformMatrix4fv(U.M, false, M); gl.uniform1f(U.tipo, tipo);
    if (cor) gl.uniform3fv(U.cor, cor);
    if (t) gl.bindTexture(gl.TEXTURE_2D, t);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  }
  var BORRACHA = [.022, .018, .03], ROXA = [.13, .03, .52];

  function desenhar(p, ent, mx, my) {
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var asp = W / H, cel = innerWidth < 821;
    var ini = suave(-1, 0, p), q = lim(p, 0, N - 1);          // ini: abertura -> 1a desculpa
    var foco = X0 + ESP * (N - 1 - q) + h;                    // face da anilha da vez
    var yaw = mix(.64, .5, ini) + mx * .1 + (p > N - 1 ? 0 : Math.sin(q * Math.PI) * .05);
    var pit = mix(.2, .1, ini) + my * .06;
    var dist, dx, dy;
    if (cel) {
      dist = mix(3.4, 3.7, ini) / Math.min(asp, .75) * mix(1.12, 1.12, ini);
      dx = mix(.12, -.04, ini); 
      // a anilha da abertura nunca sobe atrás do texto, mesmo em telas baixas
      var alt = H / W * canvas.clientWidth, raioPx = alt / 2 * 4.01 / dist;
      dy = mix(Math.min(-1.04, 1 - 2 * (baseTexto + raioPx * 1.02) / alt), .52, ini);
    } else {
      dist = mix(4.75, 4.9, ini) * Math.max(1, 1.45 / asp);
      dx = mix(.57, .5, ini); dy = mix(-.1, 0, ini);
    }
    dx += (1 - ent) * 1.5;
    var o = [foco + dist * Math.cos(yaw) * Math.cos(pit), dist * Math.sin(pit), dist * Math.sin(yaw) * Math.cos(pit)];
    gl.uniformMatrix4fv(U.V, false, camera(o, [foco, 0, 0], asp));
    gl.uniform2f(U.desvio, dx, dy); gl.uniform3fv(U.olho, o); gl.uniform1f(U.dist, dist);

    var rolar = (1 - ent) * -3.2, fixo = modelo(0, 0, 0, 0);
    malha(haste, fixo, 0); malha(gola, fixo, 0); malha(manga, fixo, 0);
    malha(gola, modelo(-VAO, 0, 0, Math.PI), 0); malha(manga, modelo(-VAO, 0, 0, Math.PI), 0);

    for (var i = 0; i < N; i++) {
      var k = N - 1 - i;                                      // ordem de saída
      var t = i === 0 ? 0 : suave(.12, .95, p - k);
      if (t >= 1) continue;
      var desl = suave(0, .5, t) * 1.15, qd = Math.max(0, (t - .42) / .58);
      var x = X0 + ESP * i, giro = rolar + (k === 0 ? 0 : (1 - suave(.25, 1, p - (k - 1))) * (k % 2 ? 1.1 : -1.1));
      var cor = i === 0 ? ROXA : BORRACHA;
      malha(anilha, modelo(x + desl + qd * .35, -qd * qd * 5.5, giro + qd * .6, -qd * .9), 1, cor, tex[i]);
      malha(anilha, modelo(-VAO - x - desl, -qd * qd * 5.5, giro, qd * .6), 1, cor, tex[i]);
    }
  }

  /* ---------- laço: só desenha quando algo muda e está na tela ---------- */
  var alvo = -1, atual = -1, ent = parado ? 1 : 0, t0 = 0, mx = 0, my = 0, ax = 0, ay = 0;
  var sujo = true, visivel = true, rodando = false, pronto = false, lentos = 0, ult = 0;
  var passos = [].slice.call(document.querySelectorAll('.passo'));
  var riscos = passos.map(function (e) { return e.querySelector('.desculpa'); });
  var centros = [], cel = false, baseTexto = 0, prova = document.querySelector('.prova');

  function mapa() {
    cel = innerWidth < 821;
    baseTexto = prova.getBoundingClientRect().bottom + scrollY; sujo = true;
    centros = passos.map(function (e) {
      var b = e.firstElementChild.getBoundingClientRect();
      // no celular o texto fica embaixo; o ponto de leitura é quando ele encosta na base da tela
      return scrollY + (cel ? b.bottom - innerHeight * .92 : b.top + b.height / 2 - innerHeight / 2);
    });
    rolou();
  }
  function rolou() {
    var y = scrollY, p;
    if (y <= centros[0]) p = -1 + y / Math.max(1, centros[0]);
    else {
      p = N - 1;
      for (var i = 0; i < centros.length - 1; i++) if (y < centros[i + 1]) { p = i + (y - centros[i]) / (centros[i + 1] - centros[i]); break; }
    }
    alvo = p;
    riscos.forEach(function (r, i) { if (r) r.style.setProperty('--risco', parado ? 1 : suave(-.3, 0, p - i).toFixed(3)); });
    acordar();
  }
  function acordar() { if (!rodando && pronto && visivel) { rodando = true; ult = 0; requestAnimationFrame(quadro); } }
  function quadro(ts) {
    if (!visivel) { rodando = false; return; }
    if (!t0) t0 = ts;
    var dt = ult ? Math.min(60, ts - ult) : 16;
    if (ult && ts - ult > 34) { if (++lentos === 14 && escala > .5) { escala *= .75; lentos = 0; medir(); } } else if (lentos) lentos -= .25;
    ult = ts;
    var k = parado ? 1 : 1 - Math.pow(.001, dt / 620);
    atual += (alvo - atual) * k; ax += (mx - ax) * k * .5; ay += (my - ay) * k * .5;
    if (ent < 1) { var e = lim((ts - t0) / 1500, 0, 1); ent = 1 - Math.pow(1 - e, 4); sujo = true; }
    var mexeu = Math.abs(alvo - atual) > .0004 || Math.abs(mx - ax) + Math.abs(my - ay) > .002;
    if (mexeu || sujo) { sujo = false; desenhar(atual, ent, ax, ay); }
    if (mexeu || ent < 1 || sujo) requestAnimationFrame(quadro); else rodando = false;
  }

  gl.enable(gl.DEPTH_TEST); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.uniform1i(U.t, 0);
  addEventListener('scroll', rolou, { passive: true });
  addEventListener('resize', function () { medir(); mapa(); });
  if (matchMedia('(hover:hover)').matches && !parado) addEventListener('pointermove', function (e) {
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; acordar();
  }, { passive: true });
  new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; if (visivel) { sujo = true; acordar(); } }).observe(canvas.closest('.palco'));
  canvas.addEventListener('webglcontextlost', function () { visivel = false; canvas.style.display = 'none'; });

  function iniciar() {
    if (pronto) return;
    tex = ANILHAS.map(textura); pronto = true; medir(); mapa(); atual = alvo; acordar();
  }
  var fonte = document.fonts ? document.fonts.load('800 100px "League Spartan"', 'WORKOUTÃÁ') : Promise.resolve();
  Promise.race([fonte, new Promise(function (r) { setTimeout(r, 2500); })]).then(iniciar, iniciar);
  addEventListener('load', mapa);
})();

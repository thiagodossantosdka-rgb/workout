/* =====================================================================
   CONFIGURAÇÃO: tudo que muda no dia a dia fica aqui
   ===================================================================== */
var CONFIG = {
  whatsapp: '5561994545964',
  mensagem: 'Oi! Vi o site da Workout e quero agendar uma aula experimental.',
  gtm: '',          // ex.: 'GTM-ABC1234' (Google Tag Manager)
  metaPixel: '',    // ex.: '123456789012345'
  horario: {        // 0 = domingo ... 6 = sábado
    0: [8, 12], 1: [6, 22], 2: [6, 22], 3: [6, 22], 4: [6, 22], 5: [6, 22], 6: [7, 13]
  }
};

var INFO = {
  'Pilates solo': 'No colchonete, para postura, abdômen e flexibilidade',
  'Bike indoor': 'Pedal no ritmo da música, do seu nível até o limite',
  'Funcional': 'Circuito que mistura força, fôlego e agilidade',
  'Localizada': 'Pernas, glúteos, braços e abdômen, sem descanso longo',
  'Muay thai': 'Soco, chute, joelhada e muito fôlego',
  'Muay thai kids': 'Disciplina, confiança e diversão para as crianças',
  'Zumba': 'Dança para suar sem olhar para o relógio',
  'FitDance': 'As coreografias que todo mundo conhece',
  'Boxe': 'Técnica, saco de pancada e cabeça vazia no final'
};
var GRADE = {
  sq: [['6:00', 'Pilates solo'], ['7:00', 'Bike indoor'], ['18:00', 'Pilates solo'], ['19:00', 'Funcional'], ['19:00', 'Bike indoor'], ['19:00', 'Muay thai kids']],
  tq: [['7:00', 'Pilates solo'], ['8:00', 'Localizada'], ['8:00', 'Bike indoor'], ['19:00', 'Muay thai'], ['19:10', 'Zumba'], ['20:10', 'FitDance'], ['20:30', 'Boxe']],
  sx: [['6:00', 'Pilates solo'], ['7:00', 'Bike indoor'], ['18:00', 'Pilates solo'], ['19:00', 'Funcional']]
};
var DIAS = { sq: 'Seg e qua', tq: 'Ter e qui', sx: 'Sexta' };
/* ===================================================================== */

(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hora = function (h) { return h.replace(':00', 'h').replace(':', 'h'); };
  var zap = function (m) { return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(m); };

  /* medição */
  window.dataLayer = window.dataLayer || [];
  function script(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
  addEventListener('load', function () {
    if (CONFIG.gtm) { dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); script('https://www.googletagmanager.com/gtm.js?id=' + CONFIG.gtm); }
    if (CONFIG.metaPixel) {
      var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      script('https://connect.facebook.net/en_US/fbevents.js'); fbq('init', CONFIG.metaPixel); fbq('track', 'PageView');
    }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-zap],[data-evento]'); if (!a) return;
    if (a.dataset.zap) {
      dataLayer.push({ event: 'clique_whatsapp', local: a.dataset.zap });
      if (window.fbq) fbq('track', 'Contact', { local: a.dataset.zap });
    } else dataLayer.push({ event: 'clique_' + a.dataset.evento });
  });
  function links(c) {
    $$('[data-zap]', c).forEach(function (a) { a.href = zap(a.dataset.msg || CONFIG.mensagem); a.target = '_blank'; a.rel = 'noopener'; });
  }
  links();

  /* aberta agora? sempre no fuso de Brasília */
  var bsb = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  var dia = bsb.getDay(), agora = bsb.getHours() + bsb.getMinutes() / 60;
  (function () {
    var hj = CONFIG.horario[dia], txt, ab = hj && agora >= hj[0] && agora < hj[1];
    if (ab) txt = 'Aberta agora, até as ' + hj[1] + 'h';
    else if (hj && agora < hj[0]) txt = 'Abre hoje às ' + hj[0] + 'h';
    else txt = 'Abre amanhã às ' + CONFIG.horario[(dia + 1) % 7][0] + 'h';
    $$('[data-status]').forEach(function (e) { e.textContent = txt; e.classList.toggle('aberta', !!ab); });
    var l = $('[data-d="' + (dia > 0 && dia < 6 ? '1-5' : dia) + '"]'); if (l) l.classList.add('hoje');
  })();

  /* grade */
  var abas = $$('.abas button'), grade = $('#grade');
  function mostrar(d, anima) {
    abas.forEach(function (b) { var s = b.dataset.dia === d; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; });
    grade.setAttribute('aria-labelledby', 'aba-' + d);
    grade.innerHTML = GRADE[d].map(function (a) {
      var m = 'Oi! Vi o site da Workout e quero experimentar a aula de ' + a[1] + ' (' + DIAS[d].toLowerCase() + ', ' + hora(a[0]) + '). Tem vaga?';
      return '<a class="aula" data-zap="grade-' + a[1] + '" data-msg="' + m + '" href="#"><time>' + hora(a[0]) + '</time><b>' + a[1] + '</b><p>' + INFO[a[1]] + '</p><i>Reservar</i></a>';
    }).join('');
    links(grade);
    if (anima && !parado) $$('.aula', grade).forEach(function (e, i) {
      e.animate([{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: i * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }
  abas.forEach(function (b, i) {
    b.addEventListener('click', function () { mostrar(b.dataset.dia, true); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      var n = abas[(i + d + abas.length) % abas.length]; n.focus(); mostrar(n.dataset.dia, true);
    });
  });
  mostrar(dia === 2 || dia === 4 ? 'tq' : dia === 5 ? 'sx' : 'sq');

  /* guia: objetivo + turno = recomendação e mensagem pronta */
  var METAS = {
    peso: { t: 'Aula que faz suar, com musculação junto', x: 'As coletivas puxam o ritmo e a musculação ajuda a manter o resultado. O professor monta a combinação com você.', a: ['Bike indoor', 'Funcional', 'Zumba', 'FitDance'], m: 'quero perder peso', sala: 1 },
    forca: { t: 'Musculação com professor no salão', x: 'Comece pela avaliação física. Ela mostra de onde você está partindo e guia a carga do seu treino.', a: ['Localizada', 'Funcional'], m: 'quero ganhar força e músculo', sala: 1 },
    dor: { t: 'Studio de Pilates com fisioterapeuta', x: 'Turma pequena e hora marcada. A aula experimental é grátis.', a: ['Pilates solo'], m: 'quero cuidar da dor e da postura', studio: 1 },
    cabeca: { t: 'Bater no saco resolve muita coisa', x: 'Luta e dança ocupam a cabeça inteira. Por uma hora, o resto do dia espera.', a: ['Boxe', 'Muay thai', 'Zumba', 'Bike indoor'], m: 'quero aliviar o estresse', sala: 1 },
    filho: { t: 'Muay Thai Kids', x: 'Disciplina, foco e confiança para as crianças. E você pode treinar no mesmo horário.', a: ['Muay thai kids'], m: 'quero uma aula para meu filho', kids: 1 }
  };
  var TURNOS = { manha: ['consigo ir de manhã', 0, 12], tarde: ['consigo ir à tarde', 12, 18], noite: ['consigo ir à noite', 18, 24], fds: ['consigo ir no fim de semana', 99, 99] };
  var SALA = { manha: 'Todo dia, desde as 6h', tarde: 'Seg a sex, a tarde toda', noite: 'Seg a sex, até as 22h', fds: 'Sáb 7h às 13h, dom 8h às 12h' };
  var form = $('#guia'), antes = '';
  function guiar() {
    var meta = form.meta.value, turno = form.turno.value, g = METAS[meta], T = TURNOS[turno], li = [];
    if (g.studio) li.push(['Studio de Pilates', turno === 'fds' ? 'Seg a sex, combine o horário' : 'Seg a sex, com hora marcada']);
    if (g.sala) li.push(['Musculação', SALA[turno]]);
    g.a.forEach(function (n) {
      var q = [];
      Object.keys(GRADE).forEach(function (d) {
        GRADE[d].forEach(function (a) { var h = parseInt(a[0], 10); if (a[1] === n && (g.kids || (h >= T[1] && h < T[2]))) q.push(DIAS[d] + ', ' + hora(a[0])); });
      });
      if (q.length) li.push([n, q.slice(0, 2).join(' / ')]);
    });
    var nome = $('#nome').value.trim();
    var msg = 'Oi! ' + (nome ? 'Aqui é ' + nome + '. ' : '') + 'Vi o site da Workout, ' + g.m + ' e ' + T[0] + '. Dá para agendar uma aula experimental?';
    $('#g-titulo').textContent = g.t; $('#g-texto').textContent = g.x; $('#g-msg').textContent = msg;
    $('#g-aulas').innerHTML = li.slice(0, 4).map(function (l) { return '<li><b>' + l[0] + '</b><span>' + l[1] + '</span></li>'; }).join('');
    $('#g-zap').href = zap(msg);
    if (antes && antes !== meta + turno) ['#g-titulo', '#g-aulas', '#g-msg'].forEach(function (s) { var e = $(s); e.classList.remove('troca'); void e.offsetWidth; e.classList.add('troca'); });
    antes = meta + turno;
  }
  form.addEventListener('input', guiar);
  form.addEventListener('submit', function (e) { e.preventDefault(); $('#g-zap').click(); });
  guiar();

  /* manifesto: palavras acendem com a rolagem */
  var ac = $('.acende'), man = $('#manifesto');
  (function quebrar(no) {
    [].slice.call(no.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w.trim()) { f.appendChild(document.createTextNode(w)); return; }
          var s = document.createElement('span'); s.className = 'p'; s.textContent = w; f.appendChild(s);
        });
        no.replaceChild(f, n);
      } else quebrar(n);
    });
  })(ac);
  var palavras = $$('.p', ac);

  /* reformer: o carrinho anda e o joelho dobra de verdade */
  var carro = $('#r-carro'), perna = $('#r-perna'), molas = [$('#r-mola1'), $('#r-mola2')], fig = $('.reformer');
  function reformer(t) {
    var x = 190 + t * 150, qx = x + 34, qy = 210, px = 104, py = 166, L = 122;
    var dx = px - qx, dy = py - qy, d = Math.min(Math.hypot(dx, dy), L * 2 - .5), h = Math.sqrt(L * L - d * d / 4), r = Math.hypot(dx, dy);
    var kx = (qx + px) / 2 - dy / r * h * -1 * -1, ky = (qy + py) / 2 + dx / r * h;
    carro.setAttribute('transform', 'translate(' + x + ' 0)');
    perna.setAttribute('d', 'M' + qx + ' ' + qy + 'L' + kx + ' ' + ky + 'L' + px + ' ' + py);
    molas.forEach(function (m, j) {
      var y = 248 + j * 12, a = 100, n = 18, s = (x - a) / n, D = 'M' + a + ' ' + y;
      for (var i = 0; i < n; i++) D += 'L' + (a + s * (i + .5)) + ' ' + (y + (i % 2 ? 6 : -6));
      m.setAttribute('d', D + 'L' + x + ' ' + y);
    });
  }
  reformer(.4);

  /* rolagem */
  var topo = $('#topo'), fixa = $('#barra-fixa'), fim = $('.fim'), btnFim = $('.passo-fim .btn'), yAnt = scrollY, marcado = false;
  function rolar() {
    marcado = false;
    var y = scrollY, vh = innerHeight;
    topo.classList.toggle('solido', y > vh * .7);
    if (Math.abs(y - yAnt) > 6) { topo.classList.toggle('some', y > yAnt && y > vh * .6); yAnt = y; }
    var vis = [btnFim, $('#g-zap')].some(function (b) { var q = b.getBoundingClientRect(); return q.top < vh && q.bottom > 0; });
    fixa.classList.toggle('on', y > vh * .9 && fim.getBoundingClientRect().top > vh * .8 && !vis);
    if (parado) return;
    var r = man.getBoundingClientRect();
    if (r.top < vh && r.bottom > 0) {
      var n = (-r.top + vh * .15) / (r.height - vh * 1.15) * palavras.length;
      palavras.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }
    var f = fig.getBoundingClientRect();
    if (f.top < vh && f.bottom > 0) reformer(.5 - .5 * Math.cos((vh - f.top) / (vh + f.height) * Math.PI * 4));
  }
  addEventListener('scroll', function () { if (!marcado) { marcado = true; requestAnimationFrame(rolar); } }, { passive: true });
  addEventListener('resize', rolar); rolar();

  /* entradas e contador */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); e.target.classList.add('vista');
      var c = $('[data-conta]', e.target);
      if (c && !parado) {
        var ate = +c.dataset.conta, t0 = performance.now();
        (function f(t) { var k = Math.min(1, Math.max(0, t - t0) / 1300); c.textContent = (ate * (1 - Math.pow(1 - k, 3))).toFixed(1).replace('.', ','); if (k < 1) requestAnimationFrame(f); })(t0);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.sobe').forEach(function (e) { io.observe(e); });
})();

/* Electron Energia Solar: interações do onepage */
(() => {
  const WA = '553788124036';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px)');
  const finePointer = matchMedia('(pointer: fine)');
  const $ = (s, r = document) => r ? r.querySelector(s) : null;
  const $$ = (s, r = document) => r ? [...r.querySelectorAll(s)] : [];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  $$('[data-year]').forEach(n => { n.textContent = new Date().getFullYear(); });

  /* ---------- Menu ---------- */
  const toggle = $('.nav__toggle');
  const menu = $('#menu');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  desktop.addEventListener('change', () => setMenu(false));

  /* ---------- Vídeo de fundo do hero ---------- */
  const video = $('.hero__video');
  const pauseHero = $('.hero__pause');
  if (video) {
    const portrait = matchMedia('(max-aspect-ratio: 4/5)');
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    let userPaused = false, loaded = false, onScreen = true;
    // 1440p só onde aparece: tela com mais de 2000 pixels reais de largura e internet que aguenta
    const slow = !!(navigator.connection && navigator.connection.downlink && navigator.connection.downlink < 6);
    const source = () => {
      const d = video.dataset;
      if (portrait.matches) return d.videoVertical;
      if (innerWidth <= 1100) return d.videoMedium;
      return innerWidth * (devicePixelRatio || 1) > 2000 && !slow ? d.videoXlarge : d.videoLarge;
    };
    if (portrait.matches && video.dataset.posterVertical) video.poster = video.dataset.posterVertical;
    const setBtn = paused => {
      pauseHero.setAttribute('aria-pressed', String(paused));
      pauseHero.setAttribute('aria-label', paused ? 'Tocar o vídeo de fundo' : 'Pausar o vídeo de fundo');
    };
    const play = () => {
      if (!loaded) { video.src = source(); loaded = true; }
      const p = video.play(); if (p) p.catch(() => {});
    };
    if (pauseHero) {
      pauseHero.hidden = false;
      pauseHero.addEventListener('click', () => {
        if (!loaded || video.paused) { userPaused = false; play(); setBtn(false); }
        else { userPaused = true; video.pause(); setBtn(true); }
        // o botão também para o cartão das etapas
        const h = $('.hero'); if (h) h.classList.toggle('is-still', userPaused);
      });
    }
    // com movimento reduzido ou economia de dados fica o quadro parado; o botão toca se a pessoa quiser
    if (reduce.matches || saveData) { if (pauseHero) setBtn(true); }
    else play();
    // fora da tela o vídeo para, e volta quando o hero aparece de novo
    new IntersectionObserver(([en]) => {
      onScreen = en.isIntersecting;
      if (!loaded || userPaused) return;
      if (onScreen) play(); else video.pause();
    }).observe(video);
  }

  /* ---------- Título do hero: letra por letra ---------- */
  // cada letra num span, sem duplicar o texto (o Google e os leitores de tela leem a frase inteira)
  $$('[data-split]').forEach(node => {
    let k = 0;
    const build = (src, into) => {
      [...src.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { into.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            [...part].forEach(letter => { const c = document.createElement('span'); c.className = 'c'; c.style.setProperty('--k', k++); c.textContent = letter; w.appendChild(c); });
            into.appendChild(w);
          });
        } else { const copy = ch.cloneNode(false); build(ch, copy); into.appendChild(copy); }
      });
    };
    const visual = document.createDocumentFragment();
    build(node, visual);
    node.replaceChildren(visual);
  });

  /* ---------- Entrada do hero ---------- */
  const hero = $('.hero');
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    if (!hero) return;
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-in')));
  };
  // entra quando a Gabarito carregou, para o texto não trocar de fonte no meio da animação
  const fontReady = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('600 40px "Gabarito"'), new Promise(r => setTimeout(r, 2000))])
    : Promise.resolve();

  fontReady.then(start);
  setTimeout(start, 2500);
  // o amanhecer começa já, sem esperar a fonte: nada de tela escura parada
  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-dawn')));

  /* ---------- Saída do hero em quadradinhos ---------- */
  // ao rolar, a parte de baixo do hero vira, quadradinho por quadradinho, a cor de fundo da seção seguinte
  const tiles = $('.hero__tiles');
  if (tiles && hero && !reduce.matches) {
    const ctx = tiles.getContext('2d');
    const next = hero.nextElementSibling;
    let W = 0, H = 0, size = 0, cols = 0, rows = 0, seeds = [], color = '#f6f4ee', pending = 0;
    const rand = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const measure = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      tiles.width = Math.round(W * dpr); tiles.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = W < 700 ? 34 : 52;
      cols = Math.ceil(W / size); rows = Math.ceil(H / size);
      seeds = Array.from({ length: cols * rows }, (_, i) => rand(i));
      if (next) { const bg = getComputedStyle(next).backgroundColor; color = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : getComputedStyle(document.body).backgroundColor; }
      draw();
    };
    const draw = () => {
      pending = 0;
      // 0 com o hero inteiro na tela, 1 quando ele já subiu 85% da altura
      const p = Math.min(1, Math.max(0, scrollY / (H * 0.85)));
      ctx.clearRect(0, 0, W, H);
      if (p <= 0) return;
      ctx.fillStyle = color;
      for (let r = 0; r < rows; r++) {
        const fromBottom = (rows - 1 - r) / Math.max(1, rows - 1);
        for (let c = 0; c < cols; c++) {
          // de baixo para cima, com um pouco de acaso em cada quadradinho
          const t = fromBottom * 0.72 + seeds[r * cols + c] * 0.28;
          const a = Math.min(1, Math.max(0, (p * 1.25 - t) / 0.12));
          if (a <= 0) continue;
          ctx.globalAlpha = a;
          ctx.fillRect(c * size, r * size, size + 0.5, size + 0.5);
        }
      }
      ctx.globalAlpha = 1;
    };
    addEventListener('scroll', () => { if (!pending && scrollY < H * 1.1) pending = requestAnimationFrame(draw); }, { passive: true });
    addEventListener('resize', () => requestAnimationFrame(measure));
    measure();
  }

  /* ---------- Clique no logo: as letras do ELECTRON caem de novo ---------- */
  // some com as letras no clique e solta a queda quando a página chega ao topo
  const logo = $('.nav .logo');
  if (logo && hero) logo.addEventListener('click', () => {
    if (reduce.matches || !hero.classList.contains('is-in')) return;
    hero.classList.add('is-replay');
    const t0 = performance.now();
    const tick = () => {
      if (scrollY < 4 || performance.now() - t0 > 2500) {
        void hero.offsetWidth;
        requestAnimationFrame(() => hero.classList.remove('is-replay'));
      } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- Hero: profundidade com o ponteiro e a rolagem ---------- */
  const word = $('.hero__word .wordmark');
  let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
  const paint = () => {
    raf = 0;
    tx += (px - tx) * 0.12; ty += (py - ty) * 0.12;
    const sy = Math.min(scrollY, innerHeight);
    if (word) word.style.translate = `${(-tx * 14).toFixed(2)}px ${(-ty * 6 + sy * 0.08).toFixed(2)}px`;
    if (Math.abs(px - tx) > 0.002 || Math.abs(py - ty) > 0.002) raf = requestAnimationFrame(paint);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
  if (hero && !reduce.matches) {
    hero.addEventListener('pointermove', e => {
      if (!finePointer.matches) return;
      const r = hero.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5;
      py = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    hero.addEventListener('pointerleave', () => { px = 0; py = 0; kick(); });
    addEventListener('scroll', () => { if (scrollY < innerHeight * 1.2) { tx = px; ty = py; paint(); } }, { passive: true });
  }

  /* ---------- Diagrama do fluxo de energia ---------- */
  const ICONS = {
    panel: 'M5 6h14l2 10H3z M4 11h16 M9.6 6 9 16 M14.4 6l.6 10 M12 16v3 M8.5 19.5h7',
    inverter: 'M5 4h14v16H5z M8 11c.9-2.2 1.8-2.2 2.7 0s1.8 2.2 2.6 0 1.8-2.2 2.7 0 M8.5 16h3',
    house: 'M3.5 11.5 12 4l8.5 7.5 M6 9.8V20h12V9.8 M10 20v-5h4v5',
    meter: 'M5 4.5h14v15H5z M8.3 12.5a3.7 3.7 0 0 1 7.4 0 M12 12.5l2.3-2.2 M9 16.5h6',
    pylon: 'M9 21 12 3l3 18 M6 8h12 M7.4 13.5h9.2 M10.4 8l3.6 5.5 M13.6 8 10 13.5 M10 13.5l4 7.5 M14 13.5 10 21',
    credit: 'M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21z M9 8h6 M9 11.5h6 M9 15h3.5'
  };
  const NODES = {
    sol:      { label: 'Sol',              d: [90, 140],   m: [40, 44] },
    paineis:  { label: 'Painéis solares',  d: [330, 140],  m: [40, 140], icon: 'panel' },
    inversor: { label: 'Inversor',         d: [570, 140],  m: [40, 236], icon: 'inverter' },
    casa:     { label: 'Sua casa',         d: [810, 140],  m: [40, 332], icon: 'house' },
    medidor:  { label: 'Medidor',          d: [810, 330],  m: [40, 428], icon: 'meter', below: true },
    rede:     { label: 'Rede da Cemig',    d: [1090, 330], m: [40, 524], icon: 'pylon', below: true },
    credito:  { label: 'Crédito na conta', d: [1090, 140], m: [40, 620], icon: 'credit' }
  };
  const EDGES = [
    ['sol', 'paineis', 'day', 0],
    ['paineis', 'inversor', 'day', 0],
    ['inversor', 'casa', 'day', 0],
    ['casa', 'medidor', 'day', 7],
    ['medidor', 'rede', 'day', 7],
    ['rede', 'credito', 'day', 0],
    ['rede', 'medidor', 'night', 7],
    ['medidor', 'casa', 'night', 7]
  ];

  const buildFlow = (mode) => {
    const isD = mode === 'd';
    const W = isD ? 1200 : 300, H = isD ? 440 : 664;
    const half = isD ? 38 : 24;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fl-' + mode, 'aria-hidden': 'true', focusable: 'false' });
    const defs = el('defs', {}, svg);
    const f = el('filter', { id: 'glow-' + mode, x: '-200%', y: '-200%', width: '500%', height: '500%' }, defs);
    el('feGaussianBlur', { stdDeviation: '3.2', result: 'b' }, f);
    const fm = el('feMerge', {}, f);
    el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);

    const gEdges = el('g', {}, svg), gPulses = el('g', {}, svg), gNodes = el('g', {}, svg);
    const pos = k => NODES[k][mode];

    let chain = 0;
    EDGES.forEach(([a, b, kind, off]) => {
      const [x1, y1] = pos(a), [x2, y2] = pos(b);
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      const trim = half + 8;
      const sx = x1 + ux * trim + nx * off, sy = y1 + uy * trim + ny * off;
      const ex = x2 - ux * trim + nx * off, ey = y2 - uy * trim + ny * off;
      const d = `M${sx.toFixed(1)} ${sy.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`;
      el('path', { d, class: 'edge' + (kind === 'night' ? ' edge--night' : '') }, gEdges);

      const L = Math.hypot(ex - sx, ey - sy);
      const count = kind === 'day' ? 2 : 1;
      const dur = (L / (kind === 'day' ? 120 : 90)).toFixed(2);
      for (let i = 0; i < count; i++) {
        const begin = kind === 'day' ? (chain * 0.42 + i * dur / count).toFixed(2) : (1.2 + i).toFixed(2);
        const c = el('circle', { r: isD ? 4.5 : 4, class: 'pulse--' + kind, opacity: 0, filter: `url(#glow-${mode})` }, gPulses);
        el('animateMotion', { dur: dur + 's', begin: begin + 's', repeatCount: 'indefinite', path: d }, c);
        el('animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;.12;.82;1', dur: dur + 's', begin: begin + 's', repeatCount: 'indefinite' }, c);
      }
      if (kind === 'day') chain++;

      if (isD && a === 'casa' && b === 'medidor') {
        const t = el('text', { x: sx - 14, y: (sy + ey) / 2 + 4, class: 'elabel elabel--day', 'text-anchor': 'end' }, gEdges);
        t.textContent = 'sobra';
      }
      if (isD && a === 'medidor' && b === 'casa') {
        const t = el('text', { x: sx + 14, y: (sy + ey) / 2 + 4, class: 'elabel elabel--night', 'text-anchor': 'start' }, gEdges);
        t.textContent = 'à noite';
      }
    });

    Object.entries(NODES).forEach(([k, n]) => {
      const [x, y] = n[mode];
      const g = el('g', { class: 'node' }, gNodes);
      if (k === 'sol') {
        el('circle', { cx: x, cy: y, r: half * 0.86, class: 'tile--sun' }, g);
        const r1 = half * 0.42, rr = half * 0.27;
        el('circle', { cx: x, cy: y, r: rr, class: 'ico ico--dark' }, g);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2;
          el('line', { x1: x + Math.cos(a) * r1, y1: y + Math.sin(a) * r1, x2: x + Math.cos(a) * (r1 + half * 0.2), y2: y + Math.sin(a) * (r1 + half * 0.2), class: 'ico ico--dark' }, g);
        }
      } else {
        el('rect', { x: x - half, y: y - half, width: half * 2, height: half * 2, rx: half * 0.5, class: 'tile' }, g);
        const s = (half * 0.78) / 12;
        el('path', { d: ICONS[n.icon], class: 'ico', transform: `translate(${x - 12 * s} ${y - 12 * s}) scale(${s})`, 'stroke-width': (1.7 / s).toFixed(2) }, g);
      }
      const t = isD
        ? el('text', { x, y: n.below ? y + half + 30 : y - half - 18, class: 'nlabel', 'text-anchor': 'middle' }, g)
        : el('text', { x: x + half + 18, y: y + 5, class: 'nlabel', 'text-anchor': 'start' }, g);
      t.textContent = n.label;
    });
    return svg;
  };

  const flowHost = $('#flow');
  const flowSvgs = [];
  if (flowHost) {
    flowSvgs.push(flowHost.appendChild(buildFlow('d')));
    flowSvgs.push(flowHost.appendChild(buildFlow('m')));
    const pauseBtn = $('.flow__pause');
    let userPaused = false, onScreen = false;
    const sync = () => {
      const run = onScreen && !userPaused && !reduce.matches;
      flowSvgs.forEach(s => { try { run ? s.unpauseAnimations() : s.pauseAnimations(); } catch (_) {} });
    };
    flowSvgs.forEach(s => { try { s.pauseAnimations(); if (reduce.matches) s.setCurrentTime(2.4); } catch (_) {} });
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }, { threshold: 0.15 }).observe(flowHost);
    pauseBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Continuar animação' : 'Pausar animação');
      sync();
    });
    if (reduce.matches) { userPaused = true; pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.setAttribute('aria-label', 'Continuar animação'); }
  }

  /* ---------- Projeto: painéis no telhado ---------- */
  const panels = $('.plan .panels');
  if (panels) {
    let k = 0;
    const pw = 34, ph = 20, gap = 5, slope = 180 / 210;
    for (let y = 120; y + ph <= 222; y += ph + gap) {
      const yb = y + ph;
      const left = 20 + (240 - yb) * slope + 16, right = 380 - (240 - yb) * slope - 16;
      const n = Math.floor((right - left + gap) / (pw + gap));
      const x0 = (left + right) / 2 - (n * (pw + gap) - gap) / 2;
      for (let i = 0; i < n; i++) {
        const r = el('rect', { x: (x0 + i * (pw + gap)).toFixed(1), y, width: pw, height: ph, rx: 2 }, panels);
        r.style.transitionDelay = (0.15 + k++ * 0.05).toFixed(2) + 's';
      }
    }
  }

  /* ---------- Etapas: fixas enquanto a página rola ---------- */
  const steps = $('#etapas');
  const stepItems = $$('.step', steps);
  const medias = $$('.steps__frame .media', steps);
  const bar = $('.steps__bar', steps);
  let current = -1;
  const setStep = i => {
    if (i === current) return;
    current = i;
    stepItems.forEach((s, j) => s.classList.toggle('is-active', j === i));
    medias.forEach((m, j) => m.classList.toggle('is-active', j === i));
  };
  const onStepsScroll = () => {
    if (!steps || !desktop.matches) return;
    const r = steps.getBoundingClientRect();
    const total = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / total));
    bar.style.setProperty('--p', p.toFixed(3));
    setStep(Math.min(stepItems.length - 1, Math.floor(p * stepItems.length * 0.999)));
  };
  addEventListener('scroll', onStepsScroll, { passive: true });
  addEventListener('resize', onStepsScroll);
  onStepsScroll();
  stepItems.forEach((s, i) => {
    s.addEventListener('click', () => {
      if (!desktop.matches) return;
      const r = steps.getBoundingClientRect();
      const total = r.height - innerHeight;
      scrollTo({ top: scrollY + r.top + total * ((i + 0.5) / stepItems.length), behavior: reduce.matches ? 'auto' : 'smooth' });
    });
  });
  // no celular cada etapa mostra a sua imagem logo abaixo do texto
  let cloned = false;
  const cloneMedia = () => {
    if (cloned || desktop.matches) return;
    cloned = true;
    $$('.step__media-m', steps).forEach(slot => {
      const src = medias[+slot.dataset.media];
      if (src) slot.appendChild(src.cloneNode(true));
    });
  };
  cloneMedia();
  desktop.addEventListener('change', () => { cloneMedia(); current = -1; onStepsScroll(); if (!desktop.matches) stepItems.forEach(s => s.classList.add('is-active')); });
  if (!desktop.matches) stepItems.forEach(s => s.classList.add('is-active'));

  /* ---------- Navegação: seção atual ---------- */
  const navLinks = $$('.nav__links a');
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(s => secIO.observe(s));

  /* ---------- Cartões levam o tipo de imóvel ao formulário ---------- */
  $$('[data-tipo]').forEach(card => card.addEventListener('click', () => {
    const r = $(`.seg input[value="${card.dataset.tipo}"]`);
    if (r) r.checked = true;
  }));

  /* ---------- Formulário: abre a mensagem no WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const status = $('[data-status]', form);
    const fields = [
      { input: $('#f-nome'), err: $('#e-nome'), msg: 'Escreva o seu nome.' },
      { input: $('#f-cidade'), err: $('#e-cidade'), msg: 'Escreva a sua cidade.' }
    ];
    form.addEventListener('submit', e => {
      e.preventDefault();
      let first = null;
      fields.forEach(f => {
        const bad = !f.input.value.trim();
        f.input.setAttribute('aria-invalid', String(bad));
        f.err.textContent = bad ? f.msg : '';
        if (bad && !first) first = f.input;
      });
      if (first) {
        first.focus();
        status.textContent = 'Falta preencher ' + (fields.filter(f => !f.input.value.trim()).length === 2 ? 'dois campos.' : 'um campo.');
        return;
      }
      const d = new FormData(form);
      const conta = String(d.get('conta') || '').trim();
      const lines = [
        'Olá, Electron! Quero um orçamento de energia solar.',
        '',
        'Nome: ' + d.get('nome').trim(),
        'Cidade: ' + d.get('cidade').trim(),
        'Imóvel: ' + d.get('tipo')
      ];
      if (conta) lines.push('Conta de luz média: R$ ' + conta);
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
      status.textContent = 'A mensagem abriu no WhatsApp. Confira e toque em enviar.';
    });
    fields.forEach(f => f.input.addEventListener('input', () => {
      if (f.input.getAttribute('aria-invalid') === 'true' && f.input.value.trim()) {
        f.input.setAttribute('aria-invalid', 'false'); f.err.textContent = '';
      }
    }));
  }

  /* ---------- Música de fundo ---------- */
  // tenta tocar assim que o site carrega; se o navegador bloquear o som, começa no primeiro clique, toque ou tecla.
  // Quem parou a música não a ouve de novo ao voltar (fica guardado no navegador).
  const music = $('#musica'), musicBtn = $('.music');
  if (music && musicBtn) {
    const KEY = 'electron-musica';
    const off = () => { try { return localStorage.getItem(KEY) === 'off'; } catch (e) { return false; } };
    const remember = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
    music.volume = 0.35;
    const show = playing => {
      musicBtn.setAttribute('aria-pressed', String(playing));
      musicBtn.setAttribute('aria-label', playing ? 'Parar a música de fundo' : 'Tocar a música de fundo');
    };
    const play = () => { const p = music.play(); if (p) p.then(() => show(true)).catch(() => show(false)); else show(true); };
    musicBtn.hidden = false;
    musicBtn.addEventListener('click', () => {
      if (music.paused) { remember('on'); play(); }
      else { remember('off'); music.pause(); show(false); }
    });
    const first = e => {
      ['pointerdown', 'keydown'].forEach(t => removeEventListener(t, first, true));
      if (musicBtn.contains(e.target) || off() || !music.paused) return;
      play();
    };
    ['pointerdown', 'keydown'].forEach(t => addEventListener(t, first, true));
    if (!off()) play();
    // aba escondida: pausa; ao voltar, retoma se estava tocando
    let wasPlaying = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { wasPlaying = !music.paused; music.pause(); }
      else if (wasPlaying) play();
    });
  }
})();

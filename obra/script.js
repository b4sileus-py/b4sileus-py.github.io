/* Estúdio Basileus · Em breve · Variação "a obra"
   Criado por Roberto Siqueira · Estúdio Basileus

   Conceito: a inscrição em obra. ΒΑΣΙΛΕΥΣ está sendo gravado na pedra o tempo todo, letra a letra,
   em onda, como uma barra de carregamento: as linhas-guia tracejadas (o andaime) mostram o que falta,
   o cinzel solta lascas de ouro e as letras antigas esmaecem para serem gravadas de novo.
   No fundo, poeira fina cai devagar, como areia de ampulheta. O dedo deixa um rastro de luz
   com uma pequena explosão de estrelas, e esse rastro ilumina a inscrição por onde passa. */

(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const acaso = (a, b) => a + Math.random() * (b - a);

  /* ================= tempos da gravação em laço (segundos) ================= */
  const GRAVACAO = {
    ciclo: 7,        /* uma volta completa da onda */
    passo: 0.5,      /* intervalo entre o início de uma letra e o da seguinte */
    grava: 0.9,      /* tempo para gravar uma letra inteira */
    fica: 3.6,       /* tempo que a letra fica pronta */
    some: 0.55,      /* tempo para esmaecer antes de ser gravada de novo */
    atraso: 0.35     /* espera antes da primeira letra */
  };

  /* ================= a inscrição (SVG) ================= */
  const NS = "http://www.w3.org/2000/svg";
  const caixa = document.getElementById("inscricao");
  const LETRAS = {
    B: "M4 0 V80 M4 0 H36 A19 19 0 0 1 36 38 H4 M4 38 H38 A21 21 0 0 1 38 80 H4",
    A: "M2 80 L30 0 L58 80 M12 52 H48",
    S: "M56 0 H4 L32 40 L4 80 H56",
    I: "M30 0 V80",
    L: "M2 80 L30 0 L58 80",
    E: "M56 0 H6 V80 H56 M6 40 H44",
    Y: "M2 0 L30 38 L58 0 M30 38 V80"
  };
  const PALAVRA = ["B", "A", "S", "I", "L", "E", "Y", "S"];
  const CELULA = { l: 100, a: 120 }, MARGEM_LETRA = { x: 20, y: 20 };
  const RAIO_LUZ = 150, RAIO_CINZEL = 46, RAIO_RASTRO = 70, PONTOS_RASTRO = 6;

  let svg, vb = { w: 0, h: 0 }, colunas = 0;
  let letras = [];            /* por letra: { tracos: [{ sulco, luz, dur, ini, x, y }] } */
  let circLuz, circCinzel = [], circRastro = [];

  function el(nome, attrs, pai) {
    const n = document.createElementNS(NS, nome);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(n);
    return n;
  }
  function escolherColunas() {
    const r = caixa.getBoundingClientRect();
    return r.width / Math.max(r.height, 1) > 2.4 ? 8 : 4;
  }

  function montar() {
    colunas = escolherColunas();
    const linhas = PALAVRA.length / colunas;
    vb = { w: colunas * CELULA.l, h: linhas * CELULA.a };
    caixa.textContent = "";
    svg = el("svg", { viewBox: `-10 -10 ${vb.w + 20} ${vb.h + 20}`, preserveAspectRatio: "xMidYMid meet", focusable: "false" }, caixa);

    /* a luz: uma máscara com vários círculos (a luz que passeia, o cinzel e o rastro do dedo) */
    const defs = el("defs", {}, svg);
    const grad = el("radialGradient", { id: "brilhoRedondo" }, defs);
    el("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": "1" }, grad);
    el("stop", { offset: ".55", "stop-color": "#fff", "stop-opacity": ".35" }, grad);
    el("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" }, grad);
    const mascara = el("mask", { id: "mascaraLuz", maskUnits: "userSpaceOnUse", x: -10, y: -10, width: vb.w + 20, height: vb.h + 20 }, defs);
    const circ = r => el("circle", { r, cx: -999, cy: -999, fill: "url(#brilhoRedondo)", opacity: 0 }, mascara);
    circLuz = circ(RAIO_LUZ);
    circCinzel = [circ(RAIO_CINZEL), circ(RAIO_CINZEL)];
    circRastro = Array.from({ length: PONTOS_RASTRO }, () => circ(RAIO_RASTRO));

    const guia = el("g", { class: "guia" }, svg);
    for (let i = 0; i <= colunas; i++)
      for (let j = 0; j <= linhas; j++) el("circle", { cx: i * CELULA.l, cy: j * CELULA.a, r: 1.6 }, guia);

    const andaime = el("g", { class: "andaime" }, svg);
    const sulco = el("g", { class: "sulco" }, svg);
    const acesa = el("g", { class: "luz", mask: "url(#mascaraLuz)" }, svg);

    letras = PALAVRA.map((letra, i) => {
      const x = (i % colunas) * CELULA.l + MARGEM_LETRA.x, y = Math.floor(i / colunas) * CELULA.a + MARGEM_LETRA.y;
      el("path", { d: LETRAS[letra], transform: `translate(${x} ${y})` }, andaime);
      const partes = LETRAS[letra].split(/(?=M)/);
      const p0 = partes.map(d => el("path", { d, transform: `translate(${x} ${y})`, pathLength: "1" }, sulco));
      const p1 = partes.map(d => el("path", { d, transform: `translate(${x} ${y})`, pathLength: "1" }, acesa));
      /* cada traço ganha um pedaço do tempo da letra, proporcional ao comprimento */
      const comp = p0.map(p => p.getTotalLength());
      const total = comp.reduce((a, b) => a + b, 0);
      let ini = 0;
      const tracos = partes.map((_, j) => {
        const dur = GRAVACAO.grava * comp[j] / total;
        const t = { sulco: p0[j], luz: p1[j], comp: comp[j], ini, dur, x, y };
        ini += dur;
        return t;
      });
      return { tracos, estado: "" };
    });
  }

  /* o tempo local de cada letra dentro da onda */
  function atualizarInscricao(t, emitirLasca) {
    let n = 0;
    letras.forEach((L, i) => {
      const local = t - GRAVACAO.atraso - i * GRAVACAO.passo;
      let u = local < 0 ? -1 : local % GRAVACAO.ciclo;
      let opac = 1;
      if (u < 0 || u > GRAVACAO.grava + GRAVACAO.fica + GRAVACAO.some) { u = -1; opac = 0; }
      else if (u > GRAVACAO.grava + GRAVACAO.fica) opac = 1 - (u - GRAVACAO.grava - GRAVACAO.fica) / GRAVACAO.some;
      for (const tr of L.tracos) {
        const p = u < 0 ? 0 : Math.min(Math.max((u - tr.ini) / tr.dur, 0), 1);
        const off = (1 - p).toFixed(4), o = opac.toFixed(3);
        tr.sulco.style.strokeDashoffset = off; tr.luz.style.strokeDashoffset = off;
        tr.sulco.style.opacity = o; tr.luz.style.opacity = o;
        /* a ponta do cinzel: onde o traço está sendo gravado agora */
        if (p > 0 && p < 1 && n < circCinzel.length) {
          const q = tr.sulco.getPointAtLength(p * tr.comp);
          const c = circCinzel[n++];
          c.setAttribute("cx", (tr.x + q.x).toFixed(1)); c.setAttribute("cy", (tr.y + q.y).toFixed(1)); c.setAttribute("opacity", "1");
          if (emitirLasca) emitirLasca(tr.x + q.x, tr.y + q.y);
        }
      }
    });
    for (; n < circCinzel.length; n++) circCinzel[n].setAttribute("opacity", "0");
  }

  function inscricaoParada() {
    letras.forEach(L => L.tracos.forEach(tr => {
      for (const p of [tr.sulco, tr.luz]) { p.style.strokeDashoffset = "0"; p.style.opacity = "1"; }
    }));
    circLuz.setAttribute("cx", vb.w * 0.32); circLuz.setAttribute("cy", vb.h * 0.45); circLuz.setAttribute("opacity", "1");
    circCinzel.forEach(c => c.setAttribute("opacity", "0"));
    circRastro.forEach(c => c.setAttribute("opacity", "0"));
  }

  function telaParaSVG(x, y) {
    const m = svg && svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }
  function svgParaTela(x, y) {
    const m = svg && svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m);
    return { x: p.x, y: p.y };
  }

  /* ================= o ar (canvas): poeira, lascas, explosão e rastro ================= */
  const tela = document.getElementById("ar");
  const ctx = tela.getContext("2d");
  let L = 0, A = 0, poeira = [], faiscas = [], clarões = [], rastro = [];

  function prepararAr() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    L = innerWidth; A = innerHeight;
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(Math.max(Math.round(L * A / 8000), 45), 150);
    poeira = Array.from({ length: n }, () => novoGrao(true));
  }
  function novoGrao(qualquerAltura) {
    return {
      x: acaso(0, L), y: qualquerAltura ? acaso(0, A) : acaso(-20, -4),
      v: acaso(7, 24), bal: acaso(4, 14), f: acaso(0.3, 0.9), p: acaso(0, 6.3),
      t: Math.random() < 0.15 ? 1.8 : acaso(0.8, 1.4), a: acaso(0.2, 0.6), ouro: Math.random() < 0.55
    };
  }

  /* faísca: partícula quadrada que voa, desacelera e apaga */
  function faisca(x, y, vx, vy, vida, tam, ouro) {
    if (faiscas.length > 260) return;
    faiscas.push({ x, y, vx, vy, vida, idade: 0, tam, ouro });
  }
  function explosao(x, y) {
    clarões.push({ x, y, idade: 0 });
    const n = 16;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + acaso(-0.15, 0.15), v = acaso(70, 210);
      faisca(x, y, Math.cos(ang) * v, Math.sin(ang) * v, acaso(0.5, 0.85), acaso(1.4, 2.4), Math.random() < 0.7);
    }
  }
  let ultimaLasca = 0;
  function lasca(sx, sy) {               /* lascas do cinzel (coordenadas do SVG) */
    const agora = performance.now();
    if (agora - ultimaLasca < 45) return;
    ultimaLasca = agora;
    const p = svgParaTela(sx, sy);
    if (!p) return;
    faisca(p.x, p.y, acaso(-60, 60), acaso(-90, -20), acaso(0.35, 0.6), acaso(1, 1.8), true);
  }

  function desenharAr(t, dt) {
    ctx.clearRect(0, 0, L, A);

    /* poeira caindo */
    for (const g of poeira) {
      g.y += g.v * dt;
      if (g.y > A + 6) Object.assign(g, novoGrao(false));
      const x = g.x + Math.sin(t * g.f + g.p) * g.bal;
      ctx.globalAlpha = g.a * (0.7 + 0.3 * Math.sin(t * 1.3 + g.p));
      ctx.fillStyle = g.ouro ? "#C5A059" : "#E4E1DA";
      ctx.fillRect(x, g.y, g.t, g.t);
    }

    /* rastro de luz do dedo */
    const agora = performance.now();
    while (rastro.length && agora - rastro[0].em > 420) rastro.shift();
    if (rastro.length > 1) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = 1; i < rastro.length; i++) {
        const a = rastro[i - 1], b = rastro[i];
        const vida = 1 - (agora - b.em) / 420;
        ctx.globalAlpha = Math.max(vida, 0) * 0.9;
        ctx.strokeStyle = "#C5A059";
        ctx.lineWidth = 1 + 2.2 * vida;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      const cab = rastro[rastro.length - 1];
      ctx.globalAlpha = Math.max(1 - (agora - cab.em) / 420, 0);
      ctx.fillStyle = "#F1E6CC";
      ctx.fillRect(cab.x - 1.5, cab.y - 1.5, 3, 3);
    }

    /* clarão da explosão: uma estrela de quatro pontas que abre e apaga */
    for (let i = clarões.length - 1; i >= 0; i--) {
      const c = clarões[i];
      c.idade += dt;
      const k = c.idade / 0.42;
      if (k >= 1) { clarões.splice(i, 1); continue; }
      const r = 6 + 20 * (1 - Math.pow(1 - k, 3));
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = "#F1E6CC";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(c.x - r, c.y); ctx.lineTo(c.x + r, c.y);
      ctx.moveTo(c.x, c.y - r); ctx.lineTo(c.x, c.y + r);
      ctx.stroke();
      ctx.fillStyle = "#C5A059";
      ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
    }

    /* faíscas */
    for (let i = faiscas.length - 1; i >= 0; i--) {
      const f = faiscas[i];
      f.idade += dt;
      if (f.idade >= f.vida) { faiscas.splice(i, 1); continue; }
      const atrito = Math.exp(-dt * 3.2);
      f.vx *= atrito; f.vy = f.vy * atrito + 60 * dt;   /* desacelera e cai um pouco */
      f.x += f.vx * dt; f.y += f.vy * dt;
      ctx.globalAlpha = 1 - f.idade / f.vida;
      ctx.fillStyle = f.ouro ? "#C5A059" : "#F1E6CC";
      ctx.fillRect(f.x, f.y, f.tam, f.tam);
    }
    ctx.globalAlpha = 1;
  }

  /* ================= o dedo e o mouse ================= */
  let luz = { x: 0, y: 0, alvo: { x: 0, y: 0 } }, ultimoToque = -1e9, ultimoPonto = null;

  function mover(x, y) {
    if (reduzido.matches) return;
    const agora = performance.now();
    rastro.push({ x, y, em: agora });
    if (rastro.length > 40) rastro.shift();
    /* faíscas ao longo do rastro, conforme a distância percorrida */
    if (ultimoPonto) {
      const d = Math.hypot(x - ultimoPonto.x, y - ultimoPonto.y);
      if (d > 14) {
        faisca(x, y, acaso(-30, 30), acaso(-30, 30), acaso(0.3, 0.55), acaso(1, 1.8), Math.random() < 0.6);
        ultimoPonto = { x, y };
      }
    } else ultimoPonto = { x, y };
    const p = telaParaSVG(x, y);
    if (p) { luz.alvo = p; ultimoToque = agora; }
  }
  function tocar(x, y) {
    if (reduzido.matches) return;
    explosao(x, y);
    ultimoPonto = null;
    mover(x, y);
  }

  /* mouse e caneta: eventos de ponteiro; dedo: eventos de toque (seguem firmes mesmo durante gestos) */
  addEventListener("pointermove", e => { if (e.pointerType !== "touch") mover(e.clientX, e.clientY); }, { passive: true });
  addEventListener("pointerdown", e => { if (e.pointerType !== "touch") tocar(e.clientX, e.clientY); }, { passive: true });
  addEventListener("touchstart", e => { const t = e.touches[0]; if (t) tocar(t.clientX, t.clientY); }, { passive: true });
  addEventListener("touchmove", e => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  addEventListener("touchend", () => { ultimoPonto = null; }, { passive: true });

  /* ================= laço ================= */
  let laco = null, ultimo = 0, inicio = performance.now(), acendeu = 0;

  function quadro(agora) {
    const dt = Math.min((agora - (ultimo || agora)) / 1000, 0.05);
    ultimo = agora;
    const t = (agora - inicio) / 1000;

    atualizarInscricao(t, lasca);

    /* a luz grande: segue o dedo; parado há 2,5 s, passeia sozinha */
    if (agora - ultimoToque > 2500) {
      luz.alvo = { x: vb.w * (0.5 + 0.46 * Math.sin(t * 0.32)), y: vb.h * (0.5 + 0.42 * Math.sin(t * 0.57 + 1.1)) };
    }
    const k = 1 - Math.exp(-dt * 6);
    luz.x += (luz.alvo.x - luz.x) * k; luz.y += (luz.alvo.y - luz.y) * k;
    acendeu = Math.min(acendeu + dt / 1.2, 1);
    circLuz.setAttribute("cx", luz.x.toFixed(1)); circLuz.setAttribute("cy", luz.y.toFixed(1));
    circLuz.setAttribute("opacity", (acendeu).toFixed(3));

    /* o rastro do dedo acende a inscrição por onde passa */
    const rec = rastro.slice(-PONTOS_RASTRO);
    circRastro.forEach((c, i) => {
      const ponto = rec[rec.length - 1 - i];
      if (!ponto) { c.setAttribute("opacity", "0"); return; }
      const p = telaParaSVG(ponto.x, ponto.y);
      const vida = Math.max(1 - (agora - ponto.em) / 420, 0);
      if (!p) return;
      c.setAttribute("cx", p.x.toFixed(1)); c.setAttribute("cy", p.y.toFixed(1)); c.setAttribute("opacity", vida.toFixed(3));
    });

    desenharAr(t, dt);
    laco = requestAnimationFrame(quadro);
  }
  function ligar() {
    if (laco || reduzido.matches || document.hidden) return;
    ultimo = 0;
    laco = requestAnimationFrame(quadro);
  }
  function desligar() { if (laco) cancelAnimationFrame(laco); laco = null; }
  function parado() {
    desligar();
    faiscas = []; clarões = []; rastro = [];
    inscricaoParada();
    ctx.clearRect(0, 0, L, A);
    for (const g of poeira) { ctx.globalAlpha = g.a; ctx.fillStyle = g.ouro ? "#C5A059" : "#E4E1DA"; ctx.fillRect(g.x, g.y, g.t, g.t); }
    ctx.globalAlpha = 1;
  }

  document.addEventListener("visibilitychange", () => (document.hidden ? desligar() : ligar()));
  reduzido.addEventListener("change", () => (reduzido.matches ? parado() : ligar()));

  let espera;
  addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      prepararAr();
      if (escolherColunas() !== colunas) montar();
      if (reduzido.matches) parado();
    }, 150);
  });

  function iniciar() {
    prepararAr();
    montar();
    luz.x = luz.alvo.x = vb.w * 0.5; luz.y = luz.alvo.y = vb.h * 0.5;
    inicio = performance.now();
    requestAnimationFrame(() => root.classList.add("pronto"));
    if (reduzido.matches) parado(); else ligar();
  }
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(iniciar);
})();

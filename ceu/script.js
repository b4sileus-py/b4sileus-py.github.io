/* Estúdio Basileus · Em breve · Variação "o céu"
   Criado por Roberto Siqueira · Estúdio Basileus

   Conceito: o nome escrito no céu. ΒΑΣΙΛΕΥΣ vira uma constelação, traçada letra a letra.
   O céu acompanha a hora de quem visita: noite estrelada (com estrelas cadentes), aurora,
   dia claro, tarde dourada e crepúsculo. O texto troca de tema junto, sempre com contraste.
   Sem bibliotecas: um canvas para o céu e um SVG para a constelação. */

(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const naoTocaSo = matchMedia("(hover: hover)");

  /* ================= fases do céu ================= */
  /* estrelas: intensidade; some: quanto somem perto do horizonte (0 = nada, 1 = somem no horizonte);
     nuvens: intensidade; cadentes: se há estrelas cadentes; tom das nuvens em RGB */
  const FASES = {
    noite:      { estrelas: 1,    some: .45, nuvens: 0,   cadentes: true,  nuvem: "255,255,255", barra: "#05070D" },
    aurora:     { estrelas: .45,  some: 1,   nuvens: .35, cadentes: false, nuvem: "255,240,236", barra: "#8E95BF" },
    dia:        { estrelas: 0,    some: 1,   nuvens: .6,  cadentes: false, nuvem: "255,255,255", barra: "#6FA3D4" },
    tarde:      { estrelas: 0,    some: 1,   nuvens: .5,  cadentes: false, nuvem: "255,244,226", barra: "#86A6C6" },
    crepusculo: { estrelas: .7,   some: 1,   nuvens: .15, cadentes: true,  nuvem: "255,214,190", barra: "#141A33" }
  };
  let fase = window.basileusFase();
  const atual = { estrelas: 0, nuvens: 0 };          /* valores que mudam devagar quando a fase vira */
  const meta = document.querySelector('meta[name="theme-color"]');
  const hora = document.getElementById("hora");

  function aplicarFase(f, imediato) {
    fase = f;
    root.dataset.fase = f.fase;
    root.dataset.tema = f.tema;
    const p = FASES[f.fase];
    if (meta) meta.setAttribute("content", p.barra);
    if (imediato) { atual.estrelas = p.estrelas; atual.nuvens = p.nuvens; }
    const hh = String(Math.floor(f.minutos / 60)).padStart(2, "0"), mm = String(f.minutos % 60).padStart(2, "0");
    hora.textContent = f.simulada ? `Céu simulado das ${hh}h${mm}` : `Céu das ${hh}h${mm}, no seu relógio`;
  }
  aplicarFase(fase, true);
  setInterval(() => {
    const f = window.basileusFase();
    if (f.fase !== fase.fase || f.minutos !== fase.minutos) aplicarFase(f, false);
    if (reduzido.matches) desenharCeu(0, 0);
  }, 30000);

  /* ================= o céu (canvas) ================= */
  const tela = document.getElementById("astros");
  const ctx = tela.getContext("2d");
  let L = 0, A = 0, dpr = 1, estrelas = [], nuvens = [], cadentes = [];
  let polo = { x: 0, y: 0 }, faixa = { a0: 0, a1: Math.PI };
  const GIRO = 0.0045;                               /* rad/s: o céu gira devagar em volta de um polo acima da tela */

  const acaso = (a, b) => a + Math.random() * (b - a);

  function prepararCeu() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    L = innerWidth; A = innerHeight;
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* estrelas num setor de anel em volta do polo, cobrindo a tela inteira enquanto o céu gira */
    polo = { x: L * 0.5, y: -A * 0.4 };
    const cantos = [[0, 0], [L, 0], [0, A], [L, A]].map(([x, y]) => Math.atan2(y - polo.y, x - polo.x));
    faixa = { a0: Math.min(...cantos) - 0.08, a1: Math.max(...cantos) + 0.08 };
    const rMin = A * 0.4, rMax = Math.hypot(L * 0.5, A * 1.4);
    const alvo = Math.min(Math.max((L * A) / 2000, 150), 380);
    const area = 0.5 * (faixa.a1 - faixa.a0) * (rMax * rMax - rMin * rMin);
    const total = Math.min(Math.round(alvo * area / (L * A)), 900);
    estrelas = Array.from({ length: total }, () => ({
      r: Math.sqrt(acaso(rMin * rMin, rMax * rMax)),
      a: acaso(faixa.a0, faixa.a1),
      t: Math.random() < 0.08 ? acaso(1.6, 2.2) : acaso(0.7, 1.4),   /* tamanho (px) */
      b: acaso(0.35, 1),                                               /* brilho */
      f: acaso(0.6, 2.2), p: acaso(0, 6.3),                            /* cintilar */
      ouro: Math.random() < 0.05
    }));

    /* nuvens altas e finas, para o dia */
    nuvens = Array.from({ length: L > 900 ? 7 : 5 }, () => ({
      x: acaso(-0.2, 1.1) * L, y: acaso(0.06, 0.62) * A,
      l: acaso(220, 520), a: acaso(0.09, 0.16), v: acaso(5, 12), b: acaso(0.5, 1)
    }));
  }

  function nuvem(n) {
    for (const [dx, dy, k] of [[0, 0, 1], [n.l * 0.28, -n.l * n.a * 0.35, 0.6]]) {
      ctx.save();
      ctx.translate(n.x + dx, n.y + dy);
      ctx.scale(n.l * 0.5 * k, n.l * n.a * 0.5 * k);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${FASES[fase.fase].nuvem},${(0.55 * n.b * atual.nuvens).toFixed(3)})`);
      g.addColorStop(1, `rgba(${FASES[fase.fase].nuvem},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }

  function novaCadente(x, y) {
    const ang = acaso(2.55, 2.85);                   /* desce para a esquerda */
    cadentes.push({
      x: x ?? acaso(0.35, 1.05) * L, y: y ?? acaso(0.02, 0.4) * A,
      dx: Math.cos(ang), dy: Math.sin(ang), v: acaso(700, 1000), cauda: acaso(110, 200), idade: 0, vida: acaso(0.8, 1.1)
    });
  }

  function desenharCeu(t, dt) {
    const p = FASES[fase.fase];
    /* a fase nova chega aos poucos (3 s) */
    const k = dt ? 1 - Math.exp(-dt / 1) : 1;
    atual.estrelas += (p.estrelas - atual.estrelas) * k;
    atual.nuvens += (p.nuvens - atual.nuvens) * k;

    ctx.clearRect(0, 0, L, A);

    if (atual.estrelas > 0.01) {
      const span = faixa.a1 - faixa.a0;
      for (const e of estrelas) {
        let a = e.a + GIRO * t;
        a = faixa.a0 + ((((a - faixa.a0) % span) + span) % span);
        const x = polo.x + e.r * Math.cos(a), y = polo.y + e.r * Math.sin(a);
        if (x < -3 || x > L + 3 || y < -3 || y > A + 3) continue;
        const cint = 0.72 + 0.28 * Math.sin(t * e.f + e.p);
        const horizonte = 1 - p.some * Math.pow(y / A, 1.6);
        const alfa = e.b * cint * atual.estrelas * horizonte;
        if (alfa < 0.02) continue;
        ctx.globalAlpha = alfa;
        ctx.fillStyle = e.ouro ? "#C5A059" : "#E4E1DA";
        ctx.fillRect(x, y, e.t, e.t);               /* estrelas quadradas: cantos retos da marca */
      }
      ctx.globalAlpha = 1;
    }

    if (atual.nuvens > 0.01) {
      for (const n of nuvens) {
        n.x += n.v * dt;
        if (n.x - n.l > L) { n.x = -n.l * 0.6; n.y = acaso(0.06, 0.62) * A; }
        nuvem(n);
      }
    }

    for (let i = cadentes.length - 1; i >= 0; i--) {
      const c = cadentes[i];
      c.idade += dt;
      const vida = c.idade / c.vida;
      if (vida >= 1) { cadentes.splice(i, 1); continue; }
      const hx = c.x + c.dx * c.v * c.idade, hy = c.y + c.dy * c.v * c.idade;
      const cauda = Math.min(c.cauda, c.v * c.idade);
      const tx = hx - c.dx * cauda, ty = hy - c.dy * cauda;
      const some = vida > 0.65 ? 1 - (vida - 0.65) / 0.35 : 1;
      const g = ctx.createLinearGradient(hx, hy, tx, ty);
      g.addColorStop(0, `rgba(240,232,214,${(0.95 * some).toFixed(3)})`);
      g.addColorStop(0.3, `rgba(197,160,89,${(0.45 * some).toFixed(3)})`);
      g.addColorStop(1, "rgba(197,160,89,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    }
  }

  /* toque no céu (fora do botão): uma estrela cadente, quando é noite */
  let ultimaCadenteToque = 0;
  addEventListener("pointerdown", e => {
    if (reduzido.matches || !FASES[fase.fase].cadentes || e.target.closest("a,button")) return;
    const agora = performance.now();
    if (agora - ultimaCadenteToque < 500) return;
    ultimaCadenteToque = agora;
    novaCadente(e.clientX + 60, e.clientY - 30);
  }, { passive: true });

  /* ================= a constelação (SVG) ================= */
  const NS = "http://www.w3.org/2000/svg";
  const caixa = document.getElementById("constelacao");
  /* ΒΑΣΙΛΕΥΣ em traço único, numa caixa de 60 × 80; e as estrelas de cada letra (vértices) */
  const LETRAS = {
    B: { d: "M4 0 V80 M4 0 H36 A19 19 0 0 1 36 38 H4 M4 38 H38 A21 21 0 0 1 38 80 H4", v: [[4, 0], [36, 0], [55, 19], [4, 38], [59, 59], [38, 80], [4, 80]] },
    A: { d: "M2 80 L30 0 L58 80 M12 52 H48", v: [[2, 80], [30, 0], [58, 80], [12, 52], [48, 52]] },
    S: { d: "M56 0 H4 L32 40 L4 80 H56", v: [[56, 0], [4, 0], [32, 40], [4, 80], [56, 80]] },
    I: { d: "M30 0 V80", v: [[30, 0], [30, 80]] },
    L: { d: "M2 80 L30 0 L58 80", v: [[2, 80], [30, 0], [58, 80]] },
    E: { d: "M56 0 H6 V80 H56 M6 40 H44", v: [[56, 0], [6, 0], [6, 40], [44, 40], [6, 80], [56, 80]] },
    Y: { d: "M2 0 L30 38 L58 0 M30 38 V80", v: [[2, 0], [30, 38], [58, 0], [30, 80]] }
  };
  const PALAVRA = ["B", "A", "S", "I", "L", "E", "Y", "S"];
  const CELULA = { l: 100, a: 120 }, MARGEM_LETRA = { x: 20, y: 20 };
  let svg = null, colunas = 0, astros = [];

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
  function montarConstelacao() {
    colunas = escolherColunas();
    const linhas = PALAVRA.length / colunas, w = colunas * CELULA.l, h = linhas * CELULA.a;
    caixa.textContent = "";
    svg = el("svg", { viewBox: `-10 -10 ${w + 20} ${h + 20}`, preserveAspectRatio: "xMidYMid meet", focusable: "false" }, caixa);
    const tracos = el("g", { class: "tracos" }, svg), pontos = el("g", { class: "pontos" }, svg);
    astros = [];
    PALAVRA.forEach((letra, i) => {
      const x = (i % colunas) * CELULA.l + MARGEM_LETRA.x, y = Math.floor(i / colunas) * CELULA.a + MARGEM_LETRA.y;
      const partes = LETRAS[letra].d.split(/(?=M)/);
      partes.forEach((d, j) => {
        const p = el("path", { d, transform: `translate(${x} ${y})`, pathLength: "1" }, tracos);
        p.style.setProperty("--i", i); p.style.setProperty("--j", j); p.style.setProperty("--n", partes.length);
      });
      for (const [vx, vy] of LETRAS[letra].v) {
        const c = el("circle", { class: "astro", cx: x + vx, cy: y + vy, r: 3.4 }, pontos);
        c.style.setProperty("--i", i);
        c.style.setProperty("--cint", `${acaso(2.6, 4.8).toFixed(2)}s`);
        c.style.setProperty("--fase-cint", `${acaso(0, 2.5).toFixed(2)}s`);
        astros.push({ c, x: x + vx, y: y + vy });
      }
    });
  }

  /* o dedo ou o mouse perto de uma estrela da constelação: ela cresce e ganha a cor de destaque */
  let soltar;
  addEventListener("pointermove", e => {
    if (reduzido.matches || !svg) return;
    const m = svg.getScreenCTM();
    if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    for (const s of astros) s.c.classList.toggle("perto", Math.hypot(s.x - q.x, s.y - q.y) < 46);
    clearTimeout(soltar);
    soltar = setTimeout(() => astros.forEach(s => s.c.classList.remove("perto")), naoTocaSo.matches ? 2500 : 900);
  }, { passive: true });

  /* ================= laço de animação ================= */
  let laco = null, ultimo = 0, inicio = performance.now(), proximaCadente = acaso(3, 7);
  function quadro(agora) {
    const dt = Math.min((agora - (ultimo || agora)) / 1000, 0.05);
    ultimo = agora;
    const t = (agora - inicio) / 1000;
    if (FASES[fase.fase].cadentes && t > proximaCadente) {
      novaCadente();
      proximaCadente = t + acaso(6, 14);              /* esporádicas: uma a cada 6 a 14 s */
    }
    desenharCeu(t, dt);
    laco = requestAnimationFrame(quadro);
  }
  function ligar() {
    if (laco || reduzido.matches || document.hidden) return;
    ultimo = 0;
    laco = requestAnimationFrame(quadro);
  }
  function desligar() {
    if (laco) cancelAnimationFrame(laco);
    laco = null;
  }
  function parado() { desligar(); cadentes = []; desenharCeu(0, 0); }

  document.addEventListener("visibilitychange", () => (document.hidden ? desligar() : ligar()));
  reduzido.addEventListener("change", () => (reduzido.matches ? parado() : ligar()));

  let espera;
  addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      prepararCeu();
      if (reduzido.matches) desenharCeu(0, 0);
      if (escolherColunas() !== colunas) { root.classList.add("desenhada"); montarConstelacao(); }
    }, 150);
  });

  function iniciar() {
    prepararCeu();
    montarConstelacao();
    inicio = performance.now();
    requestAnimationFrame(() => root.classList.add("pronto"));
    if (reduzido.matches) parado(); else ligar();
  }
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(iniciar);
})();

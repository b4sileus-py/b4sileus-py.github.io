/* Estúdio Basileus · Em breve
   Criado por Roberto Siqueira · Estúdio Basileus

   Conceito: uma inscrição grega em grade (stoichedon), gravada a cinzel na pedra escura,
   e uma luz rasante que revela o sulco das letras. Quem move o dedo ou o mouse "lê" a pedra
   com a luz; parado, a luz passeia sozinha. Sem bibliotecas: é uma tela só. */

(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const NS = "http://www.w3.org/2000/svg";
  const caixa = document.getElementById("inscricao");
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");

  /* ΒΑΣΙΛΕΥΣ em traço único, numa caixa de 60 × 80 (coordenadas do SVG) */
  const LETRAS = {
    B: "M4 0 V80 M4 0 H36 A19 19 0 0 1 36 38 H4 M4 38 H38 A21 21 0 0 1 38 80 H4",
    A: "M2 80 L30 0 L58 80 M12 52 H48",
    S: "M56 0 H4 L32 40 L4 80 H56",           /* sigma */
    I: "M30 0 V80",
    L: "M2 80 L30 0 L58 80",                   /* lambda */
    E: "M56 0 H6 V80 H56 M6 40 H44",
    Y: "M2 0 L30 38 L58 0 M30 38 V80"          /* upsilon */
  };
  const PALAVRA = ["B", "A", "S", "I", "L", "E", "Y", "S"];
  const CELULA = { l: 100, a: 120 };           /* cada letra no seu quadro, como na pedra */
  const LETRA = { x: 20, y: 20 };              /* margem da letra dentro do quadro */
  const RAIO_LUZ = 150;

  let svg, grad, luz = { x: 0, y: 0, alvo: { x: 0, y: 0 } }, vb = { w: 0, h: 0 };
  let colunas = 0, ultimoToque = -1e9, inicio = performance.now(), laco = null, ultimo = 0;

  function el(nome, attrs, pai) {
    const n = document.createElementNS(NS, nome);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(n);
    return n;
  }

  /* 8 letras numa linha em telas largas; 4 × 2 em telas estreitas */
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

    const defs = el("defs", {}, svg);
    grad = el("radialGradient", { id: "luzRasante", gradientUnits: "userSpaceOnUse", r: RAIO_LUZ }, defs);
    el("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": "1" }, grad);
    el("stop", { offset: ".55", "stop-color": "#fff", "stop-opacity": ".35" }, grad);
    el("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" }, grad);
    const mascara = el("mask", { id: "mascaraLuz", maskUnits: "userSpaceOnUse", x: -10, y: -10, width: vb.w + 20, height: vb.h + 20 }, defs);
    el("rect", { x: -10, y: -10, width: vb.w + 20, height: vb.h + 20, fill: "url(#luzRasante)" }, mascara);

    /* guias da grade: pontos nos cantos dos quadros */
    const guia = el("g", { class: "guia" }, svg);
    for (let i = 0; i <= colunas; i++)
      for (let j = 0; j <= linhas; j++)
        el("circle", { cx: i * CELULA.l, cy: j * CELULA.a, r: 1.6 }, guia);

    const sulco = el("g", { class: "sulco" }, svg);
    const acesa = el("g", { class: "luz", mask: "url(#mascaraLuz)" }, svg);
    PALAVRA.forEach((letra, i) => {
      const x = (i % colunas) * CELULA.l + LETRA.x, y = Math.floor(i / colunas) * CELULA.a + LETRA.y;
      /* cada traço da letra é um caminho próprio: o cinzel grava um de cada vez, na ordem */
      const tracos = LETRAS[letra].split(/(?=M)/);
      for (const g of [sulco, acesa])
        tracos.forEach((d, j) => {
          const p = el("path", { d, transform: `translate(${x} ${y})`, pathLength: "1" }, g);
          p.style.setProperty("--i", i);
          p.style.setProperty("--j", j);
          p.style.setProperty("--n", tracos.length);
        });
    });

    luz.x = luz.alvo.x = vb.w * 0.5;
    luz.y = luz.alvo.y = vb.h * 0.5;
    aplicarLuz(0);
  }

  function aplicarLuz(intensidade) {
    grad.setAttribute("cx", luz.x.toFixed(1));
    grad.setAttribute("cy", luz.y.toFixed(1));
    grad.firstChild.setAttribute("stop-opacity", intensidade.toFixed(3));
    grad.children[1].setAttribute("stop-opacity", (intensidade * 0.35).toFixed(3));
  }

  /* posição do dedo/mouse em coordenadas do SVG */
  function paraSVG(cx, cy) {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  addEventListener("pointermove", e => {
    if (movimentoReduzido.matches || !svg) return;
    const p = paraSVG(e.clientX, e.clientY);
    if (p) { luz.alvo = p; ultimoToque = performance.now(); }
  }, { passive: true });
  addEventListener("pointerdown", e => {
    if (movimentoReduzido.matches || !svg) return;
    const p = paraSVG(e.clientX, e.clientY);
    if (p) { luz.alvo = p; ultimoToque = performance.now(); }
  }, { passive: true });

  function quadro(agora) {
    const dt = Math.min((agora - (ultimo || agora)) / 1000, 0.05);
    ultimo = agora;
    const t = (agora - inicio) / 1000;

    /* parado há mais de 2,5 s: a luz passeia sozinha, devagar */
    if (agora - ultimoToque > 2500) {
      luz.alvo = {
        x: vb.w * (0.5 + 0.46 * Math.sin(t * 0.32)),
        y: vb.h * (0.5 + 0.42 * Math.sin(t * 0.57 + 1.1))
      };
    }
    const k = 1 - Math.exp(-dt * 5);           /* segue o alvo com suavidade, igual em qualquer tela */
    luz.x += (luz.alvo.x - luz.x) * k;
    luz.y += (luz.alvo.y - luz.y) * k;

    /* a luz acende depois que o cinzel termina */
    const acende = Math.min(Math.max((t - 1.4) / 0.9, 0), 1);
    aplicarLuz(acende * acende * (3 - 2 * acende));
    laco = requestAnimationFrame(quadro);
  }

  function ligar() {
    if (laco || movimentoReduzido.matches || document.hidden) return;
    ultimo = 0;
    laco = requestAnimationFrame(quadro);
  }
  function desligar() {
    if (laco) cancelAnimationFrame(laco);
    laco = null;
  }

  function modoParado() {
    desligar();
    if (!svg) return;
    luz.x = vb.w * 0.32; luz.y = vb.h * 0.45;  /* luz fixa sobre parte da palavra */
    aplicarLuz(1);
  }

  document.addEventListener("visibilitychange", () => (document.hidden ? desligar() : ligar()));
  movimentoReduzido.addEventListener("change", () => (movimentoReduzido.matches ? modoParado() : ligar()));

  /* refaz a grade só quando muda entre 1 e 2 linhas; sem repetir o cinzel */
  let espera;
  addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (escolherColunas() === colunas) return;
      root.classList.add("gravada");
      montar();
      if (movimentoReduzido.matches) modoParado();
    }, 150);
  });

  function iniciar() {
    montar();
    inicio = performance.now();
    requestAnimationFrame(() => root.classList.add("pronto"));
    if (movimentoReduzido.matches) modoParado(); else ligar();
  }

  /* espera as fontes para o texto não trocar de forma no meio da entrada (com limite de 1,2 s) */
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(iniciar);
})();

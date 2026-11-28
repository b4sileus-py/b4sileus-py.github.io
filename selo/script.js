/* Estúdio Basileus · Em breve · Variação "o selo"
   Criado por Roberto Siqueira · Estúdio Basileus

   Conceito: o veredito selado. O dikastēs basileus julga e sela; a página chega como um
   documento e, por último, recebe o lacre. Tocar no selo carimba de novo. */

(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const selo = document.getElementById("selo");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const DEPOIS_DOS_TEXTOS = 900;   /* ms: o selo cai quando o documento já está na tela */
  const FIM_DO_CARIMBO = 950;      /* ms: descida + assentamento (styles.css) */
  let fim;

  function carimbar() {
    if (reduzido.matches) return;
    clearTimeout(fim);
    selo.classList.remove("carimbar", "vivo");
    void selo.offsetWidth;          /* reinicia a animação do CSS */
    selo.classList.add("carimbar");
    fim = setTimeout(() => {
      selo.classList.remove("carimbar");
      selo.classList.add("carimbado", "vivo");
    }, FIM_DO_CARIMBO);
  }

  selo.addEventListener("click", carimbar);

  /* o giro do lema para com a aba escondida */
  document.addEventListener("visibilitychange", () => {
    if (selo.classList.contains("carimbado")) selo.classList.toggle("vivo", !document.hidden && !reduzido.matches);
  });
  reduzido.addEventListener("change", () => {
    selo.classList.add("carimbado");
    selo.classList.toggle("vivo", !reduzido.matches);
  });

  function iniciar() {
    requestAnimationFrame(() => root.classList.add("pronto"));
    if (reduzido.matches) { selo.classList.add("carimbado"); return; }
    setTimeout(carimbar, DEPOIS_DOS_TEXTOS);
  }

  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(iniciar);
})();

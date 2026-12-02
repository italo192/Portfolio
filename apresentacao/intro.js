// Entrada do nome ao abrir o site: o brilho de sempre passa uma vez da esquerda para a direita
// e vai revelando as letras por onde passa (atrás dele o nome fica no tom normal; à frente,
// ainda escondido). Depois o brilho volta a passar como sempre.
//
// O brilho e a borda da revelação andam juntos, calculados no mesmo quadro: a posição do
// brilho vai no próprio nome (background-position) e a borda vai numa máscara na .hero
// (--rev, em px). Se algo falhar, um tempo-limite termina a entrada e o nome aparece normal.
(function () {
    const nome = document.querySelector('.text-wrapper');
    const hero = document.querySelector('.hero');
    const caixa = document.querySelector('.hero-content');
    if (!nome || !hero || !caixa) return;

    const DURACAO = 1700;    // ms da passada do brilho
    const LARGURA_BRILHO = 150; // igual ao background-size do .text-wrapper
    let terminou = false;

    const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function terminar() {
        if (terminou) return;
        terminou = true;
        hero.classList.remove('revelando');
        hero.style.removeProperty('--rev');
        nome.classList.remove('intro-revelar');
        nome.style.removeProperty('background-position');
        caixa.classList.add('intro-pronto');
        document.documentElement.classList.add('intro-feita');
        if (window.Portfolio && window.Portfolio.remedirEfeito) window.Portfolio.remedirEfeito();
    }

    function quadro(inicio) {
        return function passo(agora) {
            if (terminou) return;
            const t = Math.min((agora - inicio) / DURACAO, 1);
            const r = nome.getBoundingClientRect();
            const h = hero.getBoundingClientRect();
            // canto esquerdo do brilho, de antes do nome até depois dele
            const x = -LARGURA_BRILHO + (r.width + LARGURA_BRILHO) * suave(t);
            nome.style.backgroundPosition = x.toFixed(1) + 'px 0';
            // a revelação vai até o meio do brilho
            hero.style.setProperty('--rev', (r.left - h.left + x + LARGURA_BRILHO / 2).toFixed(1) + 'px');
            if (t < 1) requestAnimationFrame(passo);
            else terminar();
        };
    }

    function comecar() {
        hero.style.setProperty('--rev', '-200px');
        hero.classList.add('revelando');
        nome.classList.add('intro-revelar');
        caixa.classList.add('intro-pronto');
        requestAnimationFrame((agora) => requestAnimationFrame(quadro(agora)));
        setTimeout(terminar, DURACAO + 2500); // garantia
    }

    // Começa com a fonte já carregada (senão o nome muda de forma no meio). Espera no
    // máximo 1,2 s pela fonte.
    const fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontes, new Promise((r) => setTimeout(r, 1200))]).then(comecar);
})();

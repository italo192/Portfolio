// Único nome global do site: window.Portfolio. Os outros scripts ficam dentro de funções
// (IIFE) e só compartilham o que estiver aqui, para não haver dois scripts declarando o
// mesmo nome (isso já derrubou o menu uma vez).
(function () {
    // Altura da tela estável. No celular, a barra de endereço aparece e some durante a
    // rolagem e muda window.innerHeight. O CSS usa vh, que não muda, então medimos uma sonda
    // de 100vh: o JS e o CSS passam a usar a mesma altura.
    const sonda = document.createElement('div');
    sonda.setAttribute('aria-hidden', 'true');
    sonda.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;visibility:hidden;pointer-events:none';
    document.documentElement.appendChild(sonda);

    window.Portfolio = {
        VERSAO: 1,
        alturaTela: () => sonda.offsetHeight || window.innerHeight,
        // Configuração do efeito de rolagem, lida pelo parallax.js e pelo robo.js
        efeito: {
            ESCALA_CELULAR: 0.4, // celular/tablet: o efeito leva 0,4 da rolagem do desktop
            FIM_SUBIDA: 0.6,     // progresso em que a foto chega ao lugar e o nome some
            CORTE_CELULAR: '(max-width: 1024px)'
        }
    };

    // Painel de diagnóstico: só carrega com ?debug=1 no endereço
    if (/[?&]debug=1/.test(window.location.search)) {
        const s = document.createElement('script');
        s.src = '_dev/debug.js';
        document.head.appendChild(s);
    }
})();

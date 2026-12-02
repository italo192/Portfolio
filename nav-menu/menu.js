// Menu: marca o link da seção onde a pessoa está, e no celular abre e fecha a lista de links.
(function () {
    const links = [...document.querySelectorAll('.menu-item')];
    const lista = document.getElementById('nav-links');
    const botao = document.querySelector('.menu-abrir');

    // ---------- Seção atual ----------
    // A seção que cruza a faixa do meio da tela é a atual. IntersectionObserver não roda a
    // cada rolagem (o navegador avisa só quando muda), então não pesa no efeito do topo.
    const porId = new Map();
    links.forEach((a) => {
        const id = a.getAttribute('href').slice(1);
        const alvo = id === 'topo' ? null : document.getElementById(id);
        if (alvo) porId.set(alvo, a);
    });

    function marcar(a) {
        links.forEach((l) => {
            l.classList.toggle('ativo', l === a);
            if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
        });
    }

    if ('IntersectionObserver' in window) {
        const visiveis = new Set();
        const obs = new IntersectionObserver((entradas) => {
            entradas.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
            // A mais abaixo entre as visíveis na faixa do meio é a atual
            let atual = null;
            porId.forEach((a, alvo) => { if (visiveis.has(alvo)) atual = a; });
            marcar(atual || (window.scrollY < 50 ? links[0] : null));
        }, { rootMargin: '-45% 0px -45% 0px' });
        porId.forEach((a, alvo) => obs.observe(alvo));
    }

    // ---------- Celular: botão "Menu" ----------
    function fechar() {
        lista.classList.remove('aberto');
        botao.setAttribute('aria-expanded', 'false');
    }

    if (botao && lista) {
        botao.addEventListener('click', () => {
            const abrir = !lista.classList.contains('aberto');
            lista.classList.toggle('aberto', abrir);
            botao.setAttribute('aria-expanded', String(abrir));
        });
        // Escolher um link, apertar Esc ou tocar fora fecha a lista
        links.forEach((a) => a.addEventListener('click', fechar));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.navbar')) fechar();
        });
    }
})();

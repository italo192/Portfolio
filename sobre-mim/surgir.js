// Texto do "Sobre mim" surgindo como o nome da apresentação: cada pedaço sobe de baixo,
// saindo do desfoque, quando entra na tela. Títulos vão letra por letra; parágrafos e a
// lista, palavra por palavra. Ao terminar, o elemento volta a ser texto puro.
//
// Os espaços ficam como texto normal entre os pedaços, então o textContent continua igual ao
// original (o i18n.js lê e troca esse texto). Se a troca de idioma acontecer no meio, o
// i18n.js substitui os pedaços e este script não mexe mais no elemento.
(function () {
    const alvos = document.querySelectorAll('.sobre-texto .sobre-titulo, .sobre-texto p, .sobre-texto dt, .sobre-texto dd');
    if (!alvos.length) return;

    function montar(el) {
        const original = el.textContent;
        const porLetra = el.classList.contains('sobre-titulo');
        const passo = porLetra ? 0.04 : 0.025;
        const frag = document.createDocumentFragment();
        let n = 0;
        let ultima = null;

        original.split(/(\s+)/).forEach((trecho) => {
            if (!trecho) return;
            if (/^\s+$/.test(trecho)) { frag.appendChild(document.createTextNode(trecho)); return; }
            const palavra = document.createElement('span');
            palavra.className = 'surgir-palavra';
            if (porLetra) {
                [...trecho].forEach((c) => {
                    const letra = document.createElement('span');
                    letra.className = 'surgir-peca';
                    letra.textContent = c;
                    letra.style.animationDelay = Math.min(n++ * passo, 1.2).toFixed(3) + 's';
                    palavra.appendChild(letra);
                    ultima = letra;
                });
            } else {
                palavra.classList.add('surgir-peca');
                palavra.textContent = trecho;
                palavra.style.animationDelay = Math.min(n++ * passo, 1.2).toFixed(3) + 's';
                ultima = palavra;
            }
            frag.appendChild(palavra);
        });

        el.textContent = '';
        el.appendChild(frag);
        el.classList.add('surgir');
        return { original, ultima };
    }

    function terminar(el, dados) {
        el.classList.remove('surgir', 'surgir-rodando');
        // Só restaura se os pedaços ainda são os nossos (o idioma pode ter sido trocado)
        if (dados.ultima && el.contains(dados.ultima)) el.textContent = dados.original;
    }

    function rodar(el, dados) {
        el.classList.add('surgir-rodando');
        if (dados.ultima) dados.ultima.addEventListener('animationend', () => terminar(el, dados), { once: true });
        setTimeout(() => terminar(el, dados), 3500); // garantia
    }

    const montados = new Map();
    alvos.forEach((el) => montados.set(el, montar(el)));

    if (!('IntersectionObserver' in window)) {
        montados.forEach((dados, el) => rodar(el, dados));
        return;
    }

    const obs = new IntersectionObserver((entradas) => {
        entradas.forEach((e) => {
            if (!e.isIntersecting) return;
            obs.unobserve(e.target);
            rodar(e.target, montados.get(e.target));
        });
    }, { rootMargin: '0px 0px -12% 0px' });
    montados.forEach((_, el) => obs.observe(el));
})();

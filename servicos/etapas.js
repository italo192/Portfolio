// "Como trabalho": acende as etapas em sequência.
//   - Computador: quando o bloco aparece, a linha se preenche de etapa em etapa e cada marco
//     acende (o ícone se desenha e o texto sobe). No fim (.completo), a faísca corre pela linha.
//   - Celular (linha vertical): cada etapa acende quando chega na tela, junto com as anteriores.
// A linha usa --p (0 a 1) no .etapas-trilho; o CSS faz o resto.
(function () {
    const bloco = document.querySelector('.etapas');
    const trilho = bloco && bloco.querySelector('.etapas-trilho');
    if (!bloco || !trilho) return;
    const etapas = [...bloco.querySelectorAll('.etapa')];
    if (!etapas.length) return;

    const PASSO = 650; // ms entre uma etapa e a próxima (computador)
    const vertical = () => window.matchMedia('(max-width: 820px)').matches;

    bloco.classList.add('ligado');
    trilho.style.setProperty('--p', '0');

    // Na linha vertical, ela termina no centro do último marco (o texto da última etapa é mais
    // alto que o marco, então o fim não dá para fixar no CSS).
    const marcos = etapas.map((e) => e.querySelector('.etapa-marco'));
    function ajustarFim() {
        if (!vertical()) { trilho.style.removeProperty('bottom'); return; }
        const corpo = trilho.parentElement.getBoundingClientRect();
        const ultimo = marcos[marcos.length - 1].getBoundingClientRect();
        trilho.style.bottom = (corpo.bottom - (ultimo.top + ultimo.height / 2)).toFixed(1) + 'px';
    }
    ajustarFim();
    window.addEventListener('resize', ajustarFim);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarFim);

    let ultima = -1;
    function acenderAte(k) {
        if (k <= ultima) return;
        for (let i = ultima + 1; i <= k; i++) etapas[i].classList.add('acesa');
        ultima = k;
        trilho.style.setProperty('--p', etapas.length > 1 ? String(k / (etapas.length - 1)) : '1');
        if (ultima === etapas.length - 1) setTimeout(() => bloco.classList.add('completo'), 700);
    }

    if (!('IntersectionObserver' in window)) {
        acenderAte(etapas.length - 1);
        return;
    }

    if (vertical()) {
        const obs = new IntersectionObserver((entradas) => {
            entradas.forEach((e) => {
                if (!e.isIntersecting) return;
                acenderAte(etapas.indexOf(e.target));
                obs.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -10% 0px' });
        etapas.forEach((el) => obs.observe(el));
    } else {
        const obs = new IntersectionObserver((entradas) => {
            if (!entradas.some((e) => e.isIntersecting)) return;
            obs.disconnect();
            etapas.forEach((_, k) => setTimeout(() => acenderAte(k), 250 + k * PASSO));
        }, { threshold: 0.35 });
        obs.observe(bloco);
    }
})();

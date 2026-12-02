// Mapa de conexões dos Serviços.
//   - Desenha um fio do centro até cada serviço (e um pulso de luz por cima, só no ativo).
//   - Passar o mouse, tocar ou focar (Tab) um serviço o ativa: o fio acende, o pulso corre e o
//     painel mostra o texto, os projetos que provam e a ilustração do 1º projeto, que se
//     desenha traço a traço (copiada do card do projeto, no carrossel).
//   - Sem interação por alguns segundos, o mapa passa pelos serviços sozinho, mas só enquanto
//     está na tela.
// Os links dos projetos (#proj-N) são tratados pelo projetos/carrossel.js (centraliza o card).
(function () {
    const palco = document.querySelector('.mapa-palco');
    const fios = palco && palco.querySelector('.mapa-fios');
    const painel = document.querySelector('.mapa-painel');
    const ilustra = painel && painel.querySelector('.mapa-ilustra');
    if (!palco || !fios || !painel || !ilustra) return;
    const nos = [...palco.querySelectorAll('.mapa-no')];
    const detalhes = [...painel.querySelectorAll('.mapa-detalhe')];
    if (!nos.length) return;

    const NS = 'http://www.w3.org/2000/svg';
    const TROCA = 4500;      // ms entre um serviço e outro no modo automático
    const RESPIRO = 9000;    // depois de uma interação, espera isso antes de voltar ao automático

    // ---------- Fios: do centro (50,50) até a posição de cada nó (em %) ----------
    const pares = nos.map((no) => {
        const x = parseFloat(no.style.getPropertyValue('--x'));
        const y = parseFloat(no.style.getPropertyValue('--y'));
        const d = 'M50 50 L' + x + ' ' + y;
        const fio = document.createElementNS(NS, 'path');
        fio.setAttribute('d', d);
        fio.setAttribute('pathLength', '100');
        fio.setAttribute('class', 'mapa-fio');
        const pulso = document.createElementNS(NS, 'path');
        pulso.setAttribute('d', d);
        pulso.setAttribute('pathLength', '100');
        pulso.setAttribute('class', 'mapa-pulso');
        fios.appendChild(fio);
        fios.appendChild(pulso);
        return { no, fio, pulso };
    });

    // ---------- Ilustração: cópia da do 1º projeto do serviço ----------
    function desenhar(detalhe) {
        const link = detalhe.querySelector('a[href^="#proj-"]');
        const card = link && document.getElementById(link.getAttribute('href').slice(1));
        const svg = card && card.querySelector('.proj-visual svg');
        ilustra.classList.remove('desenhar');
        ilustra.textContent = '';
        if (!svg) return;
        const copia = svg.cloneNode(true);
        copia.querySelectorAll('.tr').forEach((el, k) => {
            el.style.transitionDelay = (0.05 + k * 0.035).toFixed(3) + 's';
        });
        ilustra.appendChild(copia);
        void ilustra.offsetWidth; // aplica o estado "apagado" antes de desenhar
        requestAnimationFrame(() => ilustra.classList.add('desenhar'));
    }

    // ---------- Ativar um serviço ----------
    let atual = -1;
    function ativar(k) {
        if (k === atual) return;
        atual = k;
        pares.forEach((p, i) => {
            const sim = i === k;
            p.no.classList.toggle('ativo', sim);
            p.no.setAttribute('aria-pressed', sim ? 'true' : 'false');
            p.fio.classList.toggle('ativo', sim);
            p.pulso.classList.toggle('ativo', sim);
        });
        detalhes.forEach((d, i) => d.classList.toggle('ativo', i === k));
        if (detalhes[k]) desenhar(detalhes[k]);
    }

    // ---------- Interação ----------
    let ultimaInteracao = 0;
    nos.forEach((no, k) => {
        const usar = () => { ultimaInteracao = performance.now(); ativar(k); };
        no.addEventListener('mouseenter', usar);
        no.addEventListener('focus', usar);
        no.addEventListener('click', usar);
    });
    painel.addEventListener('pointerenter', () => { ultimaInteracao = performance.now(); });
    painel.addEventListener('pointermove', () => { ultimaInteracao = performance.now(); });

    // ---------- Automático, só com o mapa na tela ----------
    let visivel = false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entradas) => {
            entradas.forEach((e) => { visivel = e.isIntersecting; });
        }, { threshold: 0.3 }).observe(palco);
    } else {
        visivel = true;
    }
    setInterval(() => {
        if (!visivel || document.hidden) return;
        if (performance.now() - ultimaInteracao < RESPIRO) return;
        ativar((atual + 1) % nos.length);
    }, TROCA);

    // Começa no primeiro (depois que o carrossel montou os cards e as cópias)
    ativar(0);
})();

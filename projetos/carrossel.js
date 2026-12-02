// Carrossel infinito dos projetos.
//   - A faixa de cards anda sozinha para a esquerda, em loop (cópias dos cards no fim fecham o
//     círculo sem salto).
//   - Atividade na faixa (mover o mouse, clicar, arrastar, setas): desacelera até parar. Depois
//     de 3 segundos sem atividade (mouse parado ou fora), volta a andar sozinha.
//   - Arrastar (mouse ou dedo) move a faixa; o dedo na vertical continua rolando a página.
//   - Ao entrar na tela pela 1ª vez, os cards sobem em sequência e as ilustrações se desenham.
//   - Setas nas laterais: aparecem quando a pessoa clica/toca na faixa e somem quando a faixa
//     volta a andar; andam um card para cada lado e seguram a faixa parada um pouco.
//   - Links #proj-N (nas Competências) rolam até a seção e trazem aquele card para o centro.
// Só anda enquanto a seção está na tela (não gasta quadro fora dela).
// No celular (até 552 px) é outro modo: um card por vez, que desliza com o dedo e encaixa no
// centro (scroll-snap), com bolinhas embaixo. Sem movimento automático, sem cópias e sem setas.
(function () {
    const carrossel = document.querySelector('.proj-carrossel');
    const faixa = carrossel && carrossel.querySelector('.proj-faixa');
    if (!faixa) return;
    const originais = [...faixa.querySelectorAll('.proj-card')];
    if (!originais.length) return;
    const vitrine = carrossel.closest('.proj-vitrine') || carrossel.parentElement;

    const COPIAS = 2;          // conjuntos extras de cards depois dos originais
    const VEL_DESKTOP = 45;    // px por segundo

    // ---------- Monta: numera os cards, atrasa os traços, cria as cópias ----------
    originais.forEach((card, i) => {
        card.style.setProperty('--i', i);
        card.querySelectorAll('.tr').forEach((el, k) => {
            el.style.transitionDelay = (0.3 + i * 0.09 + k * 0.04).toFixed(3) + 's';
        });
    });
    for (let c = 0; c < COPIAS; c++) {
        originais.forEach((card) => {
            const copia = card.cloneNode(true);
            copia.removeAttribute('id');
            copia.setAttribute('aria-hidden', 'true');
            copia.setAttribute('inert', '');
            copia.dataset.copia = card.id;
            faixa.appendChild(copia);
        });
    }
    carrossel.classList.add('ligado', 'desenhar');

    // ---------- Medidas ----------
    let larguraConjunto = 0; // distância entre um card e a cópia dele no conjunto seguinte
    function medir() {
        const copia = faixa.querySelector('[data-copia="' + originais[0].id + '"]');
        larguraConjunto = copia ? copia.offsetLeft - originais[0].offsetLeft : faixa.scrollWidth;
        pos = normalizar(pos);
    }
    function normalizar(p) {
        if (!larguraConjunto) return p;
        p = p % larguraConjunto;
        return p > 0 ? p - larguraConjunto : p;
    }

    // ---------- Movimento ----------
    let pos = 0;           // deslocamento da faixa (px, sempre entre -larguraConjunto e 0)
    let vel = 0;           // velocidade atual (px/s); vai suavemente até a velocidade-alvo
    let ultimaAtividade = -Infinity; // hora (ms) do último movimento/clique na faixa
    const ESPERA = 3000;   // sem atividade por esse tempo, a faixa volta a andar
    let visivel = false;
    let rodando = false;
    let anterior = 0;
    let arraste = null;    // { x, pos } enquanto arrasta
    let seguraAte = 0;     // depois de um link #proj-N ou de uma seta, fica parado um tempo
    let destino = null;    // para onde a faixa desliza depois de um clique numa seta

    const mqCel = window.matchMedia('(max-width: 552px)');
    const celular = () => mqCel.matches;
    const alvo = () => (performance.now() - ultimaAtividade < ESPERA || arraste || performance.now() < seguraAte ? 0 : VEL_DESKTOP);

    function aplicar() {
        faixa.style.transform = 'translate3d(' + pos.toFixed(2) + 'px,0,0)';
    }

    function quadro(agora) {
        if (!visivel || celular()) { rodando = false; return; }
        const dt = Math.min((agora - anterior) / 1000, 0.05);
        anterior = agora;
        const meta = alvo();
        vel += (meta - vel) * Math.min(1, dt * 3.5);
        // a faixa voltou a andar sozinha: as setas somem
        if (meta > 0 && vitrine.classList.contains('setas-visiveis')) vitrine.classList.remove('setas-visiveis');
        if (!arraste) {
            if (destino !== null) {
                pos += (destino - pos) * Math.min(1, dt * 9);
                if (Math.abs(destino - pos) < 0.5) { pos = destino; destino = null; }
            } else {
                pos -= vel * dt;
            }
            const n = normalizar(pos);
            if (destino !== null) destino += n - pos; // o loop desloca os dois juntos
            pos = n;
        }
        aplicar();
        requestAnimationFrame(quadro);
    }

    function ligar() {
        if (rodando || celular()) return;
        rodando = true;
        anterior = performance.now();
        requestAnimationFrame(quadro);
    }

    // ---------- Atividade na faixa: para; sem atividade, volta ----------
    // Vale a área toda, setas incluídas: ir com o mouse até uma seta não solta a faixa. Sair
    // da área também espera os mesmos segundos antes de voltar a andar.
    const atividade = () => { ultimaAtividade = performance.now(); };
    ['pointerenter', 'pointermove', 'pointerdown', 'pointerleave'].forEach((tipo) => vitrine.addEventListener(tipo, atividade));

    // ---------- Arrastar ----------
    carrossel.addEventListener('pointerdown', (e) => {
        if (celular()) return; // no celular o dedo rola a faixa pelo próprio navegador
        if (e.button !== 0) return;
        if (e.target.closest('.proj-seta')) return;
        destino = null;
        arraste = { x: e.clientX, pos: pos, id: e.pointerId, moveu: false };
    });
    carrossel.addEventListener('pointermove', (e) => {
        if (!arraste || e.pointerId !== arraste.id) return;
        const dx = e.clientX - arraste.x;
        if (!arraste.moveu && Math.abs(dx) > 4) {
            arraste.moveu = true;
            carrossel.classList.add('arrastando');
            try { carrossel.setPointerCapture(e.pointerId); } catch (_) { /* nada */ }
        }
        if (arraste.moveu) { pos = normalizar(arraste.pos + dx); aplicar(); }
    });
    function soltar(e) {
        if (!arraste || (e && e.pointerId !== arraste.id)) return;
        const foiClique = !arraste.moveu && e && e.type === 'pointerup';
        arraste = null;
        if (foiClique) alternarSetas();
        vel = 0; // recomeça devagar
        carrossel.classList.remove('arrastando');
    }
    carrossel.addEventListener('pointerup', soltar);
    carrossel.addEventListener('pointercancel', soltar);
    carrossel.addEventListener('dragstart', (e) => e.preventDefault());

    // ---------- Só anda na tela; a entrada acontece na 1ª vez ----------
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entradas) => {
            entradas.forEach((en) => {
                visivel = en.isIntersecting;
                if (visivel) ligar();
            });
        }).observe(carrossel);
        const entrada = new IntersectionObserver((entradas) => {
            if (!entradas.some((en) => en.isIntersecting)) return;
            carrossel.classList.add('ativo');
            entrada.disconnect();
        }, { threshold: 0.25 });
        entrada.observe(carrossel);
    } else {
        visivel = true;
        carrossel.classList.add('ativo');
        ligar();
    }

    // ---------- Setas ----------
    function mostrarSetas() {
        vitrine.classList.add('setas-visiveis');
    }
    function alternarSetas() {
        vitrine.classList.toggle('setas-visiveis');
    }
    // Clique nas laterais (fora da faixa, onde ficam as setas) também mostra/esconde
    vitrine.addEventListener('click', (e) => {
        if (celular()) return;
        if (e.target === vitrine || e.target.classList.contains('proj-setas')) { atividade(); alternarSetas(); }
    });
    function passo() {
        return originais.length > 1 ? originais[1].offsetLeft - originais[0].offsetLeft : originais[0].offsetWidth;
    }
    document.querySelectorAll('.proj-seta[data-dir]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const dir = botao.dataset.dir === 'proximo' ? 1 : -1;
            destino = (destino !== null ? destino : pos) - dir * passo();
            vel = 0;
            seguraAte = performance.now() + ESPERA;
            carrossel.classList.add('ativo');
            mostrarSetas(); // usar uma seta mantém as duas na tela
            ligar();
        });
    });

    // ---------- Links #proj-N: centraliza o card ----------
    document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href^="#proj-"]');
        if (!a) return;
        const card = document.getElementById(a.getAttribute('href').slice(1));
        if (!card || !faixa.contains(card)) return;
        e.preventDefault();
        if (celular()) {
            carrossel.classList.add('ativo');
            carrossel.scrollTo({ left: card.offsetLeft - (carrossel.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
            card.classList.add('destaque');
            setTimeout(() => card.classList.remove('destaque'), 2600);
            carrossel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        const centro = (carrossel.clientWidth - card.offsetWidth) / 2;
        pos = normalizar(centro - card.offsetLeft);
        vel = 0;
        destino = null;
        seguraAte = performance.now() + 3000;
        aplicar();
        carrossel.classList.add('ativo');
        const iguais = faixa.querySelectorAll('#' + card.id + ', [data-copia="' + card.id + '"]');
        iguais.forEach((c) => c.classList.add('destaque'));
        setTimeout(() => iguais.forEach((c) => c.classList.remove('destaque')), 2600);
        carrossel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // ---------- Celular: bolinhas e modo "um card por vez" ----------
    const pontos = document.createElement('div');
    pontos.className = 'proj-pontos';
    const bolinhas = originais.map((card, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'proj-ponto';
        b.setAttribute('aria-label', (window.Portfolio && window.Portfolio.i18n
            ? window.Portfolio.i18n.texto('proj-ponto', 'Ir para o projeto') : 'Ir para o projeto') + ' ' + (i + 1));
        b.addEventListener('click', () => carrossel.scrollTo({ left: i * passoCel(), behavior: 'smooth' }));
        pontos.appendChild(b);
        return b;
    });
    vitrine.appendChild(pontos);

    // Distância entre um card e o seguinte (o card 1 centralizado fica com scrollLeft 0)
    function passoCel() {
        return originais.length > 1 ? originais[1].offsetLeft - originais[0].offsetLeft : originais[0].offsetWidth;
    }
    function marcarPonto() {
        if (!celular()) return;
        const i = Math.max(0, Math.min(originais.length - 1, Math.round(carrossel.scrollLeft / (passoCel() || 1))));
        bolinhas.forEach((b, k) => b.classList.toggle('ativo', k === i));
    }
    carrossel.addEventListener('scroll', marcarPonto, { passive: true });

    function aplicarModo() {
        const cel = celular();
        carrossel.classList.toggle('deslizar', cel);
        if (cel) {
            faixa.style.transform = '';
            pos = 0; vel = 0; destino = null;
            marcarPonto();
        } else {
            carrossel.scrollLeft = 0;
            ligar();
        }
    }
    if (mqCel.addEventListener) mqCel.addEventListener('change', aplicarModo);
    else if (mqCel.addListener) mqCel.addListener(aplicarModo);

    // ---------- Medir agora, quando as fontes chegarem e ao mudar a largura ----------
    let largura = window.innerWidth;
    medir();
    aplicarModo();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    window.addEventListener('load', medir);
    window.addEventListener('resize', () => {
        if (window.innerWidth === largura) return;
        largura = window.innerWidth;
        medir();
        marcarPonto();
    });
})();

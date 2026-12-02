// Animações das seções DEPOIS do efeito do topo (GSAP + ScrollTrigger + SplitText).
// Conceito: o site é uma linha de produção. Cada talão passa pelo leitor: o laser varre o
// código de barras, o código "bipa", as linhas entram e o carimbo bate.
//
// Regras (o celular já teve problemas sérios):
//  - Não toca no parallax.js nem no robo.js: nenhum gatilho começa antes do fim da zona do
//    efeito, e nada mexe em .apresentacao, .text-wrapper, .hero-info, .developer-*.
//  - Só transform e opacity, em elementos pequenos. Sem scrub no celular.
//  - Sem GSAP (CDN fora) ou com "reduzir movimento": não faz nada e tudo fica visível.
(function () {
    const P = window.Portfolio, gsap = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
    if (!P || !gsap || !ST) return;
    gsap.registerPlugin(ST);
    if (Split) gsap.registerPlugin(Split);
    ST.config({ ignoreMobileResize: true }); // a barra de endereço do celular não recalcula nada

    const html = document.documentElement, CFG = P.efeito, tela = P.alturaTela;
    const ehCelular = () => window.matchMedia(CFG.CORTE_CELULAR).matches;
    // Fim da zona do efeito, em px de rolagem: 0,6 x tela no desktop e 0,24 x tela no celular
    const fimZona = () => tela() * (ehCelular() ? CFG.ESCALA_CELULAR : 1) * CFG.FIM_SUBIDA;
    const topoNaPagina = (el) => el.getBoundingClientRect().top + window.scrollY;
    // Rolagem em que o topo de `el` chega a `fracao` da tela: nunca dentro da zona, nunca além do fim
    const inicio = (el, fracao) => () => Math.max(fimZona() + 1,
        Math.min(topoNaPagina(el) - tela() * fracao, ST.maxScroll(window) - 2));
    P.animacoes = { fimZona }; // usado pelos testes

    // ---------- Idioma: desfaz a divisão em letras ANTES de o i18n.js trocar o texto ----------
    const splitsAtivos = new Map(); // SplitText -> título (só enquanto a entrada roda)
    function soltarTitulos() {
        splitsAtivos.forEach((h2, s) => { gsap.killTweensOf(s.chars); s.revert(); h2.classList.add('lido'); });
        splitsAtivos.clear();
    }
    // Fase de captura: roda antes de o clique chegar ao botão de idioma
    document.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('.lang-btn')) soltarTitulos();
    }, true);
    if (P.i18n) {
        const aplicar = P.i18n.aplicar;
        P.i18n.aplicar = (l) => { soltarTitulos(); aplicar(l); };
    }

    // ---------- Ajudantes ----------
    function peca(pai, classe, criados) {
        const el = document.createElement('span');
        el.className = classe;
        el.setAttribute('aria-hidden', 'true');
        pai.appendChild(el);
        criados.push(el);
        return el;
    }
    function quandoChegar(el, fracao, acao, atraso) {
        ST.create({
            trigger: el, start: inicio(el, fracao), end: 'max', once: true,
            onEnter: () => (atraso ? gsap.delayedCall(atraso, acao) : acao())
        });
    }
    // Fim da entrada: a classe .pronto tira o estado escondido do CSS e os estilos inline saem
    function pronto(el, filhos) {
        el.classList.add('pronto');
        gsap.set([el].concat(filhos || []), { clearProps: 'opacity,transform' });
    }
    function revelar(gatilho, itens, o) {
        itens = itens.filter((el) => el && !el.classList.contains('pronto'));
        if (!gatilho || !itens.length) return;
        const tw = gsap.fromTo(itens, { opacity: 0, y: o.y || 16 }, {
            opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: o.stagger || 0, paused: true,
            onComplete: () => itens.forEach((el) => pronto(el))
        });
        quandoChegar(gatilho, o.fracao || 0.85, () => tw.play(), o.atraso);
    }

    // ---------- Títulos: letras sobem de dentro da linha; a régua ciano "lê" o título ----------
    function titulo(h2, cel) {
        if (h2.classList.contains('pronto')) return;
        quandoChegar(h2, 0.85, () => {
            if (Split) {
                const s = new Split(h2, { type: 'lines,chars', mask: 'lines' });
                splitsAtivos.set(s, h2);
                gsap.from(s.chars, {
                    yPercent: 110, duration: cel ? 0.6 : 0.9, ease: 'expo.out', stagger: cel ? 0.015 : 0.025,
                    onComplete: () => { if (splitsAtivos.delete(s)) s.revert(); } // volta a ser texto puro
                });
            } else {
                gsap.from(h2, { y: 24, duration: 0.7, ease: 'expo.out', clearProps: 'transform' });
            }
            h2.classList.add('pronto', 'lido'); // mesmo quadro do from(): sem piscar
        });
    }

    // ---------- Projetos ----------
    // O carrossel infinito e a animação dos cards ficam em projetos/carrossel.js.

    // ---------- Linha de serviço: a esteira corre pela linha tracejada, o conteúdo entra ----------
    function linhaServico(li, cel, criados) {
        const trilho = peca(li, 'serv-trilho', criados); // fica para o hover
        if (li.classList.contains('pronto')) return;
        const nome = li.querySelector('.serv-nome'), texto = li.querySelector('.serv-texto'), prova = li.querySelector('.serv-prova');
        const tl = gsap.timeline({
            paused: true, defaults: { ease: 'expo.out' },
            onComplete: () => pronto(li, [nome, texto, prova, trilho])
        });
        tl.fromTo(trilho, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.8, ease: 'expo.inOut' }, 0)
          .fromTo(nome, { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.7 }, 0.35)
          .fromTo(texto, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.45)
          .fromTo(prova, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out' }, 0.55)
          .to(trilho, { opacity: 0, duration: 0.6, ease: 'power1.in' }, 1.0);
        if (cel) tl.timeScale(1.25);
        quandoChegar(li, 0.85, () => tl.play());
    }

    // ---------- Contato: "leitura final". Um feixe ciano desce e cada item aparece quando o
    // feixe passa por ele; no fim o e-mail pisca, como um código lido. ----------
    function leituraContato(cel, criados) {
        const caixa = document.querySelector('.contato .conteudo');
        if (!caixa || caixa.classList.contains('pronto')) return;
        const itens = [...caixa.children];
        const tituloEl = caixa.querySelector('.secao-titulo'), email = caixa.querySelector('.cont-email');
        const feixe = peca(caixa, 'cont-feixe', criados);
        const altura = () => caixa.offsetHeight;
        const tl = gsap.timeline({ paused: true, onComplete: () => { feixe.remove(); pronto(caixa, itens); } });
        tl.fromTo(feixe, { y: 0, opacity: 1 }, { y: altura, duration: 1, ease: 'none' }, 0);
        itens.forEach((el) => tl.fromTo(el, { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.15, ease: 'power2.out' }, Math.min(0.9, el.offsetTop / altura())));
        tl.call(() => tituloEl && tituloEl.classList.add('lido'), null, 0.1)
          .to(feixe, { opacity: 0, duration: 0.1 }, 1)
          .to(email, { opacity: 0.35, duration: 0.05, repeat: 3, yoyo: true, ease: 'steps(1)' }, 1);
        if (cel) { quandoChegar(caixa, 0.8, () => tl.play()); return; }
        // Desktop: o feixe acompanha a rolagem (camada de 2px), e ao terminar trava revelado
        const ini = inicio(caixa, 0.8);
        let feito = false;
        const terminar = (self) => { if (feito) return; feito = true; self.kill(false, true); tl.progress(1); };
        ST.create({
            trigger: caixa, start: ini, end: () => Math.min(ini() + tela() * 0.6, ST.maxScroll(window)),
            animation: tl, scrub: 0.6, invalidateOnRefresh: true,
            onLeave: terminar, onUpdate: (self) => { if (self.progress > 0.999) terminar(self); }
        });
    }

    // Aviso "E-mail copiado": o carimbo amarelo bate
    function avisoCopiado() {
        const aviso = document.getElementById('cont-aviso');
        if (!aviso || !window.MutationObserver) return null;
        const obs = new MutationObserver(() => {
            if (aviso.textContent) {
                gsap.fromTo(aviso, { opacity: 0, scale: 1.15 },
                    { opacity: 1, scale: 1, duration: 0.25, ease: 'power3.in', clearProps: 'opacity,scale' });
            }
        });
        obs.observe(aviso, { childList: true, characterData: true, subtree: true });
        return obs;
    }

    const ANIMADOS = '.projetos .secao-titulo, .servicos .secao-titulo, .projetos .secao-intro, .servicos .secao-intro, ' +
                     '.romaneio-titulo, .romaneio li, .serv-linha, .passos-titulo, .passos-lista li, ' +
                     '.contato .conteudo, .rodape .conteudo > *';

    function montar() {
        gsap.matchMedia().add({
            movimento: '(prefers-reduced-motion: no-preference)', celular: CFG.CORTE_CELULAR
        }, (ctx) => {
            if (!ctx.conditions.movimento) return; // reduzir movimento: nada escondido, nada anima
            const cel = ctx.conditions.celular, criados = [], ac = new AbortController();
            // O que já está na tela ao montar (recarregou no meio da página) não pisca: fica pronto
            document.querySelectorAll(ANIMADOS).forEach((el) => {
                if (el.getBoundingClientRect().top < tela()) el.classList.add('pronto', 'lido');
            });
            html.classList.add('js-anim');
            document.querySelectorAll('.projetos .secao-titulo, .servicos .secao-titulo').forEach((h2) => titulo(h2, cel));
            document.querySelectorAll('.projetos .secao-intro, .servicos .secao-intro')
                .forEach((p) => revelar(p, [p], { y: 16, atraso: 0.25 }));
            const romaneio = document.querySelector('.romaneio');
            if (romaneio) revelar(romaneio, [...romaneio.querySelectorAll('.romaneio-titulo, li')], { y: 12, stagger: 0.06 });
            document.querySelectorAll('.serv-linha').forEach((li) => linhaServico(li, cel, criados));
            const passos = document.querySelector('.passos');
            if (passos) revelar(passos, [...passos.querySelectorAll('.passos-titulo, .passos-lista li')], { y: 16, stagger: 0.08 });
            leituraContato(cel, criados);
            const rod = document.querySelector('.rodape .conteudo');
            if (rod) revelar(rod, [...rod.children], { y: 10, stagger: 0.08, fracao: 0.98 });
            const obs = avisoCopiado();
            return () => { // girou o celular / mudou a preferência: desfaz tudo
                soltarTitulos(); ac.abort(); if (obs) obs.disconnect();
                criados.forEach((el) => el.remove()); html.classList.remove('js-anim');
            };
        });
    }
    // Divide e mede só com a fonte real carregada (quebra de linha e posição corretas)
    const fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontes.then(montar, montar);
})();

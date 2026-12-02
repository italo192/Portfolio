// Lanterna que revela o developer por baixo do robô.
//   Desktop (mouse): o círculo segue o mouse enquanto ele está sobre a foto. Sem o mouse,
//                    o círculo fecha e o robô volta a cobrir tudo.
//   Celular (toque): o círculo passeia sozinho pela foto, enquanto a foto está na tela.
//
// Tudo fica dentro de uma função para não criar nomes globais: o parallax.js e o menu.js
// já declaram os deles, e dois scripts da página não podem declarar a mesma constante.
(function () {
    // Modos de TESTE, só para descobrir o que pesa no celular (abra a página com o final
    // da URL indicado). Sem nada na URL, tudo funciona normalmente.
    //   ?teste=semrobo      : tira o robô e deixa só o developer (a foto de antes do robô)
    //   ?teste=semlanterna  : mantém o robô, mas desliga a bola (ela nunca abre)
    const TESTE = new URLSearchParams(window.location.search).get('teste');
    if (TESTE === 'semrobo') document.documentElement.classList.add('teste-semrobo');
    if (TESTE === 'semlanterna') return;

    const FRACAO_RAIO = 0.24;     // tamanho do círculo, em fração da largura da foto
    const SUAVIDADE = 0.22;         // quão rápido o círculo abre e fecha (0 a 1)
    const SEM_MOUSE = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const SEM_MOVIMENTO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let moldura = null, robo = null;
    let raioAtual = 0, raioAlvo = 0;
    let x = -999, y = -999;                 // posição do centro do círculo (px, na foto)
    let largura = 0;
    let rodando = false;
    let quadro = 0;
    let ultimaRolagem = -1000;              // quando a página rolou pela última vez (ms)
    let larguraFoto = 0, alturaFoto = 0, tamanhoOk = false; // tamanho da foto, medido uma vez
    window.addEventListener('resize', () => { tamanhoOk = false; });
    // A rolagem do efeito termina em ESCALA_CELULAR * FIM_SUBIDA da altura da tela (config em
    // js/portfolio.js). Um pouco acima disso, para a lanterna só começar depois.
    const CFG = window.Portfolio.efeito;
    const FIM_EFEITO = CFG.ESCALA_CELULAR * CFG.FIM_SUBIDA + 0.02;
    const alturaTela = window.Portfolio.alturaTela;

    function achar() {
        moldura = document.querySelector('.developer-me');
        robo = document.querySelector('.developer-robo');
        return !!(moldura && robo);
    }

    function aplicar() {
        // Na moldura (e não só no robô): o robô e o developer leem os mesmos valores.
        moldura.style.setProperty('--mx', x.toFixed(1) + 'px');
        moldura.style.setProperty('--my', y.toFixed(1) + 'px');
        moldura.style.setProperty('--raio', raioAtual.toFixed(1) + 'px');
        // As máscaras da bola só ficam ligadas enquanto ela está aberta (veja o about.css).
        moldura.classList.toggle('lanterna', raioAtual > 0.5);
    }

    // ---------- Mouse ----------
    let mouseX = null, mouseY = null;

    function aoMoverMouse(e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
        iniciar();
    }

    function aoSairDoMouse() {
        mouseX = null;
        iniciar();
    }

    function passoMouse() {
        const r = robo.getBoundingClientRect();
        largura = r.width;
        const dentro = mouseX !== null &&
            mouseX >= r.left && mouseX <= r.right && mouseY >= r.top && mouseY <= r.bottom;
        if (dentro) {
            x = mouseX - r.left;
            y = mouseY - r.top;
            raioAlvo = largura * FRACAO_RAIO;
        } else {
            raioAlvo = 0;
        }
    }

    // ---------- Celular: lanterna automática ----------
    function passoAutomatico(agora) {
        // Só anda depois que o efeito de rolagem terminou (a foto já chegou ao lugar). Durante o
        // efeito a foto já está sendo movida e redesenhada, e a lanterna junto deixava a rolagem
        // pesada, com travadinhas. Antes de decidir, NÃO mede nada na página: medir a cada quadro
        // obriga o navegador a recalcular o layout enquanto a foto se mexe.
        const efeitoTerminou = window.scrollY >= alturaTela() * FIM_EFEITO;
        if (!efeitoTerminou) { raioAlvo = 0; return; }
        // A foto fica fixa na tela depois do efeito, então o tamanho dela só muda ao girar o
        // celular: mede uma vez e guarda.
        if (!tamanhoOk) { larguraFoto = moldura.offsetWidth; alturaFoto = moldura.offsetHeight; tamanhoOk = true; }
        largura = larguraFoto;
        // Quem pediu "reduzir movimento" no aparelho: a lanterna fica parada, aberta no rosto.
        if (SEM_MOVIMENTO) {
            x = larguraFoto * 0.5; y = alturaFoto * 0.24;
            raioAlvo = largura * (FRACAO_RAIO + 0.04);
            return;
        }
        // Caminho em oito, lento: passa pelo rosto, pelo peito e pelos braços.
        const t = agora / 1000;
        x = larguraFoto * (0.5 + 0.30 * Math.sin(t * 0.7));
        y = alturaFoto * (0.42 + 0.30 * Math.sin(t * 1.1 + 1.3));
        raioAlvo = largura * (FRACAO_RAIO + 0.04);
    }

    // ---------- Laço ----------
    function laco(agora) {
        quadro++;
        if (SEM_MOUSE) passoAutomatico(agora); else passoMouse();

        // O círculo abre e fecha de forma suave.
        raioAtual += (raioAlvo - raioAtual) * SUAVIDADE;
        if (Math.abs(raioAlvo - raioAtual) < 0.5) raioAtual = raioAlvo;

        // No celular, redesenha a máscara em metade dos quadros (poupa a GPU) e NÃO redesenha
        // enquanto a página está rolando: a lanterna congela e volta a andar quando para.
        const rolando = agora - ultimaRolagem < 150;
        if (!SEM_MOUSE || (quadro % 2 === 0 && !rolando)) aplicar();

        const parado = !SEM_MOUSE && raioAtual === 0 && raioAlvo === 0;
        if (parado) {
            x = -999; y = -999; aplicar();
            rodando = false;
            return;
        }
        requestAnimationFrame(laco);
    }

    function iniciar() {
        if (rodando || !robo) return;
        rodando = true;
        requestAnimationFrame(laco);
    }

    function preparar() {
        if (!achar()) return false;
        if (SEM_MOUSE) {
            window.addEventListener('scroll', () => {
                ultimaRolagem = performance.now();
                // Ao voltar para a zona do efeito, a lanterna é DESLIGADA NA HORA (e não aos
                // poucos). Ligada nessa zona ela soma 3 máscaras à foto que está se movendo, e
                // desligar só depois que a rolagem para travava a imagem.
                if (window.scrollY < alturaTela() * FIM_EFEITO && (raioAtual > 0 || raioAlvo > 0)) {
                    raioAtual = 0; raioAlvo = 0; x = -999; y = -999;
                    aplicar();
                }
            }, { passive: true });
            // O laço do celular fica ligado e se pausa sozinho quando a foto não aparece.
            iniciar();
        } else {
            window.addEventListener('pointermove', aoMoverMouse, { passive: true });
            document.documentElement.addEventListener('pointerleave', aoSairDoMouse);
            window.addEventListener('blur', aoSairDoMouse);
        }
        return true;
    }

    // A foto entra na página depois (include.js): espera ela existir.
    if (!preparar()) {
        const observador = new MutationObserver(() => {
            if (preparar()) observador.disconnect();
        });
        observador.observe(document.body, { childList: true, subtree: true });
    }
})();

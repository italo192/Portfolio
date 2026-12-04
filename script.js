// Portfólio Italo Oliveira: todo o JavaScript, na ordem de carga (o GSAP vem antes, pela CDN).
// Cada trecho é independente (função anônima); as seções ficam separadas pelos cabeçalhos.

// ======================================================================
// js/portfolio.js
// ======================================================================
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

})();

// ======================================================================
// apresentacao/intro.js
// ======================================================================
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

// ======================================================================
// js/parallax.js
// ======================================================================
// Efeito nome -> foto ao rolar.
//
// Desempenho: as medidas (posição do nome, tamanho da foto) são feitas UMA vez, quando a
// página carrega ou a janela muda de tamanho. A cada rolagem só se faz conta, uma vez por
// quadro, e se escreve em 2 elementos (não no <html>, que redesenharia tudo).
//
//   nome (.text-wrapper):  --en  linha do NOME, em px a partir do topo do nome.
//                                Acima dela o nome aparece; ela sobe e o nome some.
//                          --f   tamanho da borda suave do apagado.
//   foto (.developer-me):  --ei  linha da FOTO, em px a partir do topo da foto.
//                                Abaixo dela a foto aparece; ela sobe e a foto surge.
//                          --ty  quanto a foto está deslocada na vertical.
//
// Momento-chave, em p = PONTO: a cabeça da foto já está toda visível e o nome está
// com o alto das letras ainda visível e a parte de baixo se apagando.
(function () {
const limitar = (n) => Math.min(Math.max(n, 0), 1);

// ESCALA_CELULAR e FIM_SUBIDA vêm do window.Portfolio (js/portfolio.js), porque o robo.js
// também precisa deles.
const ESCALA_CELULAR = window.Portfolio.efeito.ESCALA_CELULAR;
const PONTO = 0.2;          // rolagem do momento-chave
const INICIO_FOTO = 0.03;   // rolagem em que a foto começa a aparecer (e a subir)
const SUBIDA_MINIMA = 0.12; // em telas onde a cabeça não chega perto do nome: quanto a foto sobe, no mínimo (fração da tela)
const FIM_SUBIDA = window.Portfolio.efeito.FIM_SUBIDA; // a foto chega ao lugar e o nome termina de sumir
const LETRA_VISIVEL = 0.3;  // no momento-chave, quanto do alto das letras ainda está 100% nítido (0 = só a ponta de cima)
const BORDA_NOME = 0.6;     // tamanho da borda suave do apagado, em fração da altura das letras
const FOLGA_CABECA = 0.10;  // distância entre a base das letras do nome e o topo da cabeça (fração da tela)

const alturaTela = window.Portfolio.alturaTela;

let nomeEl = null, fotoEl = null, linhaEl = null; // elementos
let m = null;                     // medidas
let ultimoP = -1;                 // último progresso aplicado

// Posição da linha de base e altura das letras do nome, medidas num canvas com a mesma fonte.
// A caixa do texto (uma linha, altura normal) tem a altura das métricas da fonte; a linha de
// base fica a "ascendente da fonte" do topo da caixa. A altura das letras é a do "I" e do "l".
function medirLetras(el, alturaCaixa) {
    const cs = getComputedStyle(el);
    const fonte = parseFloat(cs.fontSize) || 100;
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const t = ctx.measureText(el.textContent.trim());
    const asc = t.fontBoundingBoxAscent, desc = t.fontBoundingBoxDescent;
    if (asc === undefined || !t.actualBoundingBoxAscent) {
        // Navegador sem essas medidas: usa as proporções da Arial
        return { baseNaCaixa: alturaCaixa - fonte * 0.23, altura: fonte * 0.72 };
    }
    return {
        baseNaCaixa: (alturaCaixa - (asc + desc)) / 2 + asc,
        altura: t.actualBoundingBoxAscent
    };
}

// Mede tudo de uma vez. Devolve false se o nome ou a foto ainda não estão na página.
function medir() {
    nomeEl = document.querySelector('.text-wrapper');
    fotoEl = document.querySelector('.developer-me');
    if (!nomeEl || !fotoEl) return false;

    const tela = alturaTela();
    linhaEl = document.querySelector('.hero-info');
    const r = nomeEl.getBoundingClientRect();
    // Onde estão as letras de verdade dentro da caixa do texto (a caixa tem folga em cima e
    // embaixo). Medido na fonte que está em uso, para valer com qualquer fonte.
    const { baseNaCaixa, altura } = medirLetras(nomeEl, r.height);
    const baseLetras = r.top + baseNaCaixa;
    m = {
        tela,
        celular: window.matchMedia(window.Portfolio.efeito.CORTE_CELULAR).matches,
        caixaTopo: r.top,
        baseLetras,
        topoLetras: baseLetras - altura,
        altura,
        // A borda suave do apagado é proporcional à altura das letras (em tela pequena as
        // letras são baixas, e uma borda fixa ficaria maior que elas).
        borda: altura * BORDA_NOME,
        fotoAltura: fotoEl.offsetHeight,
        // Se a foto tem a base se apagando (celular e tablet), ela não precisa encostar no
        // fim da tela. O CSS avisa com --base-apagada: 1.
        baseApagada: getComputedStyle(fotoEl).getPropertyValue('--base-apagada').trim() === '1'
    };
    nomeEl.style.setProperty('--f', m.borda.toFixed(1) + 'px');
    return true;
}

// Só conta e 2 escritas. Roda uma vez por quadro.
function atualizar() {
    if (!m && !medir()) return;
    const tela = m.tela;

    // No celular e no tablet (até 1024px) o efeito acontece em menos rolagem: com a tela alta,
    // 1 altura de tela de rolagem é muito dedo na tela.
    const distancia = tela * (m.celular ? ESCALA_CELULAR : 1);
    const p = limitar(window.scrollY / distancia);

    // Antes do efeito (p = 0) e depois dele (p = 1) nada muda: não escreve nada, e o resto da
    // rolagem da página fica livre.
    if (p === ultimoP && (p === 0 || p === 1)) return;
    ultimoP = p;

    // Quando o nome já sumiu, para o brilho dele (que redesenha o texto o tempo todo).
    nomeEl.classList.toggle('oculto', p >= FIM_SUBIDA + 0.02);

    // NOME. A linha passa por 3 posições (em px a partir do topo da tela):
    //   p = 0      : logo abaixo do nome (com a borda suave), nome inteiro visível.
    //   p = PONTO  : dentro das letras: o alto ainda nítido, a base se apagando.
    //   p = FIM    : acima do nome, nome sumido.
    const inicioNome = m.baseLetras + m.borda;
    const pontoNome = m.topoLetras + m.altura * LETRA_VISIVEL + m.borda;
    const fimNome = m.topoLetras - 2;
    let en;
    if (p < PONTO) en = inicioNome - (p / PONTO) * (inicioNome - pontoNome);
    else en = pontoNome - limitar((p - PONTO) / (FIM_SUBIDA - PONTO)) * (pontoNome - fimNome);
    nomeEl.style.setProperty('--en', (en - m.caixaTopo).toFixed(1) + 'px');
    // A faixa de baixo da primeira tela some antes do momento-chave (só opacidade: é barato)
    if (linhaEl) {
        const op = 1 - limitar(p / (PONTO * 0.8));
        linhaEl.style.opacity = op.toFixed(3);
        // Apagada, sai de vez: não recebe clique nem foco por cima do resto da página
        linhaEl.style.visibility = op < 0.02 ? 'hidden' : 'visible';
    }

    // FOTO. A foto sobe sem parar desde o instante em que começa a aparecer (INICIO_FOTO)
    // até FIM_SUBIDA. A posição de partida (y0) é calculada de trás para frente: em
    // p = PONTO a cabeça tem que estar a FOLGA_CABECA da base do nome.
    const topoCabeca0 = tela * 1.24 - m.fotoAltura; // topo da cabeça sem deslocamento
    const alvoNome = m.baseLetras + tela * FOLGA_CABECA;
    // Sem degradê na base, a base da foto tem que encostar no fim da tela (-24vh de subida).
    // Com degradê, a foto sobe até o lugar das letras (o topo da cabeça no topo delas).
    const final = m.baseApagada ? m.topoLetras : topoCabeca0 - tela * 0.24;
    const sPonto = (PONTO - INICIO_FOTO) / (FIM_SUBIDA - INICIO_FOTO); // quanto já subiu no PONTO
    // Em telas estreitas a cabeça não chega perto do nome (sem degradê), então ela sempre
    // começa pelo menos SUBIDA_MINIMA abaixo do lugar final, para a subida aparecer.
    const alvo = m.baseApagada ? alvoNome : Math.max(alvoNome, final + tela * SUBIDA_MINIMA);
    const partida = (alvo - sPonto * final) / (1 - sPonto); // topo da cabeça em s = 0
    const y0 = Math.min(tela * 0.8, Math.max(partida - topoCabeca0, m.baseApagada ? -tela : -tela * 0.24));
    const y1 = final - topoCabeca0;                         // deslocamento no fim
    const s = limitar((p - INICIO_FOTO) / (FIM_SUBIDA - INICIO_FOTO));
    const ty = y0 * (1 - s) + s * y1;
    const cabecaPonto = (topoCabeca0 + y0) + sPonto * (final - (topoCabeca0 + y0));

    // Linha da foto (em px a partir do topo da tela):
    //   até INICIO_FOTO : abaixo de tudo, foto escondida.
    //   até PONTO       : sobe até o topo da cabeça, que fica toda visível.
    //   depois          : segue subindo, acompanhando a foto que sobe.
    const inicio = tela * 1.7;
    const fim = tela * 0.05;
    let linha;
    if (p < INICIO_FOTO) linha = inicio;
    else if (p < PONTO) linha = inicio - ((p - INICIO_FOTO) / (PONTO - INICIO_FOTO)) * (inicio - cabecaPonto);
    else linha = cabecaPonto - limitar((p - PONTO) / (FIM_SUBIDA - PONTO)) * (cabecaPonto - fim);

    fotoEl.style.setProperty('--ty', ty.toFixed(1) + 'px');
    // A máscara fica na própria foto, então a linha é medida a partir do topo dela.
    fotoEl.style.setProperty('--ei', (linha - (topoCabeca0 + ty)).toFixed(1) + 'px');
}

// Uma atualização por quadro, no máximo, mesmo que cheguem vários eventos de rolagem.
let agendado = false;
function aoRolar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; atualizar(); });
}

function remedir() { medir(); ultimoP = -1; atualizar(); }

window.addEventListener('scroll', aoRolar, { passive: true });
// Só remede se a LARGURA mudou (girar o celular, redimensionar a janela). Mudar só a altura
// é a barra de endereço do celular aparecendo ou sumindo, e isso não deve mexer na foto.
let larguraAnterior = window.innerWidth;
window.addEventListener('resize', () => {
    if (window.innerWidth === larguraAnterior) return;
    larguraAnterior = window.innerWidth;
    remedir();
});
window.addEventListener('load', remedir);
// A entrada do nome (apresentacao/intro.js) troca as letras do nome; ao terminar, remede.
window.Portfolio.remedirEfeito = remedir;
remedir();

// O HTML já está na página (scripts com defer). Falta a fonte e a foto chegarem: quando
// chegam, o tamanho do nome e da foto muda, então remede.
if (document.fonts && document.fonts.ready) document.fonts.ready.then(remedir);
document.querySelectorAll('.developer-me img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', remedir, { once: true });
});
})();

// ======================================================================
// sobre-mim/robo.js
// ======================================================================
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

// ======================================================================
// sobre-mim/surgir.js
// ======================================================================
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

// ======================================================================
// projetos/carrossel.js
// ======================================================================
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

// ======================================================================
// servicos/mapa.js
// ======================================================================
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

// ======================================================================
// servicos/etapas.js
// ======================================================================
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

// ======================================================================
// js/i18n-en.js
// ======================================================================
// Textos em inglês. O português fica no próprio index.html (é o que o Google e quem está sem
// JavaScript veem). Cada chave é o valor de um data-translate="..." no HTML.
// Para acrescentar um texto traduzível: coloque data-translate="chave" no elemento do HTML e
// a mesma chave aqui, com o texto em inglês.
(function () {
    window.Portfolio.textosEN = {
        "_titulo": "Italo Oliveira | Python Developer | Integrations, data and automation",
        "_descricao": "Python developer: ERP and API integrations, SQL and BI, production automation and internal apps. Open to new opportunities.",
        "pular": "Skip to content",
        "menu-abrir": "Menu",
        "nav-home": "Home",
        "nav-about": "About",
        "nav-projetos": "Projects",
        "nav-servicos": "Services",
        "nav-contato": "Contact",
        "hero-rotulo": "Python Developer | Systems, automation and data integration",
        "hero-linha": "I build Python systems and solutions that solve real problems, automate processes and connect different tools and systems. My work ranges from internal applications and API integrations to data processing, reports and management tools.",
        "hero-aberto": "Open to new opportunities.",
        "hero-cta-projetos": "See projects",
        "hero-cta-cv": "Download résumé",
        "sobre-foto-alt": "Photo of Italo Oliveira",
        "sobre-titulo": "About me",
        "sobre-p1": "I'm a software developer focused on Python. I connect ERPs, databases, APIs and internal tools, and deliver everything from web and desktop applications to scheduled automations, reports and dashboards.",
        "sobre-p2": "I like to understand the problem before the solution and to build tools that are useful, reliable and simple. I'm looking for new challenges in Python, systems, integration and data.",
        "sobre-onde": "What I work with",
        "sobre-maquina": "Data",
        "sobre-maquina-tec": "Python, SQL, Firebird and SQLite.",
        "sobre-escritorio": "Applications",
        "sobre-escritorio-tec": "Flask, Streamlit, PySide6, Electron, React and Flutter.",
        "sobre-bastidores": "Integration",
        "sobre-bastidores-tec": "REST APIs, Selenium, XML, EDI and OCR.",
        "sobre-infra": "Infra",
        "sobre-infra-tec": "Docker, Nginx, Redis and ESP32.",
        "proj-titulo": "Projects",
        "proj-intro": "Twelve real projects. In each one, something stopped being manual, slow or fragile.",
        "proj-1-nome": "ERP integration",
        "proj-1-uso": "Fetches purchase orders from the customer's API and generates import files for the partner system.",
        "proj-2-nome": "BI System",
        "proj-2-uso": "Dashboards for sales, targets, inventory and freight built on database data, with per-user access control.",
        "proj-3-nome": "TaskFlow (scheduler)",
        "proj-3-uso": "Custom task scheduler with error logging for fixing scripts.",
        "proj-4-nome": "Documents per customer",
        "proj-4-uso": "Generates each customer's packing list in the format they need to receive it.",
        "proj-5-nome": "ESP32 terminal",
        "proj-5-uso": "Integrates with an intranet system, sending production data.",
        "proj-6-nome": "Flutter customer service app",
        "proj-6-uso": "External customer service app with complaint logging and defect photos sent by email.",
        "proj-8-nome": "Invoice x work order check (OCR)",
        "proj-8-uso": "Reads the invoice and scanned work orders to allocate raw materials according to production, speeding up communication with the customer and production of the final product.",
        "proj-7-nome": "IT help desk",
        "proj-7-uso": "Kanban support board that measures response time for each person on the team.",
        "proj-9-nome": "LockTeams",
        "proj-9-uso": "Locks Teams with a password on shared computers, without locking all of Windows.",
        "proj-10-nome": "WhatsApp support",
        "proj-10-uso": "Answers the finance team's customers on WhatsApp with invoice and installment details.",
        "proj-11-nome": "Data API",
        "proj-11-uso": "Gives other systems secure access to database data and sends real-time alerts when a new invoice is issued.",
        "proj-12-nome": "Supplier registration by CNPJ",
        "proj-12-uso": "When an invoice arrives from a new supplier, it looks up the company's tax ID and pre-registers it automatically, so receiving never stalls.",
        "proj-em-uso": "In production",
        "proj-em-teste": "In testing",
        "proj-outros-titulo": "Also built",
        "proj-outros-1": "295 MB PDFs that now take 24 MB on the server.",
        "proj-outros-2": "Reports that land in the inbox on schedule, with no one building a spreadsheet.",
        "proj-outros-3": "Invoices from new suppliers no longer block receiving: registration happens from the tax ID.",
        "proj-outros-4": "Reports that land in the inbox on schedule, with no one building a spreadsheet.",
        "proj-outros-5": "Invoices from new suppliers no longer block receiving: registration happens from the tax ID.",
        "serv-titulo": "Services",
        "serv-intro": "What I can do for your business. Hover over or tap a service to see the projects that prove it.",
        "serv-centro": "Your business",
        "serv-provas": "Projects that prove it",
        "serv-1-rotulo": "Integrations",
        "serv-1-nome": "Systems and API integration",
        "serv-1-texto": "Systems that talk to each other: orders, invoices and records exchanged with no typing.",
        "serv-2-rotulo": "Automation",
        "serv-2-nome": "Process automation",
        "serv-2-texto": "Repetitive tasks handled by bots: documents, checks and customer replies.",
        "serv-3-rotulo": "Data and BI",
        "serv-3-nome": "Dashboards and data",
        "serv-3-texto": "Database data turned into dashboards for targets, inventory and freight, each person seeing what they may.",
        "serv-4-rotulo": "Web systems",
        "serv-4-nome": "Internal web systems",
        "serv-4-texto": "Web tools for the team: help desk, scheduled routines and control.",
        "serv-5-rotulo": "Apps",
        "serv-5-nome": "Desktop and mobile apps",
        "serv-5-texto": "Apps for phones and for Windows, built for the people who use them every day.",
        "serv-6-rotulo": "IoT",
        "serv-6-nome": "IoT on the shop floor",
        "serv-6-texto": "Devices on the shop floor sending production data straight to the system.",
        "serv-passos-titulo": "How I work",
        "serv-passo-1-nome": "Understand",
        "serv-passo-1-texto": "I talk to the people doing the work and map the process before writing any code.",
        "serv-passo-2-nome": "Plan",
        "serv-passo-2-texto": "I define the scope, the architecture and what will be delivered in each part.",
        "serv-passo-3-nome": "Build",
        "serv-passo-3-texto": "I build in small pieces, with an early first version in the hands of the people who will use it.",
        "serv-passo-4-nome": "Test",
        "serv-passo-4-texto": "Automated tests and validation with real users before going to production.",
        "serv-passo-5-nome": "Ship and support",
        "serv-passo-5-texto": "I put it in production, follow how it is used and adjust when the process changes.",
        "cont-titulo": "Let's talk.",
        "cont-frase": "If your team needs someone who takes manual work off people's plates, get in touch.",
        "cont-form-titulo": "New message",
        "cont-nome": "Name",
        "cont-de": "Your email",
        "cont-msg": "Message",
        "cont-enviar": "Send message",
        "cont-passo-1": "Preparing the message",
        "cont-passo-2": "Sending",
        "cont-passo-3": "Message sent. Thanks for reaching out!",
        "cont-falha": "Couldn't send right now. Try again or use your email app.",
        "cont-reserva": "Open in my email app",
        "cont-de-novo": "Write another message",
        "cont-ou": "Or straight to my email",
        "cont-erro-nome": "Tell me your name.",
        "cont-erro-email": "Enter a valid email.",
        "cont-erro-msg": "Write a message (at least 10 characters).",
        "cont-assunto": "Contact from portfolio",
        "cont-status": "[City/State], [remote, hybrid or on-site], [full-time employee or contractor], [start date]",
        "cont-escrever": "Send an email",
        "cont-copiar": "Copy email",
        "cont-copiado": "Email copied",
        "cont-copiar-falhou": "Couldn't copy. Select the address above.",
        "cont-cv": "Download résumé (PDF)",
        "cont-whatsapp": "Message on WhatsApp",
        "cont-linkedin": "View LinkedIn",
        "cont-github": "View GitHub",
        "cont-diagnostico": "Pick any project here: I'll show you the code and walk you through every decision in a technical conversation.",
        "rod-cargo": "Front-End Developer | Python Developer",
        "rod-topo": "Back to top",
        "proj-progresso": "Projects progress",
        "proj-seta-anterior": "Previous project",
        "proj-seta-proximo": "Next project",
        "proj-ponto": "Go to project"
    };
})();

// ======================================================================
// js/i18n.js
// ======================================================================
// Troca de idioma do site inteiro (PT/EN).
//   - O português é o texto que já está no HTML. Na primeira troca, ele é guardado para poder
//     voltar, então não existe um segundo HTML.
//   - O inglês vem de window.Portfolio.textosEN (js/i18n-en.js).
//   - data-translate="chave" troca o texto; data-translate-attr="alt:chave" troca um atributo.
// A escolha fica salva no navegador (localStorage 'idioma').
(function () {
    const EN = window.Portfolio.textosEN || {};
    const originais = new Map();   // elemento -> texto em português
    const atributos = new Map();   // "elemento|atributo" -> valor em português
    let idiomaAtual = 'pt-br';

    const meta = document.querySelector('meta[name="description"]');
    const tituloPT = document.title;
    const descricaoPT = meta ? meta.content : '';

    function guardarOriginais() {
        if (originais.size) return;
        document.querySelectorAll('[data-translate]').forEach((el) => originais.set(el, el.textContent));
        document.querySelectorAll('[data-translate-attr]').forEach((el) => {
            el.dataset.translateAttr.split(';').forEach((par) => {
                const [attr] = par.split(':');
                if (attr) atributos.set(el, Object.assign(atributos.get(el) || {}, { [attr.trim()]: el.getAttribute(attr.trim()) }));
            });
        });
    }

    // Devolve o texto de uma chave no idioma atual (usado também por outros scripts)
    function texto(chave, padraoPT) {
        return idiomaAtual === 'en' && EN[chave] ? EN[chave] : padraoPT;
    }

    function aplicar(idioma) {
        if (idioma !== 'en' && idioma !== 'pt-br') return; // ignora idioma desconhecido
        guardarOriginais();
        idiomaAtual = idioma;
        const ingles = idioma === 'en';

        // textContent (e nunca innerHTML): o texto entra como texto, sem virar código
        document.querySelectorAll('[data-translate]').forEach((el) => {
            const chave = el.dataset.translate;
            el.textContent = ingles && EN[chave] ? EN[chave] : originais.get(el);
        });
        document.querySelectorAll('[data-translate-attr]').forEach((el) => {
            const pt = atributos.get(el) || {};
            el.dataset.translateAttr.split(';').forEach((par) => {
                const [attr, chave] = par.split(':').map((x) => x && x.trim());
                if (!attr || !chave) return;
                el.setAttribute(attr, ingles && EN[chave] ? EN[chave] : pt[attr]);
            });
        });

        document.documentElement.lang = ingles ? 'en' : 'pt-BR';
        document.title = ingles ? EN._titulo : tituloPT;
        if (meta) meta.content = ingles ? EN._descricao : descricaoPT;
        document.querySelectorAll('.lang-btn').forEach((b) => {
            b.setAttribute('aria-pressed', String(b.dataset.lang === idioma));
        });
        try { localStorage.setItem('idioma', idioma); } catch (e) { /* sem localStorage: ignora */ }
    }

    window.Portfolio.i18n = { aplicar, texto, atual: () => idiomaAtual };

    document.querySelectorAll('.lang-btn').forEach((b) => {
        b.addEventListener('click', () => aplicar(b.dataset.lang));
    });

    let salvo = null;
    try { salvo = localStorage.getItem('idioma'); } catch (e) { /* ignora */ }
    if (salvo === 'en') aplicar('en');
})();

// ======================================================================
// nav-menu/menu.js
// ======================================================================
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

// ======================================================================
// contato/contato.js
// ======================================================================
// Contato:
//  - botão "Copiar e-mail": o endereço vem do próprio link #cont-email, então basta trocar o
//    e-mail no index.html;
//  - links do currículo: só aparecem se existir o arquivo assets/curriculo.pdf.
(function () {
    // ---------- Currículo ----------
    const linksCV = document.querySelectorAll('.link-cv');
    if (linksCV.length && window.location.protocol !== 'file:') {
        fetch('assets/curriculo.pdf', { method: 'HEAD', cache: 'no-cache' })
            .then((r) => { if (r.ok) linksCV.forEach((a) => { a.hidden = false; }); })
            .catch(() => { /* sem currículo: os links continuam escondidos */ });
    }

    // ---------- Copiar e-mail ----------
    const botao = document.getElementById('cont-copiar');
    const email = document.getElementById('cont-email');
    const aviso = document.getElementById('cont-aviso');
    if (!botao || !email || !aviso) return;

    const i18n = () => window.Portfolio.i18n;
    let timer = null;

    function avisar(chave, textoPT) {
        aviso.textContent = i18n() ? i18n().texto(chave, textoPT) : textoPT;
        clearTimeout(timer);
        timer = setTimeout(() => { aviso.textContent = ''; }, 2500);
    }

    // Plano B para navegadores sem a API de área de transferência (ou página sem https)
    function copiarAntigo(texto) {
        const campo = document.createElement('textarea');
        campo.value = texto;
        campo.setAttribute('readonly', '');
        campo.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(campo);
        campo.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        campo.remove();
        return ok;
    }

    botao.addEventListener('click', async () => {
        const texto = email.textContent.trim();
        let ok = false;
        if (navigator.clipboard && window.isSecureContext) {
            try { await navigator.clipboard.writeText(texto); ok = true; } catch (e) { ok = false; }
        }
        if (!ok) ok = copiarAntigo(texto);
        if (ok) avisar('cont-copiado', 'E-mail copiado');
        else avisar('cont-copiar-falhou', 'Não foi possível copiar. Selecione o endereço acima.');
    });
})();

// ---------- Formulário com envio animado ----------
// 1. Valida (obrigatórios, formato do e-mail, tamanho) e limpa caracteres de controle.
// 2. Animação: os dados (pontinhos de luz) saem dos campos e entram no envelope; a aba fecha e
//    o envelope voa pela linha pontilhada. O status mostra cada etapa.
// 3. Envia direto pelo Web3Forms, que entrega no e-mail do dono do site. Se o envio falhar
//    (sem rede, serviço fora), o formulário volta preenchido e oferece o app de e-mail.
(function () {
    const form = document.getElementById('cont-form');
    if (!form) return;
    const campos = {
        nome: form.querySelector('#cont-nome'),
        email: form.querySelector('#cont-de'),
        msg: form.querySelector('#cont-msg')
    };
    const voo = form.querySelector('.cont-voo');
    const rota = form.querySelector('.cont-rota path');
    const envelope = form.querySelector('.cont-envelope');
    const aba = form.querySelector('.cont-envelope-aba');
    const passos = [...form.querySelectorAll('.cont-passos li')];
    const resultado = form.querySelector('.cont-resultado');
    const deNovo = form.querySelector('#cont-de-novo');
    const destino = document.getElementById('cont-email');
    const armadilha = form.querySelector('.cont-armadilha');
    const falha = form.querySelector('.cont-falha');
    const reserva = form.querySelector('#cont-reserva');
    if (!campos.nome || !campos.email || !campos.msg || !voo || !rota || !envelope) return;

    const t = (chave, pt) => (window.Portfolio && window.Portfolio.i18n ? window.Portfolio.i18n.texto(chave, pt) : pt);
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));

    // ---------- Validação ----------
    const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
    const limpar = (v) => v.replace(CONTROLE, '').trim();
    const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

    function marcar(campo, chave, pt) {
        const erro = document.getElementById(campo.getAttribute('aria-describedby'));
        if (chave) {
            campo.setAttribute('aria-invalid', 'true');
            if (erro) erro.textContent = t(chave, pt);
        } else {
            campo.removeAttribute('aria-invalid');
            if (erro) erro.textContent = '';
        }
    }

    function validar() {
        const nome = limpar(campos.nome.value).replace(/\s+/g, ' ').slice(0, 80);
        const email = limpar(campos.email.value).slice(0, 120);
        const msg = limpar(campos.msg.value).slice(0, 2000);
        let primeiroErro = null;
        if (nome.length < 2) { marcar(campos.nome, 'cont-erro-nome', 'Diga o seu nome.'); primeiroErro = primeiroErro || campos.nome; } else marcar(campos.nome);
        if (!EMAIL.test(email)) { marcar(campos.email, 'cont-erro-email', 'Digite um e-mail válido.'); primeiroErro = primeiroErro || campos.email; } else marcar(campos.email);
        if (msg.length < 10) { marcar(campos.msg, 'cont-erro-msg', 'Escreva uma mensagem (pelo menos 10 caracteres).'); primeiroErro = primeiroErro || campos.msg; } else marcar(campos.msg);
        if (primeiroErro) { primeiroErro.focus(); return null; }
        return { nome, email, msg };
    }
    Object.values(campos).forEach((c) => c.addEventListener('input', () => {
        if (c.getAttribute('aria-invalid') === 'true') marcar(c);
    }));

    // ---------- Status ----------
    function passo(n) {
        passos.forEach((li, i) => {
            li.classList.toggle('feito', i < n - 1);
            li.classList.toggle('agora', i === n - 1);
        });
    }
    function tudoFeito() {
        passos.forEach((li) => { li.classList.remove('agora'); li.classList.add('feito'); });
    }

    // ---------- Animação ----------
    function centroDe(el) {
        const r = el.getBoundingClientRect(), v = voo.getBoundingClientRect();
        return { x: r.left + r.width / 2 - v.left, y: r.top + r.height / 2 - v.top };
    }

    async function dadosParaEnvelope() {
        const alvo = centroDe(envelope);
        const v = voo.getBoundingClientRect();
        const animacoes = [];
        Object.values(campos).forEach((campo, c) => {
            const r = campo.getBoundingClientRect();
            for (let i = 0; i < 7; i++) {
                const dado = document.createElement('span');
                dado.className = 'cont-dado';
                const x = r.left - v.left + 16 + Math.random() * Math.max(10, r.width * 0.6);
                const y = r.top - v.top + r.height / 2 + (Math.random() - 0.5) * r.height * 0.6;
                dado.style.left = x + 'px';
                dado.style.top = y + 'px';
                voo.appendChild(dado);
                const a = dado.animate([
                    { transform: 'translate(0,0) scale(0.4)', opacity: 0 },
                    { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.2 },
                    { transform: `translate(${alvo.x - x}px, ${alvo.y - y}px) scale(0.3)`, opacity: 0.2 }
                ], { duration: 750, delay: c * 140 + i * 45, easing: 'cubic-bezier(0.6, 0, 0.4, 1)', fill: 'forwards' });
                animacoes.push(a.finished.then(() => dado.remove()));
            }
        });
        envelope.animate([
            { transform: 'scale(0.5)', opacity: 0 },
            { transform: 'scale(1.08)', opacity: 1, offset: 0.7 },
            { transform: 'scale(1)', opacity: 1 }
        ], { duration: 600, easing: 'ease-out', fill: 'forwards' });
        if (aba) aba.animate([{ transform: 'scaleY(-1)' }, { transform: 'scaleY(-1)' }], { duration: 1, fill: 'forwards' });
        await Promise.all(animacoes);
    }

    async function fecharEVoar() {
        if (aba) await aba.animate([{ transform: 'scaleY(-1)' }, { transform: 'scaleY(1)' }],
            { duration: 320, easing: 'ease-in-out', fill: 'forwards' }).finished;
        // Pontos ao longo da linha (viewBox 600x200 esticado no tamanho real da .cont-rota)
        const caixa = rota.ownerSVGElement.getBoundingClientRect();
        const v = voo.getBoundingClientRect();
        const ex = caixa.width / 600, ey = caixa.height / 200;
        const total = rota.getTotalLength();
        const inicio = centroDe(envelope);
        const quadros = [];
        const N = 28;
        for (let i = 0; i <= N; i++) {
            const pt = rota.getPointAtLength((total * i) / N);
            const prox = rota.getPointAtLength(Math.min(total, (total * i) / N + 1));
            const x = caixa.left - v.left + pt.x * ex - inicio.x;
            const y = caixa.top - v.top + pt.y * ey - inicio.y;
            const ang = Math.atan2((prox.y - pt.y) * ey, (prox.x - pt.x) * ex) * 180 / Math.PI;
            quadros.push({
                transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg) scale(${(1 - i / N * 0.45).toFixed(2)})`,
                opacity: i > N - 3 ? 0 : 1
            });
        }
        // primeiro quadro: sai do lugar atual (centro) até o começo da linha
        quadros.unshift({ transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 });
        rota.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -120 }], { duration: 1600, easing: 'linear' });
        await envelope.animate(quadros, { duration: 1500, easing: 'cubic-bezier(0.5, 0, 0.4, 1)', fill: 'forwards' }).finished;
    }

    // ---------- Envio direto (Web3Forms) ----------
    // A chave de acesso é pública por natureza (identifica o formulário, não dá acesso à conta).
    const ENDERECO = 'https://api.web3forms.com/submit';
    const CHAVE = '784c52f0-4887-4472-9ffc-a02e5320437b';
    const LIMITE = 12000; // ms esperando o serviço antes de desistir

    // Devolve true só se o serviço confirmar o recebimento. Nada do que foi escrito vai para o console.
    async function enviar(dados) {
        const cancelar = new AbortController();
        const relogio = setTimeout(() => cancelar.abort(), LIMITE);
        try {
            const resposta = await fetch(ENDERECO, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    access_key: CHAVE,
                    subject: t('cont-assunto', 'Contato pelo portfólio') + ' - ' + dados.nome,
                    from_name: dados.nome,
                    name: dados.nome,
                    email: dados.email,
                    message: dados.msg
                }),
                signal: cancelar.signal
            });
            const corpo = await resposta.json();
            return resposta.ok && corpo.success === true;
        } catch (e) {
            return false;
        } finally {
            clearTimeout(relogio);
        }
    }

    // ---------- Reserva: abrir o e-mail de quem escreveu ----------
    function abrirEmail(dados) {
        const para = destino ? destino.getAttribute('href').replace(/^mailto:/i, '').split('?')[0] : '';
        const assunto = t('cont-assunto', 'Contato pelo portfólio') + ' - ' + dados.nome;
        const corpo = dados.msg + '\n\n' + dados.nome + '\n' + dados.email;
        const link = document.createElement('a');
        link.href = 'mailto:' + encodeURIComponent(para).replace('%40', '@') +
            '?subject=' + encodeURIComponent(assunto) + '&body=' + encodeURIComponent(corpo);
        link.click();
    }

    function recolherEnvelope() {
        envelope.getAnimations().forEach((a) => a.cancel());
        if (aba) aba.getAnimations().forEach((a) => a.cancel());
        passos.forEach((li) => li.classList.remove('agora', 'feito'));
    }

    let ocupado = false;
    let ultimosDados = null;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (ocupado) return;
        const dados = validar();
        if (!dados) return;
        if (armadilha && armadilha.checked) return; // robô de spam
        ocupado = true;
        ultimosDados = dados;
        if (falha) falha.hidden = true;
        form.classList.remove('enviado');
        form.classList.add('enviando');
        passo(1);
        const envio = enviar(dados); // vai em paralelo com a animação
        await dadosParaEnvelope();
        passo(2);
        await fecharEVoar();
        const ok = await envio;
        if (ok) {
            tudoFeito();
            await espera(350);
            form.classList.remove('enviando');
            form.classList.add('enviado');
            resultado.hidden = false;
        } else {
            // volta ao formulário, com tudo que a pessoa escreveu
            form.classList.remove('enviando');
            recolherEnvelope();
            if (falha) falha.hidden = false;
        }
        ocupado = false;
    });

    if (reserva) reserva.addEventListener('click', () => { if (ultimosDados) abrirEmail(ultimosDados); });

    if (deNovo) deNovo.addEventListener('click', () => {
        form.reset();
        form.classList.remove('enviado', 'enviando');
        resultado.hidden = true;
        recolherEnvelope();
        campos.nome.focus();
    });
})();

// ======================================================================
// js/animacoes.js
// ======================================================================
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

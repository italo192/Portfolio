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

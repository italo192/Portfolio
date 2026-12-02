// Desenha o código de barras de cada talão (e do rodapé) como um SVG pequeno, único para cada
// número (data-codigo). As larguras das barras saem dos dígitos, então o mesmo número sempre
// gera o mesmo desenho. A cor vem do CSS (currentColor).
(function () {
    function barras(codigo) {
        // Sequência de larguras (1 a 3) e espaços (1 a 2) a partir dos dígitos do código
        const digitos = String(codigo).replace(/\D/g, '').split('').map(Number);
        let semente = digitos.reduce((a, d) => a * 31 + d + 7, 17);
        const proximo = () => { semente = (semente * 1103515245 + 12345) % 2147483648; return semente / 2147483648; };

        const retangulos = [];
        let x = 0;
        // guarda de início
        retangulos.push([x, 1]); x += 2; retangulos.push([x, 1]); x += 3;
        for (let i = 0; i < 34; i++) {
            const largura = 1 + Math.floor(proximo() * 3);
            retangulos.push([x, largura]);
            x += largura + 1 + Math.floor(proximo() * 2);
        }
        // guarda de fim
        retangulos.push([x, 1]); x += 2; retangulos.push([x, 1]); x += 1;

        const rects = retangulos.map(([px, w]) => `<rect x="${px}" y="0" width="${w}" height="10"/>`).join('');
        return `<svg viewBox="0 0 ${x} 10" preserveAspectRatio="none" fill="currentColor" focusable="false">${rects}</svg>`;
    }

    document.querySelectorAll('.talao-barras[data-codigo]').forEach((el) => {
        el.innerHTML = barras(el.dataset.codigo);
    });

})();

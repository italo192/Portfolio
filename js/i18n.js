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

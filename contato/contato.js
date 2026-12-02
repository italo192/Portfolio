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
// 3. Sem servidor: abre o app de e-mail de quem escreveu, já com assunto e mensagem, para a
//    pessoa confirmar o envio. O texto final diz exatamente isso.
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

    // ---------- Abrir o e-mail de quem escreveu ----------
    function abrirEmail(dados) {
        const para = destino ? destino.getAttribute('href').replace(/^mailto:/i, '').split('?')[0] : '';
        const assunto = t('cont-assunto', 'Contato pelo portfólio') + ' - ' + dados.nome;
        const corpo = dados.msg + '\n\n' + dados.nome + '\n' + dados.email;
        const link = document.createElement('a');
        link.href = 'mailto:' + encodeURIComponent(para).replace('%40', '@') +
            '?subject=' + encodeURIComponent(assunto) + '&body=' + encodeURIComponent(corpo);
        link.click();
    }

    let ocupado = false;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (ocupado) return;
        const dados = validar();
        if (!dados) return;
        ocupado = true;
        form.classList.remove('enviado');
        form.classList.add('enviando');
        passo(1);
        await dadosParaEnvelope();
        passo(2);
        await fecharEVoar();
        tudoFeito();
        await espera(350);
        form.classList.remove('enviando');
        form.classList.add('enviado');
        resultado.hidden = false;
        abrirEmail(dados);
        ocupado = false;
    });

    if (deNovo) deNovo.addEventListener('click', () => {
        form.reset();
        form.classList.remove('enviado', 'enviando');
        resultado.hidden = true;
        passos.forEach((li) => li.classList.remove('agora', 'feito'));
        envelope.getAnimations().forEach((a) => a.cancel());
        if (aba) aba.getAnimations().forEach((a) => a.cancel());
        campos.nome.focus();
    });
})();

// Google Apps Script do formulário de contato do portfólio.
// Este arquivo NÃO é carregado pelo site: cole o conteúdo em script.google.com e publique
// como "App da Web" (Executar como: eu; Quem pode acessar: qualquer pessoa).
// Ele recebe a mensagem do formulário, valida e manda o e-mail pela sua conta Google.

const DESTINO = 'italooliveirascp@gmail.com';
const FUSO = 'America/Fortaleza';
const LIMITE_POR_HORA = 20; // trava contra abuso: acima disso, recusa até virar a hora

function doPost(e) {
  try {
    const bruto = (e && e.postData && e.postData.contents) || '';
    if (!bruto || bruto.length > 10000) return resposta(false);
    const dados = JSON.parse(bruto);
    if (dados.botcheck) return resposta(true); // robô de spam: finge que deu certo e não envia

    const nome = limpar(dados.name, 80).replace(/\s+/g, ' ');
    const email = limpar(dados.email, 120);
    const mensagem = limpar(dados.message, 2000);
    if (nome.length < 2 || !emailValido(email) || mensagem.length < 10) return resposta(false);
    if (!dentroDoLimite()) return resposta(false);

    const quando = Utilities.formatDate(new Date(), FUSO, "dd/MM/yyyy 'às' HH:mm");
    MailApp.sendEmail({
      to: DESTINO,
      replyTo: email, // "Responder" no Gmail já vai para quem escreveu
      name: 'Contato do portfólio',
      subject: 'Novo contato pelo portfólio: ' + nome,
      body: nome + ' (' + email + ') escreveu em ' + quando + ':\n\n' + mensagem,
      htmlBody: montarHtml(nome, email, mensagem, quando)
    });
    return resposta(true);
  } catch (erro) {
    return resposta(false); // sem detalhes para quem chamou
  }
}

function resposta(ok) {
  return ContentService.createTextOutput(JSON.stringify({ success: ok }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Tira caracteres de controle (mantém quebra de linha e tabulação), apara e limita o tamanho
function limpar(valor, maximo) {
  return String(typeof valor === 'string' ? valor : '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maximo);
}

// Um único endereço: sem espaço, vírgula, ponto e vírgula ou sinais de HTML
function emailValido(email) {
  return /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(email);
}

function dentroDoLimite() {
  const trava = LockService.getScriptLock();
  trava.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache();
    const chave = 'envios-' + Utilities.formatDate(new Date(), FUSO, 'yyyyMMddHH');
    const total = Number(cache.get(chave) || 0);
    if (total >= LIMITE_POR_HORA) return false;
    cache.put(chave, String(total + 1), 3600);
    return true;
  } finally {
    trava.releaseLock();
  }
}

// Tudo que veio do formulário passa por aqui antes de entrar no HTML
function escapar(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// E-mail em tabelas com estilo embutido (é o que os leitores de e-mail entendem)
function montarHtml(nome, email, mensagem, quando) {
  const primeiro = escapar(nome.split(' ')[0]);
  const texto = escapar(mensagem).replace(/\r?\n/g, '<br>');
  const responder = 'mailto:' + encodeURIComponent(email).replace('%40', '@') +
    '?subject=' + encodeURIComponent('Re: seu contato pelo meu portfólio');
  const fonte = "font-family:Arial,Helvetica,sans-serif;";

  return '' +
    '<div style="margin:0;padding:32px 12px;background:#05080b;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#0a0e12;border:1px solid #22303c;border-radius:14px;overflow:hidden;">' +
      '<tr><td style="height:4px;background:#38d6ff;font-size:0;line-height:0;">&nbsp;</td></tr>' +
      '<tr><td style="padding:28px 32px 8px;' + fonte + '">' +
        '<div style="color:#38d6ff;font-size:12px;letter-spacing:3px;font-weight:bold;">PORTFÓLIO</div>' +
        '<div style="color:#e8eef3;font-size:28px;line-height:1.2;font-weight:bold;padding-top:10px;">Novo contato de ' + primeiro + '</div>' +
        '<div style="color:#9aa7b2;font-size:13px;padding-top:6px;">' + escapar(quando) + '</div>' +
      '</td></tr>' +
      '<tr><td style="padding:20px 32px 0;' + fonte + '">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px dashed #22303c;">' +
          '<tr><td width="90" style="padding:14px 0;border-bottom:1px dashed #22303c;color:#9aa7b2;font-size:13px;' + fonte + '">Nome</td>' +
              '<td style="padding:14px 0;border-bottom:1px dashed #22303c;color:#e8eef3;font-size:16px;' + fonte + '">' + escapar(nome) + '</td></tr>' +
          '<tr><td width="90" style="padding:14px 0;border-bottom:1px dashed #22303c;color:#9aa7b2;font-size:13px;' + fonte + '">E-mail</td>' +
              '<td style="padding:14px 0;border-bottom:1px dashed #22303c;font-size:16px;word-break:break-all;' + fonte + '"><a href="' + escapar(responder) + '" style="color:#38d6ff;text-decoration:none;">' + escapar(email) + '</a></td></tr>' +
        '</table>' +
      '</td></tr>' +
      '<tr><td style="padding:24px 32px 0;' + fonte + '">' +
        '<div style="color:#9aa7b2;font-size:13px;padding-bottom:10px;">Mensagem</div>' +
        '<div style="background:#000000;border-left:3px solid #38d6ff;border-radius:6px;padding:18px 20px;color:#e8eef3;font-size:16px;line-height:1.6;word-break:break-word;">' + texto + '</div>' +
      '</td></tr>' +
      '<tr><td style="padding:28px 32px 32px;' + fonte + '">' +
        '<a href="' + escapar(responder) + '" style="display:inline-block;background:#38d6ff;color:#000000;font-size:15px;font-weight:bold;text-decoration:none;padding:14px 28px;border-radius:6px;">Responder ' + primeiro + '</a>' +
      '</td></tr>' +
      '<tr><td style="padding:16px 32px;border-top:1px solid #22303c;color:#6f7c88;font-size:12px;' + fonte + '">Enviado pelo formulário de contato do seu portfólio.</td></tr>' +
    '</table>' +
    '</div>';
}

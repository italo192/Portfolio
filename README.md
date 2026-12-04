# Portfólio — Italo Oliveira

Site pessoal em HTML, CSS e JavaScript, sem framework nem etapa de build.

## Estrutura

| Arquivo | O que tem |
| --- | --- |
| `index.html` | A página inteira (textos em português) |
| `style.css` | Todos os estilos: base, menu, apresentação, sobre mim, projetos, serviços, contato, rodapé e animações |
| `script.js` | Todo o JavaScript, exceto as animações: efeito de rolagem, lanterna, carrossel, mapa de serviços, formulário, menu e tradução PT/EN (os textos em inglês ficam aqui) |
| `animacoes.js` | Animações com GSAP (carregado por último, depois do GSAP da CDN) |
| `assets/` | Imagens (foto, robô e imagem de compartilhamento) |
| `favicon.svg` | Ícone da aba |
| `email.gs` | Código do Google Apps Script que envia o e-mail do contato |

## Como ver

Abra o `index.html` com um servidor local (por exemplo, a extensão Live Server do VS Code ou `python -m http.server`).

## Formulário de contato

Envia para um App da Web do Google Apps Script, que manda o e-mail pela conta Google do dono do site. O código está em `email.gs` (o site não o carrega). Ao mudar o `email.gs`, cole de novo em script.google.com e use **Implantar → Gerenciar implantações → editar → Nova versão**, que mantém o mesmo endereço.

## Ao editar

- Texto em português: `index.html`. Texto em inglês: o bloco `textosEN` dentro do `script.js`.
- Depois de mudar `style.css`, `script.js` ou `animacoes.js`, aumente o número `?v=` no `index.html` para o navegador não usar a cópia antiga.
- Currículo: coloque o arquivo em `assets/curriculo.pdf` e o botão de download aparece sozinho.

## Falta preencher

LinkedIn, GitHub e WhatsApp da seção Contato; links de LinkedIn e GitHub do rodapé; status (cidade, modelo de trabalho, disponibilidade).

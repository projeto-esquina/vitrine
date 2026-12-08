# Vitrine · Protótipo

> **O comércio local nunca teve tanta visibilidade.**
> A IA que transforma uma foto em vitrine e marketing prontos, e o mapa que liga quem vende a quem mora perto.

O comerciante ou autônomo fotografa o que vende (ou manda um áudio), a IA cria a vitrine dele com catálogo, preços, post e story, e a vitrine aparece no mapa do bairro. O morador busca "eletricista hoje", vê as avaliações de vizinhos e chama direto no WhatsApp.

Projeto da disciplina **ESMA002-23 · Inovações para Engenharia** da **UFABC**, para a **Feira EI2026** (9 de dezembro).

---

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | O site inteiro num arquivo só (HTML, CSS e JavaScript). Funciona no PC e no navegador do celular |
| `api/gerar-pagina.js` | Manda as fotos ao Claude Sonnet. A chave da API fica só na Vercel |
| `api/publicar.js`, `api/vitrines.js`, `api/apagar.js` | Gravam e listam as vitrines no Supabase, e tiram do mapa (moderação com senha) |
| `supabase.sql` | Cria a tabela e a pasta de fotos no Supabase |
| `vercel.json` | Dá até 60 segundos para a IA responder |
| `LEIA-ME.md` | Passo a passo para publicar na Vercel |
| `vitrine-contexto.md` | Playbook do projeto: problema, solução, planos, identidade visual, telas, feira, tecnologia, custos e cronograma |

## Como abrir
- **Com IA de verdade:** publique na Vercel seguindo o `LEIA-ME.md` (precisa da variável `ANTHROPIC_API_KEY`).
- **Só para ver:** abra o `index.html` no navegador. A IA roda no modo demonstração.

## O que tem
- **Página inicial:** abertura ilustrada (dia ou noite), o problema dos dois lados, números com fonte, por que funciona, antes e depois, como funciona, planos (Básico, Pro e Premium), confiança, depoimentos, demonstração no estande e perguntas frequentes.
- **Criar minha vitrine:** fotos ou áudio, IA que lê o texto da foto, vitrine, story e post prontos.
- **Mapa do bairro:** busca, resultados por distância, WhatsApp, agendamento com assistente e avaliação.
- **Telão da feira:** mapa para projetor, contador e QR code.
- **Painel Pro:** estatísticas de exemplo.
- **Tema claro (padrão) e escuro.**

## O que é real e o que é simulado

| Função | Situação |
|---|---|
| IA que monta a vitrine | Real quando hospedado na Vercel com a chave, ou aberto pelo Claude. Sem isso, modo demonstração |
| Story e post | Reais, gerados como imagem no navegador |
| Busca | Real, com interpretação simples de palavras |
| Mapa | Real (OpenStreetMap), com o endereço do cadastro e distâncias reais |
| Vitrines criadas | Com o Supabase ligado, aparecem para todo mundo no mapa e no telão. Sem ele, ficam só no navegador de quem criou |
| Áudio | Real: transcrição pelo navegador |
| Painel Pro | Dados de exemplo, sinalizados na tela |
| Conta | E-mail e senha (Supabase); sem servidor, modo demonstração. Google opcional |
| Pagamento | Ainda não existe |

## Versões
- **v5.1 (08/12/2026):** **áudio de verdade** em "Criar minha vitrine": o microfone usa o reconhecimento de voz do navegador (pt-BR; Chrome no computador e no Android, Safari no iPhone) e o texto falado entra depois do que já estava escrito. Sem suporte, o botão explica como usar o microfone do teclado. Antes, o botão só simulava e trocava o texto por uma frase de exemplo.
- **v5.0 (08/12/2026):** **modo admin dentro do app**: selo "Modo admin" no topo para quem é admin (ADMIN_EMAILS, ou senha do grupo no #admin nesta aba); na vitrine aberta, barra com Editar vitrine (qualquer vitrine, salvo pelo `/api/admin`), Ver denúncias e Tirar do mapa; o selo abre o painel ou esconde os controles. v4.9: app mais focado (Telão fora da navegação, "Perto de você", mapa no celular com a busca à mão, cartões mais limpos).
- **v4.8 (08/12/2026):** a página "Sobre o projeto" vira a página de entrada (com a faixa de profissões), e `#sobre` abre a mesma página, também para quem está logado. **Telão só exibe:** mapa, contador, QR code e últimas vitrines; a moderação, as denúncias, a ouvidoria e o link do QR code foram para o **Painel admin** (abas "Denúncias e ouvidoria" e "Telão"), com login de admin; a rota `api/ouvidoria.js` saiu. Agendamento com os dias e horários do expediente de cada vitrine. Favoritos salvos na conta.
- **v4.7 (08/12/2026):** nova página de entrada: abertura escura com "Quem faz, aparece. Quem procura, encontra.", faixa de profissões, como funciona em 4 blocos, os dois públicos, números do IBGE e do Sebrae, confiança, planos, faixa da Feira EI2026 (some depois do dia 10) e chamada final. Menu escuro e translúcido na abertura. Rodapé novo, igual em todas as telas (menos o Telão), com Instagram e o selo da UFABC (`ufabc.svg`).
- **v4.6 (08/12/2026):** travas de segurança no servidor: gerar vitrine com a IA e publicar exigem conta (com limite por conta); avaliar exige conta, vale uma por conta e o dono não avalia a própria vitrine; denúncia continua aberta a visitantes, mas só tira a vitrine do mapa sozinha com 3 contas diferentes vindas de pelo menos 2 conexões (as de visitante vão para a fila do grupo).
- **v4.5 (08/12/2026):** **mapa real** (OpenStreetMap, via Leaflet) no Mapa do bairro, no Telão e na escolha de onde a vitrine atende: o endereço do cadastro vira ponto no mapa (Nominatim), a vitrine aparece numa área aproximada (90 a 170 m do endereço, nunca a casa), o "você" é o endereço da conta, a UFABC ou a localização do aparelho (botão "Perto de mim"), e as distâncias são reais. Vitrines antigas ganham coordenadas em volta da UFABC. **Busca nova:** nome, itens, categoria com sinônimos, bairro, plural, acento e erro de digitação, preço ("até R$ 50", "50 reais"), "hoje", "aberto agora", "perto", "barato" e "vai até em casa". Botões "Postar story" e "Postar no feed" (no celular, abrem a janela de compartilhar).
- **v4.4 (07/12/2026):** **Painel admin** (`#admin`): contas por perfil e plano, receita simulada, vitrines no mapa, denúncias abertas, lista de contas (busca e filtros, trocar plano, excluir conta, uso de vitrines no mês) e lista de vitrines (tirar do mapa ou devolver). Acesso pela variável `ADMIN_EMAILS` (ou, sem ela, conta + senha do grupo); link em Minha conta e no Telão. "Minha conta" reorganizada: perfil e endereço, plano e vitrines em seções, uma ação principal e as saídas embaixo.
- **v4.3 (07/12/2026):** no cadastro a pessoa diz como vai usar o Vitrine (cliente, profissional ou os dois) e informa CEP e endereço (a rua preenche sozinha pelo ViaCEP); a casa do app, Minha conta e o cadastro se adaptam ao perfil (cliente não vê plano, vitrines, painel nem fiado; ao tentar criar vitrine, recebe o convite para virar "os dois"); contas antigas aparecem com o aviso "Complete seu cadastro"; o endereço da conta não aparece para ninguém (Política de privacidade atualizada). Favicon, Instagram @app_vitrine nos rodapés, rodapés centralizados e fim da barra de rolagem horizontal no plano Premium.
- **v4.2 (04/12/2026):** Política de privacidade (#privacidade) e Termos de uso (#termos), com links no rodapé, no cadastro (caixa obrigatória "Tenho 18 anos ou mais e concordo…"), na tela Criar e no mural. Pedidos sobre dados vão pela Ouvidoria, opção "Meus dados (LGPD)".
- **v4.1 (02/12/2026):** setas para rolar os filtros (e rolagem com a roda do mouse); "Ordenar" fora da linha que rola; logos gerados por negócio (cor e símbolo da categoria, refinados pelo que foi descrito: pizza, barbearia, pão, hortifrúti…) nos avatares, pinos, capas sem foto, story e post; campo de endereço ou ponto de referência, com "Abrir no mapa" e a opção "Também vou até o cliente".
- **v4.0 (02/12/2026):** favoritos, compartilhar (link direto ?v=), filtros à vista (aberto agora, atende hoje, com oferta, aceita fiado, favoritos, categorias, ordenar), vistos recentemente, busca vazia com sugestões; horário e "aberto agora", formas de pagamento, fiado; mural "Preciso de…"; gerenciar vitrine (fechado hoje / férias, oferta do dia no Pro, baixar story e post, cartaz com QR para imprimir, editar, tirar do mapa com Desfazer); caderninho de fiado (só no aparelho; 5/20/ilimitado por plano); resposta do comerciante às avaliações; 9 categorias novas (lanches, festas, saúde, babá e cuidador, fretes, mecânica, celular e informática, pedreiro e reformas, documentos); perguntas do agendamento com botões, por plano (Básico: serviço/dia/horário; Pro: + categoria; Premium: + IA); unidade no preço; medidor de vitrine completa; aviso antes de sair com coisa preenchida; Desfazer; letra maior (A+); instalar na tela inicial; aviso sem conexão.
- **v3.14 (02/12/2026):** quando a IA não roda, o resultado vira "Rascunho pronto, sem a IA", com um aviso amarelo explicando o motivo (e o detalhe do erro do servidor) e o botão "Tentar de novo com a IA"; o selo "feito pela IA" só aparece quando a IA leu de verdade. A tela Criar volta limpa ao sair dela, ao entrar ou sair da conta e ao recarregar; uma geração em andamento é descartada se a pessoa sair. Cardápio em fundo escuro também é reconhecido como papel.
- **v3.13 (02/12/2026):** WhatsApp formatado enquanto digita, no padrão (11) 98888-1234, com aviso de número incompleto; nova categoria "Mercadinho e mercearia"; panfletos e encartes: a IA escolhe 3 a 5 ofertas com o preço do panfleto, fotos vão com mais resolução (1500 px) e a resposta da IA tem mais folga (antes, um panfleto cheio de texto cortava a resposta e o site caía no modo demonstração); panfleto colorido não vira capa.
- **v3.11 (01/12/2026):** contas com e-mail e senha; nova tela de entrada com cara de app (criar conta, entrar, planos e modo visitante); criar vitrine, agendar, avaliar e painel pedem conta; casa do app para quem entrou; a página antiga virou "Sobre o projeto" (#sobre). Cada plano tem seu destaque: ao escolher, aparece o que ele libera com uma prévia animada (pino no mapa, gráfico do painel, conversa do chatbot), e a casa do app mostra o plano da conta. Recursos por plano: Básico 3 vitrines/mês; Pro 5/mês e painel; Premium ilimitado, destaque no mapa e agendamento com perguntas da IA. Upgrade simulado libera na hora.
- **v3.10 (27/11/2026):** foto de papel/cardápio não vira mais capa: a IA (ou o celular) identifica o tipo de cada foto e o comerciante escolhe a capa na revisão.
- **v3.9 (27/11/2026):** checagem contra golpes ao publicar (base de 15 padrões + IA), vitrine suspeita vai para análise com protocolo, dicas de segurança no contato.
- **v3.8 (27/11/2026):** área "Avaliações dos vizinhos" em cada vitrine (média, distribuição, lista e formulário), gravada no banco, com selo de contato pelo app.
- **v3.7 (27/11/2026):** denúncias de vitrines e Ouvidoria, com protocolo; 3 denúncias tiram a vitrine do mapa; moderação pelo telão.
- **v3.6 (24/11/2026):** vitrines sem WhatsApp (e exemplos, sem número do estande) fazem o agendamento com simulação marcada, mostrando a mensagem como chegaria ao comerciante.
- **v3.5 (24/11/2026):** com `WHATSAPP_ESTANDE`, pedidos de demonstração chegam de verdade no celular do estande; vitrine sem WhatsApp não simula mais resposta.
- **v3.4 (24/11/2026):** login com Google opcional (Supabase Auth), "Minhas vitrines" e o dono pode tirar a própria vitrine do mapa.
- **v3.3 (24/11/2026):** planos definidos (Básico grátis, Pro R$ 14,90, Premium R$ 49,90) e **assistente de agendamento** em cada vitrine, com perguntas criadas pela IA e pedido entregue no WhatsApp do comerciante.
- **v3.2 (17/11/2026):** novo slogan "O comércio local nunca teve tanta visibilidade" (antes "Seu bairro inteiro numa vitrine").
- **v3.1 (15/11/2026):** site no ar em https://vitrine-ufabc-ieng.vercel.app/ (padrão do QR code); vitrines compartilhadas pelo Supabase, telão atualizando a cada 10 s e moderação com senha.
- **v3 (14/11/2026):** textos e seções alinhados ao resumo final e ao vídeo-pitch: slogan "Seu bairro inteiro numa vitrine", problema com a lista de ofícios, nova seção "Por que funciona", "Como funciona" nos passos do pitch, plano **Destaque no bairro**, faixa "Teste o app Vitrine na feira, em um minuto" e perguntas frequentes revisadas. IA de verdade com o Claude Sonnet pela Vercel.
- **v2:** nome **Vitrine** (antes Esquina), logo pino-loja turquesa, paleta "Águas turquesa", tema claro como padrão.
- **v1:** primeira versão do protótipo, com o nome Esquina.

Detalhes no [`vitrine-contexto.md`](vitrine-contexto.md).

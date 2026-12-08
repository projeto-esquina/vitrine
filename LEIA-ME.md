# Vitrine · publicar na Vercel

```
vitrine-site/
├── index.html             ← o site
├── vercel.json            ← dá até 60 s para a IA responder
├── supabase.sql           ← cria o banco no Supabase (colar uma vez no SQL Editor)
└── api/
    ├── gerar-pagina.js    ← manda as fotos ao Claude Sonnet (usa ANTHROPIC_API_KEY)
    ├── publicar.js        ← grava a vitrine nova no Supabase
    ├── vitrines.js        ← devolve as vitrines publicadas para o mapa e o telão
    ├── apagar.js          ← tira uma vitrine do mapa (moderação com senha, ou o próprio dono logado)
    ├── config.js          ← entrega ao navegador os dados públicos (contas, número do estande)
    ├── minhas.js          ← "Minhas vitrines" de quem entrou na conta (e, ao trocar de plano, atualiza o plano das vitrines)
    ├── admin.js           ← painel admin (contas, planos, vitrines)
    ├── editar.js          ← o dono edita a vitrine publicada (horário, fechado hoje, oferta do dia)
    ├── pedidos.js         ← mural "Preciso de…"
    ├── denunciar.js       ← recebe denúncias de vitrines e mensagens da Ouvidoria (com protocolo)
    ├── avaliacoes.js      ← avaliações dos vizinhos (ler e enviar; 1 por pessoa por vitrine)
    ├── _golpes.js         ← base de padrões de golpe (checagem de risco e IA)
    └── _supabase.js       ← peças comuns (não vira endereço)
```

Sem as variáveis do Supabase, o site continua funcionando como antes: cada vitrine fica só no celular de quem criou.
Com elas, toda vitrine publicada aparece no mapa e no telão de todo mundo em até 10 segundos.

## Variáveis na Vercel (Settings → Environment Variables)

| Nome | Valor | Para quê |
|---|---|---|
| `ANTHROPIC_API_KEY` | chave `sk-ant-…` (platform.claude.com → API Keys) | IA que lê as fotos |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | Endereço do banco |
| `SUPABASE_SECRET_KEY` | chave secreta `sb_secret_…` (ou a antiga `service_role`) | Acesso do servidor ao banco |
| `MODERACAO_SENHA` | uma senha do grupo, com 6 caracteres ou mais | Tirar vitrines do mapa pelo telão |
| `SUPABASE_PUBLISHABLE_KEY` | chave pública `sb_publishable_…` (ou a antiga `anon`) | Contas com e-mail e senha. Essa chave é feita para ficar no navegador. Sem ela, o site fica em modo demonstração |
| `WHATSAPP_ESTANDE` | número do celular do estande, com DDD (ex.: `11987654321`) | **Feira:** pedidos das vitrines de exemplo e das vitrines sem WhatsApp próprio chegam de verdade nesse celular, marcados como "[Demonstração na feira · vitrine …]" |

Depois de criar ou mudar variáveis: **Deployments → ⋯ no último → Redeploy**.

Nunca coloque essas chaves no GitHub, no `index.html` ou no grupo do WhatsApp.

## Ligar o Supabase (uma vez)

1. Em supabase.com, entre com o GitHub → **New project** → nome `vitrine`, região **South America (São Paulo)**. Guarde a senha do banco.
2. No projeto, abra **SQL Editor → New query**, cole o conteúdo de `supabase.sql` e clique em **Run**. Deve aparecer "Success".
3. Pegue o endereço e a chave em **Project Settings**:
   - **Project URL** (em *Data API*, ou no botão **Connect**) → vira `SUPABASE_URL`;
   - **Secret key** (em *API Keys*, clique em revelar e copie) → vira `SUPABASE_SECRET_KEY`.
4. Na Vercel, cadastre `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e `MODERACAO_SENHA`, e faça **Redeploy**.

## Testar

1. Abra `https://<seu-site>/api/vitrines` no navegador. Deve aparecer `{"vitrines":[]}`.
   - `{"erro":"Supabase ainda não configurado"}` → faltam variáveis ou o Redeploy.
   - `{"erro":"Não consegui ler o banco"}` → veja **Logs** na Vercel (chave errada ou SQL não rodado).
2. Abra o **Telão** no computador.
3. No celular, crie e publique uma vitrine. Em até 10 segundos ela aparece no telão.
4. No telão, clique em **Moderar vitrines**, digite a senha e teste **Tirar do mapa**.

## Limites e proteções

- IA: até 3 fotos, frase de até 500 caracteres, ~15 pedidos por pessoa a cada 10 minutos.
- Publicar: ~10 vitrines por pessoa a cada 10 minutos; fotos até ~1 MB; textos com tamanho máximo.
- A moderação não apaga do banco: marca a vitrine como `oculta`. Para voltar, mude `oculta` para `false` no **Table Editor** do Supabase.
- O Supabase grátis **pausa após 7 dias sem uso**: abra o site na véspera e no dia da feira.
- Defina um **teto de gasto** na Anthropic. Cada vitrine com IA custa ~US$ 0,02.

## Checagem contra golpes (IA + base de padrões)

Não precisa de configuração nova.

- **Base de padrões:** 15 padrões de golpe (pagamento integral adiantado, chave Pix/CPF na vitrine, link externo, outro canal, pedido de senha ou código, dinheiro fácil, empréstimo, taxa antecipada, órgão oficial, sorteio, urgência, eletrônico barato, ilegal, promessa impossível, sinal em encomenda) + preço típico por categoria. Fica em `api/_golpes.js` e, igual, na constante `GOLPES` do `index.html`: ao mudar um, mude o outro.
- **Na revisão da vitrine:** o painel **"Checagem de segurança"** mostra o resultado (verde, atenção ou análise), com o motivo e o trecho. Editar o texto refaz a checagem na hora.
- **Com a IA:** os padrões mais parecidos com a frase vão junto no pedido ao Sonnet (a "recuperação" do RAG). Ela devolve os padrões que reconheceu, com o trecho, inclusive casos que as regras não pegam ("só no zap do meu primo"). Esses aparecem como "apontado pela IA".
- **Risco alto:** a vitrine **não entra no mapa**. O servidor refaz a checagem (não confia no navegador), grava a vitrine como oculta e abre uma manifestação na fila do grupo, com protocolo. O grupo decide em **Painel admin → Denúncias e ouvidoria** (botão **Devolver ao mapa**).
- **Dica de segurança:** no agendamento e no "Chamar no WhatsApp", conforme o tipo de negócio (serviço em casa, encomenda, bazar, aulas).

## Avaliações dos vizinhos

**Ligar (uma vez):** no **SQL Editor** do Supabase, rode o **bloco 6** do `supabase.sql` (tabela `avaliacoes`).

- Cada vitrine aberta tem a área **"Avaliações dos vizinhos"**: nota média, total, barras de 5 a 1 estrela, as avaliações mais recentes e o formulário para avaliar.
- Na lista do mapa, a nota ("★ 4,9 · 23 vizinhos") é um atalho direto para essa área.
- Uma avaliação por pessoa por vitrine (o servidor guarda só o resumo do IP). Quem chamou no WhatsApp ou agendou pelo app ganha o selo **"✓ contato pelo app"**. No protótipo esse selo é marcado pelo próprio navegador, não é uma prova.
- Vitrines de exemplo mostram avaliações fictícias, sinalizadas na tela.

## Denúncias e Ouvidoria

**Ligar (uma vez):** no Supabase, **SQL Editor**, rode o **bloco 5** do `supabase.sql` (tabela `manifestacoes`). Não precisa de variável nova: usa a `MODERACAO_SENHA`.

**Como funciona:**
- Cada vitrine tem o link **"Denunciar esta vitrine"**, com 6 motivos (golpe, impróprio, enganoso, ilegal, dados de terceiros, outro), texto e contato opcionais.
- **Ouvidoria** (rodapé, seção de confiança e FAQ): reclamação, sugestão, elogio, pedido sobre dados pessoais (LGPD) ou denúncia geral.
- Toda mensagem recebe um **protocolo** (`VT-AAMMDD-XXXXX`).
- **3 denúncias abertas de pessoas diferentes** tiram a vitrine do mapa sozinhas. O IP nunca é guardado: só um resumo (hash) para contar pessoas diferentes.
- **Moderação:** no **Painel admin → Denúncias e ouvidoria**, digite a senha e clique em **Carregar** (Denúncias e ouvidoria). Dá para marcar como **Resolvida**, **Arquivar**, **Reabrir** e **Devolver ao mapa** (devolve a vitrine e arquiva as denúncias dela).
- Sem o banco, o site mostra o protocolo como demonstração e a mensagem fica só no navegador.

## Fotos com muito texto (panfleto, encarte, cardápio)

- A IA lê só as ofertas em destaque (3 a 5 itens) e não copia o panfleto inteiro.
- As fotos vão com até 1500 px no lado maior, para dar para ler preço pequeno.
- Se a resposta da IA vier cortada, o site mostra "Modo demonstração" e o log da Vercel diz `JSON da IA inválido max_tokens`.
- Fora do site publicado (arquivo no computador), a foto **não é lida**. O resultado aparece como "Rascunho pronto, sem a IA", com um aviso amarelo: nome e itens são exemplos tirados da frase, não da foto.
- Se no site publicado aparecer o aviso amarelo, ele mostra o motivo e o detalhe do erro (ex.: "Falta configurar ANTHROPIC_API_KEY na Vercel").

## Novidades da v4 (o que configurar)

- **SQL:** rode o `supabase.sql` inteiro de novo no SQL Editor (pode repetir). Ele cria o bloco **7** (tabela `pedidos`, do mural "Preciso de…") e o bloco **8** (resposta às avaliações). Sem eles o site funciona, mas o mural e as respostas ficam só no aparelho.
- **Arquivos novos na raiz:** `manifest.webmanifest`, `sw.js` e os ícones `icone-*.png` (para instalar na tela inicial). Suba junto com o resto.
- **Rotas novas:** `api/editar.js` (o dono edita a vitrine, fechado hoje, oferta do dia) e `api/pedidos.js` (mural).
- **Caderninho de fiado:** fica só no celular de quem anota (localStorage). Nada vai para o servidor.

## Contas (e-mail e senha)

Sem conta, a pessoa vê só a tela de entrada: **Criar conta grátis**, **Já tenho conta**, os planos e **Só quero dar uma olhada no mapa** (modo visitante). O visitante vê o mapa e as vitrines e pode chamar no WhatsApp ou denunciar. **Criar vitrine, agendar, avaliar e o painel pedem conta.** Quem entra vê a "casa" do app: criar vitrine, mapa, minhas vitrines, painel e telão.

**1. Supabase · e-mail e senha** (uns 2 minutos)
1. **Authentication → Sign In / Providers → Email**: confirme que está ligado (normalmente já vem).
2. No mesmo lugar, **desligue "Confirm email"**. O e-mail grátis do Supabase manda poucas mensagens por hora; com a confirmação ligada, o visitante da feira fica esperando um e-mail que pode não chegar.
3. Confira que **Allow new users to sign up** está ligado.
4. Em **Authentication → URL Configuration**: **Site URL** `https://vitrine-ufabc-ieng.vercel.app` e, em **Redirect URLs**, `https://vitrine-ufabc-ieng.vercel.app/**`.
5. No **SQL Editor**, rode o bloco **4** do `supabase.sql` (coluna `dono_id`), se ainda não rodou.

**2. Vercel**
`SUPABASE_PUBLISHABLE_KEY` com a **Publishable key** (Supabase → Project Settings → API Keys) e Redeploy. Se já existe, não precisa mexer.

**3. Testar**
`/api/config` deve mostrar o endereço do Supabase. No site: **Criar conta grátis → nome, e-mail, senha e plano → entra direto na casa do app**, com as iniciais no topo. A conta aparece em Supabase → **Authentication → Users**. Publique uma vitrine e confira em **Minhas vitrines**.

**Modo demonstração.** Aberto como arquivo no computador, na prévia, ou sem `SUPABASE_PUBLISHABLE_KEY`, o site entra em modo demonstração: qualquer e-mail e senha entram, a senha não é guardada e a conta fica só naquele aparelho (aviso na tela).

**Plano.** Fica guardado na conta (`user_metadata.plano`) e dá para trocar em **Minhas vitrines**. No protótipo nada é cobrado; num produto de verdade o plano viria do pagamento, conferido no servidor.

### O que cada plano libera

| Recurso | Básico | Pro | Premium |
|---|---|---|---|
| Vitrines por mês | 3 | 5 | ilimitadas |
| Painel (visitas e contatos) | bloqueado, com botão de upgrade | ✓ | ✓ |
| Destaque no mapa (primeiro na lista, selo "★ Destaque", pino com borda dourada) | | | ✓ |
| Agendamento | serviço, dia e horário | serviço, dia e horário | + perguntas personalizadas pela IA ("Assistente com IA") |

- O plano fica na conta e é gravado em cada vitrine publicada (`dados.plano`), pelo servidor, a partir da conta, e não do que o navegador manda.
- O limite de vitrines é conferido no site e no `/api/publicar` (conta as vitrines da conta no mês, horário de Brasília).
- Ao trocar de plano, `/api/minhas` (POST) atualiza o plano das vitrines da conta e os recursos liberam na hora. Não precisa de SQL novo, mas o bloco **4** (`dono_id`) é necessário.
- No modo demonstração, a contagem de vitrines é por aparelho.
- Nas vitrines de exemplo: Zé Elétrica e Unhas da Lu são Premium; Bolos da Tê e Marmita da Cida são Pro.

**Na feira:** saia da conta nos celulares do estande entre uma demonstração e outra (**iniciais no topo → Sair da conta**). "Esqueci a senha" não está ligado: a tela pede para falar com a equipe.

| Mensagem na tela | Causa |
|---|---|
| "E-mail ou senha errados." | Senha errada ou conta inexistente |
| "Falta confirmar o e-mail" / "Falta só confirmar" | "Confirm email" ainda está ligado no Supabase |
| "O Supabase chegou no limite de e-mails de confirmação" | Idem: desligue "Confirm email" |
| "Cadastro desligado no Supabase" | "Allow new users to sign up" está desligado |
| "Login por e-mail desligado no Supabase" | O provedor Email está desligado |
| Aviso de "Modo demonstração" no site publicado | Falta `SUPABASE_PUBLISHABLE_KEY` ou o Redeploy |

### Google (opcional, depois)

O botão **Continuar com o Google** só aparece com a variável `LOGIN_GOOGLE=1` na Vercel. Antes, configure o Google:
1. Supabase → **Authentication → Sign In / Providers → Google**: copie a **Callback URL**.
2. console.cloud.google.com → **Google Auth Platform**: Branding (nome `Vitrine`), Audience **External** e depois **Publish app**; **Clients → Create client → Web application** com a origem `https://vitrine-ufabc-ieng.vercel.app` e a Callback URL do Supabase como redirect URI.
3. Cole o Client ID e o Client secret no Supabase (provedor Google), salve, crie `LOGIN_GOOGLE=1` e faça Redeploy.

| Erro do Google | Causa |
|---|---|
| `Error 400: redirect_uri_mismatch` | A redirect URI no Google não é idêntica à Callback URL do Supabase |
| "Acesso bloqueado: app em teste" | O app está em Testing: publique em Audience |

### Modo admin dentro do app (v5.0)

Quem é admin vê o selo **Modo admin** no topo do app. Na vitrine aberta aparece uma barra com **Editar vitrine**, **Ver denúncias** e **Tirar do mapa**. Tocar no selo abre o painel ou esconde os controles.

- **Com `ADMIN_EMAILS`:** entrou com um desses e-mails, o modo admin liga sozinho.
- **Sem `ADMIN_EMAILS`:** abra `#admin`, digite a senha do grupo (`MODERACAO_SENHA`) e o modo admin liga nesta aba. A senha fica só na memória da aba: ao recarregar, digite de novo.

## Mapa real (v4.5)

Não precisa de configuração nem de chave.

- **Mapa:** Leaflet com as imagens do OpenStreetMap (no tema escuro e no Telão, as mesmas imagens com as cores invertidas). Carrega do jsDelivr; se a internet bloquear, o site volta para o mapa ilustrado.
- **Endereço → ponto:** no cadastro e em "Editar perfil", o site procura o endereço no Nominatim (OpenStreetMap). Contas antigas com CEP são localizadas sozinhas no próximo acesso.
- **Privacidade:** a vitrine aparece numa área aproximada (90 a 170 m do endereço da conta, sempre igual para a mesma conta). Se o profissional tocar ou arrastar o pino em "Onde você atende?", vale o ponto que ele escolheu.
- **"Você":** o endereço da conta; sem endereço, a UFABC; com o botão **Perto de mim**, a localização do aparelho (o navegador pede permissão).
- **Vitrines antigas** (criadas no mapa ilustrado) ganham coordenadas em volta da UFABC, na mesma posição do desenho.
- **Telão:** mostra as vitrines até 25 km da UFABC, enquadradas sozinhas.

## Travas de segurança (v4.6)

- **IA (`/api/gerar-pagina`)** e **publicar (`/api/publicar`)**: só com conta logada (o servidor confere o token), com limite por conta além do limite por IP. Sem o Supabase configurado, a IA segue aberta (protótipo local).
- **Avaliações**: só com conta, uma por conta em cada vitrine, e o dono não avalia a própria vitrine.
- **Denúncias**: qualquer pessoa denuncia, mas a vitrine só sai do mapa sozinha com **3 contas diferentes, de pelo menos 2 conexões diferentes**. Denúncia de visitante vai para a fila do grupo (Painel admin → Denúncias e ouvidoria, ou Painel admin).
- Continue com o **teto de gasto** ligado na Anthropic.

## Limite de funções da Vercel

No plano grátis (Hobby), a Vercel aceita **no máximo 12 funções** em `api/` (os arquivos que começam com `_` não contam). Com 13, o deploy falha. Antes de criar uma rota nova, junte com uma existente.

## Painel admin (v4.4)

Endereço: `https://<seu-site>/#admin` (também em **Minha conta → Painel admin** e no **Telão**, ao lado de "Moderar vitrines").

- **Quem entra:** crie na Vercel a variável `ADMIN_EMAILS` com os e-mails das contas do grupo, separados por vírgula (ex.: `ana@gmail.com,bruno@gmail.com`), e faça Redeploy. Essas contas entram direto e veem o link em Minha conta.
- **Sem `ADMIN_EMAILS`:** qualquer conta logada abre o painel digitando a senha do grupo (`MODERACAO_SENHA`). Serve para começar, mas o certo é cadastrar os e-mails.
- **O que tem:** contas por perfil e plano, receita simulada (se os planos fossem cobrados), vitrines no mapa e fora dele, denúncias abertas; lista de contas com busca e filtros, troca de plano, uso de vitrines no mês e **Excluir conta** (as vitrines da conta saem do mapa e a conta é apagada do Supabase, sem volta); lista de vitrines com **Tirar do mapa / Devolver ao mapa**.
- Usa a `SUPABASE_SECRET_KEY` que já existe (a API de contas do Supabase). Nenhuma chave vai para o navegador.

## Trocar o modelo da IA

Crie a variável `VITRINE_MODELO` (por exemplo `claude-haiku-5-5`, mais barato) e faça Redeploy.

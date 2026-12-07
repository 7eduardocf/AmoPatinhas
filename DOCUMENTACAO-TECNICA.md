# AmoPatinhas: documentação técnica

Referência do sistema como está na versão de novembro de 2026: banco de dados, API, permissões,
telas, configuração e testes. Para instalar e rodar, veja o `COMO-RODAR.md`.

Novidades desta versão: acesso rápido às contas de demonstração, dados do tutor na ficha (só para
quem pode ver), histórico de responsáveis na ficha, cadastro de animal para um tutor pela
administração, protocolos de denúncia na ordem de cadastro e recursos de acessibilidade.

## 1. Visão geral

O sistema tem duas partes:

- **API REST** em Node.js com Express 5, na porta 3000, com banco MySQL acessado pelo Knex.
- **Site** em Angular 22 com Angular Material, na porta 4200. No desenvolvimento, o `ng serve`
  encaminha `/api` e `/uploads` para a API (arquivo `frontend/proxy.conf.json`).

O back-end é organizado em camadas: rota → controlador → serviço → repositório → banco.

- **Rotas** (`src/routes`): definem os endereços e aplicam autenticação, limite de tentativas,
  upload e validação.
- **Controladores** (`src/controllers`): recebem a requisição e devolvem a resposta.
- **Serviços** (`src/services`): regras de negócio e permissões.
- **Repositórios** (`src/repositories`): consultas ao banco com Knex.
- **Domínio** (`src/domain`): listas de valores aceitos, regras de status e validação de CPF,
  sem acesso ao banco.

## 2. Banco de dados

São 8 tabelas, criadas por 10 migrations em `backend/src/db/migrations`. A décima não muda a
estrutura: só tira a palavra "Exemplo" dos nomes dos dados de demonstração em bancos que já
existiam. Todas as chaves estrangeiras apontam para o `id` da tabela indicada.

### usuarios

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| nome | texto (120) | obrigatório |
| email | texto (160) | obrigatório, único |
| cpf | texto (11) | opcional, único |
| telefone | texto (20) | opcional |
| senha_hash | texto (100) | obrigatório; hash bcrypt |
| perfil | tutor, ong, clinica, admin | obrigatório; padrão tutor |
| ativo | booleano | padrão verdadeiro; conta desativada não entra |
| aceitou_termos_em | data e hora | registrado no cadastro |
| criado_em, atualizado_em | data e hora | automáticos |

### instituicoes

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| usuario_id | inteiro | opcional; conta que administra a instituição (usuarios) |
| tipo | ong, clinica | obrigatório |
| nome | texto (150) | obrigatório |
| descricao | texto longo | opcional |
| servicos | texto (255) | opcional; separados por ponto e vírgula |
| bairro, endereco, telefone, email, site, horario | texto | opcionais |
| latitude, longitude | decimal (9,6) | opcionais; usados no mapa |
| aprovada | booleano | padrão falso; só aprovadas aparecem no site |
| criado_em, atualizado_em | data e hora | automáticos |

### animais

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| codigo | texto (16) | obrigatório, único; formato AP-2026-0001 |
| nome | texto (80) | opcional |
| especie | cachorro, gato, outro | obrigatório |
| raca | texto (80) | opcional |
| sexo | macho, femea, desconhecido | padrão desconhecido |
| idade_estimada_meses | inteiro | opcional |
| data_nascimento | data | opcional |
| porte | pequeno, medio, grande | opcional |
| cor | texto (80) | opcional |
| caracteristicas, descricao | texto longo | opcionais |
| situacao | disponivel, em_tratamento, com_tutor, adotado, perdido, encontrado | obrigatório |
| microchip | texto (20) | opcional, único |
| bairro | texto (80) | opcional; nunca o endereço |
| foto_url | texto (255) | opcional; caminho em /uploads/animais |
| data_resgate | data | opcional |
| criado_em, atualizado_em | data e hora | automáticos |

### vinculos_responsavel

Histórico de quem responde pelo animal. O responsável atual é o vínculo com `fim` vazio.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| animal_id | inteiro | obrigatório (animais); apagado junto com o animal |
| tipo | tutor, instituicao | obrigatório |
| usuario_id | inteiro | preenchido quando o tipo é tutor (usuarios) |
| instituicao_id | inteiro | preenchido quando o tipo é instituicao (instituicoes) |
| inicio | data | obrigatório |
| fim | data | vazio enquanto o vínculo vale |

### registros_saude

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| animal_id | inteiro | obrigatório (animais) |
| tipo | vacina, castracao, tratamento, doenca, alergia, procedimento | obrigatório |
| descricao | texto (255) | obrigatório |
| data | data | obrigatório; não pode estar no futuro |
| instituicao_id | inteiro | opcional; instituição de quem registrou |
| registrado_por | inteiro | opcional; usuário que registrou |
| criado_em | data e hora | automático |

### solicitacoes_adocao

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| animal_id | inteiro | obrigatório (animais) |
| usuario_id | inteiro | obrigatório; quem pediu (usuarios) |
| status | pendente, em_analise, aprovada, recusada | padrão pendente |
| mensagem | texto longo | mensagem para a ONG |
| analisado_por | inteiro | opcional; quem mudou o status |
| criado_em, atualizado_em | data e hora | automáticos |

### denuncias

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| protocolo | texto (20) | obrigatório, único; formato DEN-2026-0001, na ordem de cadastro |
| categoria | maus_tratos, abandono, situacao_risco, criacao_ilegal, trafico, outros | obrigatório |
| descricao | texto longo | obrigatório |
| data_ocorrencia | data | opcional |
| local_referencia | texto (255) | obrigatório |
| bairro | texto (80) | opcional |
| contato_retorno | texto (160) | opcional; nunca gravado na denúncia anônima |
| usuario_id | inteiro | opcional; nunca gravado na denúncia anônima |
| anonima | booleano | padrão falso |
| anexo | texto (255) | nome do arquivo da foto, numa pasta privada |
| status | registrada, em_analise, encaminhada, encerrada | padrão registrada |
| criado_em, atualizado_em | data e hora | automáticos |

### avisos

Recados de quem viu um animal perdido, enviados para o responsável.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| id | inteiro | chave primária |
| animal_id | inteiro | obrigatório (animais) |
| local_referencia | texto (255) | obrigatório |
| data_avistamento | data | opcional |
| mensagem | texto longo | opcional |
| contato | texto (160) | opcional |
| lido | booleano | padrão falso |
| criado_em | data e hora | automático |

## 3. API

Todas as rotas começam com `/api`. As respostas são JSON.

**Sessão.** O login grava um token JWT num cookie httpOnly chamado `amopatinhas_sessao`
(SameSite=Strict, válido por 8 horas, só HTTPS em produção). O navegador envia o cookie sozinho.

**Erros.** O formato é `{ "erro": "mensagem" }`. Na validação (400) vem também
`detalhes: [{ campo, mensagem }]`. Códigos usados:

| Código | Quando acontece |
| --- | --- |
| 400 | dados inválidos |
| 401 | não está logado |
| 403 | perfil sem permissão |
| 404 | não encontrado |
| 409 | conflito: duplicado, status fora de ordem, animal indisponível |
| 429 | muitas tentativas |
| 503 | banco indisponível |

### Públicas

| Método e rota | O que faz |
| --- | --- |
| GET /saude | `{ api, banco }`: confere a API e o banco |
| GET /indicadores | totais: animaisCadastrados, disponiveisAdocao, adotados, castrados, vacinados, ongs, clinicas |
| GET /instituicoes | ONGs e clínicas aprovadas; filtro `?tipo=ong` ou `?tipo=clinica` |
| GET /animais | lista paginada; filtros abaixo |
| GET /animais/:codigo | ficha completa do animal |
| POST /animais/:codigo/avisos | aviso de animal visto; só para animais "perdido" |
| POST /denuncias | registra uma denúncia (multipart, com foto opcional) |
| GET /denuncias/protocolo/:protocolo | só o andamento: categoria, status e datas; aceita também o formato antigo, de 6 caracteres |

**Filtros de GET /animais:** `situacao`, `especie`, `porte`, `sexo`, `busca` (nome, raça, bairro
ou código), `microchip` (número completo, 9 a 15 dígitos), `pagina` e `porPagina` (até 48).

**Resposta de GET /animais:**
`{ itens, paginacao: { pagina, porPagina, total, totalPaginas }, dadosDemonstrativos }`. Cada item
traz codigo, nome, especie, raca, sexo, idadeEstimadaMeses, porte, cor, situacao, bairro, fotoUrl,
castrado e vacinado.

**Resposta de GET /animais/:codigo:** `{ animal, dadosDemonstrativos }`. Além dos campos da lista,
o `animal` traz:

- caracteristicas, descricao, dataResgate;
- possuiMicrochip e microchipFinal (só os 4 últimos dígitos);
- historicoSaude: `[{ tipo, descricao, data }]`, do mais recente para o mais antigo;
- responsavel: `{ tipo: "tutor", desde, tutor? }` ou
  `{ tipo: "instituicao", desde, nome, tipoInstituicao, bairro, telefone, email }`. O campo
  `tutor`, com `{ nome, email, telefone }`, só vem para o próprio tutor e para o administrador;
  para os outros, nenhum dado pessoal sai da API;
- historicoResponsaveis: `[{ tipo, inicio, fim, nome, tipoInstituicao }]`, do mais antigo ao
  atual (o atual tem `fim` nulo). Para tutores, `nome` vem nulo, com a mesma regra acima;
- permissoes: `{ gerenciar, registrarSaude }`, calculadas para quem está logado.

**Corpo de POST /animais/:codigo/avisos:** localReferencia (obrigatório, 5 a 255 caracteres),
dataAvistamento, mensagem e contato.

**Corpo de POST /denuncias** (multipart): categoria, descricao (20 a 2000 caracteres),
localReferencia (5 a 255), dataOcorrencia, bairro, anonima (`"true"` ou `"false"`),
contatoRetorno e foto (JPG, PNG ou WEBP, até 5 MB). Resposta: `{ protocolo, status }`.

### Conta

| Método e rota | O que faz |
| --- | --- |
| POST /auth/cadastro | cria a conta e já entra |
| POST /auth/login | entra; corpo `{ email, senha }` |
| POST /auth/logout | sai |
| GET /auth/eu | usuário atual, ou `{ usuario: null }` para visitantes |
| GET /auth/demonstracao | contas de demonstração para o acesso rápido: `{ ativa, contas: [{ conta, nome, perfil, instituicao, descricao, ativo }] }`, sem e-mails |
| POST /auth/demonstracao | entra numa conta de demonstração sem senha; corpo `{ conta }` (admin, ong, ong2, clinica, tutor1, tutor2 ou ong.nova) |

**Acesso rápido de demonstração.** Só funciona com `DADOS_DEMONSTRATIVOS=true`. Com `false`, o GET
responde `{ ativa: false, contas: [] }` e o POST responde 404. A sessão criada é igual à do login
normal, e conta desativada continua sem entrar (403). As contas e as descrições ficam em
`backend/src/services/demonstracao.service.js`.

**Corpo do cadastro:**

- nome (3 a 120 caracteres);
- email;
- senha: pelo menos 8 caracteres, com letra e número;
- telefone e cpf, opcionais (o CPF tem os dígitos verificadores conferidos);
- perfil: tutor, ong ou clinica;
- aceiteTermos: precisa ser `true`;
- instituicao `{ nome, bairro, telefone, descricao }`, obrigatório para ONG e clínica.

**Usuário devolvido:**
`{ id, nome, email, perfil, telefone, instituicao: { id, nome, tipo, aprovada } | null }`.

### Com login

| Método e rota | Quem pode | O que faz |
| --- | --- | --- |
| GET /animais/meus | tutor, ONG, admin | animais sob responsabilidade do usuário (admin vê todos) |
| POST /animais | tutor, ONG aprovada, admin | cadastra um animal e gera o código |
| PUT /animais/:codigo | responsável, admin | edita o animal |
| POST /animais/:codigo/foto | responsável, admin | envia a foto (campo `foto`, até 5 MB) |
| POST /animais/:codigo/saude | clínica aprovada, ONG responsável, admin | registro de saúde `{ tipo, descricao, data }` |
| POST /adocoes | tutor | pedido `{ codigo, mensagem }`; mensagem de 10 a 1000 caracteres |
| GET /adocoes/minhas | qualquer perfil | pedidos feitos pelo usuário |
| GET /adocoes/recebidas | ONG, admin | pedidos dos animais da instituição, com nome, e-mail e telefone do interessado |
| PATCH /adocoes/:id/status | ONG responsável, admin | muda o status `{ status }` |
| GET /avisos | qualquer perfil | avisos dos animais pelos quais o usuário responde |
| PATCH /avisos/:id/lido | responsável, admin | marca o aviso como lido |
| GET /minha-instituicao | ONG, clínica | dados da instituição do usuário |
| PUT /minha-instituicao | ONG, clínica | atualiza os dados (inclui latitude e longitude) |

**Corpo do animal** (POST e PUT):

- especie, sexo e situacao: obrigatórios;
- nome, raca, idadeEstimadaMeses (0 a 360), porte, cor, caracteristicas, descricao, bairro e
  dataResgate: opcionais;
- microchip: opcional. Na edição, se o campo não vier, o microchip atual é mantido;
- instituicaoId e tutorEmail: só o admin usa, no cadastro. Com `tutorEmail` (e-mail de uma conta de
  tutor ativa), o animal fica com esse tutor e a situação tem que ser "com tutor" ou "perdido". Sem
  ele, `instituicaoId` diz qual ONG fica responsável, e a situação não pode ser "com tutor".

### Administração (prefixo /admin, só perfil admin)

| Método e rota | O que faz |
| --- | --- |
| GET /admin/denuncias | lista com conteúdo completo; filtro `?status=` |
| PATCH /admin/denuncias/:id/status | muda o status `{ status }` |
| GET /admin/denuncias/:id/anexo | devolve a foto da denúncia |
| GET /admin/instituicoes | todas, inclusive as pendentes |
| PATCH /admin/instituicoes/:id/aprovacao | aprova ou suspende `{ aprovada }` |
| GET /admin/usuarios | lista; filtros `?perfil=` e `?busca=` (nome ou e-mail) |
| PATCH /admin/usuarios/:id/ativo | ativa ou desativa `{ ativo }`; o admin não desativa a si mesmo |
| GET /admin/relatorios | números do período `?inicio=AAAA-MM-DD&fim=AAAA-MM-DD`; sem datas, últimos 90 dias |

**Resposta de /admin/relatorios:** periodo, animaisCadastrados, adocoesPorStatus,
denunciasPorStatus, denunciasPorCategoria, registrosDeSaude, animaisPorBairro (os 8 bairros com
mais animais) e animaisPorSituacao.

### Limites de tentativas (por IP)

| Rota | Limite |
| --- | --- |
| Login e cadastro | 10 a cada 15 minutos |
| Acesso rápido de demonstração | 60 a cada 15 minutos |
| Consulta de protocolo | 30 a cada 15 minutos |
| Denúncias | 10 por hora |
| Avisos | 10 por hora |

Os limites ficam desligados quando `NODE_ENV=test`.

## 4. Regras de negócio

### Permissões por perfil

| Ação | Visitante | Tutor | ONG | Clínica | Admin |
| --- | --- | --- | --- | --- | --- |
| Ver animais, fichas e instituições | Sim | Sim | Sim | Sim | Sim |
| Denunciar e avisar que viu um animal | Sim | Sim | Sim | Sim | Sim |
| Cadastrar animal | Não | Sim | Sim, se aprovada | Não | Sim, escolhendo a ONG ou o tutor |
| Ver nome, e-mail e telefone do tutor na ficha | Não | Só nos seus animais | Não | Não | Sim |
| Editar animal | Não | Só os seus | Só os da ONG | Não | Todos |
| Registrar saúde | Não | Não | Só nos animais da ONG | Sim, em qualquer animal, se aprovada | Sim |
| Pedir adoção | Não | Sim | Não | Não | Não |
| Analisar pedidos de adoção | Não | Não | Só dos animais da ONG | Não | Sim |
| Ver o conteúdo das denúncias | Não | Não | Não | Não | Sim |
| Aprovar instituições, gerenciar contas e ver relatórios | Não | Não | Não | Não | Sim |

O arquivo central dessas regras é `backend/src/services/permissoes.js`. "Responsável" é quem tem
o vínculo atual com o animal.

### Situações que cada perfil pode escolher

| Perfil | Situações |
| --- | --- |
| Tutor | com tutor, perdido |
| ONG | disponível, em tratamento, encontrado, perdido |
| Admin | disponível, em tratamento, com tutor, perdido, encontrado |

No cadastro feito pelo admin, a lista depende do responsável escolhido: com um tutor, "com tutor"
ou "perdido"; com uma ONG, as mesmas situações da ONG. A situação "adotado" só acontece pela
aprovação de uma adoção. Manter a situação atual na edição é sempre permitido.

### Fluxos de status

Definidos em `backend/src/domain/transicoes.js`:

- **Adoção:** pendente → em análise → aprovada ou recusada. Um pedido pendente também pode ser
  recusado direto. Aprovada e recusada não mudam mais.
- **Denúncia:** registrada → em análise → encaminhada ou encerrada; encaminhada → encerrada.
  Encerrada não muda mais.

### Aprovação de uma adoção

Acontece numa única transação (`aprovar` em `adocoes.repository.js`):

1. o pedido passa para "aprovada";
2. o vínculo atual (com a ONG) recebe data de fim;
3. um vínculo novo é criado com o adotante;
4. o animal passa para "adotado";
5. os outros pedidos ativos do mesmo animal são recusados.

Só é possível aprovar se o animal ainda estiver "disponível".

### Outras regras

- **Código do animal:** sequencial por ano (AP-2026-0019, AP-2026-0020…), gerado dentro de uma
  transação que trava a leitura.
- **Protocolo da denúncia:** sequencial por ano, no mesmo padrão do código do animal
  (DEN-2026-0001, DEN-2026-0002…), gerado na mesma transação que grava a denúncia. A consulta
  pública mostra só categoria, status e datas, e tem limite de tentativas.
- **Pedidos de adoção:** só um pedido ativo por pessoa para o mesmo animal.
- **Datas:** "hoje" é calculado no fuso de Manaus (`utils/datas.js`).

## 5. Site (front-end)

### Páginas

| Rota | Página | Acesso |
| --- | --- | --- |
| / | Página inicial: busca, destaque, indicadores, vitrine, instituições, denúncia | público |
| /adocao | Animais disponíveis, com filtros e paginação | público |
| /animais | Busca geral, por qualquer situação ou microchip | público |
| /animais/:codigo | Ficha do animal; editar e registrar saúde conforme a permissão | público |
| /avisar-encontrado/:codigo | Aviso de animal perdido visto | público |
| /instituicoes | ONGs e clínicas, com mapa | público |
| /denunciar | Formulário de denúncia | público |
| /denuncia/acompanhar | Consulta pelo protocolo | público |
| /privacidade | Termos de uso e privacidade | público |
| /acessibilidade | Recursos de acessibilidade e atalhos de teclado | público |
| /entrar, /cadastrar | Login (com o acesso rápido de demonstração) e criação de conta | só visitantes |
| /solicitar-adocao/:codigo | Pedido de adoção | logado |
| /painel | Visão geral conforme o perfil | logado |
| /painel/animais, /painel/animais/novo, /painel/animais/:codigo/editar | Animais do usuário | tutor, ONG, admin |
| /painel/adocoes | Meus pedidos ou pedidos recebidos | tutor, ONG, admin |
| /painel/avisos | Avisos de encontrados | tutor, ONG, admin |
| /painel/instituicao | Dados da instituição | ONG, clínica |
| /painel/admin | Relatórios | admin |
| /painel/admin/denuncias, /instituicoes, /usuarios | Administração | admin |

As guardas de rota estão em `core/sessao/guardas.ts`: `exigirLogin`, `exigirPerfil` e
`somenteVisitante`. Elas só melhoram a navegação, porque a API confere tudo de novo.

### Peças principais

- `core/sessao/sessao.service.ts`: guarda o usuário logado. Ao abrir o site, consulta
  `/api/auth/eu`.
- `core/api/gestao-api.ts`: chamadas às rotas com login, denúncias e avisos.
- `data/contratos.ts`: contratos das telas públicas. O `app.config.ts` escolhe a implementação
  HTTP (padrão) ou a simulada (`npm run start:demo`).
- `core/interceptors/erro-http.interceptor.ts`: converte qualquer erro HTTP numa mensagem
  amigável.
- `shared/components/plaquinha`: o cartão do animal, desenhado como a plaquinha de identificação
  da coleira.
- `shared/components/mapa-instituicoes.ts`: mapa com Leaflet e OpenStreetMap, sem chave de API.
- Identidade visual em `styles.scss`: verde "mata" `#1f5c45`, latão `#c58b2a`, fontes
  Atkinson Hyperlegible Next e Bricolage Grotesque. O mesmo arquivo tem as regras do alto
  contraste (classe `alto-contraste` no `<html>`).
- `shared/components/ver-senha.ts`: botão de olho dos campos de senha (alternância com
  `aria-pressed`).

### Acessibilidade

- `core/layout/barra-acessibilidade.ts`: barra no topo de todas as páginas, com atalhos de teclado
  (`accesskey` 1, 2 e 3: conteúdo, menu e rodapé), botões A−, A e A+, alto contraste e Libras. As
  ações são anunciadas para leitores de tela numa região `aria-live`.
- `core/acessibilidade/acessibilidade.service.ts`: guarda o tamanho do texto (90% a 150%) e o alto
  contraste no `localStorage` e aplica no `<html>`. Os textos do site e do Material usam `rem`, por
  isso acompanham o tamanho escolhido.
- VLibras: o tradutor de Libras do governo federal é carregado no `index.html`
  (`https://vlibras.gov.br/app/vlibras-plugin.js`). O botão "Libras" da barra abre o widget.
- Também: título próprio em cada página, foco visível com contraste acima de 3:1, rótulo em todos
  os campos, texto alternativo nas fotos e respeito à opção "reduzir movimento" do sistema.

## 6. Configuração

### Variáveis do `backend/.env`

| Variável | Uso |
| --- | --- |
| PORT | porta da API (padrão 3000) |
| CORS_ORIGIN | endereço do site autorizado a chamar a API |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME | acesso ao MySQL |
| DADOS_DEMONSTRATIVOS | `true` faz o site avisar que os dados são fictícios e libera o acesso rápido de demonstração; com dados reais, `false` |
| JWT_SECRET | segredo das sessões (pelo menos 32 caracteres); sem ele, a API gera um temporário a cada vez que liga |
| NODE_ENV | `development`, `production` (cookies só por HTTPS) ou `test` |
| PASTA_UPLOADS | pasta das fotos; padrão `backend/uploads` |

### Comandos

| Pasta | Comando | O que faz |
| --- | --- | --- |
| backend | `npm run dev` | liga a API e reinicia a cada alteração |
| backend | `npm start` | liga a API |
| backend | `npm run db:migrate` | cria ou atualiza as tabelas |
| backend | `npm run db:seed` | apaga os dados e insere os de demonstração |
| backend | `npm run db:reset` | desfaz as migrations, refaz e roda o seed |
| backend | `npm test` | testes unitários |
| backend | `npm run test:integracao` | testes da API no banco `amopatinhas_teste` |
| frontend | `npm start` | liga o site na porta 4200 |
| frontend | `npm run start:demo` | site sem API, com dados simulados |
| frontend | `npm run build` | versão de produção em `dist/` |
| frontend | `npm test` | testes com Vitest |

## 7. Testes automáticos

- **Back-end, unitários (18):** regras de status, serviço de animais (máscara do microchip,
  quem vê os dados do tutor, erro 404), acesso rápido de demonstração, limite de tentativas e CPF.
- **Back-end, integração (38):** usam o banco `amopatinhas_teste`, recriado antes de cada
  execução. Cobrem consultas públicas, login e sessão, cadastro, animais, foto, saúde,
  permissões, adoção completa, dados do tutor e histórico, cadastro de animal para um tutor,
  acesso rápido (ligado e desligado), avisos, denúncias com protocolo em ordem e administração.
- **Front-end (37):** pipes, validadores de formulário, montagem dos filtros pela URL, dados
  simulados, interceptor de erros, plaquinha, guardas de rota, estrutura da página, barra e
  serviço de acessibilidade, botão de ver senha e acesso rápido na tela Entrar.

## 8. Dados de demonstração

O seed (`backend/src/db/seeds/01_dados_demonstrativos.js`) apaga as tabelas e insere dados
fictícios:

- **Animais:** 18 (AP-2026-0001 a AP-2026-0018), em todas as situações.
- **Instituições:** 8, com nomes inventados (Abrigo Rio Negro, ONG Patas do Tarumã, Clínica
  Veterinária Adrianópolis e outras). A 8, "ONG Ponta Negra", está pendente.
- **Contas:** 7, todas com a senha `Demo@2026` (admin, ong, ong2, clinica, tutor1, tutor2 e
  ong.nova, todas @example.org).
- **Outros registros:** pedidos de adoção, 3 denúncias (DEN-2026-0001 a 0003) e 1 aviso do Pipoca
  (AP-2026-0017), que está perdido.

Os e-mails usam o domínio reservado example.org, os microchips começam com 999 (faixa de teste da
ISO 11784) e os telefones são (92) 90000-xxxx.

## 9. Limitações conhecidas

- Não há "esqueci minha senha" automático, porque o sistema não envia e-mail.
- As fotos ficam no disco do servidor; em produção, o ideal seria um serviço de armazenamento.
- O mapa e o VLibras precisam de internet para carregar.
- Denúncias "encaminhadas" são repassadas pela administração por fora do sistema; não há
  integração com órgãos públicos.
- O desenvolvimento foi testado no MySQL 8.0; o computador da Kézia usa o MySQL 26.10.

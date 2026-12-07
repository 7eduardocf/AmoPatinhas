# AmoPatinhas

Sistema web para ajudar no controle e na adoção de animais em Manaus. Cada animal ganha um código
(tipo AP-2026-0001) e uma ficha com os dados de saúde. As ONGs cadastram os animais resgatados, as
clínicas registram vacinas e tratamentos, quem quer adotar faz o pedido pelo site e qualquer pessoa
pode denunciar maus-tratos.

É o nosso TCC do curso de Sistemas de Informação da Fametro.

## Equipe

- Kézia Beatriz Moraes de Souza
- Yan Rodrigo Pereira Lopes
- Orientadora: Prof.ª Luana Magalhães Leal

## Como o projeto está organizado

- `backend/`: a API, feita em Node.js com Express e banco MySQL
- `frontend/`: o site, feito em Angular com Angular Material

## O que o sistema faz

Qualquer pessoa, mesmo sem conta, pode:

- ver os animais para adoção e buscar por nome, bairro, código AP ou microchip
- abrir a ficha do animal, com o histórico de saúde
- ver as ONGs e clínicas na lista e no mapa
- avisar que viu um animal perdido
- fazer uma denúncia (com foto e sem se identificar, se quiser) e acompanhar pelo protocolo

Com conta, cada perfil tem o seu painel:

- **Tutor ou adotante:** cadastra os próprios animais, marca como perdido, pede adoção, acompanha
  os pedidos e recebe os avisos de quem encontrou o animal dele.
- **ONG:** cadastra os animais resgatados com foto, edita os cadastros e analisa os pedidos de
  adoção. Quando aprova uma adoção, o animal passa para o novo tutor e o histórico fica guardado.
- **Clínica veterinária:** registra vacinas, castrações, tratamentos e outros atendimentos na ficha
  de qualquer animal.
- **Administração:** analisa as denúncias, aprova as ONGs e clínicas novas, ativa e desativa contas
  e vê os relatórios por período.

ONGs e clínicas novas só aparecem no site depois que a administração aprova o cadastro.

## O que precisa ter instalado

- Node.js 24 (24.15 ou mais novo)
- MySQL 8
- Git

Atenção com a versão do Node: o Angular 22 não instala em versão antiga. Se o `npm install` do
front der erro, confere primeiro com `node -v`.

## Rodando na sua máquina

### 1. Banco

O script `backend/src/db/criar-banco.sql` cria dois bancos: o `amopatinhas`, que o site usa, e o
`amopatinhas_teste`, que só os testes automáticos usam. Antes de rodar, troca a senha
`troque_esta_senha` por uma sua:

```bash
mysql -u root -p < backend/src/db/criar-banco.sql
```

### 2. API

```bash
cd backend
npm install
cp .env.example .env
```

No Windows, o último comando é `copy .env.example .env`.

Abre o `.env` e preenche duas coisas:

- `DB_PASSWORD`: a mesma senha que você colocou no script do banco
- `JWT_SECRET`: um texto aleatório e longo, que assina o login. Dá para gerar um com
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Depois:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

O `db:migrate` cria as tabelas e o `db:seed` coloca os dados de teste. Cuidado: o seed apaga o que
tiver nas tabelas antes de inserir.

Para ver se deu certo, abre http://localhost:3000/api/saude. Tem que aparecer
`{"api":"ok","banco":"ok"}`.

### 3. Site

Em outro terminal:

```bash
cd frontend
npm install
npm start
```

O site abre em http://localhost:4200. As chamadas para `/api` e `/uploads` vão direto para a API
na porta 3000 (está no `proxy.conf.json`).

Se você só quiser mostrar as telas públicas, sem subir banco nem API, roda `npm run start:demo`.
Nesse modo o login não funciona, porque ele depende da API.

## Contas para testar

Todas usam a senha `Demo@2026` e só existem nos dados de teste:

| E-mail | Perfil |
| --- | --- |
| admin@example.org | Administração |
| ong@example.org | ONG (Abrigo Exemplo Rio Negro) |
| ong2@example.org | ONG (Patas do Tarumã) |
| clinica@example.org | Clínica veterinária |
| tutor1@example.org | Tutor (o Pipoca dele está perdido e tem um aviso novo) |
| tutor2@example.org | Tutora (tem um pedido de adoção esperando a ONG) |
| ong.nova@example.org | ONG que ainda espera aprovação |

## Já tinha a versão anterior rodando?

Depois de pegar esta versão:

1. Roda `npm install` no `backend` e no `frontend` (tem dependências novas).
2. Roda o `criar-banco.sql` de novo. Ele não apaga nada, só cria o banco de testes.
3. Coloca o `JWT_SECRET` no seu `.env`.
4. No `backend`, roda `npm run db:migrate` e depois `npm run db:seed`.

## Testes

No backend:

```bash
npm test                  # testes unitários, não precisa de banco
npm run test:integracao   # testa a API de verdade no banco amopatinhas_teste
```

O `test:integracao` apaga e recria os dados do `amopatinhas_teste` toda vez que roda. O banco
`amopatinhas`, que o site usa, não é mexido.

No frontend é só `npm test`.

## Publicar na Vercel

O projeto já está pronto para a Vercel: o site e a API ficam lá, o banco fica no TiDB Cloud
(compatível com MySQL) e as fotos no Vercel Blob. O passo a passo está no
[DEPLOY-VERCEL.md](DEPLOY-VERCEL.md).

## Rotas da API

Públicas:

- `GET /api/saude`, `GET /api/indicadores`
- `GET /api/animais` (filtros `situacao`, `especie`, `porte`, `sexo`, `busca`, `microchip`,
  `pagina`, `porPagina`) e `GET /api/animais/:codigo`
- `GET /api/instituicoes` (filtro `tipo=ong` ou `tipo=clinica`)
- `POST /api/animais/:codigo/avisos`: avisar que viu um animal perdido
- `POST /api/denuncias` e `GET /api/denuncias/protocolo/:protocolo`

Conta:

- `POST /api/auth/cadastro`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/eu`

Com login (a API confere o perfil em cada uma):

- `GET /api/animais/meus`, `POST /api/animais`, `PUT /api/animais/:codigo`,
  `POST /api/animais/:codigo/foto`, `POST /api/animais/:codigo/saude`
- `POST /api/adocoes`, `GET /api/adocoes/minhas`, `GET /api/adocoes/recebidas`,
  `PATCH /api/adocoes/:id/status`
- `GET /api/avisos`, `PATCH /api/avisos/:id/lido`
- `GET` e `PUT /api/minha-instituicao`

Administração (`/api/admin`): `denuncias`, `denuncias/:id/status`, `denuncias/:id/anexo`,
`instituicoes`, `instituicoes/:id/aprovacao`, `usuarios`, `usuarios/:id/ativo` e `relatorios`.

Quando dá erro, a API responde em JSON, por exemplo:
`{ "erro": "Nenhum animal encontrado com o código AP-2026-9999." }`

## Variáveis do .env

- `PORT`: porta da API (padrão 3000)
- `CORS_ORIGIN`: endereço do front que pode chamar a API
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`: dados de acesso ao MySQL
- `DB_SSL` (opcional): `true` para bancos na nuvem que exigem conexão criptografada, como o TiDB
  Cloud. `DB_SSL_CA` só é preciso se o provedor usar um certificado próprio
- `JWT_SECRET`: segredo que assina o login. Sem ele, a API cria um temporário e todo mundo
  precisa entrar de novo quando ela reinicia
- `NODE_ENV`: `development` na nossa máquina, `production` num servidor com HTTPS
- `DADOS_DEMONSTRATIVOS`: deixa `true` enquanto o banco só tiver os dados de teste. Assim o site
  mostra o aviso de que os dados são fictícios
- `PASTA_UPLOADS` (opcional): onde ficam as fotos enviadas. O padrão é `backend/uploads`

O `.env` tem senha, então não vai para o Git (ele já está no `.gitignore`). A pasta das fotos
também não vai.

## Algumas decisões do projeto

- O backend segue as mesmas camadas do nosso diagrama de sequência: rota, controlador, serviço,
  repositório e banco.
- O login fica num cookie que o JavaScript da página não consegue ler (httpOnly), o que protege a
  sessão. As senhas são guardadas com bcrypt, e o login tem limite de tentativas.
- Todas as permissões são conferidas na API. Esconder um botão no site não basta.
- Por causa da LGPD: o número completo do microchip não aparece, os dados pessoais do tutor não
  aparecem no site, a denúncia anônima não grava conta nem contato e as fotos das denúncias só a
  administração vê. A página `/privacidade` explica tudo isso para quem usa o sistema.
- Os dados de teste são todos inventados. As instituições têm "Exemplo" no nome, os e-mails são
  @example.org e os microchips começam com 999, que é a faixa reservada para teste.
- Usamos a fonte Atkinson Hyperlegible porque ela foi feita para facilitar a leitura de quem tem
  baixa visão. O site também tem foco visível no teclado, link de "pular para o conteúdo" e rótulo
  em todos os campos.
- O mapa usa Leaflet com OpenStreetMap, que não precisa de chave de API.

## Limitações que conhecemos

- Não tem "esqueci minha senha" automático, porque o sistema não envia e-mail. Quem esquecer fala
  com a administração.
- No computador, as fotos ficam na pasta `backend/uploads`. Na Vercel elas vão para o Vercel Blob,
  porque o disco das funções é apagado de tempos em tempos. O limite de cada foto é 4 MB.
- O mapa precisa de internet para carregar.
- Os testes com usuários e o questionário SUS (semana 14 do cronograma) são feitos por nós, com
  pessoas de verdade.

## Git

```bash
git add .
git commit -m "login, painel por perfil, adoção, denúncias e administração"
```

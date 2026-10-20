# AmoPatinhas

Sistema web para identificação, saúde e adoção responsável de animais em Manaus.
Trabalho de Conclusão de Curso de Sistemas de Informação, Centro Universitário Fametro.

```
amopatinhas/
├── backend/    API REST em Node.js + Express, banco MySQL
└── frontend/   Interface em Angular + Angular Material
```

## Tecnologias e versões

| Camada | Tecnologia | Versão |
| --- | --- | --- |
| Front-end | Angular (componentes standalone, signals) | 22.2 |
| Front-end | Angular Material | 22.2 |
| Front-end | TypeScript | 6.0 |
| Front-end | Vitest (testes) | 5.0 |
| Back-end | Node.js | 24 LTS (mínimo 22.22.3) |
| Back-end | Express | 5.2 |
| Back-end | Knex (migrations e consultas) + mysql2 | 3.3 / 3.24 |
| Back-end | Zod (validação), Helmet (cabeçalhos de segurança) | 4.6 / 8.3 |
| Back-end | Jest + Supertest (testes) | 30.5 / 7.3 |
| Banco | MySQL | 8.0 |

## Pré-requisitos

- **Node.js 24 LTS** (24.15 ou mais recente). O Angular 22 não instala com versões mais antigas;
  confira com `node -v`.
- **MySQL 8.0** em execução.
- Git.

## Como rodar

### 1. Banco de dados

Abra `backend/src/db/criar-banco.sql`, troque a senha `troque_esta_senha` e rode como administrador do MySQL:

```bash
mysql -u root -p < backend/src/db/criar-banco.sql
```

O script cria o banco `amopatinhas` e o usuário `amopatinhas`.

### 2. Back-end (porta 3000)

```bash
cd backend
npm install
cp .env.example .env        # no Windows: copy .env.example .env
```

Edite o `.env` e coloque em `DB_PASSWORD` a mesma senha usada no script. Depois:

```bash
npm run db:migrate          # cria as 7 tabelas
npm run db:seed             # insere os dados demonstrativos (apaga os dados existentes!)
npm run dev                 # inicia a API e reinicia a cada alteração
```

Teste em <http://localhost:3000/api/saude>. A resposta esperada é `{"api":"ok","banco":"ok"}`.

### 3. Front-end (porta 4200)

Em outro terminal:

```bash
cd frontend
npm install
npm start
```

Abra <http://localhost:4200>. O `ng serve` encaminha as chamadas `/api` para a porta 3000
(arquivo `proxy.conf.json`), então não é preciso configurar CORS no desenvolvimento.

**Sem back-end:** `npm run start:demo` roda o front-end com dados fictícios em memória.
Serve para apresentar as telas quando a API ou o MySQL não estão disponíveis.

## Testes

```bash
cd backend
npm test                    # testes unitários (sem banco)
npm run test:integracao     # testes da API com o MySQL (rode db:migrate e db:seed antes)

cd frontend
npm test                    # testes com Vitest
```

## Rotas da API

| Método | Rota | O que faz |
| --- | --- | --- |
| GET | `/api/saude` | Confirma que a API e o banco estão respondendo |
| GET | `/api/indicadores` | Totais de animais cadastrados, disponíveis, adotados, castrados, vacinados, ONGs e clínicas |
| GET | `/api/animais` | Lista com filtros `situacao`, `especie`, `porte`, `sexo`, `busca`, `microchip`, `pagina`, `porPagina` |
| GET | `/api/animais/:codigo` | Ficha completa, ex.: `/api/animais/AP-2026-0001` |
| GET | `/api/instituicoes` | ONGs e clínicas, com filtro opcional `tipo=ong` ou `tipo=clinica` |

Erros sempre chegam em JSON no formato `{ "erro": "mensagem" }`, com status 400 (dados inválidos),
404 (não encontrado) ou 503 (banco indisponível).

## Variáveis de ambiente (backend/.env)

| Variável | Exemplo | Uso |
| --- | --- | --- |
| `PORT` | `3000` | Porta da API |
| `CORS_ORIGIN` | `http://localhost:4200` | Origens autorizadas a chamar a API (separadas por vírgula) |
| `DB_HOST`, `DB_PORT` | `localhost`, `3306` | Endereço do MySQL |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `amopatinhas` | Acesso ao banco |
| `DADOS_DEMONSTRATIVOS` | `true` | Faz o front-end exibir o aviso de dados fictícios |

O arquivo `.env` contém senha e não deve ir para o Git (já está no `.gitignore`).

## O que já funciona

- **Página inicial:** busca, animal em destaque, indicadores calculados no banco, vitrine de adoção,
  como funciona, ONGs e clínicas, chamada para denúncia.
- **Adoção e busca:** filtros (espécie, porte, sexo, situação, nome, bairro, código AP, microchip
  completo) gravados na URL, paginação, estados de carregamento, vazio e erro.
- **Ficha do animal:** características, identificação, histórico de saúde em ordem de data e responsável.
- **ONGs e clínicas:** lista com filtro por tipo e contatos.
- **Banco completo:** usuários, instituições, animais, vínculos de responsável (com histórico),
  registros de saúde, solicitações de adoção e denúncias.
- **Regras de status** da adoção e da denúncia, com testes (`backend/src/domain/transicoes.js`).

## Pendente (conforme o cronograma)

| Funcionalidade | Semana |
| --- | --- |
| Login, cadastro de conta, perfis e permissões (bcrypt + JWT) | 09 (19/10 a 25/10) |
| Cadastro e edição de animais, upload de fotos, registros de saúde | 10 (26/10 a 01/11) |
| Solicitação de adoção, perdidos e encontrados, resgates | 11 (02/11 a 08/11) |
| Denúncias com protocolo e acesso restrito, LGPD | 12 (09/11 a 15/11) |
| Dashboard administrativo e relatórios por região, mapa | 13 (16/11 a 22/11) |
| Testes com usuários e escala SUS | 14 (23/11 a 29/11) |

As telas dessas funcionalidades já existem como páginas "em desenvolvimento", com a previsão
do cronograma, para que nenhum botão fique sem ação.

## Decisões de arquitetura (para o artigo e a banca)

- **Camadas no back-end:** rotas → controladores → serviços → repositórios → banco, a mesma
  sequência do diagrama de sequência. As regras de negócio ficam nos serviços e em `domain/`.
- **Contratos de dados no front-end:** as telas dependem de classes abstratas (`data/contratos.ts`).
  O `app.config.ts` escolhe entre a implementação HTTP e a simulada, sem mudar os componentes.
- **Privacidade (LGPD):** a API nunca envia o número completo do microchip (só os 4 últimos dígitos)
  e não envia dados pessoais de tutores. A busca por microchip exige o número completo.
- **Dados demonstrativos honestos:** o seed usa nomes com "Exemplo", e-mails `example.org` e microchips
  da faixa 999 (reservada a testes pela ISO 11784). A interface avisa quando os dados são fictícios.
- **Acessibilidade (WCAG):** fonte Atkinson Hyperlegible, criada para leitores com baixa visão;
  contraste verificado; foco visível; link "Pular para o conteúdo"; rótulos em todos os campos;
  resultados anunciados para leitores de tela; animação respeita "reduzir movimento".
- **Desempenho:** páginas carregadas sob demanda (lazy loading); fontes e ícones SVG instalados
  no projeto, sem depender de serviços externos.

## Controle de versão

```bash
git init
git add .
git commit -m "Estrutura inicial do AmoPatinhas: API, banco e telas públicas"
```

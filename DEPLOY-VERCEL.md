# Publicar o AmoPatinhas na Vercel

O site e a API ficam na Vercel (plano Hobby, gratuito). O banco fica no TiDB Cloud Starter, que é
compatível com MySQL e tem plano gratuito sem cartão. As fotos enviadas vão para o Vercel Blob.

## Como fica

- O `vercel.json` diz para a Vercel o que fazer: instalar as dependências do `backend` e do
  `frontend`, preparar o banco e gerar o site.
- O site em Angular vira arquivos estáticos. Tudo que começa com `/api` ou `/uploads` vai para a
  função `api/index.js`, que roda o mesmo Express do `backend`.
- Durante o build, o `backend/src/db/preparar-vercel.js` cria o banco, roda as migrations que
  faltam e, se o banco estiver vazio, coloca os dados de teste. Ele nunca apaga nada.
- Cada `git push` na branch `main` gera um deploy novo sozinho.

## 1. Criar o banco no TiDB Cloud

1. Entre em https://tidbcloud.com e crie uma conta (dá para usar a do GitHub).
2. Crie uma instância **Starter**, a gratuita. Na região, escolha AWS **N. Virginia (us-east-1)**,
   que fica perto de onde a Vercel roda a função.
3. Clique em **Connect** e gere a senha. Anote o host, a porta (4000), o usuário (algo como
   `abc123xyz.root`) e a senha. A senha só aparece essa vez.

## 2. Importar o projeto na Vercel

1. Entre em https://vercel.com com a conta do GitHub.
2. Clique em **Add New → Project** e importe o repositório `AmoPatinhas`.
3. Em **Framework Preset**, deixe **Other**. O **Root Directory** fica `./`. Não precisa mexer nos
   comandos de build: o `vercel.json` já define tudo.
4. Abra **Environment Variables** e cadastre:

   | Nome | Valor |
   | --- | --- |
   | `DB_HOST` | o host do TiDB |
   | `DB_PORT` | `4000` |
   | `DB_USER` | o usuário do TiDB |
   | `DB_PASSWORD` | a senha do TiDB |
   | `DB_NAME` | `amopatinhas` |
   | `DB_SSL` | `true` |
   | `DADOS_DEMONSTRATIVOS` | `true` |

   O `JWT_SECRET` é opcional na Vercel: sem ele, a API tira o segredo das sessões da senha do
   banco. Se quiser um próprio, gere no PowerShell e cadastre como `JWT_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

5. Clique em **Deploy**. Leva uns 3 minutos.

Para conferir:

- No log do build aparecem as linhas `[banco] Migrations aplicadas: 10.` e
  `[banco] Banco vazio: dados de teste inseridos.`
- Abra `https://NOME-DO-PROJETO.vercel.app/api/saude`. A resposta certa é
  `{"api":"ok","banco":"ok"}`.

## 3. Ligar o armazenamento das fotos (Vercel Blob)

1. No projeto da Vercel, abra **Storage → Create Storage → Blob**, escolha o acesso **Public** e
   conecte ao projeto.
2. Em **Deployments**, abra o menu do último deploy e clique em **Redeploy**.

Sem o Blob o sistema funciona, mas as fotos enviadas ficam numa pasta temporária e somem depois de
um tempo. Para conferir, entre como ONG, troque a foto de um animal e abra a ficha de novo em outra
aba alguns minutos depois.

As fotos das denúncias também vão para o Blob, com um endereço aleatório que só a API conhece. Quem
vê a foto é o administrador, pela própria API, como no computador.

## 4. Testar

As contas de teste são as mesmas do README (senha `Demo@2026`), e o acesso rápido da tela Entrar
também funciona. Um caminho rápido:

1. Sem entrar, busque um animal e faça uma denúncia. Anote o protocolo.
2. Entre como `admin@example.org` e veja a denúncia.
3. Entre como `ong@example.org`, troque a foto de um animal e analise um pedido de adoção.

## Voltar o banco aos dados de teste

O `npm run db:seed` apaga tudo e coloca os dados de teste de novo. Para rodar no banco da nuvem,
abra o PowerShell na pasta `backend` e coloque os dados do TiDB só nesse terminal:

```powershell
$env:DB_HOST="host do TiDB"; $env:DB_PORT="4000"; $env:DB_USER="usuário do TiDB"
$env:DB_PASSWORD="senha do TiDB"; $env:DB_NAME="amopatinhas"; $env:DB_SSL="true"
npm run db:seed
```

Feche o terminal depois. As variáveis somem junto e o seu `.env` continua apontando para o banco do
computador.

## Problemas comuns

**O build para com "defina JWT_SECRET"**
Falta a senha do banco (`DB_PASSWORD`). Cadastre e faça **Redeploy**.

**O build para com "Confira DB_HOST e DB_PORT" ou "Confira DB_USER e DB_PASSWORD"**
Algum dado do TiDB está errado. Copie de novo da tela **Connect** do TiDB.

**O build para com "O banco exige conexão criptografada"**
Falta `DB_SSL=true`.

**Mudei uma variável e nada mudou**
Variáveis novas só valem a partir do próximo deploy. Faça **Redeploy**.

**`/api/saude` responde `"banco":"indisponível"`**
O banco não respondeu. Veja se a instância está ativa no TiDB Cloud. Quando a cota gratuita do mês
acaba, o TiDB recusa conexões novas.

**A foto não sobe e aparece "Não foi possível salvar a imagem agora"**
Confira se o Blob está conectado ao projeto (aba **Storage**) e faça **Redeploy**. Se continuar, a
mensagem completa aparece em **Logs**, no projeto da Vercel.

**A imagem passa de 4 MB**
A Vercel não aceita requisições com mais de 4,5 MB, então o limite das fotos é 4 MB (no computador
também, para ficar igual).

## O que conferimos antes de publicar

- Os testes do backend e do frontend.
- O `vercel build` rodando no computador, com o banco MySQL 8 local: o build preparou o banco e a
  função gerada respondeu login, painel e rotas públicas.
- O TiDB Cloud e o Vercel Blob de verdade só dá para testar depois do deploy.

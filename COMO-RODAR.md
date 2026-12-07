# Como rodar o AmoPatinhas

Passo a passo para rodar o projeto no seu computador, do zero. Na primeira vez leva uns 15 minutos.
Depois disso, é só abrir dois terminais (veja "Toda vez que for rodar de novo").

Os comandos com `&` no começo são para o **PowerShell**, o terminal que o Windows abre por padrão.

## 1. Instalar os programas (só na primeira vez)

- **Node.js 24 LTS**: baixe em https://nodejs.org (a versão marcada como LTS). Depois de instalar,
  abra um terminal **novo** e confira com `node -v`. Tem que aparecer v24.15 ou maior.
- **MySQL 8 ou mais novo**: baixe o MySQL Community Server em https://dev.mysql.com/downloads/mysql/
  e anote a senha que você escolher para o usuário `root`. No Linux: `sudo apt install mysql-server`.
  No macOS: `brew install mysql`.
- **Ferramenta visual para o banco (opcional)**: o MySQL Workbench não abre quando o nome do usuário
  do Windows tem acento (por exemplo, `C:\Users\Kézia`): ele dá o erro "Illegal byte sequence". Nesse
  caso, use o **DBeaver** (https://dbeaver.io) ou o **HeidiSQL** (https://www.heidisql.com), ou só a
  linha de comando, como neste guia.
- **Git**: não é obrigatório para rodar, só para versionar o código.

## 2. Descompactar o projeto

Extraia o `amopatinhas.zip` numa pasta de fácil acesso, por exemplo `C:\projetos\amopatinhas`.

## 3. Criar o banco de dados

1. Abra o arquivo `backend\src\db\criar-banco.sql` no Bloco de Notas.
2. Troque `troque_esta_senha` por uma senha sua. Ela aparece uma vez só. Guarde essa senha, ela
   vai para o `.env` no passo 4.
3. Descubra o nome da pasta do MySQL: abra `C:\Program Files\MySQL` e veja a pasta
   `MySQL Server ...` (por exemplo, `MySQL Server 8.0`). Use esse nome nos comandos abaixo.
4. Abra o cliente do MySQL no PowerShell e digite a senha do `root` quando ele pedir:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
   ```
5. Quando aparecer `mysql>`, copie todo o conteúdo do `criar-banco.sql`, cole no terminal e aperte
   Enter.
6. Confira com o comando abaixo. Tem que aparecer `amopatinhas` e `amopatinhas_teste` na lista:
   ```sql
   SHOW DATABASES;
   ```
7. Saia com `exit`.

No Linux e no macOS dá para rodar o arquivo direto: `mysql -u root -p < backend/src/db/criar-banco.sql`.
No PowerShell o `<` não funciona, por isso o jeito de copiar e colar.

O script cria dois bancos: o `amopatinhas`, que o site usa, e o `amopatinhas_teste`, que só os
testes automáticos usam.

**Importante:** volte o `criar-banco.sql` para `troque_esta_senha` depois de rodar. Esse arquivo
vai para o Git, e a senha de verdade não pode ficar no repositório.

## 4. Configurar e ligar a API (terminal 1)

Abra um terminal na pasta do projeto e rode:

```bash
cd backend
npm install
```

Crie o arquivo `.env` a partir do exemplo:

```bash
copy .env.example .env      # Windows
cp .env.example .env        # Linux e macOS
```

Abra o `.env` e preencha:

- `DB_PASSWORD`: a senha do usuário `amopatinhas`, a que você colocou no script do passo 3 (não é
  a senha do `root`).
- `JWT_SECRET`: um texto aleatório e longo, que assina o login. Gere um com o comando abaixo e
  cole o resultado depois do `=`:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `DADOS_DEMONSTRATIVOS`: deixe `true` enquanto o banco só tiver os dados de teste. Isso mostra o
  aviso de dados fictícios e libera o acesso rápido na tela Entrar.

Agora crie as tabelas, coloque os dados de teste e ligue a API:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

Tem que aparecer `API do AmoPatinhas rodando em http://localhost:3000/api`. Para confirmar, abra
http://localhost:3000/api/saude no navegador. A resposta certa é `{"api":"ok","banco":"ok"}`.

**Deixe esse terminal aberto.** Se fechar, a API para.

Atenção: o `npm run db:seed` apaga os dados das tabelas e coloca os de teste de novo. Só rode quando
quiser voltar o banco ao começo.

## 5. Ligar o site (terminal 2)

Abra **outro** terminal na pasta do projeto:

```bash
cd frontend
npm install
npm start
```

Quando aparecer `Local: http://localhost:4200/`, abra esse endereço no navegador.

## 6. Entrar com as contas de teste

O jeito mais rápido é a parte **Acesso rápido de demonstração**, embaixo do formulário da tela
Entrar: um clique entra na conta, sem digitar nada. No painel, o botão **Trocar de conta** volta
para essa lista.

Se preferir digitar, todas as contas usam a senha `Demo@2026`:

| E-mail | Perfil |
| --- | --- |
| admin@example.org | Administração |
| ong@example.org | ONG (Abrigo Rio Negro) |
| ong2@example.org | ONG (Patas do Tarumã) |
| clinica@example.org | Clínica veterinária (Clínica Veterinária Adrianópolis) |
| tutor1@example.org | Tutor (o Pipoca dele está perdido e tem um aviso novo) |
| tutor2@example.org | Tutora (tem um pedido de adoção esperando a ONG) |
| ong.nova@example.org | ONG que ainda espera aprovação |

### Um roteiro para apresentar

1. **Sem entrar:** busque "Compensa" na página inicial e abra a ficha de um animal. Faça uma
   denúncia e anote o protocolo (ele segue a ordem de cadastro, como `DEN-2026-0004`). Depois
   acompanhe em "Já tenho um protocolo".
2. **Acessibilidade:** na barra do topo, aumente o texto com **A+**, ligue o **Alto contraste** e
   mostre o **Libras** (o VLibras precisa de internet). Desligue tudo antes de seguir.
3. **Tutora 2:** pelo acesso rápido, abra a ficha da Iara (AP-2026-0006) e clique em "Quero adotar".
4. **Abrigo Rio Negro:** em "Trocar de conta", entre na ONG. Em "Adoções", coloque o pedido do
   Tucumã em análise e aprove. O Tucumã passa para a tutora, some da lista de adoção e a ficha dele
   mostra o histórico de responsáveis.
5. **Clínica:** abra a ficha de um animal e registre uma vacina em "Ficha de saúde".
6. **Tutor 1:** abra a ficha do Pipoca (AP-2026-0017). Os dados do tutor aparecem para ele, mas não
   para o público: mostre a mesma ficha sem login.
7. **Administração:** veja a denúncia que você fez, aprove a "ONG Ponta Negra", abra os relatórios
   e cadastre um animal escolhendo "Um tutor" como responsável.

Para voltar tudo ao começo depois da apresentação, rode `npm run db:seed` na pasta `backend`.

## Toda vez que for rodar de novo

O MySQL costuma ligar sozinho junto com o computador. Depois é só:

```bash
# terminal 1
cd backend
npm run dev

# terminal 2
cd frontend
npm start
```

## Atualizar de uma versão anterior

1. Copie o seu `backend\.env` e a pasta `backend\uploads` (as fotos) da versão antiga para a nova.
2. Rode `npm install` no `backend` e no `frontend`.
3. No `backend`, rode `npm run db:migrate`. Ele tira a palavra "Exemplo" dos nomes das ONGs e
   clínicas de teste sem apagar o que vocês cadastraram.
4. Se quiser os dados de teste zerados, rode também `npm run db:seed` (ele apaga tudo antes).

## Mostrar as telas sem banco

Se o MySQL não estiver disponível (por exemplo, num computador emprestado), dá para mostrar as
páginas públicas com dados fictícios:

```bash
cd frontend
npm run start:demo
```

Nesse modo o login, os cadastros e as denúncias não funcionam, porque dependem da API.

## Rodar os testes

```bash
cd backend
npm test                  # 18 testes unitários, não precisa de banco
npm run test:integracao   # 38 testes da API no banco amopatinhas_teste

cd frontend
npm test                  # 37 testes
```

O `test:integracao` apaga e recria os dados do `amopatinhas_teste` toda vez. O banco `amopatinhas`
não é mexido.

## Problemas comuns

**O `npm install` do frontend fala em "minimum Node.js version"**
O Node está desatualizado. Instale o Node.js 24 LTS e abra um terminal novo.

**`'mysql' não é reconhecido como um comando` (Windows)**
O MySQL não está no PATH. Use o caminho completo, como no passo 3. No PowerShell, o `&` antes do
caminho entre aspas é obrigatório.

**`O operador '<' está reservado para uso futuro` (PowerShell)**
O PowerShell não aceita o `<`. Use o jeito de copiar e colar do passo 3.

**O MySQL Workbench não abre ou mostra "Illegal byte sequence"**
Acontece quando o nome do usuário do Windows tem acento. Não precisa dele: use a linha de comando
(passo 3), o DBeaver ou o HeidiSQL.

**A API diz "Não foi possível conectar ao MySQL" ou `/api/saude` mostra `"banco":"indisponível"`**
O MySQL não está ligado. No Windows, abra "Serviços", procure o serviço do MySQL (o nome muda com a
versão, por exemplo `MySQL80`) e clique em Iniciar.

**"Access denied for user 'amopatinhas'" ou "O MySQL recusou o usuário ou a senha informados no .env"**
A senha do `DB_PASSWORD` não é a senha que o usuário `amopatinhas` tem no MySQL. Rodar o
`criar-banco.sql` de novo **não resolve**: se o usuário já existe, o script não muda a senha dele.
Para definir a senha de novo:

1. Entre como `root`:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p
   ```
2. Troque a senha (use a mesma que vai colocar no `.env`):
   ```sql
   ALTER USER 'amopatinhas'@'localhost' IDENTIFIED BY 'sua_senha_nova';
   exit
   ```
3. Coloque a mesma senha no `DB_PASSWORD` do `backend\.env` e rode `npm run dev` de novo.
4. Para conferir, entre com o próprio usuário. Se aparecer `mysql>`, a senha está certa:
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u amopatinhas -p
   ```

**"O banco informado em DB_NAME não existe"**
O passo 3 não foi feito. Rode o `criar-banco.sql`.

**"As tabelas ainda não existem"**
Rode `npm run db:migrate` e `npm run db:seed` na pasta `backend`.

**"E-mail ou senha incorretos" com as contas de teste**
Os dados de teste não foram inseridos. Rode `npm run db:seed` na pasta `backend`.

**O acesso rápido não aparece na tela Entrar**
Confira se o `.env` tem `DADOS_DEMONSTRATIVOS=true`, reinicie a API (`npm run dev`) e veja se rodou o
`npm run db:seed`: os botões só aparecem para as contas de teste que existem no banco.

**O site abre, mas mostra "A API não respondeu"**
O terminal 1 (API) está fechado ou parou com erro. Rode `npm run dev` de novo na pasta `backend`
e leia a mensagem que aparecer.

**Aviso "JWT_SECRET não definido" ao ligar a API**
Preencha o `JWT_SECRET` no `.env` (passo 4). Sem ele a API funciona, mas todo mundo precisa entrar
de novo sempre que ela reinicia.

**"Port 4200 is already in use" ou a porta 3000 ocupada**
Já tem outra cópia rodando. Feche o terminal antigo ou reinicie o computador e tente de novo.

**O mapa da página de ONGs ou o botão de Libras não carregam**
Os dois precisam de internet: o mapa baixa as imagens do OpenStreetMap e o Libras usa o VLibras, do
governo federal. O resto do site funciona sem eles.

-- Rode uma única vez, como administrador do MySQL (ex.: mysql -u root -p < src/db/criar-banco.sql).
-- No PowerShell o "<" não funciona: abra o cliente do MySQL e cole este conteúdo (veja o COMO-RODAR.md).
--
-- Troque a senha abaixo e use a mesma no arquivo .env (DB_PASSWORD).
-- ATENÇÃO: este arquivo vai para o Git. Depois de rodar, volte a senha para troque_esta_senha.
-- Se o usuário amopatinhas já existir, o CREATE USER IF NOT EXISTS não muda a senha dele.
-- Para trocar a senha de um usuário que já existe:
--   ALTER USER 'amopatinhas'@'localhost' IDENTIFIED BY 'sua_senha_nova';
CREATE DATABASE IF NOT EXISTS amopatinhas
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- Banco separado para os testes automáticos (npm run test:integracao), que apagam e recriam os dados
CREATE DATABASE IF NOT EXISTS amopatinhas_teste
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'amopatinhas'@'localhost' IDENTIFIED BY 'troque_esta_senha';
GRANT ALL PRIVILEGES ON amopatinhas.* TO 'amopatinhas'@'localhost';
GRANT ALL PRIVILEGES ON amopatinhas_teste.* TO 'amopatinhas'@'localhost';
FLUSH PRIVILEGES;

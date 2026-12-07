/**
 * Configuração do Knex, usada pela API e pela linha de comando
 * (npm run db:migrate, npm run db:seed).
 */
const config = require('./src/config/env');

module.exports = {
  client: 'mysql2',
  // Sem "charset" aqui de propósito: com ele, o Knex põe "default character set" em cada tabela
  // e o TiDB usa utf8mb4_bin, em que a busca diferencia maiúsculas e acentos. Sem ele, as tabelas
  // herdam a collation do banco (utf8mb4_0900_ai_ci). A conexão do mysql2 já é utf8mb4 por padrão.
  connection: {
    ...config.banco,
    // Datas (DATE) chegam como texto "AAAA-MM-DD", sem conversão de fuso horário.
    dateStrings: true,
  },
  // Na Vercel cada cópia da função abre as próprias conexões: poucas bastam
  pool: { min: 0, max: config.naVercel ? 3 : 10 },
  migrations: {
    directory: './src/db/migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './src/db/seeds',
  },
};

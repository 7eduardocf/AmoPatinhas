/** Executado uma vez antes dos testes de integração: recria as tabelas e os dados de demonstração. */
module.exports = async () => {
  require('./ambiente');
  const knex = require('knex')(require('../../knexfile'));
  await knex.migrate.latest();
  await knex.seed.run();
  await knex.destroy();
};

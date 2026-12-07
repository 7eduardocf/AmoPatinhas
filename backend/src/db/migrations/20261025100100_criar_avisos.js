/** Avisos de "encontrei este animal", enviados para o responsável por um animal perdido. */
exports.up = function (knex) {
  return knex.schema.createTable('avisos', (t) => {
    t.increments('id').primary();
    t.integer('animal_id').unsigned().notNullable()
      .references('id').inTable('animais').onDelete('CASCADE');
    t.string('local_referencia', 255).notNullable();
    t.date('data_avistamento').nullable();
    t.text('mensagem').nullable();
    t.string('contato', 160).nullable();
    t.boolean('lido').notNullable().defaultTo(false);
    t.timestamp('criado_em').notNullable().defaultTo(knex.fn.now());
    t.index(['animal_id', 'lido']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('avisos');
};

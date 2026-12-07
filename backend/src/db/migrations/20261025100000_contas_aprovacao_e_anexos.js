/**
 * Semana 09 em diante: contas ativas/inativas, aceite dos termos (LGPD),
 * aprovação de ONGs e clínicas pelo administrador e anexo nas denúncias.
 */
exports.up = async function (knex) {
  await knex.schema.alterTable('usuarios', (t) => {
    t.boolean('ativo').notNullable().defaultTo(true);
    t.timestamp('aceitou_termos_em').nullable();
  });

  await knex.schema.alterTable('instituicoes', (t) => {
    t.boolean('aprovada').notNullable().defaultTo(false);
  });
  // Instituições que já existiam continuam aparecendo no site
  await knex('instituicoes').update({ aprovada: true });

  await knex.schema.alterTable('denuncias', (t) => {
    t.boolean('anonima').notNullable().defaultTo(false);
    t.string('anexo', 255).nullable();
  });
};

exports.down = async function (knex) {
  await knex.schema.alterTable('denuncias', (t) => {
    t.dropColumn('anexo');
    t.dropColumn('anonima');
  });
  await knex.schema.alterTable('instituicoes', (t) => {
    t.dropColumn('aprovada');
  });
  await knex.schema.alterTable('usuarios', (t) => {
    t.dropColumn('aceitou_termos_em');
    t.dropColumn('ativo');
  });
};

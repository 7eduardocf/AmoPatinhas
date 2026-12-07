const db = require('../db/conexao');

async function listar({ tipo, incluirPendentes = false }) {
  const consulta = db('instituicoes as i')
    .select(
      'i.id',
      'i.tipo',
      'i.nome',
      'i.descricao',
      'i.servicos',
      'i.bairro',
      'i.endereco',
      'i.telefone',
      'i.email',
      'i.site',
      'i.horario',
      'i.latitude',
      'i.longitude',
      'i.aprovada',
    )
    .select({
      animais_sob_cuidado: db('vinculos_responsavel as v')
        .count('*')
        .whereRaw('v.instituicao_id = i.id')
        .whereNull('v.fim'),
    })
    // ONGs primeiro, depois clínicas (em ENUM, o MySQL ordena pela posição do valor, não pelo texto)
    .orderByRaw("case when i.tipo = 'ong' then 0 else 1 end")
    .orderBy('i.nome', 'asc');

  if (tipo) consulta.where('i.tipo', tipo);
  // No site público só aparecem instituições aprovadas pelo administrador
  if (!incluirPendentes) consulta.where('i.aprovada', true);

  return consulta;
}

function buscarDoUsuario(usuarioId) {
  return db('instituicoes').where({ usuario_id: usuarioId }).first();
}

function atualizar(id, dados) {
  return db('instituicoes').where({ id }).update({ ...dados, atualizado_em: db.fn.now() });
}

function buscar(id) {
  return db('instituicoes').where({ id }).first();
}

module.exports = { listar, buscarDoUsuario, atualizar, buscar };

const db = require('../db/conexao');

function criar(dados) {
  return db('avisos').insert(dados);
}

function buscar(id) {
  return db('avisos').where({ id }).first();
}

/** Avisos dos animais pelos quais o usuário responde hoje (ou todos, para o administrador). */
function listar({ usuarioId, instituicaoId, todos = false }) {
  const consulta = db('avisos as av')
    .join('animais as a', 'a.id', 'av.animal_id')
    .join('vinculos_responsavel as v', (join) => {
      join.on('v.animal_id', 'a.id').andOnNull('v.fim');
    })
    .select('av.*', 'a.codigo as animal_codigo', 'a.nome as animal_nome', 'a.situacao as animal_situacao')
    .orderBy('av.lido', 'asc')
    .orderBy('av.criado_em', 'desc');

  if (!todos) {
    consulta.where((sub) => {
      sub.where({ 'v.tipo': 'tutor', 'v.usuario_id': usuarioId });
      if (instituicaoId) sub.orWhere({ 'v.tipo': 'instituicao', 'v.instituicao_id': instituicaoId });
    });
  }
  return consulta;
}

function marcarLido(id) {
  return db('avisos').where({ id }).update({ lido: true });
}

module.exports = { criar, buscar, listar, marcarLido };

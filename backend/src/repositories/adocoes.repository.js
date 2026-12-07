const db = require('../db/conexao');

const COLUNAS = [
  's.id',
  's.status',
  's.mensagem',
  's.criado_em',
  's.atualizado_em',
  'a.codigo as animal_codigo',
  'a.nome as animal_nome',
  'a.especie as animal_especie',
  'a.situacao as animal_situacao',
  'a.foto_url as animal_foto_url',
];

function buscar(id) {
  return db('solicitacoes_adocao').where({ id }).first();
}

function existeAtiva(animalId, usuarioId) {
  return db('solicitacoes_adocao')
    .where({ animal_id: animalId, usuario_id: usuarioId })
    .whereIn('status', ['pendente', 'em_analise'])
    .first('id');
}

async function criar(dados) {
  const [id] = await db('solicitacoes_adocao').insert(dados);
  return id;
}

function listarDoUsuario(usuarioId) {
  return db('solicitacoes_adocao as s')
    .join('animais as a', 'a.id', 's.animal_id')
    .select(COLUNAS)
    .where('s.usuario_id', usuarioId)
    .orderBy('s.criado_em', 'desc')
    .orderBy('s.id', 'desc');
}

/** Pedidos de animais que estão ou já estiveram sob cuidado da instituição. */
function listarRecebidas({ instituicaoId, todas = false }) {
  const consulta = db('solicitacoes_adocao as s')
    .join('animais as a', 'a.id', 's.animal_id')
    .join('usuarios as u', 'u.id', 's.usuario_id')
    .select(COLUNAS)
    .select('u.nome as interessado_nome', 'u.email as interessado_email', 'u.telefone as interessado_telefone')
    .orderByRaw("case s.status when 'pendente' then 0 when 'em_analise' then 1 else 2 end")
    .orderBy('s.criado_em', 'desc');

  if (!todas) {
    consulta.whereExists(
      db('vinculos_responsavel as v')
        .select(db.raw('1'))
        .whereRaw('v.animal_id = s.animal_id')
        .andWhere('v.instituicao_id', instituicaoId),
    );
  }
  return consulta;
}

function atualizarStatus(id, status, analisadoPor, conexao = db) {
  return conexao('solicitacoes_adocao')
    .where({ id })
    .update({ status, analisado_por: analisadoPor, atualizado_em: conexao.fn.now() });
}

/**
 * Aprovação: o pedido é aprovado, o vínculo antigo é encerrado, o adotante passa a ser
 * o responsável, o animal fica como "adotado" e os outros pedidos ativos são recusados.
 */
function aprovar({ solicitacao, analisadoPor, vinculoAtualId, hoje }) {
  return db.transaction(async (trx) => {
    await atualizarStatus(solicitacao.id, 'aprovada', analisadoPor, trx);
    if (vinculoAtualId) {
      await trx('vinculos_responsavel').where({ id: vinculoAtualId }).update({ fim: hoje });
    }
    await trx('vinculos_responsavel').insert({
      animal_id: solicitacao.animal_id,
      tipo: 'tutor',
      usuario_id: solicitacao.usuario_id,
      inicio: hoje,
    });
    await trx('animais')
      .where({ id: solicitacao.animal_id })
      .update({ situacao: 'adotado', atualizado_em: trx.fn.now() });
    await trx('solicitacoes_adocao')
      .where({ animal_id: solicitacao.animal_id })
      .whereNot({ id: solicitacao.id })
      .whereIn('status', ['pendente', 'em_analise'])
      .update({ status: 'recusada', analisado_por: analisadoPor, atualizado_em: trx.fn.now() });
  });
}

module.exports = { buscar, existeAtiva, criar, listarDoUsuario, listarRecebidas, atualizarStatus, aprovar };

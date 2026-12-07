const db = require('../db/conexao');

async function criar(dados) {
  const [id] = await db('denuncias').insert(dados);
  return id;
}

function protocoloExiste(protocolo) {
  return db('denuncias').where({ protocolo }).first('id');
}

function buscarPorProtocolo(protocolo) {
  return db('denuncias')
    .select('protocolo', 'categoria', 'status', 'criado_em', 'atualizado_em')
    .where({ protocolo })
    .first();
}

function buscar(id) {
  return db('denuncias').where({ id }).first();
}

function listar({ status }) {
  const consulta = db('denuncias as d')
    .leftJoin('usuarios as u', 'u.id', 'd.usuario_id')
    .select('d.*', 'u.nome as autor_nome', 'u.email as autor_email')
    .orderByRaw(
      "case d.status when 'registrada' then 0 when 'em_analise' then 1 when 'encaminhada' then 2 else 3 end",
    )
    .orderBy('d.criado_em', 'desc');
  if (status) consulta.where('d.status', status);
  return consulta;
}

function atualizarStatus(id, status) {
  return db('denuncias').where({ id }).update({ status, atualizado_em: db.fn.now() });
}

module.exports = { criar, protocoloExiste, buscarPorProtocolo, buscar, listar, atualizarStatus };

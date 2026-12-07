const db = require('../db/conexao');

/**
 * Próximo protocolo do ano, na ordem de cadastro: DEN-2026-0001, DEN-2026-0002...
 * Segue o mesmo padrão do código dos animais (AP-2026-0001). Protocolos antigos,
 * com 6 letras e números aleatórios, continuam valendo e não entram na contagem.
 */
async function proximoProtocolo(trx, ano) {
  const ultimo = await trx('denuncias')
    .where('protocolo', 'like', `DEN-${ano}-%`)
    .whereRaw('protocolo regexp ?', [`^DEN-${ano}-[0-9]{4,5}$`])
    .orderByRaw('length(protocolo) desc, protocolo desc')
    .forUpdate()
    .first('protocolo');
  const sequencia = ultimo ? Number(ultimo.protocolo.split('-')[2]) + 1 : 1;
  return `DEN-${ano}-${String(sequencia).padStart(4, '0')}`;
}

/** Grava a denúncia e gera o protocolo na mesma transação, para dois envios não pegarem o mesmo número. */
function criar(dados, ano) {
  return db.transaction(async (trx) => {
    const protocolo = await proximoProtocolo(trx, ano);
    const [id] = await trx('denuncias').insert({ ...dados, protocolo });
    return { id, protocolo };
  });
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

module.exports = { criar, buscarPorProtocolo, buscar, listar, atualizarStatus };

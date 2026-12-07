const db = require('../db/conexao');

function contarPor(tabela, coluna, filtro) {
  return db(tabela).select(`${coluna} as chave`).count({ total: '*' }).where(filtro).groupBy(coluna);
}

/** Números do painel administrativo para um período (datas AAAA-MM-DD, inclusivas). */
async function gerar({ inicio, fim }) {
  const noPeriodo = (coluna) => (consulta) =>
    consulta.where(coluna, '>=', `${inicio} 00:00:00`).andWhere(coluna, '<=', `${fim} 23:59:59`);

  const [animaisCadastrados, adocoes, denunciasPorStatus, denunciasPorCategoria, saude, porBairro, porSituacao] =
    await Promise.all([
      db('animais').count({ total: '*' }).modify(noPeriodo('criado_em')).first(),
      db('solicitacoes_adocao').select('status as chave').count({ total: '*' })
        .modify(noPeriodo('atualizado_em')).groupBy('status'),
      db('denuncias').select('status as chave').count({ total: '*' })
        .modify(noPeriodo('criado_em')).groupBy('status'),
      db('denuncias').select('categoria as chave').count({ total: '*' })
        .modify(noPeriodo('criado_em')).groupBy('categoria'),
      db('registros_saude').select('tipo as chave').count({ total: '*' })
        .whereBetween('data', [inicio, fim]).groupBy('tipo'),
      db('animais').select(db.raw("coalesce(bairro, 'Não informado') as chave")).count({ total: '*' })
        .groupBy('chave').orderBy('total', 'desc').limit(8),
      contarPor('animais', 'situacao', {}),
    ]);

  return {
    animaisCadastrados: Number(animaisCadastrados.total),
    adocoes,
    denunciasPorStatus,
    denunciasPorCategoria,
    saude,
    porBairro,
    porSituacao,
  };
}

module.exports = { gerar };

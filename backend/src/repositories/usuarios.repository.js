const db = require('../db/conexao');
const { escaparLike } = require('../utils/like');

function buscarPorEmail(email) {
  return db('usuarios').where({ email }).first();
}

/** Usuário da sessão, com a instituição que ele administra (se houver). */
function buscarSessao(id) {
  return db('usuarios as u')
    .leftJoin('instituicoes as i', 'i.usuario_id', 'u.id')
    .select(
      'u.id',
      'u.nome',
      'u.email',
      'u.perfil',
      'u.telefone',
      'u.ativo',
      'i.id as instituicao_id',
      'i.nome as instituicao_nome',
      'i.tipo as instituicao_tipo',
      'i.aprovada as instituicao_aprovada',
    )
    .where('u.id', id)
    .first();
}

async function existe(campo, valor) {
  if (!valor) return false;
  return Boolean(await db('usuarios').where(campo, valor).first('id'));
}

async function criarComInstituicao(usuario, instituicao) {
  return db.transaction(async (trx) => {
    const [id] = await trx('usuarios').insert(usuario);
    if (instituicao) {
      await trx('instituicoes').insert({ ...instituicao, usuario_id: id, aprovada: false });
    }
    return id;
  });
}

function listar({ perfil, busca }) {
  const consulta = db('usuarios as u')
    .leftJoin('instituicoes as i', 'i.usuario_id', 'u.id')
    .select(
      'u.id',
      'u.nome',
      'u.email',
      'u.perfil',
      'u.telefone',
      'u.ativo',
      'u.criado_em',
      'i.nome as instituicao_nome',
    )
    .orderBy('u.criado_em', 'desc')
    .orderBy('u.id', 'desc');

  if (perfil) consulta.where('u.perfil', perfil);
  if (busca) {
    const termo = `%${escaparLike(busca)}%`;
    consulta.where((sub) => sub.where('u.nome', 'like', termo).orWhere('u.email', 'like', termo));
  }
  return consulta;
}

function definirAtivo(id, ativo) {
  return db('usuarios').where({ id }).update({ ativo, atualizado_em: db.fn.now() });
}

/** Contas pelo e-mail, com a instituição que administram (usado na entrada rápida de demonstração). */
function listarPorEmails(emails) {
  return db('usuarios as u')
    .leftJoin('instituicoes as i', 'i.usuario_id', 'u.id')
    .select('u.id', 'u.nome', 'u.email', 'u.perfil', 'u.ativo', 'i.nome as instituicao_nome')
    .whereIn('u.email', emails);
}

module.exports = { buscarPorEmail, buscarSessao, existe, criarComInstituicao, listar, definirAtivo, listarPorEmails };

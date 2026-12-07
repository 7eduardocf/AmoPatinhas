const usuariosRepository = require('../repositories/usuarios.repository');
const { ErroApp } = require('../utils/erro-app');
const { NOME_COOKIE, lerToken } = require('../utils/seguranca');

async function carregarUsuario(req) {
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return null;
  const dados = lerToken(token);
  if (!dados) return null;
  const usuario = await usuariosRepository.buscarSessao(Number(dados.sub));
  return usuario && usuario.ativo ? usuario : null;
}

/** Exige uma sessão válida. O usuário fica disponível em req.usuario. */
async function autenticar(req, res, next) {
  req.usuario = await carregarUsuario(req);
  if (!req.usuario) {
    throw new ErroApp(401, 'Entre na sua conta para continuar.');
  }
  next();
}

/** Identifica o usuário quando há sessão, mas não bloqueia visitantes. */
async function autenticarOpcional(req, res, next) {
  req.usuario = await carregarUsuario(req);
  next();
}

/**
 * Permissão por perfil, conferida no servidor.
 * Esconder botões no front-end não basta: a API sempre confere quem está pedindo.
 */
function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      return next(new ErroApp(403, 'Seu perfil não tem permissão para esta ação.'));
    }
    return next();
  };
}

module.exports = { autenticar, autenticarOpcional, exigirPerfil };

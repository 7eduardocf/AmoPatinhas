const authService = require('../services/auth.service');
const { iniciarSessao, encerrarSessao } = require('../utils/seguranca');

async function cadastrar(req, res) {
  const usuario = await authService.cadastrar(req.validado.body);
  iniciarSessao(res, usuario);
  res.status(201).json({ usuario: authService.paraUsuarioPublico(usuario) });
}

async function entrar(req, res) {
  const usuario = await authService.entrar(req.validado.body);
  iniciarSessao(res, usuario);
  res.json({ usuario: authService.paraUsuarioPublico(usuario) });
}

function sair(req, res) {
  encerrarSessao(res);
  res.status(204).end();
}

function eu(req, res) {
  res.json({ usuario: req.usuario ? authService.paraUsuarioPublico(req.usuario) : null });
}

module.exports = { cadastrar, entrar, sair, eu };

const animaisService = require('../services/animais.service');
const avisosService = require('../services/avisos.service');

// No Express 5, erros lançados em funções async chegam automaticamente ao middleware de erros.

async function listar(req, res) {
  res.json(await animaisService.listar(req.validado.query));
}

async function obter(req, res) {
  res.json(await animaisService.obterPorCodigo(req.validado.params.codigo, req.usuario));
}

async function criar(req, res) {
  res.status(201).json(await animaisService.criar(req.usuario, req.validado.body));
}

async function atualizar(req, res) {
  res.json(await animaisService.atualizar(req.usuario, req.validado.params.codigo, req.validado.body));
}

async function definirFoto(req, res) {
  res.json(await animaisService.definirFoto(req.usuario, req.validado.params.codigo, req.file));
}

async function registrarSaude(req, res) {
  res.status(201).json(await animaisService.registrarSaude(req.usuario, req.validado.params.codigo, req.validado.body));
}

async function meus(req, res) {
  res.json(await animaisService.listarDoUsuario(req.usuario));
}

async function enviarAviso(req, res) {
  res.status(201).json(await avisosService.enviar(req.validado.params.codigo, req.validado.body));
}

module.exports = { listar, obter, criar, atualizar, definirFoto, registrarSaude, meus, enviarAviso };

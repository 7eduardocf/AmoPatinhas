const instituicoesRepository = require('../repositories/instituicoes.repository');
const config = require('../config/env');
const { ErroApp } = require('../utils/erro-app');

function paraInstituicao(linha) {
  return {
    id: linha.id,
    tipo: linha.tipo,
    nome: linha.nome,
    descricao: linha.descricao,
    servicos: linha.servicos
      ? linha.servicos.split(';').map((servico) => servico.trim()).filter(Boolean)
      : [],
    bairro: linha.bairro,
    endereco: linha.endereco,
    telefone: linha.telefone,
    email: linha.email,
    site: linha.site,
    horario: linha.horario,
    animaisSobCuidado: Number(linha.animais_sob_cuidado || 0),
    latitude: linha.latitude === null || linha.latitude === undefined ? null : Number(linha.latitude),
    longitude: linha.longitude === null || linha.longitude === undefined ? null : Number(linha.longitude),
    aprovada: linha.aprovada === undefined ? true : Boolean(linha.aprovada),
  };
}

async function listar(filtros) {
  const linhas = await instituicoesRepository.listar(filtros);
  return {
    itens: linhas.map(paraInstituicao),
    dadosDemonstrativos: config.dadosDemonstrativos,
  };
}

/* ---------- Instituição do usuário logado (ONG ou clínica) ---------- */

async function minha(usuario) {
  const linha = await instituicoesRepository.buscarDoUsuario(usuario.id);
  if (!linha) throw new ErroApp(404, 'Sua conta não está ligada a uma instituição.');
  return { instituicao: paraInstituicao(linha) };
}

async function atualizarMinha(usuario, dados) {
  const linha = await instituicoesRepository.buscarDoUsuario(usuario.id);
  if (!linha) throw new ErroApp(404, 'Sua conta não está ligada a uma instituição.');
  await instituicoesRepository.atualizar(linha.id, {
    nome: dados.nome,
    descricao: dados.descricao ?? null,
    servicos: dados.servicos ?? null,
    bairro: dados.bairro ?? null,
    endereco: dados.endereco ?? null,
    telefone: dados.telefone ?? null,
    email: dados.email ?? null,
    site: dados.site ?? null,
    horario: dados.horario ?? null,
    latitude: dados.latitude ?? null,
    longitude: dados.longitude ?? null,
  });
  return minha(usuario);
}

/* ---------- Administração ---------- */

async function listarTodas() {
  const linhas = await instituicoesRepository.listar({ incluirPendentes: true });
  return { itens: linhas.map(paraInstituicao) };
}

async function definirAprovacao(id, aprovada) {
  const linha = await instituicoesRepository.buscar(id);
  if (!linha) throw new ErroApp(404, 'Instituição não encontrada.');
  await instituicoesRepository.atualizar(id, { aprovada });
  return { id, aprovada };
}

module.exports = { listar, minha, atualizarMinha, listarTodas, definirAprovacao };

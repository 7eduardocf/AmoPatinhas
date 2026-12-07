const adocoesRepository = require('../repositories/adocoes.repository');
const animaisRepository = require('../repositories/animais.repository');
const { podeMudarStatusAdocao } = require('../domain/transicoes');
const { ErroApp } = require('../utils/erro-app');
const { hojeEmManaus } = require('../utils/datas');
const { ehResponsavel, instituicaoAprovada } = require('./permissoes');

function paraSolicitacao(linha) {
  return {
    id: linha.id,
    status: linha.status,
    mensagem: linha.mensagem,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
    animal: {
      codigo: linha.animal_codigo,
      nome: linha.animal_nome,
      especie: linha.animal_especie,
      situacao: linha.animal_situacao,
      fotoUrl: linha.animal_foto_url,
    },
    interessado: linha.interessado_nome
      ? { nome: linha.interessado_nome, email: linha.interessado_email, telefone: linha.interessado_telefone }
      : undefined,
  };
}

async function solicitar(usuario, { codigo, mensagem }) {
  if (usuario.perfil !== 'tutor') {
    throw new ErroApp(403, 'Pedidos de adoção são feitos por contas de pessoa física (tutor ou adotante).');
  }
  const animal = await animaisRepository.buscarBasico(codigo.toUpperCase());
  if (!animal) throw new ErroApp(404, 'Animal não encontrado.');
  if (animal.situacao !== 'disponivel') {
    throw new ErroApp(409, 'Este animal não está disponível para adoção no momento.');
  }
  if (await adocoesRepository.existeAtiva(animal.id, usuario.id)) {
    throw new ErroApp(409, 'Você já tem um pedido em andamento para este animal.');
  }
  const id = await adocoesRepository.criar({ animal_id: animal.id, usuario_id: usuario.id, mensagem });
  return { id, status: 'pendente' };
}

async function minhas(usuario) {
  const linhas = await adocoesRepository.listarDoUsuario(usuario.id);
  return { itens: linhas.map(paraSolicitacao) };
}

async function recebidas(usuario) {
  if (usuario.perfil !== 'admin' && !instituicaoAprovada(usuario)) return { itens: [] };
  const linhas = await adocoesRepository.listarRecebidas({
    instituicaoId: usuario.instituicao_id,
    todas: usuario.perfil === 'admin',
  });
  return { itens: linhas.map(paraSolicitacao) };
}

async function mudarStatus(usuario, id, novoStatus) {
  const solicitacao = await adocoesRepository.buscar(id);
  if (!solicitacao) throw new ErroApp(404, 'Pedido de adoção não encontrado.');

  const vinculo = await animaisRepository.vinculoAtual(solicitacao.animal_id);
  const podeAnalisar = usuario.perfil === 'admin' || (usuario.perfil === 'ong' && ehResponsavel(usuario, vinculo));
  if (!podeAnalisar) throw new ErroApp(403, 'Só a ONG responsável pelo animal analisa este pedido.');

  if (!podeMudarStatusAdocao(solicitacao.status, novoStatus, usuario.perfil)) {
    throw new ErroApp(409, `Um pedido "${solicitacao.status}" não pode passar para "${novoStatus}".`);
  }

  if (novoStatus === 'aprovada') {
    const animal = await animaisRepository.buscarPorId(solicitacao.animal_id);
    if (animal.situacao !== 'disponivel') {
      throw new ErroApp(409, 'O animal não está mais disponível para adoção.');
    }
    await adocoesRepository.aprovar({
      solicitacao,
      analisadoPor: usuario.id,
      vinculoAtualId: vinculo?.id,
      hoje: hojeEmManaus(),
    });
  } else {
    await adocoesRepository.atualizarStatus(id, novoStatus, usuario.id);
  }
  return { id, status: novoStatus };
}

module.exports = { solicitar, minhas, recebidas, mudarStatus };

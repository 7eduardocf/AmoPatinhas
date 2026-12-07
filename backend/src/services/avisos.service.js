const avisosRepository = require('../repositories/avisos.repository');
const animaisRepository = require('../repositories/animais.repository');
const { ErroApp } = require('../utils/erro-app');
const { hojeEmManaus } = require('../utils/datas');
const { ehResponsavel, instituicaoAprovada } = require('./permissoes');

async function enviar(codigo, dados) {
  const animal = await animaisRepository.buscarBasico(codigo.toUpperCase());
  if (!animal) throw new ErroApp(404, 'Animal não encontrado.');
  if (animal.situacao !== 'perdido') {
    throw new ErroApp(409, 'Este animal não está marcado como perdido.');
  }
  if (dados.dataAvistamento && dados.dataAvistamento > hojeEmManaus()) {
    throw new ErroApp(400, 'A data não pode estar no futuro.');
  }
  await avisosRepository.criar({
    animal_id: animal.id,
    local_referencia: dados.localReferencia,
    data_avistamento: dados.dataAvistamento ?? null,
    mensagem: dados.mensagem ?? null,
    contato: dados.contato ?? null,
  });
  return { enviado: true };
}

async function meus(usuario) {
  const linhas = await avisosRepository.listar({
    usuarioId: usuario.id,
    instituicaoId: instituicaoAprovada(usuario) ? usuario.instituicao_id : null,
    todos: usuario.perfil === 'admin',
  });
  return {
    itens: linhas.map((linha) => ({
      id: linha.id,
      localReferencia: linha.local_referencia,
      dataAvistamento: linha.data_avistamento,
      mensagem: linha.mensagem,
      contato: linha.contato,
      lido: Boolean(linha.lido),
      criadoEm: linha.criado_em,
      animal: { codigo: linha.animal_codigo, nome: linha.animal_nome, situacao: linha.animal_situacao },
    })),
  };
}

async function marcarLido(usuario, id) {
  const aviso = await avisosRepository.buscar(id);
  if (!aviso) throw new ErroApp(404, 'Aviso não encontrado.');
  const vinculo = await animaisRepository.vinculoAtual(aviso.animal_id);
  if (usuario.perfil !== 'admin' && !ehResponsavel(usuario, vinculo)) {
    throw new ErroApp(403, 'Este aviso é de um animal sob responsabilidade de outra pessoa.');
  }
  await avisosRepository.marcarLido(id);
  return { id, lido: true };
}

module.exports = { enviar, meus, marcarLido };

const denunciasRepository = require('../repositories/denuncias.repository');
const { podeMudarStatusDenuncia } = require('../domain/transicoes');
const { ErroApp } = require('../utils/erro-app');
const { codigoAleatorio } = require('../utils/seguranca');
const { apagarUpload, caminhoDoUpload } = require('../middlewares/upload');
const { hojeEmManaus } = require('../utils/datas');

async function gerarProtocolo() {
  const ano = hojeEmManaus().slice(0, 4);
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    const protocolo = `DEN-${ano}-${codigoAleatorio(6)}`;
    if (!(await denunciasRepository.protocoloExiste(protocolo))) return protocolo;
  }
  throw new Error('Não foi possível gerar um protocolo único.');
}

/**
 * Registra a denúncia. Quando ela é anônima, nem a conta (se houver sessão)
 * nem o contato são gravados.
 */
async function registrar(usuario, dados, arquivo) {
  try {
    if (dados.dataOcorrencia && dados.dataOcorrencia > hojeEmManaus()) {
      throw new ErroApp(400, 'A data da ocorrência não pode estar no futuro.');
    }
    const protocolo = await gerarProtocolo();
    await denunciasRepository.criar({
      protocolo,
      categoria: dados.categoria,
      descricao: dados.descricao,
      data_ocorrencia: dados.dataOcorrencia ?? null,
      local_referencia: dados.localReferencia,
      bairro: dados.bairro ?? null,
      anonima: dados.anonima,
      usuario_id: dados.anonima ? null : (usuario?.id ?? null),
      contato_retorno: dados.anonima ? null : (dados.contatoRetorno ?? null),
      anexo: arquivo?.filename ?? null,
    });
    return { protocolo, status: 'registrada' };
  } catch (erro) {
    if (arquivo) apagarUpload('denuncias', arquivo.filename);
    throw erro;
  }
}

/** Consulta pública: só o andamento, nunca o conteúdo da denúncia. */
async function consultar(protocolo) {
  const denuncia = await denunciasRepository.buscarPorProtocolo(protocolo);
  if (!denuncia) throw new ErroApp(404, 'Nenhuma denúncia encontrada com este protocolo.');
  return {
    protocolo: denuncia.protocolo,
    categoria: denuncia.categoria,
    status: denuncia.status,
    criadoEm: denuncia.criado_em,
    atualizadoEm: denuncia.atualizado_em,
  };
}

async function listar(filtros) {
  const linhas = await denunciasRepository.listar(filtros);
  return {
    itens: linhas.map((linha) => ({
      id: linha.id,
      protocolo: linha.protocolo,
      categoria: linha.categoria,
      descricao: linha.descricao,
      dataOcorrencia: linha.data_ocorrencia,
      localReferencia: linha.local_referencia,
      bairro: linha.bairro,
      anonima: Boolean(linha.anonima),
      contatoRetorno: linha.contato_retorno,
      autor: linha.autor_nome ? { nome: linha.autor_nome, email: linha.autor_email } : null,
      status: linha.status,
      temAnexo: Boolean(linha.anexo),
      criadoEm: linha.criado_em,
      atualizadoEm: linha.atualizado_em,
    })),
  };
}

async function mudarStatus(usuario, id, novoStatus) {
  const denuncia = await denunciasRepository.buscar(id);
  if (!denuncia) throw new ErroApp(404, 'Denúncia não encontrada.');
  if (!podeMudarStatusDenuncia(denuncia.status, novoStatus, usuario.perfil)) {
    throw new ErroApp(409, `Uma denúncia "${denuncia.status}" não pode passar para "${novoStatus}".`);
  }
  await denunciasRepository.atualizarStatus(id, novoStatus);
  return { id, status: novoStatus };
}

async function caminhoDoAnexo(id) {
  const denuncia = await denunciasRepository.buscar(id);
  if (!denuncia?.anexo) throw new ErroApp(404, 'Esta denúncia não tem anexo.');
  return caminhoDoUpload('denuncias', denuncia.anexo);
}

module.exports = { registrar, consultar, listar, mudarStatus, caminhoDoAnexo };

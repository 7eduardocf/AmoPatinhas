const animaisRepository = require('../repositories/animais.repository');
const config = require('../config/env');
const instituicoesRepository = require('../repositories/instituicoes.repository');
const { ErroApp } = require('../utils/erro-app');
const { hojeEmManaus } = require('../utils/datas');
const { apagarUpload, enderecoPublico } = require('../middlewares/upload');
const {
  instituicaoAprovada,
  permissoesSobreAnimal,
  SITUACOES_POR_PERFIL,
} = require('./permissoes');

function paraResumo(linha) {
  return {
    codigo: linha.codigo,
    nome: linha.nome,
    especie: linha.especie,
    raca: linha.raca,
    sexo: linha.sexo,
    idadeEstimadaMeses: linha.idade_estimada_meses,
    porte: linha.porte,
    cor: linha.cor,
    situacao: linha.situacao,
    bairro: linha.bairro,
    fotoUrl: linha.foto_url,
    castrado: Boolean(Number(linha.castrado)),
    vacinado: Boolean(Number(linha.vacinado)),
  };
}

/**
 * Privacidade (LGPD): o número completo do microchip não é exposto.
 * A página pública mostra apenas se existe microchip e os quatro últimos dígitos.
 */
function finalDoMicrochip(microchip) {
  return microchip ? microchip.slice(-4) : null;
}

/**
 * Dados de contato só são exibidos quando o responsável é uma instituição.
 * Quando é um tutor (pessoa física), nenhum dado pessoal é enviado.
 */
function paraResponsavel(vinculo) {
  if (!vinculo) return null;
  if (vinculo.tipo === 'tutor') {
    return { tipo: 'tutor', desde: vinculo.inicio };
  }
  return {
    tipo: 'instituicao',
    desde: vinculo.inicio,
    nome: vinculo.instituicao_nome,
    tipoInstituicao: vinculo.instituicao_tipo,
    bairro: vinculo.instituicao_bairro,
    telefone: vinculo.instituicao_telefone,
    email: vinculo.instituicao_email,
  };
}

async function listar(filtros) {
  const { itens, total } = await animaisRepository.listar(filtros);
  return {
    itens: itens.map(paraResumo),
    paginacao: {
      pagina: filtros.pagina,
      porPagina: filtros.porPagina,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / filtros.porPagina)),
    },
    dadosDemonstrativos: config.dadosDemonstrativos,
  };
}

async function obterPorCodigo(codigo, usuario = null) {
  const resultado = await animaisRepository.buscarPorCodigo(codigo.toUpperCase());

  if (!resultado) {
    throw new ErroApp(404, `Nenhum animal encontrado com o código ${codigo.toUpperCase()}.`);
  }

  const { animal, registrosSaude, vinculoAtual } = resultado;
  const tipos = new Set(registrosSaude.map((registro) => registro.tipo));

  return {
    animal: {
      ...paraResumo({
        ...animal,
        castrado: tipos.has('castracao'),
        vacinado: tipos.has('vacina'),
      }),
      caracteristicas: animal.caracteristicas,
      descricao: animal.descricao,
      dataResgate: animal.data_resgate,
      possuiMicrochip: Boolean(animal.microchip),
      microchipFinal: finalDoMicrochip(animal.microchip),
      historicoSaude: registrosSaude,
      responsavel: paraResponsavel(vinculoAtual),
      permissoes: permissoesSobreAnimal(usuario, vinculoAtual),
    },
    dadosDemonstrativos: config.dadosDemonstrativos,
  };
}

/* ---------- Gestão de animais ---------- */

function paraColunas(dados) {
  return {
    nome: dados.nome ?? null,
    especie: dados.especie,
    raca: dados.raca ?? null,
    sexo: dados.sexo,
    idade_estimada_meses: dados.idadeEstimadaMeses ?? null,
    porte: dados.porte ?? null,
    cor: dados.cor ?? null,
    caracteristicas: dados.caracteristicas ?? null,
    descricao: dados.descricao ?? null,
    situacao: dados.situacao,
    microchip: dados.microchip ?? null,
    bairro: dados.bairro ?? null,
    data_resgate: dados.dataResgate ?? null,
  };
}

function conferirSituacao(usuario, situacao, situacaoAtual = null) {
  if (situacao === situacaoAtual) return;
  if (!SITUACOES_POR_PERFIL[usuario.perfil]?.includes(situacao)) {
    throw new ErroApp(400, 'Seu perfil não pode colocar o animal nessa situação.');
  }
}

async function conferirMicrochip(microchip, animalId = null) {
  if (await animaisRepository.microchipEmUso(microchip, animalId)) {
    throw new ErroApp(409, 'Já existe um animal cadastrado com este microchip.');
  }
}

/** Define quem será o responsável pelo animal novo. */
async function definirResponsavel(usuario, dados) {
  const hoje = hojeEmManaus();
  if (usuario.perfil === 'tutor') {
    return { tipo: 'tutor', usuario_id: usuario.id, inicio: hoje };
  }
  if (usuario.perfil === 'ong') {
    if (!instituicaoAprovada(usuario)) {
      throw new ErroApp(403, 'Sua ONG ainda aguarda a aprovação da administração para cadastrar animais.');
    }
    return { tipo: 'instituicao', instituicao_id: usuario.instituicao_id, inicio: dados.dataResgate ?? hoje };
  }
  if (usuario.perfil === 'admin') {
    const instituicao = dados.instituicaoId ? await instituicoesRepository.buscar(dados.instituicaoId) : null;
    if (!instituicao || !instituicao.aprovada || instituicao.tipo !== 'ong') {
      throw new ErroApp(400, 'Escolha a ONG que ficará responsável pelo animal.');
    }
    return { tipo: 'instituicao', instituicao_id: instituicao.id, inicio: dados.dataResgate ?? hoje };
  }
  throw new ErroApp(403, 'Clínicas registram dados de saúde, mas não cadastram animais.');
}

async function criar(usuario, dados) {
  const vinculo = await definirResponsavel(usuario, dados);
  conferirSituacao(usuario, dados.situacao);
  await conferirMicrochip(dados.microchip);
  const codigo = await animaisRepository.criar(paraColunas(dados), vinculo, hojeEmManaus().slice(0, 4));
  return obterPorCodigo(codigo, usuario);
}

async function carregarParaGestao(usuario, codigo) {
  const animal = await animaisRepository.buscarBasico(codigo.toUpperCase());
  if (!animal) throw new ErroApp(404, `Nenhum animal encontrado com o código ${codigo.toUpperCase()}.`);
  const vinculo = await animaisRepository.vinculoAtual(animal.id);
  return { animal, permissoes: permissoesSobreAnimal(usuario, vinculo) };
}

async function atualizar(usuario, codigo, dados) {
  const { animal, permissoes } = await carregarParaGestao(usuario, codigo);
  if (!permissoes.gerenciar) throw new ErroApp(403, 'Só o responsável pelo animal pode editar este cadastro.');
  conferirSituacao(usuario, dados.situacao, animal.situacao);
  await conferirMicrochip(dados.microchip, animal.id);
  const colunas = paraColunas(dados);
  // O número do microchip não volta para o front (privacidade): sem número novo, o atual é mantido
  if (dados.microchip === undefined) delete colunas.microchip;
  await animaisRepository.atualizar(animal.id, colunas);
  return obterPorCodigo(animal.codigo, usuario);
}

async function definirFoto(usuario, codigo, arquivo) {
  if (!arquivo) throw new ErroApp(400, 'Escolha uma imagem para enviar.');
  const { animal, permissoes } = await carregarParaGestao(usuario, codigo).catch((erro) => {
    apagarUpload('animais', arquivo.filename);
    throw erro;
  });
  if (!permissoes.gerenciar) {
    apagarUpload('animais', arquivo.filename);
    throw new ErroApp(403, 'Só o responsável pelo animal pode trocar a foto.');
  }
  await animaisRepository.atualizar(animal.id, { foto_url: enderecoPublico('animais', arquivo) });
  if (animal.foto_url) apagarUpload('animais', animal.foto_url);
  return obterPorCodigo(animal.codigo, usuario);
}

async function registrarSaude(usuario, codigo, dados) {
  const { animal, permissoes } = await carregarParaGestao(usuario, codigo);
  if (!permissoes.registrarSaude) {
    throw new ErroApp(403, 'Só clínicas aprovadas e a ONG responsável registram dados de saúde.');
  }
  if (dados.data > hojeEmManaus()) throw new ErroApp(400, 'A data do registro não pode estar no futuro.');
  await animaisRepository.adicionarRegistroSaude({
    animal_id: animal.id,
    tipo: dados.tipo,
    descricao: dados.descricao,
    data: dados.data,
    instituicao_id: usuario.instituicao_id ?? null,
    registrado_por: usuario.id,
  });
  return obterPorCodigo(animal.codigo, usuario);
}

async function listarDoUsuario(usuario) {
  const linhas = await animaisRepository.listarDoResponsavel({
    usuarioId: usuario.id,
    instituicaoId: instituicaoAprovada(usuario) ? usuario.instituicao_id : null,
    todos: usuario.perfil === 'admin',
  });
  return {
    itens: linhas.map((linha) => ({ ...paraResumo(linha), avisosNaoLidos: Number(linha.avisos_nao_lidos || 0) })),
  };
}

module.exports = {
  listar,
  obterPorCodigo,
  finalDoMicrochip,
  criar,
  atualizar,
  definirFoto,
  registrarSaude,
  listarDoUsuario,
};

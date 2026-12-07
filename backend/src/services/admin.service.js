const usuariosRepository = require('../repositories/usuarios.repository');
const relatoriosRepository = require('../repositories/relatorios.repository');
const { ErroApp } = require('../utils/erro-app');
const { hojeEmManaus, somarDias } = require('../utils/datas');

async function listarUsuarios(filtros) {
  const linhas = await usuariosRepository.listar(filtros);
  return {
    itens: linhas.map((linha) => ({
      id: linha.id,
      nome: linha.nome,
      email: linha.email,
      perfil: linha.perfil,
      telefone: linha.telefone,
      ativo: Boolean(linha.ativo),
      instituicao: linha.instituicao_nome,
      criadoEm: linha.criado_em,
    })),
  };
}

async function definirAtivo(administrador, id, ativo) {
  if (administrador.id === id && !ativo) {
    throw new ErroApp(400, 'Você não pode desativar a sua própria conta.');
  }
  const atualizados = await usuariosRepository.definirAtivo(id, ativo);
  if (!atualizados) throw new ErroApp(404, 'Usuário não encontrado.');
  return { id, ativo };
}

function paraMapa(linhas) {
  return Object.fromEntries(linhas.map((linha) => [linha.chave, Number(linha.total)]));
}

/** Relatório do período. Sem datas, considera os últimos 90 dias. */
async function relatorio({ inicio, fim }) {
  const fimPeriodo = fim ?? hojeEmManaus();
  const inicioPeriodo = inicio ?? somarDias(fimPeriodo, -89);
  if (inicioPeriodo > fimPeriodo) throw new ErroApp(400, 'A data inicial deve ser anterior à final.');

  const dados = await relatoriosRepository.gerar({ inicio: inicioPeriodo, fim: fimPeriodo });
  return {
    periodo: { inicio: inicioPeriodo, fim: fimPeriodo },
    animaisCadastrados: dados.animaisCadastrados,
    adocoesPorStatus: paraMapa(dados.adocoes),
    denunciasPorStatus: paraMapa(dados.denunciasPorStatus),
    denunciasPorCategoria: paraMapa(dados.denunciasPorCategoria),
    registrosDeSaude: paraMapa(dados.saude),
    animaisPorBairro: dados.porBairro.map((linha) => ({ bairro: linha.chave, total: Number(linha.total) })),
    animaisPorSituacao: paraMapa(dados.porSituacao),
  };
}

module.exports = { listarUsuarios, definirAtivo, relatorio };

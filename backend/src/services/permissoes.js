/**
 * Quem pode fazer o quê com um animal, a partir do vínculo atual (responsável).
 * Regras apresentadas na pré-banca:
 * - só o responsável (tutor ou instituição) ou o administrador edita o animal;
 * - só profissionais autorizados registram dados de saúde (clínicas aprovadas,
 *   a ONG responsável e o administrador).
 */
function instituicaoAprovada(usuario) {
  return Boolean(usuario?.instituicao_id && usuario.instituicao_aprovada);
}

function ehResponsavel(usuario, vinculo) {
  if (!usuario || !vinculo) return false;
  if (vinculo.tipo === 'tutor') return vinculo.usuario_id === usuario.id;
  return instituicaoAprovada(usuario) && vinculo.instituicao_id === usuario.instituicao_id;
}

function permissoesSobreAnimal(usuario, vinculo) {
  if (!usuario) return { gerenciar: false, registrarSaude: false };
  const admin = usuario.perfil === 'admin';
  const responsavel = ehResponsavel(usuario, vinculo);
  return {
    gerenciar: admin || responsavel,
    registrarSaude:
      admin ||
      (usuario.perfil === 'clinica' && instituicaoAprovada(usuario)) ||
      (usuario.perfil === 'ong' && responsavel),
  };
}

/** Situações que cada perfil pode escolher. "adotado" só acontece pela aprovação de uma adoção. */
const SITUACOES_POR_PERFIL = {
  tutor: ['com_tutor', 'perdido'],
  ong: ['disponivel', 'em_tratamento', 'encontrado', 'perdido'],
  admin: ['disponivel', 'em_tratamento', 'com_tutor', 'perdido', 'encontrado'],
  clinica: [],
};

module.exports = { instituicaoAprovada, ehResponsavel, permissoesSobreAnimal, SITUACOES_POR_PERFIL };

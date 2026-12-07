const db = require('../db/conexao');
const { escaparLike } = require('../utils/like');

/** Colunas que podem aparecer em listagens públicas. Microchip e responsável ficam de fora. */
const COLUNAS_RESUMO = [
  'a.codigo',
  'a.nome',
  'a.especie',
  'a.raca',
  'a.sexo',
  'a.idade_estimada_meses',
  'a.porte',
  'a.cor',
  'a.situacao',
  'a.bairro',
  'a.foto_url',
];

function existeRegistro(tipo) {
  return db.raw(
    'exists (select 1 from registros_saude rs where rs.animal_id = a.id and rs.tipo = ?)',
    [tipo],
  );
}

function aplicarFiltros(consulta, filtros) {
  const { situacao, especie, porte, sexo, busca, microchip } = filtros;

  if (situacao) consulta.where('a.situacao', situacao);
  if (especie) consulta.where('a.especie', especie);
  if (porte) consulta.where('a.porte', porte);
  if (sexo) consulta.where('a.sexo', sexo);
  if (microchip) consulta.where('a.microchip', microchip);
  if (busca) {
    const termo = `%${escaparLike(busca)}%`;
    consulta.where((sub) => {
      sub
        .where('a.nome', 'like', termo)
        .orWhere('a.raca', 'like', termo)
        .orWhere('a.bairro', 'like', termo)
        .orWhere('a.codigo', busca.toUpperCase());
    });
  }
  return consulta;
}

async function listar(filtros) {
  const { pagina, porPagina } = filtros;
  const base = aplicarFiltros(db('animais as a'), filtros);

  const [{ total }] = await base.clone().count({ total: '*' });

  const itens = await base
    .clone()
    .select(COLUNAS_RESUMO)
    .select({ castrado: existeRegistro('castracao'), vacinado: existeRegistro('vacina') })
    .orderBy('a.criado_em', 'desc')
    .orderBy('a.id', 'asc')
    .limit(porPagina)
    .offset((pagina - 1) * porPagina);

  return { itens, total: Number(total) };
}

async function buscarPorCodigo(codigo) {
  const animal = await db('animais as a')
    .select(['a.id', ...COLUNAS_RESUMO, 'a.caracteristicas', 'a.descricao', 'a.microchip', 'a.data_resgate'])
    .where('a.codigo', codigo)
    .first();

  if (!animal) return null;

  // Os dados do tutor vêm junto, mas o serviço só os repassa a quem pode vê-los (LGPD)
  const [registrosSaude, vinculos] = await Promise.all([
    db('registros_saude')
      .select('tipo', 'descricao', 'data')
      .where('animal_id', animal.id)
      .orderBy('data', 'desc')
      .orderBy('id', 'desc'),
    db('vinculos_responsavel as v')
      .leftJoin('instituicoes as i', 'i.id', 'v.instituicao_id')
      .leftJoin('usuarios as u', 'u.id', 'v.usuario_id')
      .select(
        'v.id',
        'v.tipo',
        'v.inicio',
        'v.fim',
        'v.usuario_id',
        'v.instituicao_id',
        'i.nome as instituicao_nome',
        'i.tipo as instituicao_tipo',
        'i.bairro as instituicao_bairro',
        'i.telefone as instituicao_telefone',
        'i.email as instituicao_email',
        'u.nome as tutor_nome',
        'u.email as tutor_email',
        'u.telefone as tutor_telefone',
      )
      .where('v.animal_id', animal.id)
      .orderBy('v.inicio', 'asc')
      .orderBy('v.id', 'asc'),
  ]);

  // O responsável atual é o vínculo sem data de fim (o mais recente, se houver mais de um)
  const vinculoAtual = vinculos.filter((vinculo) => !vinculo.fim).at(-1) ?? null;

  return { animal, registrosSaude, vinculoAtual, historicoVinculos: vinculos };
}

module.exports = { listar, buscarPorCodigo };

/* ---------- Gestão de animais (a partir da semana 10) ---------- */

function buscarBasico(codigo) {
  return db('animais').select('id', 'codigo', 'nome', 'situacao', 'foto_url', 'microchip').where({ codigo }).first();
}

function buscarPorId(id) {
  return db('animais').select('id', 'codigo', 'nome', 'situacao').where({ id }).first();
}

function vinculoAtual(animalId, conexao = db) {
  return conexao('vinculos_responsavel')
    .select('id', 'tipo', 'usuario_id', 'instituicao_id', 'inicio')
    .where({ animal_id: animalId })
    .whereNull('fim')
    .orderBy('inicio', 'desc')
    .first();
}

async function microchipEmUso(microchip, ignorarAnimalId = null) {
  if (!microchip) return false;
  const consulta = db('animais').where({ microchip }).first('id');
  if (ignorarAnimalId) consulta.whereNot('id', ignorarAnimalId);
  return Boolean(await consulta);
}

/** Próximo código do ano: AP-2026-0019, AP-2026-0020... */
async function proximoCodigo(trx, ano) {
  const ultimo = await trx('animais')
    .where('codigo', 'like', `AP-${ano}-%`)
    .orderByRaw('length(codigo) desc, codigo desc')
    .forUpdate()
    .first('codigo');
  const sequencia = ultimo ? Number(ultimo.codigo.split('-')[2]) + 1 : 1;
  return `AP-${ano}-${String(sequencia).padStart(4, '0')}`;
}

/** Cria o animal e o vínculo com o responsável na mesma transação. */
function criar(dados, vinculo, ano) {
  return db.transaction(async (trx) => {
    const codigo = await proximoCodigo(trx, ano);
    const [id] = await trx('animais').insert({ ...dados, codigo });
    await trx('vinculos_responsavel').insert({ ...vinculo, animal_id: id });
    return codigo;
  });
}

function atualizar(id, dados) {
  return db('animais').where({ id }).update({ ...dados, atualizado_em: db.fn.now() });
}

function adicionarRegistroSaude(registro) {
  return db('registros_saude').insert(registro);
}

/** Animais pelos quais o usuário (ou a instituição dele) responde hoje. */
function listarDoResponsavel({ usuarioId, instituicaoId, todos = false }) {
  const consulta = db('animais as a')
    .join('vinculos_responsavel as v', (join) => {
      join.on('v.animal_id', 'a.id').andOnNull('v.fim');
    })
    .select(COLUNAS_RESUMO)
    .select({
      castrado: existeRegistro('castracao'),
      vacinado: existeRegistro('vacina'),
      avisos_nao_lidos: db('avisos as av').count('*').whereRaw('av.animal_id = a.id').andWhere('av.lido', false),
    })
    .orderBy('a.atualizado_em', 'desc')
    .orderBy('a.id', 'desc');

  if (!todos) {
    consulta.where((sub) => {
      sub.where({ 'v.tipo': 'tutor', 'v.usuario_id': usuarioId });
      if (instituicaoId) sub.orWhere({ 'v.tipo': 'instituicao', 'v.instituicao_id': instituicaoId });
    });
  }
  return consulta;
}

module.exports.buscarBasico = buscarBasico;
module.exports.vinculoAtual = vinculoAtual;
module.exports.buscarPorId = buscarPorId;
module.exports.microchipEmUso = microchipEmUso;
module.exports.criar = criar;
module.exports.atualizar = atualizar;
module.exports.adicionarRegistroSaude = adicionarRegistroSaude;
module.exports.listarDoResponsavel = listarDoResponsavel;

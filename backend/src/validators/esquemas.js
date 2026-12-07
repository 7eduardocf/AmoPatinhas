const { z } = require('zod');
const {
  ESPECIES,
  SEXOS,
  PORTES,
  SITUACOES_ANIMAL,
  TIPOS_INSTITUICAO,
  TIPOS_REGISTRO_SAUDE,
  STATUS_ADOCAO,
  STATUS_DENUNCIA,
  CATEGORIAS_DENUNCIA,
} = require('../domain/valores');
const { cpfValido } = require('../domain/cpf');

// Mensagens de validação em português
z.config(z.locales.ptBR());

// Campos de texto opcionais: string vazia vira "não informado" (null)
const textoOpcional = (maximo) =>
  z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? null : valor),
    z.string().trim().max(maximo).nullable().optional(),
  );

const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')
  .refine((valor) => !Number.isNaN(Date.parse(valor)), 'Data inválida');

const dataOpcional = z.preprocess((valor) => (valor === '' ? null : valor), data.nullable().optional());

const microchip = z.preprocess(
  (valor) => (typeof valor === 'string' ? valor.replace(/\D/g, '') || null : valor),
  z.string().regex(/^\d{9,15}$/, 'O microchip deve ter de 9 a 15 dígitos').nullable().optional(),
);

// Campos que chegam como texto em formulários com arquivo (multipart)
const booleano = z.preprocess((valor) => valor === true || valor === 'true', z.boolean());

const codigoAnimal = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^AP-\d{4}-\d{4,6}$/i, 'O código deve seguir o formato AP-2026-0001'),
});

const idParam = z.object({ id: z.coerce.number().int().positive() });

const listarAnimais = z.object({
  situacao: z.enum(SITUACOES_ANIMAL).optional(),
  especie: z.enum(ESPECIES).optional(),
  porte: z.enum(PORTES).optional(),
  sexo: z.enum(SEXOS).optional(),
  busca: z.string().trim().min(1).max(60).optional(),
  microchip: z
    .string()
    .trim()
    .regex(/^\d{9,15}$/, 'O microchip deve ter de 9 a 15 dígitos')
    .optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(48).default(12),
});

const listarInstituicoes = z.object({
  tipo: z.enum(TIPOS_INSTITUICAO).optional(),
});

const senha = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres')
  .max(72)
  .regex(/[A-Za-z]/, 'A senha precisa ter pelo menos uma letra')
  .regex(/\d/, 'A senha precisa ter pelo menos um número');

const cadastro = z
  .object({
    nome: z.string().trim().min(3).max(120),
    email: z.email('E-mail inválido').trim().toLowerCase().max(160),
    senha,
    telefone: textoOpcional(20),
    cpf: z.preprocess(
      (valor) => (typeof valor === 'string' ? valor.replace(/\D/g, '') || null : valor),
      z.string().refine(cpfValido, 'CPF inválido').nullable().optional(),
    ),
    perfil: z.enum(['tutor', 'ong', 'clinica']),
    aceiteTermos: z.literal(true, { error: 'É preciso aceitar os termos de uso e a política de privacidade' }),
    instituicao: z
      .object({
        nome: z.string().trim().min(3).max(150),
        bairro: textoOpcional(80),
        telefone: textoOpcional(20),
        descricao: textoOpcional(1000),
      })
      .optional(),
  })
  .refine((dados) => dados.perfil === 'tutor' || dados.instituicao, {
    message: 'Informe os dados da instituição',
    path: ['instituicao'],
  });

const login = z.object({
  email: z.string().trim().toLowerCase().min(3).max(160),
  senha: z.string().min(1).max(72),
});

const animal = z.object({
  nome: textoOpcional(80),
  especie: z.enum(ESPECIES),
  raca: textoOpcional(80),
  sexo: z.enum(SEXOS),
  idadeEstimadaMeses: z.preprocess(
    (valor) => (valor === '' || valor === undefined ? null : valor),
    z.coerce.number().int().min(0).max(360).nullable(),
  ),
  porte: z.preprocess((valor) => (valor === '' ? null : valor), z.enum(PORTES).nullable().optional()),
  cor: textoOpcional(80),
  caracteristicas: textoOpcional(1000),
  descricao: textoOpcional(2000),
  situacao: z.enum(SITUACOES_ANIMAL),
  microchip,
  bairro: textoOpcional(80),
  dataResgate: dataOpcional,
  instituicaoId: z.coerce.number().int().positive().nullable().optional(),
  // Só o administrador usa: cadastra o animal já com o tutor responsável
  tutorEmail: z.preprocess(
    (valor) => (typeof valor === 'string' && valor.trim() === '' ? null : valor),
    z.email('E-mail do tutor inválido').trim().toLowerCase().max(160).nullable().optional(),
  ),
});

const entradaDemonstracao = z.object({ conta: z.string().trim().min(1).max(40) });

const registroSaude = z.object({
  tipo: z.enum(TIPOS_REGISTRO_SAUDE),
  descricao: z.string().trim().min(2).max(255),
  data,
});

const solicitarAdocao = z.object({
  codigo: codigoAnimal.shape.codigo,
  mensagem: z.string().trim().min(10, 'Conte um pouco sobre você (pelo menos 10 caracteres)').max(1000),
});

const statusAdocao = z.object({ status: z.enum(STATUS_ADOCAO) });

const denuncia = z.object({
  categoria: z.enum(CATEGORIAS_DENUNCIA),
  descricao: z.string().trim().min(20, 'Descreva a situação com pelo menos 20 caracteres').max(2000),
  dataOcorrencia: dataOpcional,
  localReferencia: z.string().trim().min(5, 'Informe o local com mais detalhes').max(255),
  bairro: textoOpcional(80),
  anonima: booleano,
  contatoRetorno: textoOpcional(160),
});

const statusDenuncia = z.object({ status: z.enum(STATUS_DENUNCIA) });

// Formato atual: DEN-2026-0001 (ordem de cadastro). O antigo, com 6 letras e números, continua aceito.
const protocolo = z.object({
  protocolo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^DEN-\d{4}-(\d{4,5}|[A-Z0-9]{6})$/, 'Use o formato DEN-2026-0001'),
});

const listarDenuncias = z.object({ status: z.enum(STATUS_DENUNCIA).optional() });

const aviso = z.object({
  localReferencia: z.string().trim().min(5, 'Diga onde o animal foi visto').max(255),
  dataAvistamento: dataOpcional,
  mensagem: textoOpcional(1000),
  contato: textoOpcional(160),
});

const instituicao = z.object({
  nome: z.string().trim().min(3).max(150),
  descricao: textoOpcional(1000),
  servicos: textoOpcional(255),
  bairro: textoOpcional(80),
  endereco: textoOpcional(200),
  telefone: textoOpcional(20),
  email: z.preprocess((valor) => (valor === '' ? null : valor), z.email().max(160).nullable().optional()),
  site: z.preprocess((valor) => (valor === '' ? null : valor), z.url().max(200).nullable().optional()),
  horario: textoOpcional(120),
  latitude: z.preprocess((valor) => (valor === '' ? null : valor), z.coerce.number().min(-90).max(90).nullable().optional()),
  longitude: z.preprocess((valor) => (valor === '' ? null : valor), z.coerce.number().min(-180).max(180).nullable().optional()),
});

const ativacaoUsuario = z.object({ ativo: z.boolean() });
const aprovacaoInstituicao = z.object({ aprovada: z.boolean() });

const listarUsuarios = z.object({
  perfil: z.enum(['tutor', 'ong', 'clinica', 'admin']).optional(),
  busca: z.string().trim().max(60).optional(),
});

const periodo = z.object({ inicio: data.optional(), fim: data.optional() });

module.exports = {
  codigoAnimal,
  idParam,
  listarAnimais,
  listarInstituicoes,
  cadastro,
  login,
  animal,
  registroSaude,
  solicitarAdocao,
  statusAdocao,
  denuncia,
  statusDenuncia,
  protocolo,
  entradaDemonstracao,
  listarDenuncias,
  aviso,
  instituicao,
  ativacaoUsuario,
  aprovacaoInstituicao,
  listarUsuarios,
  periodo,
};

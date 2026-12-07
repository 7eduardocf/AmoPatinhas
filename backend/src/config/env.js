const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');
const { z } = require('zod');
const { carregarEnv } = require('./carregar-env');

carregarEnv();

// A Vercel define VERCEL=1 no build e nas funções. Lá o site roda em HTTPS, atrás do proxy dela.
const naVercel = Boolean(process.env.VERCEL);

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default('http://localhost:4200'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string({ error: 'Defina DB_USER no arquivo .env' }).min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string({ error: 'Defina DB_NAME no arquivo .env' }).min(1),
  // Bancos na nuvem (como o TiDB Cloud) só aceitam conexão criptografada
  DB_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((valor) => valor === 'true'),
  DB_SSL_CA: z.preprocess((valor) => (valor === '' ? undefined : valor), z.string().optional()),
  DADOS_DEMONSTRATIVOS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((valor) => valor === 'true'),
  JWT_SECRET: z.preprocess(
    (valor) => (valor === '' ? undefined : valor),
    z.string().min(32, 'JWT_SECRET precisa ter pelo menos 32 caracteres').optional(),
  ),
  PASTA_UPLOADS: z.preprocess((valor) => (valor === '' ? undefined : valor), z.string().optional()),
});

const resultado = esquema.safeParse(process.env);

if (!resultado.success) {
  const problemas = resultado.error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Configuração inválida. Revise o arquivo .env:\n${problemas}`);
}

const env = resultado.data;
const producao = env.NODE_ENV === 'production' || naVercel;

// Sem JWT_SECRET no .env, a API gera um segredo aleatório a cada vez que inicia.
// Funciona no desenvolvimento, mas todo mundo precisa entrar de novo após reiniciar a API.
// Em produção isso não serve: na Vercel cada cópia da função teria um segredo diferente.
let jwtSegredo = env.JWT_SECRET;
if (!jwtSegredo && naVercel && env.DB_PASSWORD) {
  // Na Vercel, sem JWT_SECRET, o segredo sai da senha do banco (que já é secreta).
  // Todas as cópias da função chegam ao mesmo valor. Um JWT_SECRET cadastrado tem prioridade.
  jwtSegredo = crypto.createHmac('sha256', env.DB_PASSWORD).update('amopatinhas:sessoes').digest('hex');
}
if (!jwtSegredo) {
  if (producao) {
    throw new Error(
      'Configuração inválida: defina JWT_SECRET (pelo menos 32 caracteres) nas variáveis de ambiente.',
    );
  }
  jwtSegredo = crypto.randomBytes(48).toString('hex');
  if (env.NODE_ENV !== 'test') {
    console.warn('[aviso] JWT_SECRET não definido no .env: usando um segredo temporário.');
  }
}

// Na Vercel a pasta do projeto é só de leitura; o único lugar gravável é a pasta temporária
function pastaUploadsPadrao() {
  if (naVercel) return path.join(os.tmpdir(), 'amopatinhas-uploads');
  return path.resolve(__dirname, '..', '..', 'uploads');
}

function sslDoBanco() {
  if (!env.DB_SSL) return undefined;
  const ssl = { minVersion: 'TLSv1.2', rejectUnauthorized: true };
  // Certificado próprio do provedor (opcional). Aceita o texto com quebras de linha ou com \n.
  if (env.DB_SSL_CA) ssl.ca = env.DB_SSL_CA.replace(/\\n/g, '\n');
  return ssl;
}

const ssl = sslDoBanco();

module.exports = {
  ambiente: env.NODE_ENV,
  producao,
  naVercel,
  porta: env.PORT,
  origensCors: env.CORS_ORIGIN.split(',').map((origem) => origem.trim()),
  dadosDemonstrativos: env.DADOS_DEMONSTRATIVOS,
  jwtSegredo,
  pastaUploads: env.PASTA_UPLOADS ? path.resolve(env.PASTA_UPLOADS) : pastaUploadsPadrao(),
  // Com um Vercel Blob ligado ao projeto, as fotos vão para lá em vez do disco
  usarBlob: Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN),
  banco: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    ...(ssl ? { ssl } : {}),
  },
};

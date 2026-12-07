const crypto = require('node:crypto');
const path = require('node:path');
const { z } = require('zod');
const { carregarEnv } = require('./carregar-env');

carregarEnv();

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default('http://localhost:4200'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string({ error: 'Defina DB_USER no arquivo .env' }).min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string({ error: 'Defina DB_NAME no arquivo .env' }).min(1),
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

// Sem JWT_SECRET no .env, a API gera um segredo aleatório a cada vez que inicia.
// Funciona no desenvolvimento, mas todo mundo precisa entrar de novo após reiniciar a API.
let jwtSegredo = env.JWT_SECRET;
if (!jwtSegredo) {
  jwtSegredo = crypto.randomBytes(48).toString('hex');
  if (env.NODE_ENV !== 'test') {
    console.warn('[aviso] JWT_SECRET não definido no .env: usando um segredo temporário.');
  }
}

module.exports = {
  ambiente: env.NODE_ENV,
  producao: env.NODE_ENV === 'production',
  porta: env.PORT,
  origensCors: env.CORS_ORIGIN.split(',').map((origem) => origem.trim()),
  dadosDemonstrativos: env.DADOS_DEMONSTRATIVOS,
  jwtSegredo,
  pastaUploads: env.PASTA_UPLOADS
    ? path.resolve(env.PASTA_UPLOADS)
    : path.resolve(__dirname, '..', '..', 'uploads'),
  banco: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
  },
};

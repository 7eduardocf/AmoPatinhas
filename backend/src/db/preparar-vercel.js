/**
 * Prepara o banco na nuvem durante o build da Vercel (npm run vercel:banco).
 *
 * 1. Cria o banco DB_NAME, se ele ainda não existir.
 * 2. Aplica as migrations que faltam (as que já rodaram não rodam de novo).
 * 3. Se o banco não tem nenhum usuário e DADOS_DEMONSTRATIVOS=true, coloca os dados de teste.
 *
 * Nunca apaga dados: com algum usuário cadastrado, o seed não roda.
 * Para voltar aos dados de teste, rode "npm run db:seed" apontando para o banco da nuvem.
 */
const path = require('node:path');
const knex = require('knex');

// As pastas de migrations e seeds do knexfile são relativas à pasta do back-end
process.chdir(path.resolve(__dirname, '..', '..'));

function dica(erro) {
  const texto = `${erro.code ?? ''} ${erro.message}`;
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/.test(texto)) {
    return 'Confira DB_HOST e DB_PORT nas variáveis de ambiente.';
  }
  if (/ER_ACCESS_DENIED_ERROR|Access denied/.test(texto)) {
    return 'Confira DB_USER e DB_PASSWORD nas variáveis de ambiente.';
  }
  if (/insecure transport|SSL|TLS|secure connection/i.test(texto)) {
    return 'O banco exige conexão criptografada: coloque DB_SSL=true nas variáveis de ambiente.';
  }
  return '';
}

async function criarBancoSeFaltar(configuracao, nomeBanco) {
  // Conecta sem escolher banco, porque ele pode ainda não existir
  const semBanco = { ...configuracao.connection };
  delete semBanco.database;
  const servidor = knex({ client: configuracao.client, connection: semBanco, pool: { min: 0, max: 1 } });
  const criar = (collation) =>
    servidor.raw(`CREATE DATABASE IF NOT EXISTS \`${nomeBanco}\` CHARACTER SET utf8mb4 COLLATE ${collation}`);
  try {
    try {
      // A mesma collation do criar-banco.sql: busca sem diferenciar maiúsculas nem acentos
      await criar('utf8mb4_0900_ai_ci');
    } catch (erro) {
      // Alguns servidores compatíveis com MySQL não têm essa collation (erro 1273): usa a mais próxima
      if (erro.errno !== 1273) throw erro;
      await criar('utf8mb4_general_ci');
    }
  } catch (erro) {
    // Sem permissão para criar bancos, segue assim mesmo: o banco pode já ter sido criado no painel
    if (erro.errno === 1044 || erro.errno === 1227) {
      console.warn(`[banco] Sem permissão para criar o banco "${nomeBanco}". Usando o que já existe.`);
      return;
    }
    throw erro;
  } finally {
    await servidor.destroy();
  }
}

async function principal() {
  // Deploys de pré-visualização (outras branches) não mexem no banco de produção
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    console.log('[banco] Deploy de pré-visualização: o banco não foi alterado.');
    return;
  }

  // Lê o .env (no computador) e confere as variáveis. Na Vercel, sem JWT_SECRET o build para aqui.
  const config = require('../config/env');
  const configuracao = require('../../knexfile');
  const nomeBanco = config.banco.database;
  if (!/^[A-Za-z0-9_]+$/.test(nomeBanco)) {
    throw new Error('DB_NAME deve ter só letras, números e _ (por exemplo, amopatinhas).');
  }

  console.log(`[banco] Preparando o banco "${nomeBanco}" em ${config.banco.host}:${config.banco.port}...`);
  await criarBancoSeFaltar(configuracao, nomeBanco);

  const db = knex(configuracao);
  try {
    const [, aplicadas] = await db.migrate.latest();
    console.log(
      aplicadas.length
        ? `[banco] Migrations aplicadas: ${aplicadas.length}.`
        : '[banco] As tabelas já estavam em dia.',
    );

    const { total } = await db('usuarios').count({ total: '*' }).first();
    if (Number(total) > 0) {
      console.log(`[banco] O banco já tem ${total} usuário(s): os dados não foram mexidos.`);
    } else if (config.dadosDemonstrativos) {
      await db.seed.run();
      console.log('[banco] Banco vazio: dados de teste inseridos.');
    } else {
      console.log('[banco] Banco vazio e DADOS_DEMONSTRATIVOS=false: nenhum dado foi inserido.');
    }
  } finally {
    await db.destroy();
  }
}

principal().catch((erro) => {
  console.error(`[banco] Não foi possível preparar o banco: ${erro.message}`);
  const comoResolver = dica(erro);
  if (comoResolver) console.error(`[banco] ${comoResolver}`);
  process.exitCode = 1;
});

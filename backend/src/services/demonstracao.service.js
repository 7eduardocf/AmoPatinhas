const config = require('../config/env');
const usuariosRepository = require('../repositories/usuarios.repository');
const { ErroApp } = require('../utils/erro-app');

/**
 * Entrada rápida nas contas do seed, para apresentar o sistema sem digitar e-mail e senha.
 * Só funciona com DADOS_DEMONSTRATIVOS=true no .env. Com dados reais, deixe false:
 * a rota passa a responder 404 e a tela Entrar não mostra os botões.
 */
const CONTAS = [
  {
    conta: 'admin',
    email: 'admin@example.org',
    descricao: 'Analisa denúncias, aprova ONGs e clínicas, cuida das contas e vê os relatórios.',
  },
  { conta: 'ong', email: 'ong@example.org', descricao: 'Recebeu o pedido de adoção do Tucumã.' },
  {
    conta: 'ong2',
    email: 'ong2@example.org',
    descricao: 'Tem o pedido do Jambu em análise e mostra que uma ONG não mexe nos animais da outra.',
  },
  { conta: 'clinica', email: 'clinica@example.org', descricao: 'Registra vacinas, castrações e tratamentos.' },
  { conta: 'tutor1', email: 'tutor1@example.org', descricao: 'Tutor do Pipoca, que está perdido e tem um aviso novo.' },
  {
    conta: 'tutor2',
    email: 'tutor2@example.org',
    descricao: 'Tutora da Nina e da Mel, com um pedido de adoção pendente do Tucumã.',
  },
  { conta: 'ong.nova', email: 'ong.nova@example.org', descricao: 'ONG recém-cadastrada, aguardando aprovação.' },
];

/** Contas que aparecem na tela Entrar. Só as que existem no banco entram na lista. */
async function listar() {
  if (!config.dadosDemonstrativos) return { ativa: false, contas: [] };

  const usuarios = await usuariosRepository.listarPorEmails(CONTAS.map((item) => item.email));
  const porEmail = new Map(usuarios.map((usuario) => [usuario.email, usuario]));

  const contas = CONTAS.filter((item) => porEmail.has(item.email)).map((item) => {
    const usuario = porEmail.get(item.email);
    return {
      conta: item.conta,
      nome: usuario.nome,
      perfil: usuario.perfil,
      instituicao: usuario.instituicao_nome ?? null,
      descricao: item.descricao,
      ativo: Boolean(usuario.ativo),
    };
  });
  return { ativa: true, contas };
}

/** Devolve o usuário da sessão, como no login normal. Conta desativada continua sem entrar. */
async function entrar(conta) {
  if (!config.dadosDemonstrativos) {
    throw new ErroApp(404, 'A entrada rápida só funciona com os dados de demonstração.');
  }
  const item = CONTAS.find((candidata) => candidata.conta === conta);
  const usuario = item ? await usuariosRepository.buscarPorEmail(item.email) : null;
  if (!usuario) {
    throw new ErroApp(404, 'Esta conta de demonstração não existe neste banco. Rode o seed (npm run db:seed).');
  }
  if (!usuario.ativo) {
    throw new ErroApp(403, 'Esta conta está desativada. Fale com a administração do AmoPatinhas.');
  }
  return usuariosRepository.buscarSessao(usuario.id);
}

module.exports = { listar, entrar, CONTAS };

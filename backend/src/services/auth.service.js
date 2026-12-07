const usuariosRepository = require('../repositories/usuarios.repository');
const { ErroApp } = require('../utils/erro-app');
const { conferirSenha, gerarHashSenha } = require('../utils/seguranca');

/** Dados do usuário que o front-end pode receber (sem hash de senha, sem CPF). */
function paraUsuarioPublico(sessao) {
  return {
    id: sessao.id,
    nome: sessao.nome,
    email: sessao.email,
    perfil: sessao.perfil,
    telefone: sessao.telefone,
    instituicao: sessao.instituicao_id
      ? {
          id: sessao.instituicao_id,
          nome: sessao.instituicao_nome,
          tipo: sessao.instituicao_tipo,
          aprovada: Boolean(sessao.instituicao_aprovada),
        }
      : null,
  };
}

async function cadastrar(dados) {
  if (await usuariosRepository.existe('email', dados.email)) {
    throw new ErroApp(409, 'Já existe uma conta com este e-mail.');
  }
  if (await usuariosRepository.existe('cpf', dados.cpf)) {
    throw new ErroApp(409, 'Já existe uma conta com este CPF.');
  }

  const usuario = {
    nome: dados.nome,
    email: dados.email,
    cpf: dados.cpf ?? null,
    telefone: dados.telefone ?? null,
    perfil: dados.perfil,
    senha_hash: await gerarHashSenha(dados.senha),
    aceitou_termos_em: new Date(),
  };

  const instituicao =
    dados.perfil === 'tutor'
      ? null
      : {
          tipo: dados.perfil,
          nome: dados.instituicao.nome,
          bairro: dados.instituicao.bairro ?? null,
          telefone: dados.instituicao.telefone ?? dados.telefone ?? null,
          descricao: dados.instituicao.descricao ?? null,
          email: dados.email,
        };

  const id = await usuariosRepository.criarComInstituicao(usuario, instituicao);
  return usuariosRepository.buscarSessao(id);
}

async function entrar({ email, senha }) {
  const usuario = await usuariosRepository.buscarPorEmail(email);
  const senhaCorreta = usuario ? await conferirSenha(senha, usuario.senha_hash) : false;

  // A mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails têm conta
  if (!senhaCorreta) {
    throw new ErroApp(401, 'E-mail ou senha incorretos.');
  }
  if (!usuario.ativo) {
    throw new ErroApp(403, 'Esta conta está desativada. Fale com a administração do AmoPatinhas.');
  }
  return usuariosRepository.buscarSessao(usuario.id);
}

module.exports = { cadastrar, entrar, paraUsuarioPublico };

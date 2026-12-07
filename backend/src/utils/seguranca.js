const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const NOME_COOKIE = 'amopatinhas_sessao';
const DURACAO_SESSAO_MS = 8 * 60 * 60 * 1000; // 8 horas

/** Senhas são guardadas apenas como hash bcrypt (custo 10). */
function gerarHashSenha(senha) {
  return bcrypt.hash(senha, 10);
}

async function conferirSenha(senha, hash) {
  if (!hash || !hash.startsWith('$2')) return false;
  return bcrypt.compare(senha, hash);
}

function gerarToken(usuario) {
  return jwt.sign({ sub: String(usuario.id), perfil: usuario.perfil }, config.jwtSegredo, {
    expiresIn: DURACAO_SESSAO_MS / 1000,
  });
}

function lerToken(token) {
  try {
    return jwt.verify(token, config.jwtSegredo);
  } catch {
    return null;
  }
}

/**
 * O token fica em um cookie httpOnly: o JavaScript da página não consegue lê-lo,
 * o que protege a sessão contra roubo por XSS. SameSite=Strict impede que outro
 * site faça requisições usando a sessão do usuário (CSRF).
 */
function opcoesCookie() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.producao,
    path: '/',
  };
}

function iniciarSessao(res, usuario) {
  res.cookie(NOME_COOKIE, gerarToken(usuario), { ...opcoesCookie(), maxAge: DURACAO_SESSAO_MS });
}

function encerrarSessao(res) {
  res.clearCookie(NOME_COOKIE, opcoesCookie());
}

/** Código aleatório sem letras parecidas (O/0, I/1), usado nos protocolos. */
function codigoAleatorio(tamanho) {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(tamanho);
  return Array.from(bytes, (byte) => letras[byte % letras.length]).join('');
}

module.exports = {
  NOME_COOKIE,
  gerarHashSenha,
  conferirSenha,
  lerToken,
  iniciarSessao,
  encerrarSessao,
  codigoAleatorio,
};

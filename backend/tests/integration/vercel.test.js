/**
 * Confere a API do jeito que ela roda na Vercel: carregada pelo arquivo api/index.js da raiz,
 * com VERCEL=1 (cookies só por HTTPS e IP lido do cabeçalho da Vercel).
 */
require('./ambiente');
process.env.VERCEL = '1';
process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres';

const request = require('supertest');
const app = require('../../../api/index');
const db = require('../../src/db/conexao');

afterAll(() => {
  delete process.env.VERCEL;
  return db.destroy();
});

describe('API carregada pela função da Vercel', () => {
  test('GET /api/saude responde pelo api/index.js', async () => {
    const resposta = await request(app).get('/api/saude');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ api: 'ok', banco: 'ok' });
  });

  test('o login devolve o cookie da sessão marcado como Secure', async () => {
    const resposta = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '200.150.10.20')
      .send({ email: 'tutor1@example.org', senha: 'Demo@2026' });
    expect(resposta.status).toBe(200);
    const cookie = resposta.headers['set-cookie'].join(';');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
  });

  test('rotas que não existem continuam respondendo 404 em JSON', async () => {
    const resposta = await request(app).get('/api/nao-existe');
    expect(resposta.status).toBe(404);
    expect(resposta.body.erro).toMatch(/Rota não encontrada/);
  });
});

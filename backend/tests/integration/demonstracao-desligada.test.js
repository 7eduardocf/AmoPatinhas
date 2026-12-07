/**
 * Com DADOS_DEMONSTRATIVOS=false (dados reais), a entrada rápida some:
 * a lista vem vazia e a rota de entrada responde 404.
 */
require('./ambiente');
process.env.DADOS_DEMONSTRATIVOS = 'false';
const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/db/conexao');

afterAll(() => db.destroy());

describe('Entrada rápida com dados reais', () => {
  test('não lista contas e não deixa entrar', async () => {
    const lista = await request(app).get('/api/auth/demonstracao');
    expect(lista.body).toEqual({ ativa: false, contas: [] });

    const entrada = await request(app).post('/api/auth/demonstracao').send({ conta: 'admin' });
    expect(entrada.status).toBe(404);
    expect(entrada.headers['set-cookie']).toBeUndefined();
  });
});

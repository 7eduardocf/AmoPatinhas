jest.mock('../../src/config/env', () => ({ ambiente: 'test' }));
const { limitarTentativas } = require('../../src/middlewares/limite');

test('bloqueia com 429 depois do número máximo de tentativas', () => {
  const limite = limitarTentativas({ maximo: 2, janelaMs: 60000, mensagem: 'Calma', ativo: true });
  const req = { ip: '10.0.0.1' };
  const res = { set: jest.fn() };
  const proximos = [];
  for (let i = 0; i < 3; i += 1) limite(req, res, (erro) => proximos.push(erro));
  expect(proximos[0]).toBeUndefined();
  expect(proximos[1]).toBeUndefined();
  expect(proximos[2]).toMatchObject({ status: 429, message: 'Calma' });
});

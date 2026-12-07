/** Segredo das sessões na Vercel: vem do JWT_SECRET ou, sem ele, da senha do banco. */
const ORIGINAL = { ...process.env };

function carregarConfig(variaveis) {
  // JWT_SECRET vazio impede que o .env do computador preencha o valor
  process.env = { ...ORIGINAL, DB_USER: 'teste', DB_NAME: 'teste', JWT_SECRET: '', ...variaveis };
  let config;
  jest.isolateModules(() => {
    config = require('../../src/config/env');
  });
  return config;
}

afterEach(() => {
  process.env = { ...ORIGINAL };
});

test('na Vercel sem JWT_SECRET, o segredo sai da senha do banco e é sempre o mesmo', () => {
  const primeira = carregarConfig({ VERCEL: '1', DB_PASSWORD: 'senha-do-banco' });
  const segunda = carregarConfig({ VERCEL: '1', DB_PASSWORD: 'senha-do-banco' });
  expect(primeira.jwtSegredo).toHaveLength(64);
  expect(primeira.jwtSegredo).toBe(segunda.jwtSegredo);
  expect(primeira.jwtSegredo).not.toContain('senha-do-banco');
});

test('um JWT_SECRET cadastrado tem prioridade', () => {
  const segredo = 'um-segredo-proprio-com-mais-de-trinta-e-dois-caracteres';
  const config = carregarConfig({ VERCEL: '1', DB_PASSWORD: 'senha-do-banco', JWT_SECRET: segredo });
  expect(config.jwtSegredo).toBe(segredo);
});

test('na Vercel sem JWT_SECRET e sem senha do banco, a configuração para com uma mensagem clara', () => {
  expect(() => carregarConfig({ VERCEL: '1', DB_PASSWORD: '' })).toThrow(/JWT_SECRET/);
});

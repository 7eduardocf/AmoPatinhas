// Entrada rápida de demonstração: a regra principal é só funcionar com DADOS_DEMONSTRATIVOS=true.
jest.mock('../../src/repositories/usuarios.repository');
jest.mock('../../src/config/env', () => ({ dadosDemonstrativos: true }));

const config = require('../../src/config/env');
const usuariosRepository = require('../../src/repositories/usuarios.repository');
const demonstracao = require('../../src/services/demonstracao.service');

afterEach(() => {
  config.dadosDemonstrativos = true;
});

test('com dados reais (DADOS_DEMONSTRATIVOS=false) não lista contas nem deixa entrar', async () => {
  config.dadosDemonstrativos = false;
  expect(await demonstracao.listar()).toEqual({ ativa: false, contas: [] });
  await expect(demonstracao.entrar('admin')).rejects.toMatchObject({ status: 404 });
  expect(usuariosRepository.buscarPorEmail).not.toHaveBeenCalled();
});

test('lista só as contas que existem no banco, sem o e-mail', async () => {
  usuariosRepository.listarPorEmails.mockResolvedValue([
    { id: 3, nome: 'Administração AmoPatinhas', email: 'admin@example.org', perfil: 'admin', ativo: 1, instituicao_nome: null },
  ]);
  const { ativa, contas } = await demonstracao.listar();
  expect(ativa).toBe(true);
  expect(contas).toEqual([
    expect.objectContaining({ conta: 'admin', perfil: 'admin', nome: 'Administração AmoPatinhas', ativo: true }),
  ]);
  expect(contas[0]).not.toHaveProperty('email');
});

test('conta desativada não entra, como no login normal', async () => {
  usuariosRepository.buscarPorEmail.mockResolvedValue({ id: 2, ativo: 0 });
  await expect(demonstracao.entrar('tutor2')).rejects.toMatchObject({ status: 403 });
});

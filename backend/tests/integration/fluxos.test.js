/**
 * Fluxos completos da API: conta e sessão, cadastro de animal, saúde, adoção,
 * avisos, denúncias e administração. Usa o banco de testes, recriado antes da execução.
 */
require('./ambiente');
const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/db/conexao');

const SENHA = 'Demo@2026';
// Imagem PNG de 1x1 pixel
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

async function entrar(email) {
  const agente = request.agent(app);
  const resposta = await agente.post('/api/auth/login').send({ email, senha: SENHA });
  expect(resposta.status).toBe(200);
  return agente;
}

afterAll(() => db.destroy());

describe('Conta e sessão', () => {
  test('login com senha errada é recusado sem dizer se o e-mail existe', async () => {
    const resposta = await request(app).post('/api/auth/login').send({ email: 'admin@example.org', senha: 'errada123' });
    expect(resposta.status).toBe(401);
    expect(resposta.body.erro).toBe('E-mail ou senha incorretos.');
  });

  test('a sessão fica em cookie httpOnly e termina no logout', async () => {
    const agente = request.agent(app);
    const login = await agente.post('/api/auth/login').send({ email: 'admin@example.org', senha: SENHA });
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(login.body.usuario).not.toHaveProperty('senha_hash');

    expect((await agente.get('/api/auth/eu')).body.usuario.perfil).toBe('admin');
    await agente.post('/api/auth/logout');
    expect((await agente.get('/api/auth/eu')).body.usuario).toBeNull();
  });

  test('cadastro de tutor valida CPF e não aceita e-mail repetido', async () => {
    const dados = { nome: 'Pessoa Teste', email: 'pessoa.teste@example.org', senha: 'Senha123', perfil: 'tutor', aceiteTermos: true };
    expect((await request(app).post('/api/auth/cadastro').send({ ...dados, cpf: '111.111.111-11' })).status).toBe(400);
    expect((await request(app).post('/api/auth/cadastro').send(dados)).status).toBe(201);
    expect((await request(app).post('/api/auth/cadastro').send(dados)).status).toBe(409);
  });

  test('ONG nova fica aguardando aprovação', async () => {
    const resposta = await request(app).post('/api/auth/cadastro').send({
      nome: 'Responsável Teste', email: 'ong.teste@example.org', senha: 'Senha123', perfil: 'ong', aceiteTermos: true,
      instituicao: { nome: 'ONG Teste', bairro: 'Centro' },
    });
    expect(resposta.status).toBe(201);
    expect(resposta.body.usuario.instituicao).toMatchObject({ nome: 'ONG Teste', aprovada: false });
  });
});

describe('Cadastro de animais e saúde', () => {
  let codigo;

  test('a ONG cadastra um animal e recebe o próximo código', async () => {
    const ong = await entrar('ong@example.org');
    const resposta = await ong.post('/api/animais').send({
      nome: 'Teste', especie: 'gato', sexo: 'macho', situacao: 'disponivel', idadeEstimadaMeses: 6, bairro: 'Compensa',
    });
    expect(resposta.status).toBe(201);
    codigo = resposta.body.animal.codigo;
    expect(codigo).toMatch(/^AP-\d{4}-\d{4}$/);
    expect(resposta.body.animal.permissoes).toEqual({ gerenciar: true, registrarSaude: true });
  });

  test('a foto é enviada e fica pública em /uploads/animais', async () => {
    const ong = await entrar('ong@example.org');
    const resposta = await ong.post(`/api/animais/${codigo}/foto`).attach('foto', PNG, 'foto.png');
    expect(resposta.status).toBe(200);
    expect((await request(app).get(resposta.body.animal.fotoUrl)).status).toBe(200);
  });

  test('outra ONG não edita o animal e o tutor não registra saúde', async () => {
    const ong2 = await entrar('ong2@example.org');
    const edicao = await ong2.put(`/api/animais/${codigo}`).send({ especie: 'gato', sexo: 'macho', situacao: 'disponivel' });
    expect(edicao.status).toBe(403);

    const tutor = await entrar('tutor1@example.org');
    const saude = await tutor.post(`/api/animais/${codigo}/saude`).send({ tipo: 'vacina', descricao: 'V4', data: '2026-10-01' });
    expect(saude.status).toBe(403);
  });

  test('a clínica aprovada registra uma vacina', async () => {
    const clinica = await entrar('clinica@example.org');
    const resposta = await clinica.post(`/api/animais/${codigo}/saude`).send({ tipo: 'vacina', descricao: 'V4 (quádrupla felina)', data: '2026-10-01' });
    expect(resposta.status).toBe(201);
    expect(resposta.body.animal.vacinado).toBe(true);
  });

  test('tutor não pode colocar o animal dele como "disponível" e clínica não cadastra animais', async () => {
    const tutor = await entrar('tutor1@example.org');
    expect((await tutor.post('/api/animais').send({ especie: 'cachorro', sexo: 'macho', situacao: 'disponivel' })).status).toBe(400);
    const clinica = await entrar('clinica@example.org');
    expect((await clinica.post('/api/animais').send({ especie: 'cachorro', sexo: 'macho', situacao: 'disponivel' })).status).toBe(403);
  });
});

describe('Adoção', () => {
  let pedidoId;

  test('o tutor pede para adotar e não pode repetir o pedido', async () => {
    const tutor = await entrar('tutor1@example.org');
    const pedido = await tutor.post('/api/adocoes').send({ codigo: 'AP-2026-0005', mensagem: 'Tenho experiência com gatos adultos.' });
    expect(pedido.status).toBe(201);
    pedidoId = pedido.body.id;
    expect((await tutor.post('/api/adocoes').send({ codigo: 'AP-2026-0005', mensagem: 'Tenho experiência com gatos.' })).status).toBe(409);
  });

  test('só a ONG responsável analisa, e na ordem certa', async () => {
    const ong2 = await entrar('ong2@example.org');
    expect((await ong2.patch(`/api/adocoes/${pedidoId}/status`).send({ status: 'em_analise' })).status).toBe(403);

    const ong = await entrar('ong@example.org');
    expect((await ong.patch(`/api/adocoes/${pedidoId}/status`).send({ status: 'aprovada' })).status).toBe(409);
    expect((await ong.patch(`/api/adocoes/${pedidoId}/status`).send({ status: 'em_analise' })).status).toBe(200);
    expect((await ong.patch(`/api/adocoes/${pedidoId}/status`).send({ status: 'aprovada' })).status).toBe(200);
  });

  test('ao aprovar, o animal fica adotado e o tutor vira o responsável', async () => {
    const ficha = await request(app).get('/api/animais/AP-2026-0005');
    expect(ficha.body.animal.situacao).toBe('adotado');
    expect(ficha.body.animal.responsavel.tipo).toBe('tutor');

    const tutor = await entrar('tutor1@example.org');
    const minhas = await tutor.get('/api/adocoes/minhas');
    expect(minhas.body.itens.find((item) => item.id === pedidoId).status).toBe('aprovada');
    const meus = await tutor.get('/api/animais/meus');
    expect(meus.body.itens.map((animal) => animal.codigo)).toContain('AP-2026-0005');
  });
});

describe('Avisos de animal perdido', () => {
  test('qualquer pessoa avisa e o tutor recebe', async () => {
    const envio = await request(app).post('/api/animais/AP-2026-0017/avisos').send({ localReferencia: 'Perto da praça do bairro' });
    expect(envio.status).toBe(201);
    expect((await request(app).post('/api/animais/AP-2026-0001/avisos').send({ localReferencia: 'Perto da praça' })).status).toBe(409);

    const tutor = await entrar('tutor1@example.org');
    const avisos = await tutor.get('/api/avisos');
    expect(avisos.body.itens.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Denúncias', () => {
  let protocolo;

  test('denúncia anônima com foto gera protocolo', async () => {
    const resposta = await request(app)
      .post('/api/denuncias')
      .field('categoria', 'abandono')
      .field('descricao', 'Cachorro deixado amarrado em frente a um terreno vazio.')
      .field('localReferencia', 'Rua de teste, em frente ao terreno')
      .field('anonima', 'true')
      .field('contatoRetorno', 'nao.deve.salvar@example.org')
      .attach('foto', PNG, 'evidencia.png');
    expect(resposta.status).toBe(201);
    protocolo = resposta.body.protocolo;
    expect(protocolo).toMatch(/^DEN-\d{4}-[A-Z0-9]{6}$/);
  });

  test('a consulta pública pelo protocolo mostra só o andamento', async () => {
    const resposta = await request(app).get(`/api/denuncias/protocolo/${protocolo}`);
    expect(resposta.status).toBe(200);
    expect(resposta.body.status).toBe('registrada');
    expect(resposta.body).not.toHaveProperty('descricao');
  });

  test('só o administrador vê o conteúdo e o anexo', async () => {
    const tutor = await entrar('tutor1@example.org');
    expect((await tutor.get('/api/admin/denuncias')).status).toBe(403);

    const admin = await entrar('admin@example.org');
    const lista = await admin.get('/api/admin/denuncias');
    const denuncia = lista.body.itens.find((item) => item.protocolo === protocolo);
    expect(denuncia.contatoRetorno).toBeNull();
    expect(denuncia.temAnexo).toBe(true);
    expect((await admin.get(`/api/admin/denuncias/${denuncia.id}/anexo`)).status).toBe(200);

    expect((await admin.patch(`/api/admin/denuncias/${denuncia.id}/status`).send({ status: 'encerrada' })).status).toBe(409);
    expect((await admin.patch(`/api/admin/denuncias/${denuncia.id}/status`).send({ status: 'em_analise' })).status).toBe(200);
  });
});

describe('Administração', () => {
  test('aprovar uma ONG faz ela aparecer no site', async () => {
    const admin = await entrar('admin@example.org');
    const antes = await request(app).get('/api/instituicoes');
    expect(antes.body.itens.some((item) => item.id === 8)).toBe(false);
    expect((await admin.patch('/api/admin/instituicoes/8/aprovacao').send({ aprovada: true })).status).toBe(200);
    const depois = await request(app).get('/api/instituicoes');
    expect(depois.body.itens.some((item) => item.id === 8)).toBe(true);
  });

  test('conta desativada não entra, e o admin não desativa a si mesmo', async () => {
    const admin = await entrar('admin@example.org');
    expect((await admin.patch('/api/admin/usuarios/2/ativo').send({ ativo: false })).status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'tutor2@example.org', senha: SENHA });
    expect(login.status).toBe(403);
    expect((await admin.patch('/api/admin/usuarios/3/ativo').send({ ativo: false })).status).toBe(400);
  });

  test('o relatório devolve os números do período', async () => {
    const admin = await entrar('admin@example.org');
    const resposta = await admin.get('/api/admin/relatorios?inicio=2026-01-01&fim=2026-12-31');
    expect(resposta.status).toBe(200);
    expect(resposta.body.animaisPorSituacao.disponivel).toBeGreaterThan(0);
    expect(resposta.body.denunciasPorStatus).toBeDefined();
  });
});

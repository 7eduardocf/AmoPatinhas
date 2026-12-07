const { Router } = require('express');
const { validar } = require('../middlewares/validar');
const { autenticar, autenticarOpcional, exigirPerfil } = require('../middlewares/autenticacao');
const { limitarTentativas } = require('../middlewares/limite');
const { uploadDeImagem } = require('../middlewares/upload');
const esquemas = require('../validators/esquemas');
const indicadores = require('../controllers/indicadores.controller');
const instituicoes = require('../controllers/instituicoes.controller');
const saude = require('../controllers/saude.controller');
const auth = require('../controllers/auth.controller');
const gestao = require('../controllers/gestao.controller');
const animaisRoutes = require('./animais.routes');

const router = Router();

const limiteLogin = limitarTentativas({
  maximo: 10,
  janelaMs: 15 * 60 * 1000,
  mensagem: 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.',
});
// Na apresentação a troca de conta é frequente: limite próprio, mais folgado que o do login
const limiteDemonstracao = limitarTentativas({
  maximo: 60,
  janelaMs: 15 * 60 * 1000,
  mensagem: 'Muitas trocas de conta seguidas. Aguarde alguns minutos.',
});
// A consulta pública de protocolo mostra só o andamento, mas também tem limite contra varreduras
const limiteConsultaProtocolo = limitarTentativas({
  maximo: 30,
  janelaMs: 15 * 60 * 1000,
  mensagem: 'Muitas consultas seguidas. Aguarde alguns minutos e tente de novo.',
});
const limiteDenuncias = limitarTentativas({
  maximo: 10,
  janelaMs: 60 * 60 * 1000,
  mensagem: 'Muitas denúncias enviadas em pouco tempo. Tente novamente mais tarde.',
});

// Público
router.get('/saude', saude.verificar);
router.get('/indicadores', indicadores.obter);
router.get('/instituicoes', validar(esquemas.listarInstituicoes, 'query'), instituicoes.listar);
router.use('/animais', animaisRoutes);

// Conta e sessão
router.post('/auth/cadastro', limiteLogin, validar(esquemas.cadastro, 'body'), auth.cadastrar);
router.post('/auth/login', limiteLogin, validar(esquemas.login, 'body'), auth.entrar);
router.post('/auth/logout', auth.sair);
// Sem sessão, responde { usuario: null } (o site consulta isso toda vez que abre)
router.get('/auth/eu', autenticarOpcional, auth.eu);
// Entrada rápida nas contas de demonstração (só com DADOS_DEMONSTRATIVOS=true no .env)
router.get('/auth/demonstracao', auth.contasDemonstracao);
router.post(
  '/auth/demonstracao',
  limiteDemonstracao,
  validar(esquemas.entradaDemonstracao, 'body'),
  auth.entrarDemonstracao,
);

// Adoção
router.post('/adocoes', autenticar, validar(esquemas.solicitarAdocao, 'body'), gestao.solicitarAdocao);
router.get('/adocoes/minhas', autenticar, gestao.minhasAdocoes);
router.get('/adocoes/recebidas', autenticar, exigirPerfil('ong', 'admin'), gestao.adocoesRecebidas);
router.patch(
  '/adocoes/:id/status',
  autenticar,
  exigirPerfil('ong', 'admin'),
  validar(esquemas.idParam, 'params'),
  validar(esquemas.statusAdocao, 'body'),
  gestao.mudarStatusAdocao,
);

// Avisos de animais perdidos
router.get('/avisos', autenticar, gestao.meusAvisos);
router.patch('/avisos/:id/lido', autenticar, validar(esquemas.idParam, 'params'), gestao.marcarAvisoLido);

// Denúncias: qualquer pessoa registra e acompanha pelo protocolo; só o administrador vê o conteúdo
router.post(
  '/denuncias',
  limiteDenuncias,
  autenticarOpcional,
  uploadDeImagem('denuncias'),
  validar(esquemas.denuncia, 'body'),
  gestao.registrarDenuncia,
);
router.get(
  '/denuncias/protocolo/:protocolo',
  limiteConsultaProtocolo,
  validar(esquemas.protocolo, 'params'),
  gestao.consultarDenuncia,
);

// Instituição do usuário logado
router.get('/minha-instituicao', autenticar, exigirPerfil('ong', 'clinica'), gestao.minhaInstituicao);
router.put(
  '/minha-instituicao',
  autenticar,
  exigirPerfil('ong', 'clinica'),
  validar(esquemas.instituicao, 'body'),
  gestao.atualizarMinhaInstituicao,
);

// Administração
const admin = Router();
admin.use(autenticar, exigirPerfil('admin'));
admin.get('/denuncias', validar(esquemas.listarDenuncias, 'query'), gestao.listarDenuncias);
admin.patch(
  '/denuncias/:id/status',
  validar(esquemas.idParam, 'params'),
  validar(esquemas.statusDenuncia, 'body'),
  gestao.mudarStatusDenuncia,
);
admin.get('/denuncias/:id/anexo', validar(esquemas.idParam, 'params'), gestao.anexoDenuncia);
admin.get('/instituicoes', gestao.listarInstituicoesAdmin);
admin.patch(
  '/instituicoes/:id/aprovacao',
  validar(esquemas.idParam, 'params'),
  validar(esquemas.aprovacaoInstituicao, 'body'),
  gestao.aprovarInstituicao,
);
admin.get('/usuarios', validar(esquemas.listarUsuarios, 'query'), gestao.listarUsuarios);
admin.patch(
  '/usuarios/:id/ativo',
  validar(esquemas.idParam, 'params'),
  validar(esquemas.ativacaoUsuario, 'body'),
  gestao.ativarUsuario,
);
admin.get('/relatorios', validar(esquemas.periodo, 'query'), gestao.relatorio);
router.use('/admin', admin);

module.exports = router;

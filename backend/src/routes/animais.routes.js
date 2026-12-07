const { Router } = require('express');
const controller = require('../controllers/animais.controller');
const { validar } = require('../middlewares/validar');
const { autenticar, autenticarOpcional } = require('../middlewares/autenticacao');
const { uploadDeImagem } = require('../middlewares/upload');
const { limitarTentativas } = require('../middlewares/limite');
const esquemas = require('../validators/esquemas');

const router = Router();
const limiteAvisos = limitarTentativas({
  maximo: 10,
  janelaMs: 60 * 60 * 1000,
  mensagem: 'Muitos avisos enviados em pouco tempo. Tente novamente mais tarde.',
});

// Público
router.get('/', validar(esquemas.listarAnimais, 'query'), controller.listar);
router.get('/meus', autenticar, controller.meus);
router.get('/:codigo', autenticarOpcional, validar(esquemas.codigoAnimal, 'params'), controller.obter);
router.post(
  '/:codigo/avisos',
  limiteAvisos,
  validar(esquemas.codigoAnimal, 'params'),
  validar(esquemas.aviso, 'body'),
  controller.enviarAviso,
);

// Responsáveis, clínicas e administrador (as permissões finas ficam no serviço)
router.post('/', autenticar, validar(esquemas.animal, 'body'), controller.criar);
router.put('/:codigo', autenticar, validar(esquemas.codigoAnimal, 'params'), validar(esquemas.animal, 'body'), controller.atualizar);
router.post(
  '/:codigo/foto',
  autenticar,
  validar(esquemas.codigoAnimal, 'params'),
  uploadDeImagem('animais'),
  controller.definirFoto,
);
router.post(
  '/:codigo/saude',
  autenticar,
  validar(esquemas.codigoAnimal, 'params'),
  validar(esquemas.registroSaude, 'body'),
  controller.registrarSaude,
);

module.exports = router;

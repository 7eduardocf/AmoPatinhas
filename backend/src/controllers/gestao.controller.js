/** Controladores das áreas logadas: adoções, avisos, denúncias, instituição e administração. */
const adocoesService = require('../services/adocoes.service');
const avisosService = require('../services/avisos.service');
const denunciasService = require('../services/denuncias.service');
const instituicoesService = require('../services/instituicoes.service');
const adminService = require('../services/admin.service');
const { enviarArquivo } = require('../middlewares/upload');

module.exports = {
  solicitarAdocao: async (req, res) => res.status(201).json(await adocoesService.solicitar(req.usuario, req.validado.body)),
  minhasAdocoes: async (req, res) => res.json(await adocoesService.minhas(req.usuario)),
  adocoesRecebidas: async (req, res) => res.json(await adocoesService.recebidas(req.usuario)),
  mudarStatusAdocao: async (req, res) =>
    res.json(await adocoesService.mudarStatus(req.usuario, req.validado.params.id, req.validado.body.status)),

  meusAvisos: async (req, res) => res.json(await avisosService.meus(req.usuario)),
  marcarAvisoLido: async (req, res) => res.json(await avisosService.marcarLido(req.usuario, req.validado.params.id)),

  registrarDenuncia: async (req, res) =>
    res.status(201).json(await denunciasService.registrar(req.usuario, req.validado.body, req.file)),
  consultarDenuncia: async (req, res) => res.json(await denunciasService.consultar(req.validado.params.protocolo)),
  listarDenuncias: async (req, res) => res.json(await denunciasService.listar(req.validado.query)),
  mudarStatusDenuncia: async (req, res) =>
    res.json(await denunciasService.mudarStatus(req.usuario, req.validado.params.id, req.validado.body.status)),
  anexoDenuncia: async (req, res) => {
    res.set('Cache-Control', 'no-store');
    await enviarArquivo(res, await denunciasService.caminhoDoAnexo(req.validado.params.id));
  },

  minhaInstituicao: async (req, res) => res.json(await instituicoesService.minha(req.usuario)),
  atualizarMinhaInstituicao: async (req, res) =>
    res.json(await instituicoesService.atualizarMinha(req.usuario, req.validado.body)),

  listarInstituicoesAdmin: async (req, res) => res.json(await instituicoesService.listarTodas()),
  aprovarInstituicao: async (req, res) =>
    res.json(await instituicoesService.definirAprovacao(req.validado.params.id, req.validado.body.aprovada)),
  listarUsuarios: async (req, res) => res.json(await adminService.listarUsuarios(req.validado.query)),
  ativarUsuario: async (req, res) =>
    res.json(await adminService.definirAtivo(req.usuario, req.validado.params.id, req.validado.body.ativo)),
  relatorio: async (req, res) => res.json(await adminService.relatorio(req.validado.query)),
};

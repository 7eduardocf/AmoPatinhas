const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const config = require('../config/env');
const { ErroApp } = require('../utils/erro-app');

const EXTENSOES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
// A Vercel recusa requisições com mais de 4,5 MB, por isso o limite é 4 MB nos dois ambientes
const TAMANHO_MAXIMO = 4 * 1024 * 1024; // 4 MB

const ehEndereco = (valor) => /^https?:\/\//i.test(valor ?? '');
let avisouSemBlob = false;

function nomeAleatorio(arquivo) {
  return `${crypto.randomUUID()}${EXTENSOES[arquivo.mimetype]}`;
}

function aceitarSoImagem(req, arquivo, cb) {
  if (EXTENSOES[arquivo.mimetype]) return cb(null, true);
  return cb(new ErroApp(400, 'Envie uma imagem JPG, PNG ou WEBP.'));
}

// Carregado só quando o Blob está ligado, para o projeto rodar no computador sem ele
function blob() {
  return require('@vercel/blob');
}

/**
 * Depois que o multer recebe a imagem na memória, manda para o Vercel Blob.
 * O endereço completo fica em req.file.filename, que é o que os serviços guardam no banco.
 */
function enviarParaBlob(subpasta) {
  return async (req, res, next) => {
    if (!req.file) return next();
    try {
      const enviado = await blob().put(`${subpasta}/${nomeAleatorio(req.file)}`, req.file.buffer, {
        access: 'public',
        contentType: req.file.mimetype,
        addRandomSuffix: true,
      });
      req.file.filename = enviado.url;
      req.file.url = enviado.url;
      delete req.file.buffer;
      return next();
    } catch (erro) {
      console.error('[upload] Não foi possível enviar a imagem para o Vercel Blob:', erro.message);
      return next(new ErroApp(503, 'Não foi possível salvar a imagem agora. Tente de novo em instantes.'));
    }
  };
}

/**
 * Upload de uma imagem por requisição, salva com nome aleatório.
 * - animais: pública, servida em /uploads/animais (ou pelo endereço do Blob)
 * - denuncias: privada, só o administrador acessa pela API
 *
 * No computador a imagem vai para a pasta uploads. Na Vercel, com um Blob ligado ao projeto,
 * vai para o Blob, porque o disco das funções é apagado de tempos em tempos.
 */
function uploadDeImagem(subpasta) {
  const limits = { fileSize: TAMANHO_MAXIMO, files: 1 };

  if (config.usarBlob) {
    const receber = multer({ storage: multer.memoryStorage(), limits, fileFilter: aceitarSoImagem }).single('foto');
    return [receber, enviarParaBlob(subpasta)];
  }

  if (config.naVercel && !avisouSemBlob) {
    avisouSemBlob = true;
    console.warn('[aviso] Vercel Blob não configurado: as imagens ficam numa pasta temporária e somem.');
  }
  const destino = path.join(config.pastaUploads, subpasta);
  fs.mkdirSync(destino, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: destino,
      filename: (req, arquivo, cb) => cb(null, nomeAleatorio(arquivo)),
    }),
    limits,
    fileFilter: aceitarSoImagem,
  }).single('foto');
}

/** Endereço que vai para o banco: o do Blob ou o caminho público da pasta uploads. */
function enderecoPublico(subpasta, arquivo) {
  return arquivo.url ?? `/uploads/${subpasta}/${arquivo.filename}`;
}

function caminhoDoUpload(subpasta, nomeArquivo) {
  if (ehEndereco(nomeArquivo)) return nomeArquivo;
  return path.join(config.pastaUploads, subpasta, path.basename(nomeArquivo));
}

function apagarUpload(subpasta, nomeArquivo) {
  if (!nomeArquivo) return;
  if (ehEndereco(nomeArquivo)) {
    if (!config.usarBlob) return;
    blob()
      .del(nomeArquivo)
      .catch((erro) => console.warn('[upload] Não foi possível apagar a imagem do Vercel Blob:', erro.message));
    return;
  }
  fs.rm(caminhoDoUpload(subpasta, nomeArquivo), { force: true }, () => {});
}

/** Envia um arquivo guardado (anexo de denúncia) na resposta, venha do disco ou do Blob. */
async function enviarArquivo(res, caminhoOuEndereco) {
  if (!ehEndereco(caminhoOuEndereco)) {
    res.sendFile(caminhoOuEndereco);
    return;
  }
  // O endereço do Blob não vai para o navegador: a API busca a imagem e repassa
  const resposta = await fetch(caminhoOuEndereco);
  if (!resposta.ok) throw new ErroApp(404, 'O arquivo do anexo não foi encontrado.');
  res.type(resposta.headers.get('content-type') ?? 'application/octet-stream');
  res.send(Buffer.from(await resposta.arrayBuffer()));
}

module.exports = { uploadDeImagem, enderecoPublico, caminhoDoUpload, apagarUpload, enviarArquivo };

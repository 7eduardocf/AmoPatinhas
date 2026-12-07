const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const config = require('../config/env');
const { ErroApp } = require('../utils/erro-app');

const EXTENSOES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

/**
 * Upload de uma imagem por requisição, salva com nome aleatório.
 * - animais: pasta pública, servida em /uploads/animais
 * - denuncias: pasta privada, só o administrador acessa pela API
 */
function uploadDeImagem(subpasta) {
  const destino = path.join(config.pastaUploads, subpasta);
  fs.mkdirSync(destino, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: destino,
      filename: (req, arquivo, cb) => cb(null, `${crypto.randomUUID()}${EXTENSOES[arquivo.mimetype]}`),
    }),
    limits: { fileSize: TAMANHO_MAXIMO, files: 1 },
    fileFilter: (req, arquivo, cb) => {
      if (EXTENSOES[arquivo.mimetype]) return cb(null, true);
      return cb(new ErroApp(400, 'Envie uma imagem JPG, PNG ou WEBP.'));
    },
  }).single('foto');
}

function caminhoDoUpload(subpasta, nomeArquivo) {
  return path.join(config.pastaUploads, subpasta, path.basename(nomeArquivo));
}

function apagarUpload(subpasta, nomeArquivo) {
  if (!nomeArquivo) return;
  fs.rm(caminhoDoUpload(subpasta, nomeArquivo), { force: true }, () => {});
}

module.exports = { uploadDeImagem, caminhoDoUpload, apagarUpload };

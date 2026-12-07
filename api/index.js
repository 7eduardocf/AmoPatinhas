// Função da Vercel: as rotas /api e /uploads chegam aqui e seguem para o Express do back-end.
// O site (Angular) é servido como arquivos estáticos, sem passar por esta função.
module.exports = require('../backend/src/app');

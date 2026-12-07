// Os testes de integração usam um banco próprio, para nunca apagar os dados do banco de desenvolvimento.
process.env.NODE_ENV = 'test';
// O banco de testes só tem os dados fictícios do seed: a entrada rápida de demonstração fica ligada
process.env.DADOS_DEMONSTRATIVOS = 'true';
process.env.DB_NAME = process.env.DB_NAME_TESTE || 'amopatinhas_teste';
process.env.PASTA_UPLOADS = require('node:path').resolve(__dirname, '..', '..', 'uploads-teste');

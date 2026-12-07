// Os testes de integração usam um banco próprio, para nunca apagar os dados do banco de desenvolvimento.
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.DB_NAME_TESTE || 'amopatinhas_teste';
process.env.PASTA_UPLOADS = require('node:path').resolve(__dirname, '..', '..', 'uploads-teste');

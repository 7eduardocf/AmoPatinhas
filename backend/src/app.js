const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const rotas = require('./routes');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/erros');

const app = express();

// Atrás de um proxy (ng serve ou servidor de produção), o IP real vem no cabeçalho X-Forwarded-For.
// Na Vercel quem preenche esse cabeçalho é a própria Vercel, então ele é confiável.
app.set('trust proxy', config.naVercel ? true : 'loopback');

app.use(helmet());
app.use(cors({ origin: config.origensCors, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Fotos dos animais são públicas. Anexos de denúncias NÃO são servidos aqui.
app.use('/uploads/animais', express.static(path.join(config.pastaUploads, 'animais'), { maxAge: '7d' }));

app.use('/api', rotas);

app.use(rotaNaoEncontrada);
app.use(tratarErros);

module.exports = app;

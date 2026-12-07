const config = require('../config/env');
const { ErroApp } = require('../utils/erro-app');

/**
 * Limite simples de tentativas por IP, guardado em memória.
 * Protege o login contra tentativas em massa e os formulários públicos contra spam.
 */
function limitarTentativas({ maximo, janelaMs, mensagem, ativo = config.ambiente !== 'test' }) {
  const tentativas = new Map();

  return (req, res, next) => {
    if (!ativo) return next();
    const agora = Date.now();
    const chave = req.ip;
    const registro = tentativas.get(chave);

    if (!registro || agora > registro.expiraEm) {
      tentativas.set(chave, { total: 1, expiraEm: agora + janelaMs });
      return next();
    }

    registro.total += 1;
    if (registro.total > maximo) {
      res.set('Retry-After', String(Math.ceil((registro.expiraEm - agora) / 1000)));
      return next(new ErroApp(429, mensagem));
    }
    return next();
  };
}

module.exports = { limitarTentativas };

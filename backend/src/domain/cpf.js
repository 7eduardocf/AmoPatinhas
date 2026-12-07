/** Confere os dígitos verificadores do CPF (11 números, sem pontuação). */
function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digitos = cpf.split('').map(Number);
  for (const posicao of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < posicao; i += 1) soma += digitos[i] * (posicao + 1 - i);
    const verificador = ((soma * 10) % 11) % 10;
    if (verificador !== digitos[posicao]) return false;
  }
  return true;
}

module.exports = { cpfValido };

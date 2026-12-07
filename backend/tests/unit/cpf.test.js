const { cpfValido } = require('../../src/domain/cpf');

test('aceita CPF com dígitos verificadores corretos', () => {
  expect(cpfValido('52998224725')).toBe(true);
});

test('recusa dígito errado e números repetidos', () => {
  expect(cpfValido('52998224726')).toBe(false);
  expect(cpfValido('11111111111')).toBe(false);
});

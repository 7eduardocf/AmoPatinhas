import { FormControl, FormGroup } from '@angular/forms';
import { camposIguais, cpfValido, senhaValida } from './formularios';

describe('validadores dos formulários', () => {
  it('aceita CPF válido, recusa inválido e aceita campo vazio (CPF é opcional)', () => {
    expect(cpfValido(new FormControl('529.982.247-25'))).toBeNull();
    expect(cpfValido(new FormControl('529.982.247-26'))).toEqual({ cpf: true });
    expect(cpfValido(new FormControl(''))).toBeNull();
  });

  it('exige senha com 8 caracteres, letras e números', () => {
    expect(senhaValida(new FormControl('abc12345'))).toBeNull();
    expect(senhaValida(new FormControl('abcdefgh'))).toEqual({ senhaFraca: true });
    expect(senhaValida(new FormControl('1234567'))).toEqual({ senhaFraca: true });
  });

  it('avisa quando a confirmação da senha é diferente', () => {
    const grupo = new FormGroup({ senha: new FormControl('abc12345'), confirmacao: new FormControl('abc12346') });
    expect(camposIguais('senha', 'confirmacao')(grupo)).toEqual({ senhasDiferentes: true });
    grupo.controls.confirmacao.setValue('abc12345');
    expect(camposIguais('senha', 'confirmacao')(grupo)).toBeNull();
  });
});

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ErroApi, ehErroApi } from './models/erro-api';

/** Mensagem do erro da API para mostrar ao usuário. */
export function mensagemDoErro(erro: unknown): string {
  return ehErroApi(erro) ? (erro as ErroApi).mensagem : 'Algo deu errado. Tente novamente.';
}

/** Data de hoje (AAAA-MM-DD) no fuso de Manaus, usada como limite em campos de data. */
export function hojeEmManaus(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Manaus' }).format(new Date());
}

/** Senha forte o bastante: 8 caracteres, com letra e número (a mesma regra da API). */
export const senhaValida: ValidatorFn = (controle: AbstractControl): ValidationErrors | null => {
  const valor = String(controle.value ?? '');
  if (!valor) return null;
  return valor.length >= 8 && /[A-Za-z]/.test(valor) && /\d/.test(valor) ? null : { senhaFraca: true };
};

/** Confere se dois campos do grupo são iguais (senha e confirmação). */
export function camposIguais(campo: string, confirmacao: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const valor = grupo.get(campo)?.value;
    const repetido = grupo.get(confirmacao)?.value;
    return valor && repetido && valor !== repetido ? { senhasDiferentes: true } : null;
  };
}

/** Confere os dígitos verificadores do CPF. Campo vazio é aceito (o CPF é opcional). */
export const cpfValido: ValidatorFn = (controle: AbstractControl): ValidationErrors | null => {
  const cpf = String(controle.value ?? '').replace(/\D/g, '');
  if (!cpf) return null;
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return { cpf: true };
  const digitos = cpf.split('').map(Number);
  for (const posicao of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < posicao; i += 1) soma += digitos[i] * (posicao + 1 - i);
    if (((soma * 10) % 11) % 10 !== digitos[posicao]) return { cpf: true };
  }
  return null;
};

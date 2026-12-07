import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { registrarIcones } from '../../core/icones/registrar-icones';
import { VerSenha } from './ver-senha';

@Component({
  imports: [VerSenha],
  template: `<input #campo type="password" value="Demo@2026" /><app-ver-senha [campo]="campo" />`,
})
class CampoDeTeste {}

describe('VerSenha', () => {
  it('mostra e esconde a senha, avisando o estado para o leitor de tela', async () => {
    TestBed.configureTestingModule({ imports: [CampoDeTeste] });
    TestBed.runInInjectionContext(registrarIcones);
    const fixture = TestBed.createComponent(CampoDeTeste);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    const campo = html.querySelector('input') as HTMLInputElement;
    const botao = html.querySelector('button') as HTMLButtonElement;

    expect(botao.getAttribute('aria-label')).toBe('Mostrar senha');
    expect(botao.getAttribute('aria-pressed')).toBe('false');

    botao.click();
    await fixture.whenStable();
    expect(campo.type).toBe('text');
    expect(botao.getAttribute('aria-pressed')).toBe('true');

    botao.click();
    await fixture.whenStable();
    expect(campo.type).toBe('password');
  });
});

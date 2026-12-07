import { TestBed } from '@angular/core/testing';
import { AcessibilidadeService } from './acessibilidade.service';

describe('AcessibilidadeService', () => {
  const raiz = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    raiz.style.fontSize = '';
    raiz.classList.remove('alto-contraste');
    TestBed.resetTestingModule();
  });

  it('aumenta e diminui o texto dentro dos limites e aplica na raiz da página', () => {
    const a11y = TestBed.inject(AcessibilidadeService);
    expect(a11y.percentualFonte()).toBe(100);

    a11y.aumentarFonte();
    expect(raiz.style.fontSize).toBe('112.5%');

    for (let i = 0; i < 10; i += 1) a11y.aumentarFonte();
    expect(a11y.percentualFonte()).toBe(150);
    expect(a11y.podeAumentar()).toBe(false);

    a11y.fontePadrao();
    expect(raiz.style.fontSize).toBe('');
    for (let i = 0; i < 10; i += 1) a11y.diminuirFonte();
    expect(a11y.percentualFonte()).toBe(90);
  });

  it('liga o alto contraste e lembra a escolha na próxima visita', () => {
    TestBed.inject(AcessibilidadeService).alternarContraste();
    expect(raiz.classList.contains('alto-contraste')).toBe(true);

    // Nova visita: outro serviço lê o que ficou guardado no navegador
    TestBed.resetTestingModule();
    raiz.classList.remove('alto-contraste');
    const novaVisita = TestBed.inject(AcessibilidadeService);
    expect(novaVisita.altoContraste()).toBe(true);
    expect(raiz.classList.contains('alto-contraste')).toBe(true);
  });

  it('avisa quando o tradutor de Libras ainda não carregou', () => {
    expect(TestBed.inject(AcessibilidadeService).abrirLibras()).toBe(false);
  });
});

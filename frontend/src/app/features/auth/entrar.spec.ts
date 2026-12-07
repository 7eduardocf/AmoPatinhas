import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { registrarIcones } from '../../core/icones/registrar-icones';
import { Entrar } from './entrar';

async function abrirTelaEntrar(resposta: object) {
  TestBed.configureTestingModule({
    imports: [Entrar],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  TestBed.runInInjectionContext(registrarIcones);
  const fixture = TestBed.createComponent(Entrar);
  TestBed.inject(HttpTestingController).expectOne('/api/auth/demonstracao').flush(resposta);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('Entrar', () => {
  it('mostra o acesso rápido quando a API está com os dados de demonstração', async () => {
    const html = await abrirTelaEntrar({
      ativa: true,
      contas: [
        {
          conta: 'admin',
          nome: 'Administração AmoPatinhas',
          perfil: 'admin',
          instituicao: null,
          descricao: 'Analisa denúncias.',
          ativo: true,
        },
        {
          conta: 'ong',
          nome: 'Equipe',
          perfil: 'ong',
          instituicao: 'Abrigo Rio Negro',
          descricao: 'Recebeu um pedido.',
          ativo: true,
        },
      ],
    });
    const botoes = Array.from(html.querySelectorAll('.contas-demo button')).map(
      (botao) => botao.textContent ?? '',
    );

    expect(html.querySelector('#titulo-acesso-rapido')?.textContent).toContain('Acesso rápido');
    expect(botoes).toHaveLength(2);
    expect(botoes[1]).toContain('Abrigo Rio Negro');
  });

  it('esconde o acesso rápido com dados reais e oferece "ver senha"', async () => {
    const html = await abrirTelaEntrar({ ativa: false, contas: [] });

    expect(html.querySelector('.acesso-rapido')).toBeNull();
    expect(html.querySelector('app-ver-senha button')?.getAttribute('aria-label')).toBe(
      'Mostrar senha',
    );
  });
});

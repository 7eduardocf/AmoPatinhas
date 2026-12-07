import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { UsuarioSessao } from '../../shared/models/gestao';
import { exigirLogin, exigirPerfil } from './guardas';
import { SessaoService } from './sessao.service';

const TUTOR: UsuarioSessao = { id: 1, nome: 'Ana', email: 'ana@example.org', perfil: 'tutor', telefone: null, instituicao: null };

function executar(guarda: typeof exigirLogin, url: string) {
  return TestBed.runInInjectionContext(() =>
    guarda({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
}

describe('guardas de rota', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  it('manda quem não entrou para o login e guarda a página de volta', () => {
    const resultado = executar(exigirLogin, '/painel/adocoes') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/entrar?voltar=%2Fpainel%2Fadocoes');
  });

  it('deixa passar quem está logado', () => {
    TestBed.inject(SessaoService).usuario.set(TUTOR);
    expect(executar(exigirLogin, '/painel')).toBe(true);
  });

  it('leva ao painel quem não tem o perfil exigido', () => {
    TestBed.inject(SessaoService).usuario.set(TUTOR);
    const resultado = executar(exigirPerfil('admin'), '/painel/admin') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/painel');
  });
});

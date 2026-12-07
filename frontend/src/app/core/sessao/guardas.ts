import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Perfil } from '../../shared/models/gestao';
import { SessaoService } from './sessao.service';

/** Páginas que exigem login: quem não entrou é levado ao login e depois volta para onde estava. */
export const exigirLogin: CanActivateFn = (_rota, estado) => {
  const sessao = inject(SessaoService);
  return sessao.logado() || inject(Router).createUrlTree(['/entrar'], { queryParams: { voltar: estado.url } });
};

/** Páginas de um perfil específico. A API confere de novo: isto só melhora a navegação. */
export function exigirPerfil(...perfis: Perfil[]): CanActivateFn {
  return (_rota, estado) => {
    const sessao = inject(SessaoService);
    const router = inject(Router);
    if (!sessao.logado()) return router.createUrlTree(['/entrar'], { queryParams: { voltar: estado.url } });
    return sessao.temPerfil(...perfis) || router.createUrlTree(['/painel']);
  };
}

/** Login e cadastro não fazem sentido para quem já entrou. */
export const somenteVisitante: CanActivateFn = () => {
  const sessao = inject(SessaoService);
  return !sessao.logado() || inject(Router).createUrlTree(['/painel']);
};

import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { registrarIcones } from './core/icones/registrar-icones';
import { SessaoService } from './core/sessao/sessao.service';
import { erroHttpInterceptor } from './core/interceptors/erro-http.interceptor';
import { PaginadorPtBr } from './core/paginador-pt-br';
import { provideDados } from './data/provide-dados';

registerLocaleData(localePt, 'pt-BR');

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch(), withInterceptors([erroHttpInterceptor])),
    provideAppInitializer(registrarIcones),
    // Antes de abrir o site, descobre se a pessoa ainda tem uma sessão ativa
    provideAppInitializer(() => inject(SessaoService).carregar()),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: MatPaginatorIntl, useClass: PaginadorPtBr },
    // Dicas e mensagens de erro longas empurram o campo de baixo em vez de ficar por cima dele
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { subscriptSizing: 'dynamic' } },
    ...provideDados(),
  ],
};
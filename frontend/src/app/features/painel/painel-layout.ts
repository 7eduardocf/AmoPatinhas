import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { SessaoService } from '../../core/sessao/sessao.service';
import { Perfil } from '../../shared/models/gestao';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

interface ItemMenu {
  rota: string;
  texto: string;
  perfis: Perfil[];
  exato?: boolean;
}

const MENU: ItemMenu[] = [
  { rota: '/painel', texto: 'Visão geral', perfis: ['tutor', 'ong', 'clinica', 'admin'], exato: true },
  { rota: '/painel/animais', texto: 'Animais', perfis: ['tutor', 'ong', 'admin'] },
  { rota: '/painel/adocoes', texto: 'Adoções', perfis: ['tutor', 'ong', 'admin'] },
  { rota: '/painel/avisos', texto: 'Avisos de encontrados', perfis: ['tutor', 'ong', 'admin'] },
  { rota: '/painel/instituicao', texto: 'Minha instituição', perfis: ['ong', 'clinica'] },
  { rota: '/painel/admin', texto: 'Relatórios', perfis: ['admin'], exato: true },
  { rota: '/painel/admin/denuncias', texto: 'Denúncias', perfis: ['admin'] },
  { rota: '/painel/admin/instituicoes', texto: 'ONGs e clínicas', perfis: ['admin'] },
  { rota: '/painel/admin/usuarios', texto: 'Usuários', perfis: ['admin'] },
];

/** Estrutura das páginas logadas: menu conforme o perfil e o conteúdo ao lado. */
@Component({
  selector: 'app-painel-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIcon, RotuloPipe],
  template: `
    <div class="conteiner painel">
      <aside class="lateral">
        <p class="quem">
          <strong>{{ sessao.usuario()?.nome }}</strong>
          <span>{{ sessao.usuario()?.perfil | rotulo: 'perfil' }}</span>
        </p>
        @if (demonstracao()) {
          <button type="button" class="trocar-conta" (click)="trocarConta()">
            <mat-icon svgIcon="switch-account" aria-hidden="true" />
            Trocar de conta
          </button>
        }
        <nav aria-label="Painel">
          <ul>
            @for (item of menu(); track item.rota) {
              <li>
                <a
                  [routerLink]="item.rota"
                  routerLinkActive="ativo"
                  ariaCurrentWhenActive="page"
                  [routerLinkActiveOptions]="{ exact: !!item.exato }"
                  >{{ item.texto }}</a
                >
              </li>
            }
          </ul>
        </nav>
      </aside>
      <section class="conteudo-painel">
        <router-outlet />
      </section>
    </div>
  `,
  styles: `
    .painel {
      display: grid;
      gap: 1.5rem;
      padding-block: 1.5rem clamp(3rem, 7vw, 5rem);
    }
    /* Sem isto, o menu em uma linha alarga a página no celular em vez de rolar para o lado */
    .lateral,
    .conteudo-painel {
      min-width: 0;
    }
    .quem {
      display: flex;
      flex-direction: column;
      margin: 0 0 0.75rem;
      span {
        color: var(--pedra);
        font-size: 0.92rem;
      }
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      gap: 0.4rem;
      overflow-x: auto;
      padding-bottom: 0.25rem;
    }
    a {
      display: block;
      white-space: nowrap;
      padding: 0.5rem 0.85rem;
      border-radius: 10px;
      color: var(--grafite);
      text-decoration: none;
      font-weight: 700;
    }
    a:hover {
      background: var(--broto);
    }
    a.ativo {
      background: var(--mata);
      color: var(--sobre-mata);
    }
    .trocar-conta {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      margin: 0 0 0.9rem;
      padding: 0.35rem 0.75rem;
      border: 1.5px solid var(--linha);
      border-radius: 999px;
      background: transparent;
      color: var(--mata);
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .trocar-conta:hover {
      border-color: var(--mata);
    }
    .trocar-conta mat-icon {
      width: 1.2rem;
      height: 1.2rem;
    }
    @media (min-width: 960px) {
      .painel {
        grid-template-columns: 15rem minmax(0, 1fr);
        gap: 3rem;
        padding-top: 2.5rem;
      }
      .lateral {
        position: sticky;
        top: 6rem;
        align-self: start;
      }
      ul {
        flex-direction: column;
        overflow: visible;
      }
    }
  `,
})
export class PainelLayout {
  readonly sessao = inject(SessaoService);
  private readonly router = inject(Router);
  /** Só com os dados de demonstração: volta à tela Entrar para escolher outra conta. */
  readonly demonstracao = toSignal(this.sessao.contasDemonstracao().pipe(map((contas) => contas.length > 0)), {
    initialValue: false,
  });

  trocarConta(): void {
    this.sessao.sair().subscribe(() => this.router.navigate(['/entrar']));
  }

  readonly menu = computed(() => {
    const perfil = this.sessao.usuario()?.perfil;
    return MENU.filter((item) => perfil && item.perfis.includes(perfil));
  });
}

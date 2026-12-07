import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AcessibilidadeService } from '../acessibilidade/acessibilidade.service';

/**
 * Barra de acessibilidade no topo de todas as páginas, no padrão dos sites do governo (eMAG):
 * atalhos de teclado (Alt+1, Alt+2 e Alt+3), tamanho do texto, alto contraste e Libras.
 * No celular, os atalhos ficam escondidos e aparecem quando recebem o foco do teclado.
 */
@Component({
  selector: 'app-barra-acessibilidade',
  imports: [RouterLink, MatIcon],
  template: `
    <div class="barra">
      <div class="conteiner faixa">
        <nav class="atalhos" aria-label="Atalhos de teclado">
          <a
            class="pular-conteudo"
            href="#conteudo"
            accesskey="1"
            (click)="irPara($event, 'conteudo')"
          >
            Pular para o conteúdo <span class="tecla" aria-hidden="true">1</span>
          </a>
          <a href="#menu-principal" accesskey="2" (click)="irParaMenu($event)">
            Ir para o menu <span class="tecla" aria-hidden="true">2</span>
          </a>
          <a href="#rodape" accesskey="3" (click)="irPara($event, 'rodape')">
            Ir para o rodapé <span class="tecla" aria-hidden="true">3</span>
          </a>
        </nav>

        <div class="controles" role="group" aria-label="Recursos de acessibilidade">
          <a routerLink="/acessibilidade" class="controle">
            <mat-icon svgIcon="accessibility" aria-hidden="true" />
            <span class="rotulo">Acessibilidade</span>
          </a>
          <button
            type="button"
            class="controle letra"
            aria-label="Diminuir o tamanho do texto"
            title="Diminuir o texto"
            [disabled]="!a11y.podeDiminuir()"
            (click)="diminuir()"
          >
            A−
          </button>
          <button
            type="button"
            class="controle letra"
            aria-label="Voltar o texto ao tamanho padrão"
            title="Tamanho padrão do texto"
            [disabled]="a11y.tamanhoPadrao()"
            (click)="padrao()"
          >
            A
          </button>
          <button
            type="button"
            class="controle letra"
            aria-label="Aumentar o tamanho do texto"
            title="Aumentar o texto"
            [disabled]="!a11y.podeAumentar()"
            (click)="aumentar()"
          >
            A+
          </button>
          <button
            type="button"
            class="controle"
            [attr.aria-pressed]="a11y.altoContraste()"
            (click)="contraste()"
          >
            <mat-icon svgIcon="contrast" aria-hidden="true" />
            <span class="rotulo">Alto contraste</span>
          </button>
          <button
            type="button"
            class="controle"
            title="Tradutor de Libras (VLibras)"
            (click)="libras()"
          >
            <mat-icon svgIcon="sign-language" aria-hidden="true" />
            <span class="rotulo">Libras</span>
          </button>
        </div>
      </div>
      <p class="anuncio" [class.visivel]="anuncioVisivel()" aria-live="polite">{{ anuncio() }}</p>
    </div>
  `,
  styles: `
    .barra {
      --foco: #f2c063;
      background: var(--mata-escura);
      color: #fff;
      font-size: 0.9rem;
      line-height: 1.3;
    }
    .faixa {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.35rem 1.5rem;
      min-height: 2.75rem;
      padding-block: 0.25rem;
    }
    .atalhos {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.25rem;
    }
    .atalhos a {
      color: #fff;
      text-decoration: none;
      white-space: nowrap;
    }
    .atalhos a:hover {
      text-decoration: underline;
    }
    .tecla {
      display: inline-block;
      min-width: 1.3em;
      margin-left: 0.2rem;
      padding: 0 0.3em;
      border: 1px solid rgb(255 255 255 / 0.55);
      border-radius: 4px;
      text-align: center;
      font-size: 0.8em;
    }
    .controles {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      margin-left: auto;
    }
    .controle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.3rem;
      min-width: 2.25rem;
      min-height: 2.25rem;
      padding: 0 0.55rem;
      border: 1px solid rgb(255 255 255 / 0.35);
      border-radius: 8px;
      background: transparent;
      color: #fff;
      font: inherit;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
    }
    .controle:hover:not(:disabled) {
      background: rgb(255 255 255 / 0.12);
      color: #fff;
    }
    .controle:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .controle[aria-pressed='true'] {
      background: #fff;
      color: var(--mata-escura);
    }
    .controle mat-icon {
      width: 1.25rem;
      height: 1.25rem;
    }
    .anuncio {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      margin: 0;
    }
    .anuncio.visivel {
      position: static;
      width: auto;
      height: auto;
      clip: auto;
      white-space: normal;
      max-width: none;
      padding: 0.4rem var(--margem-lateral);
      background: #fff6dc;
      color: #3d2a00;
      text-align: center;
    }
    /* Celular e tablet: atalhos aparecem só com o foco do teclado; botões só com ícone */
    @media (max-width: 899px) {
      .atalhos a {
        position: absolute;
        left: 1rem;
        top: -4rem;
        z-index: 100;
        padding: 0.6rem 1rem;
        border-radius: 8px;
        background: var(--mata);
        font-weight: 700;
      }
      .atalhos a:focus {
        top: 0.5rem;
      }
      .controles {
        margin-inline: auto;
        justify-content: center;
      }
      .rotulo {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
      }
    }
  `,
})
export class BarraAcessibilidade {
  readonly a11y = inject(AcessibilidadeService);
  private readonly documento = inject(DOCUMENT);

  /** Mensagem lida pelo leitor de tela depois de cada ação (e mostrada na tela quando é um aviso). */
  readonly anuncio = signal('');
  readonly anuncioVisivel = signal(false);
  private temporizador?: ReturnType<typeof setTimeout>;

  diminuir(): void {
    this.a11y.diminuirFonte();
    this.anunciar(`Texto em ${this.a11y.percentualFonte()}% do tamanho padrão.`);
  }

  aumentar(): void {
    this.a11y.aumentarFonte();
    this.anunciar(`Texto em ${this.a11y.percentualFonte()}% do tamanho padrão.`);
  }

  padrao(): void {
    this.a11y.fontePadrao();
    this.anunciar('Texto no tamanho padrão.');
  }

  contraste(): void {
    this.a11y.alternarContraste();
    this.anunciar(
      this.a11y.altoContraste() ? 'Alto contraste ligado.' : 'Alto contraste desligado.',
    );
  }

  libras(): void {
    if (!this.a11y.abrirLibras()) {
      this.anunciar(
        'O tradutor de Libras (VLibras) ainda não carregou. Ele precisa de internet.',
        true,
      );
    }
  }

  /** Atalhos: leva o foco para a área escolhida (main e footer têm tabindex="-1"). */
  irPara(evento: Event, id: string): void {
    evento.preventDefault();
    const alvo = this.documento.getElementById(id);
    alvo?.focus();
    alvo?.scrollIntoView?.({ block: 'start' });
  }

  /** No celular o menu fica recolhido: aí o foco vai para o botão que abre o menu. */
  irParaMenu(evento: Event): void {
    evento.preventDefault();
    const link = this.documento.querySelector<HTMLElement>('#menu-principal a');
    const alvo =
      link && link.offsetParent !== null
        ? link
        : this.documento.querySelector<HTMLElement>('.botao-menu');
    alvo?.focus();
  }

  private anunciar(texto: string, visivel = false): void {
    clearTimeout(this.temporizador);
    // Limpa e escreve de novo, para o leitor de tela repetir a mesma mensagem se a ação se repetir
    this.anuncio.set('');
    this.anuncioVisivel.set(visivel);
    setTimeout(() => this.anuncio.set(texto), 50);
    this.temporizador = setTimeout(() => {
      this.anuncio.set('');
      this.anuncioVisivel.set(false);
    }, 7000);
  }
}

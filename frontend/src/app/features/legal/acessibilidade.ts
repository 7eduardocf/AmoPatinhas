import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AcessibilidadeService } from '../../core/acessibilidade/acessibilidade.service';

/** Página que explica os recursos de acessibilidade do site e como usá-los. */
@Component({
  selector: 'app-acessibilidade',
  imports: [RouterLink, MatButton, MatIcon],
  template: `
    <article class="conteiner pagina">
      <h1>Acessibilidade</h1>
      <p class="lide">
        Queremos que todo mundo consiga usar o AmoPatinhas, inclusive pessoas com deficiência
        visual, auditiva, motora ou intelectual. Estes são os recursos do site.
      </p>

      <h2>Tamanho do texto e alto contraste</h2>
      <p>
        Na barra do topo, os botões <strong>A−</strong>, <strong>A</strong> e
        <strong>A+</strong> diminuem, voltam ao padrão e aumentam o texto. O botão
        <strong>Alto contraste</strong> deixa o fundo preto, o texto branco e os links em amarelo.
        As escolhas ficam guardadas neste navegador.
      </p>
      <div class="acoes">
        <button
          mat-stroked-button
          type="button"
          [disabled]="!a11y.podeAumentar()"
          (click)="a11y.aumentarFonte()"
        >
          <mat-icon svgIcon="text-increase" aria-hidden="true" />
          Aumentar o texto
        </button>
        <button
          mat-stroked-button
          type="button"
          [attr.aria-pressed]="a11y.altoContraste()"
          (click)="a11y.alternarContraste()"
        >
          <mat-icon svgIcon="contrast" aria-hidden="true" />
          {{ a11y.altoContraste() ? 'Desligar o alto contraste' : 'Ligar o alto contraste' }}
        </button>
      </div>
      <p class="nota">
        O zoom do navegador também funciona: aperte <kbd>Ctrl</kbd> e <kbd>+</kbd> para aumentar e
        <kbd>Ctrl</kbd> e <kbd>0</kbd> para voltar ao normal.
      </p>

      <h2>Libras</h2>
      <p>
        O site usa o <strong>VLibras</strong>, o tradutor de português para a Língua Brasileira de
        Sinais do governo federal. Clique em <strong>Libras</strong> na barra do topo, ou no ícone
        de mãos no canto da tela, e depois no texto que quer traduzir: um avatar faz a tradução em
        Libras. O VLibras precisa de internet.
      </p>

      <h2>Navegação pelo teclado</h2>
      <ul>
        <li>
          Use <kbd>Tab</kbd> para avançar e <kbd>Shift</kbd> + <kbd>Tab</kbd> para voltar. O item
          com foco fica destacado.
        </li>
        <li>
          Atalhos: <kbd>Alt</kbd> + <kbd>1</kbd> vai para o conteúdo, <kbd>Alt</kbd> +
          <kbd>2</kbd> para o menu e <kbd>Alt</kbd> + <kbd>3</kbd> para o rodapé. No Firefox, use
          <kbd>Alt</kbd> + <kbd>Shift</kbd> + o número.
        </li>
        <li>O primeiro item de cada página é o link "Pular para o conteúdo".</li>
      </ul>

      <h2>Leitores de tela</h2>
      <ul>
        <li>
          As fotos dos animais têm descrição, e os ícones decorativos ficam escondidos do leitor de
          tela.
        </li>
        <li>
          Todo campo de formulário tem um rótulo, e as mensagens de erro são lidas quando aparecem.
        </li>
        <li>Cada página tem um título próprio, e o conteúdo é organizado por títulos e regiões.</li>
        <li>
          O mapa de ONGs e clínicas tem uma lista ao lado com as mesmas informações, para quem não
          usa o mapa.
          <a routerLink="/instituicoes">Ver ONGs e clínicas</a>.
        </li>
      </ul>

      <h2>Leitura e movimento</h2>
      <ul>
        <li>
          O texto usa a fonte Atkinson Hyperlegible, criada pelo Braille Institute para facilitar a
          leitura de quem tem baixa visão.
        </li>
        <li>
          Se o seu sistema estiver configurado para reduzir movimento, o site desliga as animações.
        </li>
        <li>Os campos de senha têm o botão de olho, para conferir o que foi digitado.</li>
      </ul>

      <h2>Referências</h2>
      <p>
        Buscamos seguir as Diretrizes de Acessibilidade para Conteúdo Web (WCAG 2.2) do W3C, o
        Modelo de Acessibilidade em Governo Eletrônico (eMAG) e a Lei Brasileira de Inclusão (Lei nº
        13.146/2015). Se encontrar alguma barreira no site, avise a administração do AmoPatinhas.
      </p>
    </article>
  `,
  styles: `
    .pagina {
      padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
      max-width: 50rem;
    }
    .lide {
      font-size: 1.12rem;
      color: var(--pedra);
    }
    h2 {
      font-size: 1.35rem;
      margin-top: 2rem;
    }
    li {
      margin-bottom: 0.4rem;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .nota {
      font-size: 0.95rem;
      color: var(--pedra);
    }
    kbd {
      display: inline-block;
      padding: 0 0.35em;
      border: 1px solid var(--linha);
      border-bottom-width: 2px;
      border-radius: 4px;
      font-family: inherit;
      font-size: 0.9em;
    }
  `,
})
export class Acessibilidade {
  readonly a11y = inject(AcessibilidadeService);
}

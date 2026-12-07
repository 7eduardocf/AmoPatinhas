import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { EstadoMensagem } from '../../shared/components/estado-mensagem';
import { Plaquinha } from '../../shared/components/plaquinha';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { AnimalDoResponsavel } from '../../shared/models/animal';
import { Lista } from '../../shared/models/gestao';

@Component({
  selector: 'app-painel-animais',
  imports: [RouterLink, MatButton, Plaquinha, EstadoCarregando, EstadoMensagem],
  template: `
    @let estado = animais();
    <header class="topo-pagina">
      <div>
        <h1>{{ ehAdmin() ? 'Animais' : 'Meus animais' }}</h1>
        <p>{{ ehAdmin() ? 'Todos os animais cadastrados no sistema.' : 'Animais pelos quais você responde hoje.' }}</p>
      </div>
      @if (podeCadastrar()) {
        <a mat-flat-button routerLink="/painel/animais/novo">Cadastrar animal</a>
      }
    </header>

    @if (aguardandoAprovacao()) {
      <p class="aviso-info">A sua ONG ainda aguarda aprovação. Depois de aprovada, você poderá cadastrar animais.</p>
    }

    @if (estado.status === 'carregando') {
      <app-estado-carregando texto="Carregando animais" />
    } @else if (estado.status === 'erro') {
      <p class="aviso-erro">{{ estado.erro.mensagem }}</p>
    } @else if (estado.dados.itens.length === 0) {
      <app-estado-mensagem
        icone="pets"
        titulo="Nenhum animal por aqui ainda"
        texto="Quando você cadastrar um animal ou concluir uma adoção, ele aparece nesta lista."
      />
    } @else {
      <ul class="grade-plaquinhas">
        @for (animal of estado.dados.itens; track animal.codigo) {
          <li class="item">
            <app-plaquinha [animal]="animal" [mostrarSituacao]="true" />
            <div class="acoes-linha">
              <a mat-stroked-button [routerLink]="['/painel/animais', animal.codigo, 'editar']">Editar</a>
              @if (animal.avisosNaoLidos > 0) {
                <a mat-button routerLink="/painel/avisos" class="alerta-avisos">
                  {{ animal.avisosNaoLidos }} {{ animal.avisosNaoLidos === 1 ? 'aviso novo' : 'avisos novos' }}
                </a>
              }
            </div>
          </li>
        }
      </ul>
    }
  `,
  styleUrl: './painel.scss',
  styles: `
    .item {
      display: flex;
      flex-direction: column;
    }
    .item app-plaquinha {
      flex: 1;
    }
    .alerta-avisos {
      color: var(--alerta);
      font-weight: 700;
    }
  `,
})
export class PainelAnimais {
  private readonly sessao = inject(SessaoService);
  private readonly api = inject(GestaoApi);

  readonly ehAdmin = computed(() => this.sessao.usuario()?.perfil === 'admin');
  readonly aguardandoAprovacao = computed(() => this.sessao.usuario()?.instituicao?.aprovada === false);
  readonly podeCadastrar = computed(() => this.sessao.temPerfil('tutor', 'admin') || (this.sessao.temPerfil('ong') && !this.aguardandoAprovacao()));

  readonly animais = toSignal(comEstado(this.api.meusAnimais()), {
    initialValue: CARREGANDO as Estado<Lista<AnimalDoResponsavel>>,
  });
}

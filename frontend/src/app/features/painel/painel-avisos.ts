import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { Subject, startWith, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { EstadoMensagem } from '../../shared/components/estado-mensagem';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { Aviso, Lista } from '../../shared/models/gestao';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';

@Component({
  selector: 'app-painel-avisos',
  imports: [RouterLink, MatButton, EstadoCarregando, EstadoMensagem, DataBrPipe],
  template: `
    @let estado = avisos();
    <header class="topo-pagina">
      <div>
        <h1>Avisos de encontrados</h1>
        <p>Pessoas que viram um dos seus animais perdidos e deixaram um recado.</p>
      </div>
    </header>

    @if (estado.status === 'carregando') {
      <app-estado-carregando texto="Carregando avisos" />
    } @else if (estado.status === 'erro') {
      <p class="aviso-erro">{{ estado.erro.mensagem }}</p>
    } @else if (estado.dados.itens.length === 0) {
      <app-estado-mensagem
        icone="location-on"
        titulo="Nenhum aviso recebido"
        texto="Quando um animal seu estiver marcado como perdido, quem o encontrar pode avisar pela ficha dele."
      />
    } @else {
      <ul class="lista-linhas">
        @for (aviso of estado.dados.itens; track aviso.id) {
          <li [class.lido]="aviso.lido">
            <div class="cabeca-pedido">
              <a [routerLink]="['/animais', aviso.animal.codigo]" class="nome-animal">{{ aviso.animal.nome ?? aviso.animal.codigo }}</a>
              @if (!aviso.lido) {
                <span class="selo alerta">Novo</span>
              }
            </div>
            <p class="dados-linha">
              <span>Recebido em {{ aviso.criadoEm | dataBr }}</span>
              @if (aviso.dataAvistamento) {
                <span>Visto em {{ aviso.dataAvistamento | dataBr }}</span>
              }
            </p>
            <p class="local"><strong>Onde:</strong> {{ aviso.localReferencia }}</p>
            @if (aviso.mensagem) {
              <blockquote>{{ aviso.mensagem }}</blockquote>
            }
            <p class="dados-linha">
              <span>Contato de quem avisou: {{ aviso.contato ?? 'não informado' }}</span>
            </p>
            @if (!aviso.lido) {
              <div class="acoes-linha">
                <button mat-stroked-button type="button" (click)="marcarLido(aviso)">Marcar como lido</button>
              </div>
            }
          </li>
        }
      </ul>
    }
  `,
  styleUrl: './painel.scss',
  styles: `
    .lido {
      opacity: 0.75;
    }
    .local {
      margin: 0.5rem 0 0;
    }
  `,
})
export class PainelAvisos {
  private readonly api = inject(GestaoApi);
  private readonly recarregar$ = new Subject<void>();

  readonly avisos = toSignal(
    this.recarregar$.pipe(
      startWith(undefined),
      switchMap(() => comEstado(this.api.avisos())),
    ),
    { initialValue: CARREGANDO as Estado<Lista<Aviso>> },
  );

  marcarLido(aviso: Aviso): void {
    this.api.marcarAvisoLido(aviso.id).subscribe(() => this.recarregar$.next());
  }
}

import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, startWith, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { mensagemDoErro } from '../../shared/formularios';
import { InstituicaoComStatus, Lista } from '../../shared/models/gestao';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

@Component({
  selector: 'app-admin-instituicoes',
  imports: [MatButton, EstadoCarregando, RotuloPipe],
  template: `
    @let estado = instituicoes();
    <header class="topo-pagina">
      <div>
        <h1>ONGs e clínicas</h1>
        <p>Instituições novas só aparecem no site e só cadastram animais depois de aprovadas.</p>
      </div>
    </header>

    @if (estado.status === 'carregando') {
      <app-estado-carregando texto="Carregando instituições" />
    } @else if (estado.status === 'erro') {
      <p class="aviso-erro">{{ estado.erro.mensagem }}</p>
    } @else {
      <ul class="lista-linhas">
        @for (instituicao of estado.dados.itens; track instituicao.id) {
          <li>
            <div class="cabeca-pedido">
              <strong class="nome-animal">{{ instituicao.nome }}</strong>
              <span>{{ instituicao.tipo | rotulo: 'instituicao' }}</span>
              <span [class]="'selo ' + (instituicao.aprovada ? '' : 'pendente')">
                {{ instituicao.aprovada ? 'Aprovada' : 'Aguardando aprovação' }}
              </span>
            </div>
            <p class="dados-linha">
              <span>{{ instituicao.bairro ?? 'Bairro não informado' }}</span>
              <span>{{ instituicao.email ?? 'sem e-mail' }}</span>
              <span>{{ instituicao.telefone ?? 'sem telefone' }}</span>
            </p>
            @if (instituicao.descricao) {
              <p>{{ instituicao.descricao }}</p>
            }
            <div class="acoes-linha">
              @if (instituicao.aprovada) {
                <button mat-stroked-button type="button" [disabled]="emAndamento() === instituicao.id" (click)="definir(instituicao, false)">
                  Suspender
                </button>
              } @else {
                <button mat-flat-button type="button" [disabled]="emAndamento() === instituicao.id" (click)="definir(instituicao, true)">
                  Aprovar
                </button>
              }
            </div>
          </li>
        }
      </ul>
    }
  `,
  styleUrls: ['../painel/painel.scss', './admin.scss'],
})
export class AdminInstituicoes {
  private readonly api = inject(GestaoApi);
  private readonly avisos = inject(MatSnackBar);
  private readonly recarregar$ = new Subject<void>();
  readonly emAndamento = signal<number | null>(null);

  readonly instituicoes = toSignal(
    this.recarregar$.pipe(
      startWith(undefined),
      switchMap(() => comEstado(this.api.instituicoesAdmin())),
    ),
    { initialValue: CARREGANDO as Estado<Lista<InstituicaoComStatus>> },
  );

  definir(instituicao: InstituicaoComStatus, aprovada: boolean): void {
    if (!aprovada && !confirm(`Suspender ${instituicao.nome}? Ela deixa de aparecer no site.`)) return;
    this.emAndamento.set(instituicao.id);
    this.api.aprovarInstituicao(instituicao.id, aprovada).subscribe({
      next: () => {
        this.emAndamento.set(null);
        this.avisos.open(aprovada ? `${instituicao.nome} aprovada.` : `${instituicao.nome} suspensa.`, 'Fechar', { duration: 4000 });
        this.recarregar$.next();
      },
      error: (erro) => {
        this.emAndamento.set(null);
        this.avisos.open(mensagemDoErro(erro), 'Fechar', { duration: 6000 });
      },
    });
  }
}

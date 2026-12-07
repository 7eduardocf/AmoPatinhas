import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { EstadoMensagem } from '../../shared/components/estado-mensagem';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { mensagemDoErro } from '../../shared/formularios';
import { Denuncia, Lista, StatusDenuncia } from '../../shared/models/gestao';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

/** Próximos passos possíveis para cada status (as mesmas regras da API). */
const PROXIMOS: Record<StatusDenuncia, { status: StatusDenuncia; texto: string }[]> = {
  registrada: [{ status: 'em_analise', texto: 'Começar análise' }],
  em_analise: [
    { status: 'encaminhada', texto: 'Encaminhar aos órgãos' },
    { status: 'encerrada', texto: 'Encerrar' },
  ],
  encaminhada: [{ status: 'encerrada', texto: 'Encerrar' }],
  encerrada: [],
};

@Component({
  selector: 'app-admin-denuncias',
  imports: [MatButton, MatButtonToggleGroup, MatButtonToggle, EstadoCarregando, EstadoMensagem, RotuloPipe, DataBrPipe],
  templateUrl: './admin-denuncias.html',
  styleUrls: ['../painel/painel.scss', './admin.scss'],
})
export class AdminDenuncias {
  private readonly api = inject(GestaoApi);
  private readonly avisos = inject(MatSnackBar);
  private readonly filtro$ = new BehaviorSubject<StatusDenuncia | ''>('');

  readonly filtro = signal<StatusDenuncia | ''>('');
  readonly emAndamento = signal<number | null>(null);
  readonly proximos = PROXIMOS;

  readonly denuncias = toSignal(
    this.filtro$.pipe(switchMap((status) => comEstado(this.api.denuncias(status || undefined)))),
    { initialValue: CARREGANDO as Estado<Lista<Denuncia>> },
  );

  filtrar(status: StatusDenuncia | ''): void {
    this.filtro.set(status);
    this.filtro$.next(status);
  }

  anexo(denuncia: Denuncia): string {
    return this.api.urlAnexoDenuncia(denuncia.id);
  }

  mudarStatus(denuncia: Denuncia, status: StatusDenuncia): void {
    this.emAndamento.set(denuncia.id);
    this.api.mudarStatusDenuncia(denuncia.id, status).subscribe({
      next: () => {
        this.emAndamento.set(null);
        this.avisos.open(`Denúncia ${denuncia.protocolo} atualizada.`, 'Fechar', { duration: 4000 });
        this.filtro$.next(this.filtro());
      },
      error: (erro) => {
        this.emAndamento.set(null);
        this.avisos.open(mensagemDoErro(erro), 'Fechar', { duration: 6000 });
      },
    });
  }
}

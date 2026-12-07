import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { Subject, startWith, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { EstadoMensagem } from '../../shared/components/estado-mensagem';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { mensagemDoErro } from '../../shared/formularios';
import { Lista, SolicitacaoAdocao, StatusAdocao } from '../../shared/models/gestao';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

@Component({
  selector: 'app-painel-adocoes',
  imports: [RouterLink, MatButton, EstadoCarregando, EstadoMensagem, RotuloPipe, DataBrPipe],
  templateUrl: './painel-adocoes.html',
  styleUrl: './painel.scss',
})
export class PainelAdocoes {
  private readonly sessao = inject(SessaoService);
  private readonly api = inject(GestaoApi);
  private readonly avisos = inject(MatSnackBar);
  private readonly recarregar$ = new Subject<void>();

  /** Tutores veem os próprios pedidos; ONGs e administração veem os pedidos recebidos. */
  readonly analisa = computed(() => this.sessao.temPerfil('ong', 'admin'));
  readonly emAndamento = signal<number | null>(null);

  readonly pedidos = toSignal(
    this.recarregar$.pipe(
      startWith(undefined),
      switchMap(() => comEstado(this.analisa() ? this.api.adocoesRecebidas() : this.api.minhasAdocoes())),
    ),
    { initialValue: CARREGANDO as Estado<Lista<SolicitacaoAdocao>> },
  );

  mudarStatus(pedido: SolicitacaoAdocao, status: StatusAdocao): void {
    const nome = pedido.animal.nome ?? pedido.animal.codigo;
    if (status === 'aprovada' && !confirm(`Aprovar a adoção de ${nome} por ${pedido.interessado?.nome}? O animal passa a ser responsabilidade dessa pessoa e os outros pedidos serão recusados.`)) return;
    if (status === 'recusada' && !confirm(`Recusar o pedido de ${pedido.interessado?.nome}?`)) return;

    this.emAndamento.set(pedido.id);
    this.api.mudarStatusAdocao(pedido.id, status).subscribe({
      next: () => {
        this.emAndamento.set(null);
        const textos: Record<string, string> = {
          em_analise: 'Pedido colocado em análise.',
          aprovada: `Adoção de ${nome} aprovada.`,
          recusada: 'Pedido recusado.',
        };
        this.avisos.open(textos[status] ?? 'Pedido atualizado.', 'Fechar', { duration: 5000 });
        this.recarregar$.next();
      },
      error: (erro) => {
        this.emAndamento.set(null);
        this.avisos.open(mensagemDoErro(erro), 'Fechar', { duration: 7000 });
      },
    });
  }
}

import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, debounceTime, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { mensagemDoErro } from '../../shared/formularios';
import { Lista, UsuarioAdmin } from '../../shared/models/gestao';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

@Component({
  selector: 'app-admin-usuarios',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatButton, EstadoCarregando, RotuloPipe, DataBrPipe],
  template: `
    @let estado = usuarios();
    <header class="topo-pagina">
      <div>
        <h1>Usuários</h1>
        <p>Contas desativadas não conseguem entrar no sistema. Nada é apagado.</p>
      </div>
    </header>

    <mat-form-field appearance="outline" class="busca-admin" subscriptSizing="dynamic">
      <mat-label>Buscar por nome ou e-mail</mat-label>
      <input matInput [formControl]="busca" autocomplete="off" />
    </mat-form-field>

    @if (estado.status === 'carregando') {
      <app-estado-carregando texto="Carregando usuários" />
    } @else if (estado.status === 'erro') {
      <p class="aviso-erro">{{ estado.erro.mensagem }}</p>
    } @else {
      <div class="tabela-rolagem">
        <table>
          <caption class="apenas-leitor-de-tela">Usuários cadastrados</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Perfil</th>
              <th scope="col">Desde</th>
              <th scope="col">Situação</th>
              <th scope="col"><span class="apenas-leitor-de-tela">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            @for (usuario of estado.dados.itens; track usuario.id) {
              <tr>
                <td>
                  <strong>{{ usuario.nome }}</strong><br />
                  <span class="dados-linha">{{ usuario.email }}</span>
                  @if (usuario.instituicao) {
                    <br /><span class="dados-linha">{{ usuario.instituicao }}</span>
                  }
                </td>
                <td>{{ usuario.perfil | rotulo: 'perfil' }}</td>
                <td>{{ usuario.criadoEm | dataBr }}</td>
                <td>
                  <span [class]="'selo ' + (usuario.ativo ? '' : 'inativo')">{{ usuario.ativo ? 'Ativa' : 'Desativada' }}</span>
                </td>
                <td>
                  @if (usuario.id !== meuId) {
                    <button mat-stroked-button type="button" [disabled]="emAndamento() === usuario.id" (click)="alternar(usuario)">
                      {{ usuario.ativo ? 'Desativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styleUrls: ['../painel/painel.scss', './admin.scss'],
})
export class AdminUsuarios {
  private readonly api = inject(GestaoApi);
  private readonly avisos = inject(MatSnackBar);
  readonly meuId = inject(SessaoService).usuario()?.id;
  readonly emAndamento = signal<number | null>(null);
  readonly busca = new FormControl('', { nonNullable: true });
  private readonly termo$ = new BehaviorSubject('');

  readonly usuarios = toSignal(
    this.termo$.pipe(switchMap((termo) => comEstado(this.api.usuarios(termo || undefined)))),
    { initialValue: CARREGANDO as Estado<Lista<UsuarioAdmin>> },
  );

  constructor() {
    this.busca.valueChanges.pipe(debounceTime(350), takeUntilDestroyed()).subscribe((termo) => this.termo$.next(termo.trim()));
  }

  alternar(usuario: UsuarioAdmin): void {
    if (usuario.ativo && !confirm(`Desativar a conta de ${usuario.nome}?`)) return;
    this.emAndamento.set(usuario.id);
    this.api.definirUsuarioAtivo(usuario.id, !usuario.ativo).subscribe({
      next: () => {
        this.emAndamento.set(null);
        this.avisos.open(usuario.ativo ? 'Conta desativada.' : 'Conta reativada.', 'Fechar', { duration: 4000 });
        this.termo$.next(this.termo$.value);
      },
      error: (erro) => {
        this.emAndamento.set(null);
        this.avisos.open(mensagemDoErro(erro), 'Fechar', { duration: 6000 });
      },
    });
  }
}

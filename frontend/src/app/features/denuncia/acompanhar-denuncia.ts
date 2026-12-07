import { Component, inject, input, signal, effect } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { GestaoApi } from '../../core/api/gestao-api';
import { mensagemDoErro } from '../../shared/formularios';
import { AndamentoDenuncia, StatusDenuncia } from '../../shared/models/gestao';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

const ETAPAS: StatusDenuncia[] = ['registrada', 'em_analise', 'encaminhada', 'encerrada'];

@Component({
  selector: 'app-acompanhar-denuncia',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatButton, RotuloPipe, DataBrPipe],
  template: `
    <div class="conteiner pagina">
      <h1>Acompanhar denúncia</h1>
      <p class="lide">Digite o protocolo que você recebeu ao registrar a denúncia.</p>

      <form class="busca-protocolo" (submit)="$event.preventDefault(); consultar()" novalidate>
        <mat-form-field appearance="outline">
          <mat-label>Protocolo</mat-label>
          <input matInput [formControl]="campo" placeholder="DEN-2026-0001" autocomplete="off" />
          <mat-error>Use o formato DEN-2026-0001.</mat-error>
        </mat-form-field>
        <button mat-flat-button type="submit" class="botao-consultar">Consultar</button>
      </form>

      @if (erro()) {
        <p class="aviso-erro" role="alert">{{ erro() }}</p>
      }

      @if (andamento(); as resultado) {
        <section aria-live="polite">
          <h2 class="codigo-gravado">{{ resultado.protocolo }}</h2>
          <p>{{ resultado.categoria | rotulo: 'categoria' }}, registrada em {{ resultado.criadoEm | dataBr }}.</p>
          <ol class="andamento">
            @for (etapa of etapas; track etapa; let i = $index) {
              <li [class.feito]="i <= etapas.indexOf(resultado.status)">{{ etapa | rotulo: 'denuncia' }}</li>
            }
          </ol>
          <p class="nota">Última atualização em {{ resultado.atualizadoEm | dataBr }}.</p>
        </section>
      }
    </div>
  `,
  styleUrl: './denuncia.scss',
  styles: `
    .botao-consultar {
      height: 56px;
    }
  `,
})
export class AcompanharDenuncia {
  /** Vem de ?protocolo= quando a pessoa chega pela confirmação da denúncia. */
  readonly protocolo = input<string>();

  private readonly api = inject(GestaoApi);
  private readonly router = inject(Router);
  readonly etapas = ETAPAS;
  readonly campo = new FormControl('', {
    nonNullable: true,
    // DEN-2026-0001 (ordem de cadastro). Protocolos antigos, com 6 letras e números, continuam aceitos.
    validators: [Validators.required, Validators.pattern(/^\s*DEN-\d{4}-(\d{4,5}|[A-Za-z0-9]{6})\s*$/i)],
  });
  readonly andamento = signal<AndamentoDenuncia | null>(null);
  readonly erro = signal<string | null>(null);

  constructor() {
    effect(() => {
      const protocolo = this.protocolo();
      if (protocolo) {
        this.campo.setValue(protocolo);
        this.consultar();
      }
    });
  }

  consultar(): void {
    if (this.campo.invalid) {
      this.campo.markAsTouched();
      return;
    }
    const protocolo = this.campo.value.trim().toUpperCase();
    this.erro.set(null);
    this.api.consultarDenuncia(protocolo).subscribe({
      next: (andamento) => this.andamento.set(andamento),
      error: (erro) => {
        this.andamento.set(null);
        this.erro.set(mensagemDoErro(erro));
      },
    });
  }
}

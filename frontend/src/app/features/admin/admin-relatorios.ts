import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { BehaviorSubject, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { Relatorio } from '../../shared/models/gestao';
import { GrupoRotulo, rotular } from '../../shared/rotulos';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';

interface Barra {
  rotulo: string;
  total: number;
  largura: number;
}

/** Relatórios do período, em barras simples feitas com CSS. */
@Component({
  selector: 'app-admin-relatorios',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatButton, EstadoCarregando, DataBrPipe],
  templateUrl: './admin-relatorios.html',
  styleUrls: ['../painel/painel.scss', './admin.scss'],
})
export class AdminRelatorios {
  private readonly api = inject(GestaoApi);
  private readonly periodo$ = new BehaviorSubject<{ inicio?: string; fim?: string }>({});

  readonly filtro = new FormGroup({
    inicio: new FormControl('', { nonNullable: true }),
    fim: new FormControl('', { nonNullable: true }),
  });

  readonly relatorio = toSignal(
    this.periodo$.pipe(switchMap(({ inicio, fim }) => comEstado(this.api.relatorio(inicio, fim)))),
    { initialValue: CARREGANDO as Estado<Relatorio> },
  );

  aplicar(): void {
    const { inicio, fim } = this.filtro.getRawValue();
    this.periodo$.next({ inicio: inicio || undefined, fim: fim || undefined });
  }

  barras(valores: Record<string, number>, grupo?: GrupoRotulo): Barra[] {
    const linhas = Object.entries(valores).sort((a, b) => b[1] - a[1]);
    const maior = Math.max(1, ...linhas.map(([, total]) => total));
    return linhas.map(([chave, total]) => ({
      rotulo: grupo ? rotular(grupo, chave) : chave,
      total,
      largura: Math.round((total / maior) * 100),
    }));
  }

  barrasBairros(linhas: { bairro: string; total: number }[]): Barra[] {
    return this.barras(Object.fromEntries(linhas.map((linha) => [linha.bairro, linha.total])));
  }

  soma(valores: Record<string, number>): number {
    return Object.values(valores).reduce((total, valor) => total + valor, 0);
  }
}

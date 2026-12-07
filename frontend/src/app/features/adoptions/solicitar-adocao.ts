import { Component, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { AnimaisDados } from '../../data/contratos';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { Plaquinha } from '../../shared/components/plaquinha';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { mensagemDoErro } from '../../shared/formularios';
import { RespostaAnimal } from '../../shared/models/animal';

@Component({
  selector: 'app-solicitar-adocao',
  imports: [ReactiveFormsModule, RouterLink, MatFormField, MatLabel, MatInput, MatError, MatHint, MatButton, Plaquinha, EstadoCarregando],
  templateUrl: './solicitar-adocao.html',
  styleUrl: './solicitar-adocao.scss',
})
export class SolicitarAdocao {
  readonly codigo = input.required<string>();

  private readonly dados = inject(AnimaisDados);
  private readonly api = inject(GestaoApi);
  readonly sessao = inject(SessaoService);

  readonly animal = toSignal(
    toObservable(this.codigo).pipe(switchMap((codigo) => comEstado(this.dados.obter(codigo)))),
    { initialValue: CARREGANDO as Estado<RespostaAnimal> },
  );

  readonly mensagem = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(10), Validators.maxLength(1000)],
  });
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly erro = signal<string | null>(null);

  enviar(): void {
    if (this.mensagem.invalid) {
      this.mensagem.markAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.api.solicitarAdocao(this.codigo(), this.mensagem.value.trim()).subscribe({
      next: () => {
        this.enviado.set(true);
        this.enviando.set(false);
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }
}

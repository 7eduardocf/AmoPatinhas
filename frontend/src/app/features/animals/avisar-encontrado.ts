import { Component, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { AnimaisDados } from '../../data/contratos';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { Plaquinha } from '../../shared/components/plaquinha';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { hojeEmManaus, mensagemDoErro } from '../../shared/formularios';
import { RespostaAnimal } from '../../shared/models/animal';

/** Formulário público para avisar o responsável que um animal perdido foi visto. */
@Component({
  selector: 'app-avisar-encontrado',
  imports: [ReactiveFormsModule, RouterLink, MatFormField, MatLabel, MatInput, MatError, MatHint, MatButton, Plaquinha, EstadoCarregando],
  templateUrl: './avisar-encontrado.html',
  styleUrl: '../adoptions/solicitar-adocao.scss',
})
export class AvisarEncontrado {
  readonly codigo = input.required<string>();

  private readonly dados = inject(AnimaisDados);
  private readonly api = inject(GestaoApi);
  readonly hoje = hojeEmManaus();

  readonly animal = toSignal(
    toObservable(this.codigo).pipe(switchMap((codigo) => comEstado(this.dados.obter(codigo)))),
    { initialValue: CARREGANDO as Estado<RespostaAnimal> },
  );

  readonly formulario = new FormGroup({
    localReferencia: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    dataAvistamento: new FormControl(this.hoje, { nonNullable: true }),
    mensagem: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(1000)] }),
    contato: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(160)] }),
  });
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  readonly erro = signal<string | null>(null);

  enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.api.enviarAviso(this.codigo(), this.formulario.getRawValue()).subscribe({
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

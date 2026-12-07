import { Location } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GestaoApi } from '../../core/api/gestao-api';
import { hojeEmManaus, mensagemDoErro } from '../../shared/formularios';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Subject, combineLatest, startWith, switchMap } from 'rxjs';
import { AnimaisDados } from '../../data/contratos';
import { AvisoDemonstrativo } from '../../shared/components/aviso-demonstrativo';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { EstadoMensagem } from '../../shared/components/estado-mensagem';
import { Plaquinha } from '../../shared/components/plaquinha';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';
import { RespostaAnimal, TipoRegistroSaude } from '../../shared/models/animal';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { IdadePipe } from '../../shared/pipes/idade.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

const ICONES_SAUDE: Record<TipoRegistroSaude, string> = {
  vacina: 'vaccines',
  castracao: 'health-and-safety',
  tratamento: 'medication',
  doenca: 'sick',
  alergia: 'allergy',
  procedimento: 'medical-services',
};

/** Ficha completa do animal: identificação, características, saúde e responsável. */
@Component({
  selector: 'app-ficha-animal',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
    MatError,
    MatButton,
    MatIcon,
    Plaquinha,
    EstadoCarregando,
    EstadoMensagem,
    AvisoDemonstrativo,
    RotuloPipe,
    IdadePipe,
    DataBrPipe,
  ],
  templateUrl: './ficha-animal.html',
  styleUrl: './ficha-animal.scss',
})
export class FichaAnimal {
  /** Parâmetro :codigo da rota (withComponentInputBinding). */
  readonly codigo = input.required<string>();

  private readonly dados = inject(AnimaisDados);
  private readonly titulo = inject(Title);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly recarregar$ = new Subject<void>();
  private readonly api = inject(GestaoApi);
  private readonly snack = inject(MatSnackBar);

  readonly tiposSaude: TipoRegistroSaude[] = ['vacina', 'castracao', 'tratamento', 'doenca', 'alergia', 'procedimento'];
  readonly hoje = hojeEmManaus();
  readonly salvandoSaude = signal(false);
  readonly erroSaude = signal<string | null>(null);
  readonly formSaude = new FormGroup({
    tipo: new FormControl<TipoRegistroSaude>('vacina', { nonNullable: true, validators: [Validators.required] }),
    descricao: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    data: new FormControl(this.hoje, { nonNullable: true, validators: [Validators.required] }),
  });

  readonly estado = toSignal(
    combineLatest([toObservable(this.codigo), this.recarregar$.pipe(startWith(undefined))]).pipe(
      switchMap(([codigo]) => comEstado(this.dados.obter(codigo))),
    ),
    { initialValue: CARREGANDO as Estado<RespostaAnimal> },
  );

  constructor() {
    effect(() => {
      const estado = this.estado();
      if (estado.status === 'pronto') {
        const animal = estado.dados.animal;
        this.titulo.setTitle(`${animal.nome ?? animal.codigo} | AmoPatinhas`);
      }
    });
  }

  iconeSaude(tipo: TipoRegistroSaude): string {
    return ICONES_SAUDE[tipo] ?? 'medical-services';
  }

  voltar(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/animais']);
    }
  }

  recarregar(): void {
    this.recarregar$.next();
  }

  /** Clínicas aprovadas, a ONG responsável e a administração lançam dados na ficha de saúde. */
  registrarSaude(): void {
    if (this.formSaude.invalid) {
      this.formSaude.markAllAsTouched();
      return;
    }
    this.salvandoSaude.set(true);
    this.erroSaude.set(null);
    const valor = this.formSaude.getRawValue();
    this.api.registrarSaude(this.codigo(), { ...valor, descricao: valor.descricao.trim() }).subscribe({
      next: () => {
        this.salvandoSaude.set(false);
        this.formSaude.reset({ tipo: 'vacina', descricao: '', data: this.hoje });
        this.snack.open('Registro adicionado à ficha de saúde.', 'Fechar', { duration: 4000 });
        this.recarregar$.next();
      },
      error: (erro) => {
        this.salvandoSaude.set(false);
        this.erroSaude.set(mensagemDoErro(erro));
      },
    });
  }
}

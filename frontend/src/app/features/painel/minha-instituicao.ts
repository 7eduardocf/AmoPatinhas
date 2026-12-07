import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { mensagemDoErro } from '../../shared/formularios';

@Component({
  selector: 'app-minha-instituicao',
  imports: [ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatError, MatHint, MatButton, EstadoCarregando],
  templateUrl: './minha-instituicao.html',
  styleUrl: './painel.scss',
})
export class MinhaInstituicao {
  private readonly api = inject(GestaoApi);
  private readonly sessao = inject(SessaoService);
  private readonly avisos = inject(MatSnackBar);

  readonly carregando = signal(true);
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly aprovada = signal(true);

  readonly formulario = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    descricao: new FormControl('', { nonNullable: true }),
    servicos: new FormControl('', { nonNullable: true }),
    bairro: new FormControl('', { nonNullable: true }),
    endereco: new FormControl('', { nonNullable: true }),
    telefone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    site: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^(https?:\/\/.+)?$/)] }),
    horario: new FormControl('', { nonNullable: true }),
    latitude: new FormControl<number | null>(null, { validators: [Validators.min(-90), Validators.max(90)] }),
    longitude: new FormControl<number | null>(null, { validators: [Validators.min(-180), Validators.max(180)] }),
  });

  constructor() {
    this.api.minhaInstituicao().subscribe({
      next: ({ instituicao }) => {
        this.aprovada.set(instituicao.aprovada);
        this.formulario.patchValue({
          nome: instituicao.nome,
          descricao: instituicao.descricao ?? '',
          servicos: instituicao.servicos.join('; '),
          bairro: instituicao.bairro ?? '',
          endereco: instituicao.endereco ?? '',
          telefone: instituicao.telefone ?? '',
          email: instituicao.email ?? '',
          site: instituicao.site ?? '',
          horario: instituicao.horario ?? '',
          latitude: instituicao.latitude ?? null,
          longitude: instituicao.longitude ?? null,
        });
        this.carregando.set(false);
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.carregando.set(false);
      },
    });
  }

  salvar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    this.api.atualizarMinhaInstituicao(this.formulario.getRawValue()).subscribe({
      next: () => {
        this.enviando.set(false);
        this.sessao.atualizar();
        this.avisos.open('Dados da instituição salvos.', 'Fechar', { duration: 4000 });
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }
}

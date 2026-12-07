import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { SessaoService } from '../../core/sessao/sessao.service';
import { VerSenha } from '../../shared/components/ver-senha';
import { camposIguais, cpfValido, mensagemDoErro, senhaValida } from '../../shared/formularios';
import { DadosCadastro } from '../../shared/models/gestao';

type PerfilCadastro = 'tutor' | 'ong' | 'clinica';

@Component({
  selector: 'app-cadastrar',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormField,
    MatLabel,
    MatInput,
    MatError,
    MatHint,
    MatSuffix,
    MatButton,
    MatCheckbox,
    VerSenha,
  ],
  templateUrl: './cadastrar.html',
  styleUrl: './auth.scss',
})
export class Cadastrar {
  readonly voltar = input<string>();

  private readonly sessao = inject(SessaoService);
  private readonly router = inject(Router);

  readonly disponivel = this.sessao.disponivel;
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly perfis: { valor: PerfilCadastro; titulo: string; texto: string }[] = [
    { valor: 'tutor', titulo: 'Pessoa física', texto: 'Para tutores e para quem quer adotar.' },
    { valor: 'ong', titulo: 'ONG ou protetor', texto: 'Para cadastrar animais resgatados e analisar adoções.' },
    { valor: 'clinica', titulo: 'Clínica veterinária', texto: 'Para registrar vacinas, castrações e tratamentos.' },
  ];

  readonly formulario = new FormGroup(
    {
      perfil: new FormControl<PerfilCadastro>('tutor', { nonNullable: true }),
      nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      telefone: new FormControl('', { nonNullable: true }),
      cpf: new FormControl('', { nonNullable: true, validators: [cpfValido] }),
      senha: new FormControl('', { nonNullable: true, validators: [Validators.required, senhaValida] }),
      confirmacao: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      instituicaoNome: new FormControl('', { nonNullable: true }),
      instituicaoBairro: new FormControl('', { nonNullable: true }),
      instituicaoDescricao: new FormControl('', { nonNullable: true }),
      aceiteTermos: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    },
    { validators: camposIguais('senha', 'confirmacao') },
  );

  private readonly perfilEscolhido = toSignal(this.formulario.controls.perfil.valueChanges, {
    initialValue: this.formulario.controls.perfil.value,
  });
  readonly ehInstituicao = computed(() => this.perfilEscolhido() !== 'tutor');

  constructor() {
    // O nome da instituição só é obrigatório para ONGs e clínicas
    this.formulario.controls.perfil.valueChanges.subscribe((perfil) => {
      const campo = this.formulario.controls.instituicaoNome;
      campo.setValidators(perfil === 'tutor' ? [] : [Validators.required, Validators.minLength(3)]);
      campo.updateValueAndValidity();
    });
  }

  escolherPerfil(perfil: PerfilCadastro): void {
    this.formulario.controls.perfil.setValue(perfil);
  }

  cadastrar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valor = this.formulario.getRawValue();
    const dados: DadosCadastro = {
      perfil: valor.perfil,
      nome: valor.nome.trim(),
      email: valor.email.trim(),
      telefone: valor.telefone.trim() || null,
      cpf: valor.cpf.trim() || null,
      senha: valor.senha,
      aceiteTermos: valor.aceiteTermos,
      instituicao:
        valor.perfil === 'tutor'
          ? undefined
          : {
              nome: valor.instituicaoNome.trim(),
              bairro: valor.instituicaoBairro.trim() || null,
              descricao: valor.instituicaoDescricao.trim() || null,
            },
    };

    this.enviando.set(true);
    this.erro.set(null);
    this.sessao.cadastrar(dados).subscribe({
      next: () => {
        const destino = this.voltar();
        this.router.navigateByUrl(destino?.startsWith('/') && !destino.startsWith('//') ? destino : '/painel');
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }
}

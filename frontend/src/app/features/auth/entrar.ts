import { Component, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { SessaoService } from '../../core/sessao/sessao.service';
import { VerSenha } from '../../shared/components/ver-senha';
import { mensagemDoErro } from '../../shared/formularios';
import { Perfil } from '../../shared/models/gestao';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

const ICONES_PERFIL: Record<Perfil, string> = {
  admin: 'admin-panel-settings',
  ong: 'volunteer-activism',
  clinica: 'stethoscope',
  tutor: 'person',
};

@Component({
  selector: 'app-entrar',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormField,
    MatLabel,
    MatInput,
    MatError,
    MatSuffix,
    MatButton,
    MatIcon,
    VerSenha,
    RotuloPipe,
  ],
  templateUrl: './entrar.html',
  styleUrl: './auth.scss',
})
export class Entrar {
  /** Para onde voltar depois do login (?voltar=/solicitar-adocao/AP-2026-0001). */
  readonly voltar = input<string>();

  private readonly sessao = inject(SessaoService);
  private readonly router = inject(Router);

  readonly disponivel = this.sessao.disponivel;
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly erroDemonstracao = signal<string | null>(null);
  /** Vazia quando a API usa dados reais: aí a seção de acesso rápido nem aparece. */
  readonly contasDemonstracao = toSignal(this.sessao.contasDemonstracao(), { initialValue: [] });

  readonly formulario = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    senha: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  icone(perfil: Perfil): string {
    return ICONES_PERFIL[perfil];
  }

  /** Entrada rápida, para a apresentação: entra na conta de demonstração sem senha. */
  entrarComo(conta: string): void {
    this.enviando.set(true);
    this.erroDemonstracao.set(null);
    this.sessao.entrarDemonstracao(conta).subscribe({
      next: () => this.irParaDestino(),
      error: (erro) => {
        this.erroDemonstracao.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }

  entrar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    const { email, senha } = this.formulario.getRawValue();
    this.sessao.entrar(email, senha).subscribe({
      next: () => this.irParaDestino(),
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }

  private irParaDestino(): void {
    const destino = this.voltar();
    // Só aceita caminhos internos, para o parâmetro não virar um redirecionamento para outro site
    this.router.navigateByUrl(destino?.startsWith('/') && !destino.startsWith('//') ? destino : '/painel');
  }
}

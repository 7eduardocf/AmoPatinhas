import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { SessaoService } from '../../core/sessao/sessao.service';
import { mensagemDoErro } from '../../shared/formularios';

@Component({
  selector: 'app-entrar',
  imports: [ReactiveFormsModule, RouterLink, MatFormField, MatLabel, MatInput, MatError, MatButton],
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

  readonly formulario = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    senha: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  entrar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    const { email, senha } = this.formulario.getRawValue();
    this.sessao.entrar(email, senha).subscribe({
      next: () => {
        const destino = this.voltar();
        // Só aceita caminhos internos, para o parâmetro não virar um redirecionamento para outro site
        this.router.navigateByUrl(destino?.startsWith('/') && !destino.startsWith('//') ? destino : '/painel');
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }
}

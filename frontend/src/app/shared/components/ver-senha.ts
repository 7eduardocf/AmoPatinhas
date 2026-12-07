import { Component, input, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

/**
 * Botão de "ver senha" para colocar dentro do campo (matSuffix).
 * Troca o tipo do campo entre "password" e "text". Para leitores de tela,
 * é um botão de alternância: anuncia "Mostrar senha" e se está pressionado.
 *
 * Uso: <input matInput #senha type="password" /> <app-ver-senha matSuffix [campo]="senha" />
 */
@Component({
  selector: 'app-ver-senha',
  imports: [MatIconButton, MatIcon],
  template: `
    <button
      mat-icon-button
      type="button"
      [attr.aria-label]="rotulo()"
      [attr.aria-pressed]="visivel()"
      [title]="visivel() ? 'Ocultar senha' : 'Mostrar senha'"
      (click)="alternar()"
    >
      <mat-icon [svgIcon]="visivel() ? 'visibility-off' : 'visibility'" aria-hidden="true" />
    </button>
  `,
})
export class VerSenha {
  readonly campo = input.required<HTMLInputElement>();
  /** Texto lido pelo leitor de tela. Ex.: "Mostrar a senha repetida". */
  readonly rotulo = input('Mostrar senha');
  readonly visivel = signal(false);

  alternar(): void {
    this.visivel.update((visivel) => !visivel);
    this.campo().type = this.visivel() ? 'text' : 'password';
  }
}

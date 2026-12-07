import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { hojeEmManaus, mensagemDoErro } from '../../shared/formularios';
import { CategoriaDenuncia } from '../../shared/models/gestao';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

@Component({
  selector: 'app-denunciar',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
    MatError,
    MatHint,
    MatButton,
    MatSlideToggle,
    RotuloPipe,
  ],
  templateUrl: './denunciar.html',
  styleUrl: './denuncia.scss',
})
export class Denunciar {
  private readonly api = inject(GestaoApi);
  readonly sessao = inject(SessaoService);
  readonly hoje = hojeEmManaus();

  readonly categorias: CategoriaDenuncia[] = [
    'maus_tratos',
    'abandono',
    'situacao_risco',
    'criacao_ilegal',
    'trafico',
    'outros',
  ];

  readonly formulario = new FormGroup({
    categoria: new FormControl<CategoriaDenuncia | ''>('', { nonNullable: true, validators: [Validators.required] }),
    descricao: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(20), Validators.maxLength(2000)],
    }),
    dataOcorrencia: new FormControl('', { nonNullable: true }),
    localReferencia: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    bairro: new FormControl('', { nonNullable: true }),
    anonima: new FormControl(false, { nonNullable: true }),
    contatoRetorno: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(160)] }),
  });

  readonly enviando = signal(false);
  readonly protocolo = signal<string | null>(null);
  readonly erro = signal<string | null>(null);
  readonly nomeArquivo = signal<string | null>(null);
  private arquivo: File | null = null;

  escolherFoto(evento: Event): void {
    const arquivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.erro.set(null);
    if (arquivo && arquivo.size > 5 * 1024 * 1024) {
      this.erro.set('A imagem deve ter no máximo 5 MB.');
      return;
    }
    this.arquivo = arquivo;
    this.nomeArquivo.set(arquivo?.name ?? null);
  }

  enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valor = this.formulario.getRawValue();
    const dados = new FormData();
    dados.append('categoria', valor.categoria);
    dados.append('descricao', valor.descricao.trim());
    dados.append('localReferencia', valor.localReferencia.trim());
    dados.append('anonima', String(valor.anonima));
    if (valor.dataOcorrencia) dados.append('dataOcorrencia', valor.dataOcorrencia);
    if (valor.bairro.trim()) dados.append('bairro', valor.bairro.trim());
    if (!valor.anonima && valor.contatoRetorno.trim()) dados.append('contatoRetorno', valor.contatoRetorno.trim());
    if (this.arquivo) dados.append('foto', this.arquivo);

    this.enviando.set(true);
    this.erro.set(null);
    this.api.registrarDenuncia(dados).subscribe({
      next: ({ protocolo }) => {
        this.protocolo.set(protocolo);
        this.enviando.set(false);
        window.scrollTo({ top: 0 });
      },
      error: (erro) => {
        this.erro.set(mensagemDoErro(erro));
        this.enviando.set(false);
      },
    });
  }
}

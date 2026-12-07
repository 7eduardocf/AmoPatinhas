import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { MatIcon } from '@angular/material/icon';
import { MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { Observable, map, of, switchMap } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { AnimaisDados, InstituicoesDados } from '../../data/contratos';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { hojeEmManaus, mensagemDoErro } from '../../shared/formularios';
import { DadosAnimal, Especie, Porte, Responsavel, RespostaAnimal, Sexo, Situacao } from '../../shared/models/animal';
import { DataBrPipe } from '../../shared/pipes/data-br.pipe';
import { RotuloPipe } from '../../shared/pipes/rotulo.pipe';

const SITUACOES_POR_PERFIL: Record<string, Situacao[]> = {
  tutor: ['com_tutor', 'perdido'],
  ong: ['disponivel', 'em_tratamento', 'encontrado', 'perdido'],
  admin: ['disponivel', 'em_tratamento', 'com_tutor', 'perdido', 'encontrado'],
};

/** No cadastro feito pelo administrador, as situações dependem de quem será o responsável. */
const SITUACOES_ADMIN: Record<'ong' | 'tutor', Situacao[]> = {
  ong: ['disponivel', 'em_tratamento', 'encontrado', 'perdido'],
  tutor: ['com_tutor', 'perdido'],
};

/** Cadastro (rota /painel/animais/novo) e edição (/painel/animais/:codigo/editar) de um animal. */
@Component({
  selector: 'app-form-animal',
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
    MatIcon,
    MatRadioGroup,
    MatRadioButton,
    EstadoCarregando,
    RotuloPipe,
    DataBrPipe,
  ],
  templateUrl: './form-animal.html',
  styleUrl: './painel.scss',
})
export class FormAnimal {
  /** Vem da rota na edição. No cadastro fica vazio. */
  readonly codigo = input<string>();

  private readonly sessao = inject(SessaoService);
  private readonly api = inject(GestaoApi);
  private readonly animaisDados = inject(AnimaisDados);
  private readonly instituicoesDados = inject(InstituicoesDados);
  private readonly router = inject(Router);
  private readonly avisos = inject(MatSnackBar);

  readonly especies: Especie[] = ['cachorro', 'gato', 'outro'];
  readonly sexos: Sexo[] = ['macho', 'femea', 'desconhecido'];
  readonly portes: Porte[] = ['pequeno', 'medio', 'grande'];
  readonly hoje = hojeEmManaus();

  readonly carregando = signal(false);
  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly semPermissao = signal(false);
  readonly situacaoOriginal = signal<Situacao | null>(null);
  readonly fotoAtual = signal<string | null>(null);
  readonly microchipFinal = signal<string | null>(null);
  /** Na edição: quem responde pelo animal hoje (com os dados do tutor, quando a API manda). */
  readonly responsavelAtual = signal<Responsavel | null>(null);
  readonly previa = signal<string | null>(null);
  private arquivoFoto: File | null = null;

  readonly usuario = this.sessao.usuario;
  readonly perfil = computed(() => this.sessao.usuario()?.perfil ?? 'tutor');
  readonly ehAdmin = computed(() => this.perfil() === 'admin');
  readonly editando = computed(() => !!this.codigo());
  /** O administrador, ao cadastrar, escolhe entre uma ONG e um tutor. */
  readonly escolheResponsavel = computed(() => this.ehAdmin() && !this.editando());

  /** O administrador escolhe a ONG responsável ao cadastrar. */
  readonly ongs = toSignal(
    this.instituicoesDados.listar('ong').pipe(map((resposta) => resposta.itens)),
    { initialValue: [] },
  );

  readonly formulario = new FormGroup({
    nome: new FormControl('', { nonNullable: true }),
    especie: new FormControl<Especie>('cachorro', { nonNullable: true, validators: [Validators.required] }),
    raca: new FormControl('', { nonNullable: true }),
    sexo: new FormControl<Sexo>('desconhecido', { nonNullable: true }),
    anos: new FormControl<number | null>(null, { validators: [Validators.min(0), Validators.max(30)] }),
    meses: new FormControl<number | null>(null, { validators: [Validators.min(0), Validators.max(11)] }),
    porte: new FormControl<Porte | ''>('', { nonNullable: true }),
    cor: new FormControl('', { nonNullable: true }),
    bairro: new FormControl('', { nonNullable: true }),
    microchip: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^\s*\d{9,15}\s*$/)] }),
    situacao: new FormControl<Situacao | ''>('', { nonNullable: true, validators: [Validators.required] }),
    dataResgate: new FormControl('', { nonNullable: true }),
    tipoResponsavel: new FormControl<'ong' | 'tutor'>('ong', { nonNullable: true }),
    instituicaoId: new FormControl<number | null>(null),
    tutorEmail: new FormControl('', { nonNullable: true }),
    caracteristicas: new FormControl('', { nonNullable: true }),
    descricao: new FormControl('', { nonNullable: true }),
  });

  readonly tipoResponsavel = toSignal(this.formulario.controls.tipoResponsavel.valueChanges, {
    initialValue: this.formulario.controls.tipoResponsavel.value,
  });

  /** Situações que o perfil pode escolher, mais a atual (ex.: "adotado") na edição. */
  readonly situacoes = computed(() => {
    const permitidas = this.escolheResponsavel()
      ? SITUACOES_ADMIN[this.tipoResponsavel()]
      : (SITUACOES_POR_PERFIL[this.perfil()] ?? []);
    const atual = this.situacaoOriginal();
    return atual && !permitidas.includes(atual) ? [atual, ...permitidas] : permitidas;
  });

  constructor() {
    effect(() => {
      const codigo = this.codigo();
      if (codigo) this.carregar(codigo);
    });
    // No cadastro, a situação começa na primeira opção válida (e se ajusta quando o responsável muda)
    effect(() => {
      const opcoes = this.situacoes();
      const situacao = this.formulario.controls.situacao;
      if (!this.editando() && !opcoes.includes(situacao.value as Situacao)) {
        situacao.setValue(opcoes[0] ?? '');
      }
    });
    // ONG ou e-mail do tutor: só um dos dois é obrigatório, conforme a escolha do administrador
    effect(() => {
      const escolhe = this.escolheResponsavel();
      const tipo = this.tipoResponsavel();
      const { instituicaoId, tutorEmail } = this.formulario.controls;
      instituicaoId.setValidators(escolhe && tipo === 'ong' ? [Validators.required] : []);
      tutorEmail.setValidators(escolhe && tipo === 'tutor' ? [Validators.required, Validators.email] : []);
      instituicaoId.updateValueAndValidity({ emitEvent: false });
      tutorEmail.updateValueAndValidity({ emitEvent: false });
    });
  }

  private carregar(codigo: string): void {
    this.carregando.set(true);
    this.animaisDados.obter(codigo).subscribe({
      next: ({ animal }) => {
        this.carregando.set(false);
        if (!animal.permissoes?.gerenciar) {
          this.semPermissao.set(true);
          return;
        }
        this.situacaoOriginal.set(animal.situacao);
        this.responsavelAtual.set(animal.responsavel);
        this.fotoAtual.set(animal.fotoUrl);
        this.microchipFinal.set(animal.microchipFinal);
        const idade = animal.idadeEstimadaMeses;
        this.formulario.patchValue({
          nome: animal.nome ?? '',
          especie: animal.especie,
          raca: animal.raca ?? '',
          sexo: animal.sexo,
          anos: idade === null ? null : Math.floor(idade / 12),
          meses: idade === null ? null : idade % 12,
          porte: animal.porte ?? '',
          cor: animal.cor ?? '',
          bairro: animal.bairro ?? '',
          microchip: '',
          situacao: animal.situacao,
          dataResgate: animal.dataResgate ?? '',
          caracteristicas: animal.caracteristicas ?? '',
          descricao: animal.descricao ?? '',
        });
      },
      error: (erro) => {
        this.carregando.set(false);
        this.erro.set(mensagemDoErro(erro));
      },
    });
  }

  escolherFoto(evento: Event): void {
    const arquivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.erro.set(null);
    if (arquivo && arquivo.size > 4 * 1024 * 1024) {
      this.erro.set('A imagem deve ter no máximo 4 MB.');
      return;
    }
    this.arquivoFoto = arquivo;
    this.previa.set(arquivo ? URL.createObjectURL(arquivo) : null);
  }

  salvar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valor = this.formulario.getRawValue();
    const temIdade = valor.anos !== null || valor.meses !== null;
    const dados: DadosAnimal = {
      nome: valor.nome.trim() || null,
      especie: valor.especie,
      raca: valor.raca.trim() || null,
      sexo: valor.sexo,
      idadeEstimadaMeses: temIdade ? (valor.anos ?? 0) * 12 + (valor.meses ?? 0) : null,
      porte: valor.porte || null,
      cor: valor.cor.trim() || null,
      caracteristicas: valor.caracteristicas.trim() || null,
      descricao: valor.descricao.trim() || null,
      situacao: valor.situacao as Situacao,
      // Na edição, o microchip só muda se a pessoa digitar um número novo
      microchip: valor.microchip.trim() || null,
      bairro: valor.bairro.trim() || null,
      dataResgate: valor.dataResgate || null,
    };
    if (this.escolheResponsavel()) {
      if (valor.tipoResponsavel === 'tutor') dados.tutorEmail = valor.tutorEmail.trim();
      else dados.instituicaoId = valor.instituicaoId;
    }
    const codigo = this.codigo();
    if (codigo && !dados.microchip) delete (dados as Partial<DadosAnimal>).microchip;

    this.enviando.set(true);
    this.erro.set(null);
    const salvar$: Observable<RespostaAnimal> = codigo
      ? this.api.atualizarAnimal(codigo, dados)
      : this.api.criarAnimal(dados);

    salvar$
      .pipe(
        switchMap((resposta) =>
          this.arquivoFoto ? this.api.enviarFoto(resposta.animal.codigo, this.arquivoFoto) : of(resposta),
        ),
      )
      .subscribe({
        next: ({ animal }) => {
          this.avisos.open(codigo ? 'Cadastro atualizado.' : `Animal cadastrado com o código ${animal.codigo}.`, 'Fechar', {
            duration: 5000,
          });
          this.router.navigate(['/animais', animal.codigo]);
        },
        error: (erro) => {
          this.erro.set(mensagemDoErro(erro));
          this.enviando.set(false);
        },
      });
  }
}

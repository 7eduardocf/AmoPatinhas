import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

/** Tamanhos do texto oferecidos pelos botões A− e A+ (em % do tamanho padrão do navegador). */
export const NIVEIS_FONTE = [90, 100, 112.5, 125, 137.5, 150];
const NIVEL_PADRAO = 1;
const CHAVE = 'amopatinhas:acessibilidade';

interface Preferencias {
  nivelFonte: number;
  altoContraste: boolean;
}

/**
 * Recursos de acessibilidade escolhidos pela pessoa: tamanho do texto e alto contraste.
 * As escolhas ficam guardadas no navegador e valem para todas as páginas.
 * O tamanho muda o font-size da raiz (os textos do site e do Material usam rem);
 * o alto contraste coloca a classe "alto-contraste" no <html> (regras em styles.scss).
 */
@Injectable({ providedIn: 'root' })
export class AcessibilidadeService {
  private readonly documento = inject(DOCUMENT);

  readonly nivelFonte = signal(NIVEL_PADRAO);
  readonly altoContraste = signal(false);
  readonly percentualFonte = computed(() => NIVEIS_FONTE[this.nivelFonte()]);
  readonly podeAumentar = computed(() => this.nivelFonte() < NIVEIS_FONTE.length - 1);
  readonly podeDiminuir = computed(() => this.nivelFonte() > 0);
  readonly tamanhoPadrao = computed(() => this.nivelFonte() === NIVEL_PADRAO);

  constructor() {
    const salvas = this.ler();
    if (salvas) {
      const nivel = Number(salvas.nivelFonte);
      if (Number.isInteger(nivel) && nivel >= 0 && nivel < NIVEIS_FONTE.length)
        this.nivelFonte.set(nivel);
      this.altoContraste.set(salvas.altoContraste === true);
    }
    this.aplicar();
  }

  aumentarFonte(): void {
    if (this.podeAumentar()) this.mudar(() => this.nivelFonte.update((nivel) => nivel + 1));
  }

  diminuirFonte(): void {
    if (this.podeDiminuir()) this.mudar(() => this.nivelFonte.update((nivel) => nivel - 1));
  }

  fontePadrao(): void {
    this.mudar(() => this.nivelFonte.set(NIVEL_PADRAO));
  }

  alternarContraste(): void {
    this.mudar(() => this.altoContraste.update((ligado) => !ligado));
  }

  /**
   * Abre o tradutor de Libras do governo federal (VLibras), carregado no index.html.
   * Devolve false quando ele ainda não carregou (por exemplo, sem internet).
   */
  abrirLibras(): boolean {
    const janela = this.documento.defaultView as
      (Window & { VLibrasWidget?: { initBtn?: HTMLElement } }) | null;
    const botao =
      janela?.VLibrasWidget?.initBtn ??
      this.documento.querySelector<HTMLElement>('[vw-access-button]');
    if (!botao) return false;
    botao.click();
    return true;
  }

  private mudar(alteracao: () => void): void {
    alteracao();
    this.aplicar();
    this.salvar();
  }

  private aplicar(): void {
    const raiz = this.documento.documentElement;
    const percentual = this.percentualFonte();
    raiz.style.fontSize = percentual === 100 ? '' : `${percentual}%`;
    raiz.classList.toggle('alto-contraste', this.altoContraste());
  }

  // O armazenamento do navegador pode estar bloqueado (modo privado, políticas): nesse caso, só não guarda
  private ler(): Partial<Preferencias> | null {
    try {
      const texto = this.documento.defaultView?.localStorage.getItem(CHAVE);
      return texto ? (JSON.parse(texto) as Partial<Preferencias>) : null;
    } catch {
      return null;
    }
  }

  private salvar(): void {
    try {
      const preferencias: Preferencias = {
        nivelFonte: this.nivelFonte(),
        altoContraste: this.altoContraste(),
      };
      this.documento.defaultView?.localStorage.setItem(CHAVE, JSON.stringify(preferencias));
    } catch {
      // Sem armazenamento disponível: a escolha vale até fechar a página
    }
  }
}

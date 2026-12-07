import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { GestaoApi } from '../../core/api/gestao-api';
import { SessaoService } from '../../core/sessao/sessao.service';
import { EstadoCarregando } from '../../shared/components/estado-carregando';
import { CARREGANDO, Estado, comEstado } from '../../shared/estado';

interface Resumo {
  animais: number | null;
  pedidosAbertos: number | null;
  avisosNaoLidos: number | null;
  denunciasNovas: number | null;
}

@Component({
  selector: 'app-painel-inicio',
  imports: [RouterLink, MatButton, EstadoCarregando],
  templateUrl: './painel-inicio.html',
  styleUrl: './painel.scss',
})
export class PainelInicio {
  readonly sessao = inject(SessaoService);
  private readonly api = inject(GestaoApi);

  readonly usuario = this.sessao.usuario;
  readonly perfil = computed(() => this.usuario()?.perfil);
  readonly aguardandoAprovacao = computed(() => {
    const instituicao = this.usuario()?.instituicao;
    return instituicao !== null && instituicao !== undefined && !instituicao.aprovada;
  });

  /** Busca só o que interessa ao perfil logado. */
  readonly resumo = toSignal(comEstado(this.carregarResumo()), {
    initialValue: CARREGANDO as Estado<Resumo>,
  });

  private carregarResumo() {
    const perfil = this.sessao.usuario()?.perfil;
    const gerencia = perfil === 'tutor' || perfil === 'ong' || perfil === 'admin';
    const abertos = (status: string) => status === 'pendente' || status === 'em_analise';
    return forkJoin({
      animais: gerencia ? this.api.meusAnimais().pipe(map((r) => r.itens.length)) : of(null),
      pedidosAbertos:
        perfil === 'tutor'
          ? this.api.minhasAdocoes().pipe(map((r) => r.itens.filter((p) => abertos(p.status)).length))
          : perfil === 'ong' || perfil === 'admin'
            ? this.api.adocoesRecebidas().pipe(map((r) => r.itens.filter((p) => abertos(p.status)).length))
            : of(null),
      avisosNaoLidos: gerencia ? this.api.avisos().pipe(map((r) => r.itens.filter((a) => !a.lido).length)) : of(null),
      denunciasNovas: perfil === 'admin' ? this.api.denuncias('registrada').pipe(map((r) => r.itens.length)) : of(null),
    });
  }
}

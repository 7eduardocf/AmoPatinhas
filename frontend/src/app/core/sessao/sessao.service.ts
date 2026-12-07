import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, firstValueFrom, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DadosCadastro, Perfil, UsuarioSessao } from '../../shared/models/gestao';

/**
 * Guarda quem está logado. O token fica num cookie httpOnly que o navegador envia sozinho;
 * o front-end só conhece os dados públicos do usuário, vindos de /api/auth/eu.
 */
@Injectable({ providedIn: 'root' })
export class SessaoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  readonly usuario = signal<UsuarioSessao | null>(null);
  readonly logado = computed(() => this.usuario() !== null);
  /** No modo demonstração (sem API) não existe login. */
  readonly disponivel = !environment.usarDadosSimulados;

  /** Chamado ao abrir o site: descobre se ainda existe uma sessão válida. */
  carregar(): Promise<void> {
    if (!this.disponivel) return Promise.resolve();
    return firstValueFrom(
      this.http.get<{ usuario: UsuarioSessao }>(`${this.url}/eu`).pipe(
        map((resposta) => resposta.usuario),
        catchError(() => of(null)),
        tap((usuario) => this.usuario.set(usuario)),
        map(() => undefined),
      ),
    );
  }

  entrar(email: string, senha: string): Observable<UsuarioSessao> {
    return this.http.post<{ usuario: UsuarioSessao }>(`${this.url}/login`, { email, senha }).pipe(
      map((resposta) => resposta.usuario),
      tap((usuario) => this.usuario.set(usuario)),
    );
  }

  cadastrar(dados: DadosCadastro): Observable<UsuarioSessao> {
    return this.http.post<{ usuario: UsuarioSessao }>(`${this.url}/cadastro`, dados).pipe(
      map((resposta) => resposta.usuario),
      tap((usuario) => this.usuario.set(usuario)),
    );
  }

  sair(): Observable<void> {
    return this.http.post<void>(`${this.url}/logout`, {}).pipe(
      catchError(() => of(undefined)),
      tap(() => this.usuario.set(null)),
    );
  }

  /** Atualiza os dados da sessão (ex.: depois que a instituição for aprovada). */
  atualizar(): Promise<void> {
    return this.carregar();
  }

  temPerfil(...perfis: Perfil[]): boolean {
    const usuario = this.usuario();
    return usuario !== null && perfis.includes(usuario.perfil);
  }
}

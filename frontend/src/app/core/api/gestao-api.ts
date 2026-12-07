import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AnimalDoResponsavel, DadosAnimal, RespostaAnimal, TipoRegistroSaude } from '../../shared/models/animal';
import {
  AndamentoDenuncia,
  Aviso,
  Denuncia,
  InstituicaoComStatus,
  Lista,
  Relatorio,
  SolicitacaoAdocao,
  StatusAdocao,
  StatusDenuncia,
  UsuarioAdmin,
} from '../../shared/models/gestao';

/** Chamadas às rotas da API que dependem de login, além das denúncias e avisos públicos. */
@Injectable({ providedIn: 'root' })
export class GestaoApi {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  // Animais
  meusAnimais(): Observable<Lista<AnimalDoResponsavel>> {
    return this.http.get<Lista<AnimalDoResponsavel>>(`${this.api}/animais/meus`);
  }
  criarAnimal(dados: DadosAnimal): Observable<RespostaAnimal> {
    return this.http.post<RespostaAnimal>(`${this.api}/animais`, dados);
  }
  atualizarAnimal(codigo: string, dados: DadosAnimal): Observable<RespostaAnimal> {
    return this.http.put<RespostaAnimal>(`${this.api}/animais/${codigo}`, dados);
  }
  enviarFoto(codigo: string, arquivo: File): Observable<RespostaAnimal> {
    const formulario = new FormData();
    formulario.append('foto', arquivo);
    return this.http.post<RespostaAnimal>(`${this.api}/animais/${codigo}/foto`, formulario);
  }
  registrarSaude(codigo: string, dados: { tipo: TipoRegistroSaude; descricao: string; data: string }) {
    return this.http.post<RespostaAnimal>(`${this.api}/animais/${codigo}/saude`, dados);
  }
  enviarAviso(codigo: string, dados: object): Observable<{ enviado: boolean }> {
    return this.http.post<{ enviado: boolean }>(`${this.api}/animais/${codigo}/avisos`, dados);
  }

  // Adoções
  solicitarAdocao(codigo: string, mensagem: string): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.api}/adocoes`, { codigo, mensagem });
  }
  minhasAdocoes(): Observable<Lista<SolicitacaoAdocao>> {
    return this.http.get<Lista<SolicitacaoAdocao>>(`${this.api}/adocoes/minhas`);
  }
  adocoesRecebidas(): Observable<Lista<SolicitacaoAdocao>> {
    return this.http.get<Lista<SolicitacaoAdocao>>(`${this.api}/adocoes/recebidas`);
  }
  mudarStatusAdocao(id: number, status: StatusAdocao) {
    return this.http.patch<{ id: number; status: StatusAdocao }>(`${this.api}/adocoes/${id}/status`, { status });
  }

  // Avisos
  avisos(): Observable<Lista<Aviso>> {
    return this.http.get<Lista<Aviso>>(`${this.api}/avisos`);
  }
  marcarAvisoLido(id: number) {
    return this.http.patch(`${this.api}/avisos/${id}/lido`, {});
  }

  // Denúncias
  registrarDenuncia(formulario: FormData): Observable<{ protocolo: string }> {
    return this.http.post<{ protocolo: string }>(`${this.api}/denuncias`, formulario);
  }
  consultarDenuncia(protocolo: string): Observable<AndamentoDenuncia> {
    return this.http.get<AndamentoDenuncia>(`${this.api}/denuncias/protocolo/${encodeURIComponent(protocolo)}`);
  }

  // Instituição do usuário
  minhaInstituicao(): Observable<{ instituicao: InstituicaoComStatus }> {
    return this.http.get<{ instituicao: InstituicaoComStatus }>(`${this.api}/minha-instituicao`);
  }
  atualizarMinhaInstituicao(dados: object): Observable<{ instituicao: InstituicaoComStatus }> {
    return this.http.put<{ instituicao: InstituicaoComStatus }>(`${this.api}/minha-instituicao`, dados);
  }

  // Administração
  denuncias(status?: StatusDenuncia): Observable<Lista<Denuncia>> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Lista<Denuncia>>(`${this.api}/admin/denuncias`, { params });
  }
  mudarStatusDenuncia(id: number, status: StatusDenuncia) {
    return this.http.patch<{ id: number; status: StatusDenuncia }>(`${this.api}/admin/denuncias/${id}/status`, {
      status,
    });
  }
  urlAnexoDenuncia(id: number): string {
    return `${this.api}/admin/denuncias/${id}/anexo`;
  }
  instituicoesAdmin(): Observable<Lista<InstituicaoComStatus>> {
    return this.http.get<Lista<InstituicaoComStatus>>(`${this.api}/admin/instituicoes`);
  }
  aprovarInstituicao(id: number, aprovada: boolean) {
    return this.http.patch(`${this.api}/admin/instituicoes/${id}/aprovacao`, { aprovada });
  }
  usuarios(busca?: string): Observable<Lista<UsuarioAdmin>> {
    const params = busca ? new HttpParams().set('busca', busca) : undefined;
    return this.http.get<Lista<UsuarioAdmin>>(`${this.api}/admin/usuarios`, { params });
  }
  definirUsuarioAtivo(id: number, ativo: boolean) {
    return this.http.patch(`${this.api}/admin/usuarios/${id}/ativo`, { ativo });
  }
  relatorio(inicio?: string, fim?: string): Observable<Relatorio> {
    let params = new HttpParams();
    if (inicio) params = params.set('inicio', inicio);
    if (fim) params = params.set('fim', fim);
    return this.http.get<Relatorio>(`${this.api}/admin/relatorios`, { params });
  }
}

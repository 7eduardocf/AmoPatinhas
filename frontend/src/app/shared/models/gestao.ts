/** Tipos das áreas logadas (conta, adoções, avisos, denúncias e administração). */
import { Especie, Situacao } from './animal';
import { Instituicao } from './instituicao';

export type Perfil = 'tutor' | 'ong' | 'clinica' | 'admin';

export interface UsuarioSessao {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  telefone: string | null;
  instituicao: { id: number; nome: string; tipo: 'ong' | 'clinica'; aprovada: boolean } | null;
}

/** Conta de demonstração da tela Entrar (só existe com DADOS_DEMONSTRATIVOS=true na API). */
export interface ContaDemonstracao {
  conta: string;
  nome: string;
  perfil: Perfil;
  instituicao: string | null;
  descricao: string;
  ativo: boolean;
}

export interface DadosCadastro {
  nome: string;
  email: string;
  senha: string;
  telefone?: string | null;
  cpf?: string | null;
  perfil: 'tutor' | 'ong' | 'clinica';
  aceiteTermos: boolean;
  instituicao?: { nome: string; bairro?: string | null; telefone?: string | null; descricao?: string | null };
}

export type StatusAdocao = 'pendente' | 'em_analise' | 'aprovada' | 'recusada';

export interface SolicitacaoAdocao {
  id: number;
  status: StatusAdocao;
  mensagem: string | null;
  criadoEm: string;
  atualizadoEm: string;
  animal: { codigo: string; nome: string | null; especie: Especie; situacao: Situacao; fotoUrl: string | null };
  interessado?: { nome: string; email: string; telefone: string | null };
}

export interface Aviso {
  id: number;
  localReferencia: string;
  dataAvistamento: string | null;
  mensagem: string | null;
  contato: string | null;
  lido: boolean;
  criadoEm: string;
  animal: { codigo: string; nome: string | null; situacao: Situacao };
}

export type StatusDenuncia = 'registrada' | 'em_analise' | 'encaminhada' | 'encerrada';
export type CategoriaDenuncia =
  | 'maus_tratos'
  | 'abandono'
  | 'situacao_risco'
  | 'criacao_ilegal'
  | 'trafico'
  | 'outros';

export interface Denuncia {
  id: number;
  protocolo: string;
  categoria: CategoriaDenuncia;
  descricao: string;
  dataOcorrencia: string | null;
  localReferencia: string;
  bairro: string | null;
  anonima: boolean;
  contatoRetorno: string | null;
  autor: { nome: string; email: string } | null;
  status: StatusDenuncia;
  temAnexo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AndamentoDenuncia {
  protocolo: string;
  categoria: CategoriaDenuncia;
  status: StatusDenuncia;
  criadoEm: string;
  atualizadoEm: string;
}

export interface UsuarioAdmin {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  telefone: string | null;
  ativo: boolean;
  instituicao: string | null;
  criadoEm: string;
}

export interface Relatorio {
  periodo: { inicio: string; fim: string };
  animaisCadastrados: number;
  adocoesPorStatus: Record<string, number>;
  denunciasPorStatus: Record<string, number>;
  denunciasPorCategoria: Record<string, number>;
  registrosDeSaude: Record<string, number>;
  animaisPorBairro: { bairro: string; total: number }[];
  animaisPorSituacao: Record<string, number>;
}

export interface InstituicaoComStatus extends Instituicao {
  aprovada: boolean;
}

export interface Lista<T> {
  itens: T[];
}

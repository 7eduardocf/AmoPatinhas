/** Tipos que representam os dados de animais trocados com a API (/api/animais). */

export type Especie = 'cachorro' | 'gato' | 'outro';
export type Sexo = 'macho' | 'femea' | 'desconhecido';
export type Porte = 'pequeno' | 'medio' | 'grande';
export type Situacao =
  | 'disponivel'
  | 'em_tratamento'
  | 'com_tutor'
  | 'adotado'
  | 'perdido'
  | 'encontrado';
export type TipoRegistroSaude =
  | 'vacina'
  | 'castracao'
  | 'tratamento'
  | 'doenca'
  | 'alergia'
  | 'procedimento';

export interface AnimalResumo {
  codigo: string;
  nome: string | null;
  especie: Especie;
  raca: string | null;
  sexo: Sexo;
  idadeEstimadaMeses: number | null;
  porte: Porte | null;
  cor: string | null;
  situacao: Situacao;
  bairro: string | null;
  fotoUrl: string | null;
  castrado: boolean;
  vacinado: boolean;
}

export interface RegistroSaude {
  tipo: TipoRegistroSaude;
  descricao: string;
  /** Data no formato AAAA-MM-DD */
  data: string;
}

/** Nome, e-mail e telefone do tutor: a API só manda para o próprio tutor e para a administração. */
export interface DadosTutor {
  nome: string;
  email: string;
  telefone: string | null;
}

export type Responsavel =
  | { tipo: 'tutor'; desde: string; tutor?: DadosTutor }
  | {
      tipo: 'instituicao';
      desde: string;
      nome: string;
      tipoInstituicao: 'ong' | 'clinica';
      bairro: string | null;
      telefone: string | null;
      email: string | null;
    };

/** Um período do histórico de responsáveis. O nome de um tutor vem nulo para quem não pode vê-lo. */
export type VinculoHistorico =
  | { tipo: 'tutor'; inicio: string; fim: string | null; nome: string | null }
  | { tipo: 'instituicao'; inicio: string; fim: string | null; nome: string; tipoInstituicao: 'ong' | 'clinica' };

export interface AnimalDetalhe extends AnimalResumo {
  caracteristicas: string | null;
  descricao: string | null;
  dataResgate: string | null;
  possuiMicrochip: boolean;
  /** Apenas os 4 últimos dígitos: o número completo não sai da API. */
  microchipFinal: string | null;
  historicoSaude: RegistroSaude[];
  responsavel: Responsavel | null;
  /** Do mais antigo ao atual. O atual é o que não tem data de fim. */
  historicoResponsaveis?: VinculoHistorico[];
  /** Só vem quando há sessão: o que o usuário logado pode fazer com este animal. */
  permissoes?: { gerenciar: boolean; registrarSaude: boolean };
}

/** Dados enviados ao cadastrar ou editar um animal. */
export interface DadosAnimal {
  nome: string | null;
  especie: Especie;
  raca: string | null;
  sexo: Sexo;
  idadeEstimadaMeses: number | null;
  porte: Porte | null;
  cor: string | null;
  caracteristicas: string | null;
  descricao: string | null;
  situacao: Situacao;
  microchip: string | null;
  bairro: string | null;
  dataResgate: string | null;
  instituicaoId?: number | null;
  /** Só o administrador usa: e-mail da conta do tutor responsável. */
  tutorEmail?: string | null;
}

export interface AnimalDoResponsavel extends AnimalResumo {
  avisosNaoLidos: number;
}

export interface FiltrosAnimais {
  situacao?: Situacao;
  especie?: Especie;
  porte?: Porte;
  sexo?: Sexo;
  busca?: string;
  microchip?: string;
  pagina?: number;
  porPagina?: number;
}

export interface Paginacao {
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface RespostaListaAnimais {
  itens: AnimalResumo[];
  paginacao: Paginacao;
  dadosDemonstrativos: boolean;
}

export interface RespostaAnimal {
  animal: AnimalDetalhe;
  dadosDemonstrativos: boolean;
}

import { Routes } from '@angular/router';
import { exigirLogin, exigirPerfil, somenteVisitante } from './core/sessao/guardas';

/**
 * Rotas com carregamento sob demanda (lazy loading): o código de cada página
 * só é baixado quando o usuário a visita. As guardas melhoram a navegação,
 * mas quem garante as permissões é sempre a API.
 */
export const routes: Routes = [
  {
    path: '',
    title: 'AmoPatinhas: identificação e adoção responsável em Manaus',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'adocao',
    title: 'Animais para adoção | AmoPatinhas',
    data: { modo: 'adocao' },
    loadComponent: () => import('./features/adoptions/lista-animais').then((m) => m.ListaAnimais),
  },
  {
    path: 'animais',
    title: 'Buscar animal | AmoPatinhas',
    data: { modo: 'busca' },
    loadComponent: () => import('./features/adoptions/lista-animais').then((m) => m.ListaAnimais),
  },
  {
    path: 'animais/:codigo',
    title: 'Ficha do animal | AmoPatinhas',
    loadComponent: () => import('./features/animals/ficha-animal').then((m) => m.FichaAnimal),
  },
  {
    path: 'avisar-encontrado/:codigo',
    title: 'Avisar que encontrei | AmoPatinhas',
    loadComponent: () => import('./features/animals/avisar-encontrado').then((m) => m.AvisarEncontrado),
  },
  {
    path: 'solicitar-adocao/:codigo',
    title: 'Pedido de adoção | AmoPatinhas',
    canActivate: [exigirLogin],
    loadComponent: () => import('./features/adoptions/solicitar-adocao').then((m) => m.SolicitarAdocao),
  },
  {
    path: 'instituicoes',
    title: 'ONGs e clínicas | AmoPatinhas',
    loadComponent: () =>
      import('./features/organizations/lista-instituicoes').then((m) => m.ListaInstituicoes),
  },
  {
    path: 'denunciar',
    title: 'Registrar denúncia | AmoPatinhas',
    loadComponent: () => import('./features/denuncia/denunciar').then((m) => m.Denunciar),
  },
  {
    path: 'denuncia/acompanhar',
    title: 'Acompanhar denúncia | AmoPatinhas',
    loadComponent: () => import('./features/denuncia/acompanhar-denuncia').then((m) => m.AcompanharDenuncia),
  },
  {
    path: 'entrar',
    title: 'Entrar | AmoPatinhas',
    canActivate: [somenteVisitante],
    loadComponent: () => import('./features/auth/entrar').then((m) => m.Entrar),
  },
  {
    path: 'cadastrar',
    title: 'Criar conta | AmoPatinhas',
    canActivate: [somenteVisitante],
    loadComponent: () => import('./features/auth/cadastrar').then((m) => m.Cadastrar),
  },
  {
    path: 'privacidade',
    title: 'Termos de uso e privacidade | AmoPatinhas',
    loadComponent: () => import('./features/legal/privacidade').then((m) => m.Privacidade),
  },
  {
    path: 'acessibilidade',
    title: 'Acessibilidade | AmoPatinhas',
    loadComponent: () => import('./features/legal/acessibilidade').then((m) => m.Acessibilidade),
  },
  {
    path: 'painel',
    canActivate: [exigirLogin],
    loadComponent: () => import('./features/painel/painel-layout').then((m) => m.PainelLayout),
    children: [
      {
        path: '',
        title: 'Painel | AmoPatinhas',
        loadComponent: () => import('./features/painel/painel-inicio').then((m) => m.PainelInicio),
      },
      {
        path: 'animais',
        title: 'Animais | AmoPatinhas',
        canActivate: [exigirPerfil('tutor', 'ong', 'admin')],
        loadComponent: () => import('./features/painel/painel-animais').then((m) => m.PainelAnimais),
      },
      {
        path: 'animais/novo',
        title: 'Cadastrar animal | AmoPatinhas',
        canActivate: [exigirPerfil('tutor', 'ong', 'admin')],
        loadComponent: () => import('./features/painel/form-animal').then((m) => m.FormAnimal),
      },
      {
        path: 'animais/:codigo/editar',
        title: 'Editar animal | AmoPatinhas',
        canActivate: [exigirPerfil('tutor', 'ong', 'admin')],
        loadComponent: () => import('./features/painel/form-animal').then((m) => m.FormAnimal),
      },
      {
        path: 'adocoes',
        title: 'Adoções | AmoPatinhas',
        canActivate: [exigirPerfil('tutor', 'ong', 'admin')],
        loadComponent: () => import('./features/painel/painel-adocoes').then((m) => m.PainelAdocoes),
      },
      {
        path: 'avisos',
        title: 'Avisos | AmoPatinhas',
        canActivate: [exigirPerfil('tutor', 'ong', 'admin')],
        loadComponent: () => import('./features/painel/painel-avisos').then((m) => m.PainelAvisos),
      },
      {
        path: 'instituicao',
        title: 'Minha instituição | AmoPatinhas',
        canActivate: [exigirPerfil('ong', 'clinica')],
        loadComponent: () => import('./features/painel/minha-instituicao').then((m) => m.MinhaInstituicao),
      },
      {
        path: 'admin',
        canActivate: [exigirPerfil('admin')],
        children: [
          {
            path: '',
            title: 'Relatórios | AmoPatinhas',
            loadComponent: () => import('./features/admin/admin-relatorios').then((m) => m.AdminRelatorios),
          },
          {
            path: 'denuncias',
            title: 'Denúncias | AmoPatinhas',
            loadComponent: () => import('./features/admin/admin-denuncias').then((m) => m.AdminDenuncias),
          },
          {
            path: 'instituicoes',
            title: 'Aprovar instituições | AmoPatinhas',
            loadComponent: () => import('./features/admin/admin-instituicoes').then((m) => m.AdminInstituicoes),
          },
          {
            path: 'usuarios',
            title: 'Usuários | AmoPatinhas',
            loadComponent: () => import('./features/admin/admin-usuarios').then((m) => m.AdminUsuarios),
          },
        ],
      },
    ],
  },
  {
    path: '**',
    title: 'Página não encontrada | AmoPatinhas',
    loadComponent: () => import('./features/not-found/nao-encontrada').then((m) => m.NaoEncontrada),
  },
];

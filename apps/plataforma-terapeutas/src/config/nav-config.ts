import { NavGroup } from '@/types';

// Menu do painel do terapeuta. Usado na barra lateral e na busca (Ctrl+K).
export const navGroups: NavGroup[] = [
  {
    label: 'Consultório',
    items: [
      { title: 'Início', url: '/dashboard/overview', icon: 'dashboard', shortcut: ['i', 'i'], isActive: false, items: [] },
      { title: 'Agenda', url: '/dashboard/agenda', icon: 'agenda', shortcut: ['a', 'a'], isActive: false, items: [] },
      { title: 'Clientes', url: '/dashboard/clientes', icon: 'clientes', shortcut: ['c', 'c'], isActive: false, items: [] }
    ]
  },
  {
    label: 'Dinheiro',
    items: [
      { title: 'Financeiro', url: '/dashboard/financeiro', icon: 'financeiro', shortcut: ['f', 'f'], isActive: false, items: [] },
      { title: 'Fiscal e notas', url: '/dashboard/nota-fiscal', icon: 'notaFiscal', isActive: false, items: [] },
      { title: 'Conectores', url: '/dashboard/conectores', icon: 'conectores', isActive: false, items: [] }
    ]
  },
  {
    label: 'Presença online',
    items: [
      { title: 'Link da bio', url: '/dashboard/link-da-bio', icon: 'linkBio', isActive: false, items: [] },
      { title: 'Meu site', url: '/dashboard/meu-site', icon: 'site', isActive: false, items: [] }
    ]
  },
  {
    label: 'Conta',
    items: [
      { title: 'Guardião', url: '/dashboard/guardiao', icon: 'guardiao', isActive: false, items: [] },
      { title: 'Sociedade IDM', url: '/dashboard/sociedade', icon: 'sociedade', isActive: false, items: [] },
      { title: 'Configurações', url: '/dashboard/configuracoes', icon: 'settings', isActive: false, items: [] }
    ]
  },
  {
    label: 'Equipe IDM',
    items: [{ title: 'Admin', url: '/dashboard/admin', icon: 'lock', isActive: false, items: [], soAdmin: true }]
  }
];

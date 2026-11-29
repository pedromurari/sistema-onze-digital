'use client';

/**
 * Sessão provisória do painel. Enquanto o login com Supabase não existe,
 * o painel roda com uma terapeuta de demonstração (dados fictícios).
 * Trocar por Supabase Auth na Fase 1.
 */
export const USUARIA_DEMO = {
  id: 'demo',
  imageUrl: '',
  fullName: 'Ana Ribeiro',
  emailAddresses: [{ emailAddress: 'ana@exemplo.com.br' }]
};

export function useSessao() {
  return {
    user: USUARIA_DEMO,
    organization: null as null | { name: string; imageUrl?: string },
    signOut: (_opts?: { redirectUrl?: string }) => {
      window.location.href = '/';
    }
  };
}

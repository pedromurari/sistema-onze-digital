'use client';

import { useEffect, useState } from 'react';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

// Terapeuta fictícia usada no modo demonstração (sem Supabase configurado).
export const USUARIA_DEMO = {
  id: 'demo',
  imageUrl: '',
  fullName: 'Ana Ribeiro',
  emailAddresses: [{ emailAddress: 'ana@exemplo.com.br' }]
};

type Usuario = typeof USUARIA_DEMO;

export function useSessao() {
  const [user, setUser] = useState<Usuario | null>(supabaseConfigurado ? null : USUARIA_DEMO);

  useEffect(() => {
    if (!supabaseConfigurado) return;
    const supabase = criarClienteNavegador();
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (!u) return;
      setUser({
        id: u.id,
        imageUrl: (u.user_metadata?.foto_url as string) ?? '',
        fullName: (u.user_metadata?.nome as string) ?? u.email ?? '',
        emailAddresses: [{ emailAddress: u.email ?? '' }]
      });
    });
  }, []);

  return {
    user,
    organization: null as null | { name: string; imageUrl?: string },
    signOut: async (_opts?: { redirectUrl?: string }) => {
      if (supabaseConfigurado) await criarClienteNavegador().auth.signOut();
      window.location.href = '/entrar';
    }
  };
}

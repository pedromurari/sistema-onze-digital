'use client';

import { useQuery } from '@tanstack/react-query';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

/** Se a conta logada é da equipe IDM (terapeutas.admin). */
export function useEhAdmin() {
  return useQuery({
    queryKey: ['eh-admin'],
    enabled: supabaseConfigurado,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await criarClienteNavegador().rpc('eh_admin');
      if (error) return false;
      return Boolean(data);
    }
  });
}

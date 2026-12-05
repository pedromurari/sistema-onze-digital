'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { criarClienteNavegador } from '@/lib/supabase/client';

// Funções públicas do Divã IDM (CRM do IDM). Elas não usam a chave do CRM:
// a identidade vem do token assinado que o próprio terapeuta recebe ao
// entrar com WhatsApp + PIN.
const DIVA_FUNCOES = 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1';

export type ConexaoDiva = { diva_terapeuta_id: string; nome_diva: string | null; token: string; expira_em: string };

export type SessaoDiva = {
  data_sessao: string | null;
  horario_inicio: string | null;
  horario_fim: string | null;
  cliente_nome: string;
  cliente_whatsapp: string | null;
  tipo: string;
  quantidade_sessoes: number;
  valor_total: number;
  status_pagamento: string;
};

export type HorarioDiva = { data: string; horario_inicio: string; horario_fim: string; status: 'livre' | 'ocupado' };

export type PainelDiva = {
  terapeuta: { nome: string; foto_url: string | null; status: string; mp_conectado?: boolean };
  sessoes: SessaoDiva[];
  disponibilidade: HorarioDiva[];
  janela: { hoje: string; limite: string };
};

export class DivaExpirou extends Error {}

export function useConexaoDiva() {
  return useQuery({
    queryKey: ['conexao-diva'],
    queryFn: async (): Promise<ConexaoDiva | null> => {
      const { data, error } = await criarClienteNavegador()
        .from('conexoes_diva')
        .select('diva_terapeuta_id, nome_diva, token, expira_em')
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    }
  });
}

export function useConectarDiva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ whatsapp, pin }: { whatsapp: string; pin: string }) => {
      const res = await fetch(`${DIVA_FUNCOES}/diva-terapeuta-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp, pin })
      });
      const corpo = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(corpo?.error ?? 'Não foi possível conectar.');
      const [, expira] = String(corpo.token).split('.');
      const sb = criarClienteNavegador();
      const {
        data: { user }
      } = await sb.auth.getUser();
      const { error } = await sb.from('conexoes_diva').upsert({
        terapeuta_id: user?.id,
        diva_terapeuta_id: corpo.terapeuta_id,
        nome_diva: corpo.nome ?? null,
        token: corpo.token,
        expira_em: new Date(Number(expira) * 1000).toISOString(),
        conectado_em: new Date().toISOString()
      });
      if (error) throw new Error('Conectou no Divã, mas não deu para salvar aqui. Tente de novo.');
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['conexao-diva'] });
      qc.invalidateQueries({ queryKey: ['painel-diva'] });
    }
  });
}

export function useDesconectarDiva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await criarClienteNavegador().from('conexoes_diva').delete().not('terapeuta_id', 'is', null);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['conexao-diva'] });
      qc.removeQueries({ queryKey: ['painel-diva'] });
    }
  });
}

export function usePainelDiva(conexao: ConexaoDiva | null | undefined) {
  return useQuery({
    queryKey: ['painel-diva', conexao?.token],
    enabled: Boolean(conexao?.token),
    retry: (n, erro) => !(erro instanceof DivaExpirou) && n < 2,
    queryFn: async (): Promise<PainelDiva> => {
      const res = await fetch(`${DIVA_FUNCOES}/diva-terapeuta-painel`, { headers: { 'x-diva-token': conexao!.token } });
      if (res.status === 401) throw new DivaExpirou('A conexão com o Divã expirou. Conecte de novo.');
      const corpo = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(corpo?.error ?? 'Não foi possível carregar a agenda do Divã.');
      return corpo as PainelDiva;
    }
  });
}

/** Salva a disponibilidade do Divã (lista completa dos próximos 30 dias). */
export function useSalvarDisponibilidadeDiva(conexao: ConexaoDiva | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (slots: { data: string; horario_inicio: string; horario_fim: string }[]) => {
      const res = await fetch(`${DIVA_FUNCOES}/diva-disponibilidade-salvar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-diva-token': conexao?.token ?? '' },
        body: JSON.stringify({ slots })
      });
      if (res.status === 401) throw new DivaExpirou('A conexão com o Divã expirou. Conecte de novo.');
      const corpo = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(corpo?.error ?? 'Não foi possível salvar.');
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['painel-diva'] })
  });
}

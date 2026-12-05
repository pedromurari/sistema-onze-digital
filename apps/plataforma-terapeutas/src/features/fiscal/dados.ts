'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { supabaseConfigurado } from '@/lib/supabase/config';
import type { DocumentoTipo, Pagador, Regime } from './regras';

export type PerfilFiscal = {
  regime: Regime | null;
  receita_saude: boolean;
  documento: string | null;
  municipio: string | null;
};

export type Recebimento = {
  id: string;
  descricao: string;
  valor: number;
  forma: string | null;
  pago_em: string;
  pagador: Pagador;
  documento_tipo: DocumentoTipo | null;
  documento_numero: string | null;
  documento_em: string | null;
  cliente: { id: string; nome: string; cpf: string | null } | null;
};

export type Terapeuta = { nome: string; registro_profissional: string | null; abordagem: string | null };

const sb = () => criarClienteNavegador();

function falhou(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

/** Início do mês 'AAAA-MM' em Brasília, como ISO. */
export function inicioMes(mes: string) {
  return `${mes}-01T00:00:00-03:00`;
}

export function mesSeguinte(mes: string) {
  const [a, m] = mes.split('-').map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}

const CAMPOS = 'id, descricao, valor, forma, pago_em, pagador, documento_tipo, documento_numero, documento_em, cliente:clientes(id, nome, cpf)';

export function usePerfilFiscal() {
  return useQuery({
    queryKey: ['fiscal', 'perfil'],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const {
        data: { user }
      } = await sb().auth.getUser();
      const [p, t] = await Promise.all([
        sb().from('perfil_fiscal').select('regime, receita_saude, documento, municipio').maybeSingle(),
        sb().from('terapeutas').select('nome, registro_profissional, abordagem').eq('id', user!.id).maybeSingle()
      ]);
      falhou(p.error);
      return {
        userId: user!.id,
        perfil: (p.data as PerfilFiscal | null) ?? { regime: null, receita_saude: false, documento: null, municipio: null },
        terapeuta: (t.data as Terapeuta | null) ?? { nome: '', registro_profissional: null, abordagem: null }
      };
    }
  });
}

export function useSalvarPerfilFiscal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, perfil }: { userId: string; perfil: PerfilFiscal }) => {
      const { error } = await sb()
        .from('perfil_fiscal')
        .upsert({ terapeuta_id: userId, ...perfil, atualizado_em: new Date().toISOString() });
      falhou(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fiscal'] })
  });
}

/** Cobranças pagas do mês (Brasília). */
export function useRecebimentosMes(mes: string) {
  return useQuery({
    queryKey: ['fiscal', 'mes', mes],
    enabled: supabaseConfigurado,
    queryFn: async (): Promise<Recebimento[]> => {
      const { data, error } = await sb()
        .from('cobrancas')
        .select(CAMPOS)
        .eq('status', 'paga')
        .gte('pago_em', inicioMes(mes))
        .lt('pago_em', inicioMes(mesSeguinte(mes)))
        .order('pago_em');
      falhou(error);
      return (data ?? []) as unknown as Recebimento[];
    }
  });
}

/** Soma do que foi recebido no ano (para comparar com o limite do MEI). */
export function useRecebidoAno(ano: number) {
  return useQuery({
    queryKey: ['fiscal', 'ano', ano],
    enabled: supabaseConfigurado,
    queryFn: async () => {
      const { data, error } = await sb()
        .from('cobrancas')
        .select('valor')
        .eq('status', 'paga')
        .gte('pago_em', `${ano}-01-01T00:00:00-03:00`)
        .lt('pago_em', `${ano + 1}-01-01T00:00:00-03:00`);
      falhou(error);
      return (data ?? []).reduce((t, c) => t + Number(c.valor), 0);
    }
  });
}

export function useRecebimento(id: string) {
  return useQuery({
    queryKey: ['fiscal', 'recebimento', id],
    enabled: supabaseConfigurado && !!id,
    queryFn: async () => {
      const { data, error } = await sb().from('cobrancas').select(CAMPOS).eq('id', id).maybeSingle();
      falhou(error);
      return data as unknown as Recebimento | null;
    }
  });
}

export function useAtualizarDocumento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...campos
    }: { id: string } & Partial<Pick<Recebimento, 'pagador' | 'documento_tipo' | 'documento_numero' | 'documento_em'>>) => {
      const { error } = await sb().from('cobrancas').update(campos).eq('id', id);
      falhou(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fiscal'] })
  });
}

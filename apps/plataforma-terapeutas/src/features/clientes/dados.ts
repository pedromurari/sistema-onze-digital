'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { criarClienteNavegador } from '@/lib/supabase/client';

export const STATUS_CLIENTE = { ativo: 'Ativo', pausado: 'Pausado', alta: 'Alta', inativo: 'Inativo' } as const;
export const ORIGENS = {
  indicacao: 'Indicação',
  link_bio: 'Link da bio',
  site: 'Meu site',
  diva: 'Divã IDM',
  instagram: 'Instagram',
  outro: 'Outro'
} as const;
export const STATUS_SESSAO = {
  agendada: 'Agendada',
  confirmada: 'Confirmada',
  realizada: 'Realizada',
  falta: 'Falta',
  cancelada: 'Cancelada'
} as const;
export const STATUS_COBRANCA = { aberta: 'Em aberto', paga: 'Paga', cancelada: 'Cancelada', estornada: 'Estornada' } as const;
export const FORMAS = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro', pix_manual: 'Pix (manual)', outro: 'Outro' } as const;

export type Cliente = {
  id: string;
  nome: string;
  whatsapp: string | null;
  email: string | null;
  cpf: string | null;
  data_nascimento: string | null;
  origem: keyof typeof ORIGENS | null;
  status: keyof typeof STATUS_CLIENTE;
  valor_sessao: number | null;
  consentimento_lgpd_em: string | null;
  criado_em: string;
};

export type ClienteResumo = Cliente & { ultima_sessao: string | null; em_aberto: number };

export type Sessao = {
  id: string;
  cliente_id: string | null;
  inicio: string;
  fim: string;
  modalidade: 'presencial' | 'online';
  status: keyof typeof STATUS_SESSAO;
  valor: number | null;
};

export type Cobranca = {
  id: string;
  cliente_id: string | null;
  sessao_id: string | null;
  descricao: string;
  valor: number;
  vencimento: string | null;
  status: keyof typeof STATUS_COBRANCA;
  forma: keyof typeof FORMAS | null;
  pago_em: string | null;
  criado_em: string;
  pagador?: 'pf' | 'pj';
  documento_tipo?: 'recibo' | 'nfse' | 'receita_saude' | 'nenhum' | null;
  documento_numero?: string | null;
  documento_em?: string | null;
};

export type Anotacao = { id: string; conteudo: string; criado_em: string; atualizado_em: string };

export type NovoCliente = Omit<Cliente, 'id' | 'criado_em'>;

const sb = () => criarClienteNavegador();

function falhou(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export function useClientes() {
  return useQuery({
    queryKey: ['clientes'],
    queryFn: async (): Promise<ClienteResumo[]> => {
      const { data, error } = await sb()
        .from('clientes')
        .select('*, sessoes(inicio, status), cobrancas(valor, status)')
        .order('nome');
      falhou(error);
      return (data ?? []).map((c) => {
        const { sessoes, cobrancas, ...resto } = c as Cliente & {
          sessoes: { inicio: string; status: string }[];
          cobrancas: { valor: number; status: string }[];
        };
        const passadas = sessoes
          .filter((s) => s.status !== 'cancelada' && new Date(s.inicio) <= new Date())
          .map((s) => s.inicio)
          .sort();
        return {
          ...resto,
          ultima_sessao: passadas.at(-1) ?? null,
          em_aberto: cobrancas.filter((x) => x.status === 'aberta').reduce((t, x) => t + Number(x.valor), 0)
        };
      });
    }
  });
}

export function useFicha(id: string) {
  return useQuery({
    queryKey: ['ficha', id],
    queryFn: async () => {
      const cliente = sb();
      const [c, s, cb, a] = await Promise.all([
        cliente.from('clientes').select('*').eq('id', id).maybeSingle(),
        cliente.from('sessoes').select('*').eq('cliente_id', id).order('inicio', { ascending: false }),
        cliente.from('cobrancas').select('*').eq('cliente_id', id).order('criado_em', { ascending: false }),
        cliente.from('anotacoes').select('id, conteudo, criado_em, atualizado_em').eq('cliente_id', id).order('criado_em', { ascending: false })
      ]);
      falhou(c.error ?? s.error ?? cb.error ?? a.error);
      return {
        cliente: c.data as Cliente | null,
        sessoes: (s.data ?? []) as Sessao[],
        cobrancas: (cb.data ?? []) as Cobranca[],
        anotacoes: (a.data ?? []) as Anotacao[]
      };
    }
  });
}

/** Guardião: registra que a ficha foi aberta (o terapeuta vê isso depois). */
export async function registrarAcesso(clienteId: string, acao: string) {
  await sb().from('registro_acesso').insert({ cliente_id: clienteId, acao });
}

function useGravar<T, R>(fn: (v: T) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clientes'] });
      qc.invalidateQueries({ queryKey: ['ficha'] });
      qc.invalidateQueries({ queryKey: ['agenda'] });
    }
  });
}

export function useSalvarCliente() {
  return useGravar(async ({ id, dados }: { id?: string; dados: NovoCliente }) => {
    const tabela = sb().from('clientes');
    const { data, error } = id
      ? await tabela.update(dados).eq('id', id).select('id').single()
      : await tabela.insert(dados).select('id').single();
    falhou(error);
    return data as { id: string };
  });
}

export function useExcluirCliente() {
  return useGravar(async (id: string) => {
    const { error } = await sb().from('clientes').delete().eq('id', id);
    falhou(error);
  });
}

export function useSalvarSessao() {
  return useGravar(async (dados: Omit<Sessao, 'id'> & { id?: string }) => {
    const { id, ...resto } = dados;
    const { error } = id ? await sb().from('sessoes').update(resto).eq('id', id) : await sb().from('sessoes').insert(resto);
    falhou(error);
  });
}

export function useSalvarCobranca() {
  return useGravar(async (dados: Omit<Cobranca, 'id' | 'criado_em'> & { id?: string }) => {
    const { id, ...resto } = dados;
    const { error } = id ? await sb().from('cobrancas').update(resto).eq('id', id) : await sb().from('cobrancas').insert(resto);
    falhou(error);
  });
}

export function useSalvarAnotacao() {
  return useGravar(async ({ cliente_id, conteudo }: { cliente_id: string; conteudo: string }) => {
    const { error } = await sb().from('anotacoes').insert({ cliente_id, conteudo });
    falhou(error);
    await registrarAcesso(cliente_id, 'escreveu_anotacao');
  });
}

export function useExcluir(tabela: 'sessoes' | 'cobrancas' | 'anotacoes') {
  return useGravar(async (id: string) => {
    const { error } = await sb().from(tabela).delete().eq('id', id);
    falhou(error);
  });
}

export type SessaoAgenda = Sessao & { clientes: { nome: string } | null };

/** Sessões entre dois instantes (agenda). */
export function useSessoesPeriodo(inicio: string, fim: string) {
  return useQuery({
    queryKey: ['agenda', inicio, fim],
    queryFn: async (): Promise<SessaoAgenda[]> => {
      const { data, error } = await sb()
        .from('sessoes')
        .select('*, clientes(nome)')
        .gte('inicio', inicio)
        .lt('inicio', fim)
        .order('inicio');
      falhou(error);
      return (data ?? []) as SessaoAgenda[];
    }
  });
}

export function linkWhatsapp(numero: string | null) {
  if (!numero) return null;
  const digitos = numero.replace(/\D/g, '');
  if (digitos.length < 10) return null;
  return `https://wa.me/${digitos.length <= 11 ? `55${digitos}` : digitos}`;
}
